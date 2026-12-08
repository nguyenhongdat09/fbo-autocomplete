// @ts-nocheck

const fs = require("fs");
const path = require("path");
const vscode = require("vscode");
const GroupQuickFilterKinds = require("./GroupQuickFilterKinds");
const GroupFileScanner = require("./GroupFileScanner");
const Utf8BomHandler = require("./Utf8BomHandler");

class GroupFileWatcherService {
    /**
     * @param {{ indexService: any, debounceMs?: number, onIndexChanged?: (groupRoot: string) => void }} deps
     */
    constructor(deps) {
        this.indexService = deps.indexService;
        this.onIndexChanged = typeof deps.onIndexChanged === "function" ? deps.onIndexChanged : null;
        this.debounceMs = Number(deps.debounceMs || GroupQuickFilterKinds.WATCH_FLUSH_DEBOUNCE_MS);
        this.scanner = new GroupFileScanner();
        /** @type {Map<string, import('vscode').FileSystemWatcher[]>} */
        this.watchers = new Map();
        /** @type {Map<string, import('fs').FSWatcher[]>} */
        this.nativeWatchers = new Map();
        /** @type {Map<string, {create:Set<string>, delete:Set<string>, timer:any}>} */
        this.pendingByRoot = new Map();
        /** @type {Map<string, any>} */
        this.reconnectTimers = new Map();
        /** @type {Map<string, number>} */
        this.retryCounts = new Map();
        /** @type {Set<string>} roots đang tạo watcher (tránh tạo trùng do _createRootWatcher async) */
        this.creating = new Set();
        this.maxRetries = 5;
        /** @type {Set<string>} */
        this.activeRoots = new Set();
        this.suspended = false;
        /** @type {Promise<void>|null} */
        this._resumePromise = null;
    }

    isSuspended() {
        return this.suspended;
    }

    /**
     * Sync watcher set with current roots.
     * @param {string[]} roots
     */
    syncRoots(roots) {
        const next = new Set((roots || []).filter(Boolean));
        this.activeRoots = next;

        for (const root of [...new Set([...this.watchers.keys(), ...this.nativeWatchers.keys()])]) {
            if (!next.has(root)) {
                this._disposeRoot(root);
            }
        }
        for (const root of [...this.reconnectTimers.keys()]) {
            if (!next.has(root)) {
                this._clearReconnectTimer(root);
            }
        }
        if (this.suspended) return;
        for (const root of next) {
            if (!this._hasWatcher(root)) {
                void this._createRootWatcher(root);
            }
        }
    }

    /**
     * Tắt toàn bộ watcher + timer (giữ activeRoots để resume). Index trên đĩa không bị đụng.
     */
    suspend() {
        if (this.suspended) return;
        this.suspended = true;
        for (const root of [...new Set([...this.watchers.keys(), ...this.nativeWatchers.keys()])]) {
            this._disposeRoot(root);
        }
        for (const root of [...this.reconnectTimers.keys()]) {
            this._clearReconnectTimer(root);
        }
        for (const state of this.pendingByRoot.values()) {
            if (state.timer) clearTimeout(state.timer);
        }
        this.pendingByRoot.clear();
    }

    /**
     * Bật lại watcher rồi đối chiếu đĩa 1 lần để bắt thay đổi trong lúc suspend.
     * @param {string} [priority_root] root cần chính xác ngay (chờ reconcile xong)
     * @returns {Promise<void>}
     */
    resume(priority_root) {
        if (!this.suspended) return this._resumePromise || Promise.resolve();
        this.suspended = false;
        this._resumePromise = (async () => {
            try {
                const roots = [...this.activeRoots];
                const first = priority_root && this.activeRoots.has(priority_root) ? [priority_root] : [];
                const rest = roots.filter((r) => r !== priority_root);
                // Root đang search: chờ xong để kết quả chính xác. Root khác: đối chiếu ngầm.
                for (const root of first) {
                    this.retryCounts.delete(root);
                    await this._createRootWatcher(root);
                    await this.reconcileRoot(root);
                }
                void (async () => {
                    for (const root of rest) {
                        this.retryCounts.delete(root);
                        await this._createRootWatcher(root);
                        await this.reconcileRoot(root);
                    }
                })();
            } finally {
                this._resumePromise = null;
            }
        })();
        return this._resumePromise;
    }

    _hasWatcher(root) {
        return this.watchers.has(root) || this.nativeWatchers.has(root);
    }

    _isUncPath(root) {
        const str = String(root || "").trim();
        return str.startsWith("\\\\") || str.startsWith("//");
    }

    _isUnderWorkspace(root) {
        const norm = path.normalize(String(root || "")).toLowerCase();
        if (!norm) return false;
        const folders = vscode.workspace.workspaceFolders || [];
        return folders.some((f) => {
            const wf = path.normalize(f.uri.fsPath).toLowerCase();
            return norm === wf || norm.startsWith(wf + path.sep);
        });
    }

    async _createRootWatcher(root) {
        if (!root || this.suspended || this.creating.has(root) || this._hasWatcher(root)) return;
        this.creating.add(root);
        try {
            try {
                const st = await fs.promises.stat(root);
                if (!st.isDirectory()) return;
            } catch {
                return;
            }
            if (this.suspended || !this.activeRoots.has(root)) return;

            const targets = this.scanner.getWatchTargets(root);
            const is_unc = this._isUncPath(root);
            const under_ws = this._isUnderWorkspace(root);

            if (under_ws && !is_unc) {
                this._createVscodeWatchers(root, targets);
            } else {
                // UNC hoặc ngoài workspace: native watcher (có auto-reconnect), không dựng thêm lớp vscode.
                this._createNativeWatchers(root, targets);
            }
        } finally {
            this.creating.delete(root);
        }
    }

    _createVscodeWatchers(root, targets) {
        if (this.watchers.has(root)) return;
        const list = [];
        for (const t of targets) {
            try {
                const pattern = new vscode.RelativePattern(vscode.Uri.file(t.dir), t.glob);
                const watcher = vscode.workspace.createFileSystemWatcher(pattern, false, false, false);
                watcher.onDidCreate((uri) => this._enqueueTracked(root, "create", uri && uri.fsPath));
                watcher.onDidChange((uri) => this._enqueueTracked(root, "create", uri && uri.fsPath));
                watcher.onDidDelete((uri) => this._enqueueTracked(root, "delete", uri && uri.fsPath));
                list.push(watcher);
            } catch {
                // Ignore invalid watcher creation
            }
        }
        if (list.length) this.watchers.set(root, list);
    }

    _createNativeWatchers(root, targets) {
        if (!root || this.nativeWatchers.has(root)) return;
        this._clearReconnectTimer(root);
        const list = [];
        try {
            for (const t of targets) {
                const watcher = fs.watch(t.dir, { recursive: t.recursive }, (event_type, filename) => {
                    this._onNativeWatchEvent(root, t.dir, event_type, filename);
                });
                watcher.on("error", (err) => {
                    this._onNativeWatchError(root, err);
                });
                list.push(watcher);
            }
            this.nativeWatchers.set(root, list);

            // Nếu watcher sống ổn định sau 30s, reset bộ đếm lỗi
            const success_timer = setTimeout(() => {
                if (this.nativeWatchers.has(root)) {
                    this.retryCounts.delete(root);
                }
            }, 30000);
            if (typeof success_timer.unref === "function") success_timer.unref();
        } catch (err) {
            for (const w of list) {
                try { w.close(); } catch { /* ignore */ }
            }
            this._onNativeWatchError(root, err);
        }
    }

    _onNativeWatchError(root, err) {
        console.warn(`[FBO Watcher] Watcher error on ${root}:`, err && err.message ? err.message : err);
        this._disposeNativeRoot(root);

        if (this.suspended || !this.activeRoots.has(root)) return;

        const count = (this.retryCounts.get(root) || 0) + 1;
        this.retryCounts.set(root, count);

        // Circuit Breaker: Dừng reconnect nếu lỗi liên tiếp quá 5 lần để không tốn tài nguyên
        if (count > this.maxRetries) {
            console.warn(`[FBO Watcher] Reached max retries (${this.maxRetries}) on ${root}. Paused background watcher, switching to on-demand sync mode.`);
            return;
        }

        // Exponential backoff: 5s, 10s, 20s, 40s, 60s
        const delay_ms = Math.min(60000, 5000 * Math.pow(2, count - 1));
        this._scheduleNativeReconnect(root, delay_ms);
    }

    _scheduleNativeReconnect(root, delay_ms) {
        this._clearReconnectTimer(root);
        const timer = setTimeout(async () => {
            this.reconnectTimers.delete(root);
            if (this.suspended || !this.activeRoots.has(root)) return;
            try {
                // Kiểm tra bất đồng bộ (Non-blocking I/O)
                const st = await fs.promises.stat(root);
                if (st.isDirectory()) {
                    await this._createRootWatcher(root);
                    await this.reconcileRoot(root);
                }
            } catch {
                const count = this.retryCounts.get(root) || 0;
                if (count <= this.maxRetries) {
                    this._scheduleNativeReconnect(root, 15000);
                }
            }
        }, delay_ms);
        this.reconnectTimers.set(root, timer);
    }

    _clearReconnectTimer(root) {
        const timer = this.reconnectTimers.get(root);
        if (timer) {
            clearTimeout(timer);
            this.reconnectTimers.delete(root);
        }
    }

    async reconcileRoot(root) {
        if (!root || !this.indexService) return false;
        try {
            const changed = await this.indexService.reconcileGroup(root);
            if (changed && this.onIndexChanged) {
                this.onIndexChanged(root);
            }
            return changed;
        } catch {
            return false;
        }
    }

    /**
     * @param {boolean} [force] true: bật lại cả khi đang suspend (lệnh refresh thủ công)
     */
    async reconcileAll(force) {
        if (this.suspended) {
            if (!force) return;
            await this.resume();
            return;
        }
        for (const root of this.activeRoots) {
            this.retryCounts.delete(root); // Reset retry count khi có trigger người dùng
            if (!this._hasWatcher(root)) {
                void this._createRootWatcher(root);
            }
            await this.reconcileRoot(root);
        }
    }

    _onNativeWatchEvent(root, base_dir, _eventType, filename) {
        if (this.suspended || !filename || typeof filename !== "string") return;
        const rel = filename.replace(/\//g, path.sep);
        const abs_path = path.join(base_dir, rel);
        if (!this.scanner.shouldTrackAbsPath(root, abs_path)) return;
        fs.stat(abs_path, (err, st) => {
            if (err || !st) {
                this._enqueue(root, "delete", abs_path);
                return;
            }
            if (st.isDirectory()) {
                return;
            }
            this._enqueue(root, "create", abs_path);
        });
    }

    _enqueueTracked(root, action, abs_path) {
        if (!abs_path || !this.scanner.shouldTrackAbsPath(root, abs_path)) return;
        this._enqueue(root, action, abs_path);
    }

    _enqueue(root, action, abs_path) {
        if (!abs_path || this.suspended) return;
        let state = this.pendingByRoot.get(root);
        if (!state) {
            state = { create: new Set(), delete: new Set(), timer: null };
            this.pendingByRoot.set(root, state);
        }
        if (action === "create") {
            state.delete.delete(abs_path);
            state.create.add(abs_path);
        } else {
            state.create.delete(abs_path);
            state.delete.add(abs_path);
        }
        if (state.timer) clearTimeout(state.timer);
        state.timer = setTimeout(() => {
            void this._flushRoot(root);
        }, this.debounceMs);
    }

    async _flushRoot(root) {
        const state = this.pendingByRoot.get(root);
        if (!state) return;
        state.timer = null;
        const creates = [...state.create];
        const deletes = [...state.delete];
        state.create.clear();
        state.delete.clear();
        let changed = false;
        for (const fp of creates) {
            await Utf8BomHandler.ensureBom(fp);
            if (await this.indexService.applyPathEvent(root, fp, "create")) {
                changed = true;
            }
        }
        for (const fp of deletes) {
            if (await this.indexService.applyPathEvent(root, fp, "delete")) {
                changed = true;
            }
        }
        if (changed && this.onIndexChanged) {
            this.onIndexChanged(root);
        }
    }

    _disposeNativeRoot(root) {
        const list = this.nativeWatchers.get(root);
        if (list) {
            for (const w of list) {
                try {
                    w.close();
                } catch {
                    // ignore
                }
            }
        }
        this.nativeWatchers.delete(root);
    }

    _disposeRoot(root) {
        const list = this.watchers.get(root);
        if (list) {
            for (const w of list) {
                try {
                    w.dispose();
                } catch {
                    // ignore
                }
            }
        }
        this.watchers.delete(root);
        this._disposeNativeRoot(root);
        this._clearReconnectTimer(root);
        const state = this.pendingByRoot.get(root);
        if (state && state.timer) clearTimeout(state.timer);
        this.pendingByRoot.delete(root);
    }

    dispose() {
        for (const timer of this.reconnectTimers.values()) {
            clearTimeout(timer);
        }
        this.reconnectTimers.clear();
        this.activeRoots.clear();
        for (const root of [...new Set([...this.watchers.keys(), ...this.nativeWatchers.keys()])]) {
            this._disposeRoot(root);
        }
    }
}

module.exports = GroupFileWatcherService;
