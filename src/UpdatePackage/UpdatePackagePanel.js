const vscode = require("vscode");
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");

const { resolveProjectFromConfigDb } = require("./ConfigDbService");
const { listUpdateFiles, listOutputFolders, loadUpdFile, saveUpdFile, parseUpdateEntryName } = require("./UpdateFilesService");
const { scanProjectFiles, buildFileGroups, parseBulkPasteTokens, resolvePastedFiles, findFilesByTokensAsync } = require("./UpdateFileScanner");
const {
    loadProjectDbConnections,
    listSqlObjects,
    getTableColumns,
    runSelectPreview
} = require("./UpdateSqlService");
const { listMenuCommands } = require("./UpdateMenuService");
const { analyzeMenuForUpdate, findMenusByFile } = require("./UpdateMenuAnalyzer");
const { createUpdatePackage, buildOutputFolderName, buildDeclareSql, zipUpdateFolder } = require("./UpdateBuilderService");
const { createSqlTempFile, resolveSqlTempFolder } = require("../Utils/sqlTempFile");
const SqlObjectLinkProvider = require("../DBQuery/SqlObjectLinkProvider");
const { addGroupPanel } = require("../TreeFile/GroupPanels");
const { toUnc } = require("../Utils/toUnc");
const { getUpdateWebviewHtml } = require("./webviewHtml");

const RECENT_SOURCE_PATHS_KEY = "fboUpdatePackage.recentSourcePaths";
const MAX_RECENT_SOURCE_PATHS = 15;

/** @type {Map<string, UpdatePackagePanel>} */
const _panels = new Map();

function openInExplorer(targetPath) {
    if (!targetPath) return;
    const norm = String(targetPath).trim().replace(/\//g, "\\");
    if (!fs.existsSync(norm)) {
        vscode.window.showWarningMessage(`Thư mục chưa tồn tại: ${norm}`);
        return;
    }
    spawn("explorer.exe", [norm], { detached: true, stdio: "ignore" }).unref();
}

class UpdatePackagePanel {
    /** Thư mục update ứng với ô "Save To Dir" và yêu cầu đang nhập. */
    _outputFolderOf(msg) {
        const info = this._projectInfo || {};
        const { updateUser } = this._getSettings();
        const saveToDir = String(msg.saveToDir || info.updateDir || "").trim();
        const folderName = buildOutputFolderName(
            info.maDaUpdate || "UPDATE",
            info.currDept || "FSD",
            updateUser || info.currUser || "",
            msg.memo || ""
        );
        return { saveToDir, folderName, folder: saveToDir ? path.join(saveToDir, folderName) : "" };
    }

    /** Nén thư mục update rồi mở Explorer chọn sẵn file zip. */
    async _zipAndReveal(folder) {
        try {
            const zipPath = await zipUpdateFolder(folder);
            await vscode.commands.executeCommand("revealFileInOS", vscode.Uri.file(zipPath));
            this._post({ type: "zipDone", payload: { message: `Đã nén ${path.basename(zipPath)}` } });
        } catch (e) {
            // thông báo của VS Code vẫn thấy được khi màn Update đã đóng
            vscode.window.showErrorMessage(`Lỗi Zip: ${e.message}`);
            this._post({ type: "zipDone", payload: { message: `Lỗi Zip: ${e.message}` } });
        }
    }

    static async refreshAllOpenPanels() {
        for (const panel of _panels.values()) {
            await panel.refreshSettingsAndHistory();
        }
    }

    /**
     * Tìm panel Update đang mở khớp với đường dẫn file (hoặc panel đang mở gần nhất).
     * @param {string[]} filePaths
     */
    static findOpenPanelForFiles(filePaths) {
        const first = String((filePaths && filePaths[0]) || "").toLowerCase();
        for (const panel of _panels.values()) {
            const root = String(panel._currentSourceRoot || (panel._projectInfo && (panel._projectInfo.localRootPath || panel._projectInfo.webProgramDir)) || "").toLowerCase();
            if (root && first && first.startsWith(root)) return panel;
        }
        for (const panel of _panels.values()) {
            if (panel._panel && panel._panel.active) return panel;
        }
        return _panels.values().next().value || null;
    }

    /**
     * @param {vscode.ExtensionContext} context
     * @param {string} panelKey
     * @param {string} groupLabel
     * @param {string} groupRootPath
     */
    static async createOrShow(context, groupLabel, groupRootPath) {
        const key = String(groupRootPath || groupLabel || "default").toLowerCase();
        const existing = _panels.get(key);
        if (existing) {
            existing._panel.reveal(vscode.ViewColumn.Active);
            await existing.refreshSettingsAndHistory();
            return existing;
        }
        const instance = new UpdatePackagePanel(context, key, groupLabel, groupRootPath);
        _panels.set(key, instance);
        await instance.initialize();
        return instance;
    }

    constructor(context, key, groupLabel, groupRootPath) {
        this._context = context;
        this._key = key;
        this._groupLabel = groupLabel;
        this._groupRootPath = groupRootPath;
        this._projectInfo = null;
        this._dbConns = { app: null, sys: null };
        this._filesLoaded = false;
        this._sqlLoaded = false;
        this._menusLoaded = false;
        this._allFiles = [];
        this._sqlGroups = [];
        this._menuItems = [];
        this._currentSourceRoot = "";
        this._lastActiveFilePath = (vscode.window.activeTextEditor && vscode.window.activeTextEditor.document && vscode.window.activeTextEditor.document.uri.fsPath) || "";
        this._editorWatcher = vscode.window.onDidChangeActiveTextEditor(ed => {
            if (ed && ed.document && ed.document.uri && ed.document.uri.scheme === "file") {
                this._lastActiveFilePath = ed.document.uri.fsPath;
            }
        });

        const shortTitle = String(groupLabel || "Project").split(/\s*-\s*/)[0].trim() || "Update";
        this._panel = vscode.window.createWebviewPanel(
            "fboUpdatePackage",
            `Update · ${shortTitle}`,
            vscode.ViewColumn.Active,
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );
        addGroupPanel(groupRootPath, `Update · ${shortTitle}`, this._panel, "package");

        this._panel.webview.html = getUpdateWebviewHtml();
        this._panel.onDidDispose(() => {
            if (this._editorWatcher) this._editorWatcher.dispose();
            _panels.delete(this._key);
        });
        this._panel.webview.onDidReceiveMessage(msg => this._handleMessage(msg));
    }

    _getRecentSourcePaths() {
        const list = this._context.globalState.get(RECENT_SOURCE_PATHS_KEY, []);
        return Array.isArray(list) ? list.filter(Boolean) : [];
    }

    async _addRecentSourcePath(p) {
        const clean = String(p || "").trim().replace(/\//g, "\\").replace(/\\+$/, "");
        if (!clean) return this._getRecentSourcePaths();
        const defClean = String(this._projectInfo && (this._projectInfo.localRootPath || this._projectInfo.webProgramDir) || "")
            .trim().replace(/\//g, "\\").replace(/\\+$/, "");
        const prev = this._getRecentSourcePaths();
        if (defClean && clean.toLowerCase() === defClean.toLowerCase()) {
            return prev;
        }
        const next = [clean, ...prev.filter(x => x.toLowerCase() !== clean.toLowerCase())].slice(0, MAX_RECENT_SOURCE_PATHS);
        await this._context.globalState.update(RECENT_SOURCE_PATHS_KEY, next);
        return next;
    }

    async _removeRecentSourcePath(p) {
        const target = String(p || "").trim().toLowerCase();
        const next = this._getRecentSourcePaths().filter(x => x.toLowerCase() !== target);
        await this._context.globalState.update(RECENT_SOURCE_PATHS_KEY, next);
        return next;
    }

    _getSettings() {
        const cfg = vscode.workspace.getConfiguration("fbo-autocomplete");
        return {
            updateUser: String(cfg.get("updateUser", "") || "").trim(),
            configDbPath: String(cfg.get("updateConfigDbPath", "E:\\FSDStudio\\config.db") || "").trim()
        };
    }

    _post(message) {
        try {
            this._panel.webview.postMessage(message);
        } catch {
            // webview disposed
        }
    }

    // giống New SQL Temp: cùng thư mục, đặt tên theo group, ghi nguồn để tự chuyển DB
    async _exportDeclareSql(items) {
        const folder = resolveSqlTempFolder(vscode.workspace.getConfiguration("fbo-autocomplete").get("sqlTempFolder"));
        if (!folder || !fs.existsSync(folder)) {
            vscode.window.showErrorMessage("Kiểm tra cấu hình 'fbo-autocomplete.sqlTempFolder' (thư mục tạo file .sql).");
            return;
        }
        const { content, warnings } = await buildDeclareSql(items, this._dbConns);
        const { filePath } = createSqlTempFile(folder, this._groupLabel || "khai_bao", content);
        const dbType = items.some(x => x.db === "App") ? "app" : "sys";
        const conn = this._dbConns[dbType];
        await SqlObjectLinkProvider.recordSource(this._context, filePath, {
            group_label: this._groupLabel,
            db_type: dbType,
            server: (conn && conn.server) || "",
            database: (conn && conn.database) || "",
            project_path: this._groupRootPath || ""
        });
        const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(filePath));
        await vscode.window.showTextDocument(doc, { preview: false });
        if (warnings.length) {
            vscode.window.showWarningMessage(`Export .sql có ${warnings.length} cảnh báo: ${warnings.join(" | ")}`);
        }
    }

    async initialize() {
        const { updateUser, configDbPath } = this._getSettings();
        this._projectInfo = await resolveProjectFromConfigDb(configDbPath, this._groupLabel, this._groupRootPath);
        // Ưu tiên webProgramDir dạng UNC từ config.db (tránh lưu đường dẫn ổ map Z:\ vào .upd)
        const uncProg = toUnc(this._projectInfo.webProgramDir);
        this._currentSourceRoot = (uncProg && fs.existsSync(uncProg))
            ? uncProg
            : toUnc(this._projectInfo.localRootPath || uncProg);

        // 1. Gửi thông tin khởi tạo ngay lập tức (KHÔNG tự quét file hay query SQL objects khi mới mở)
        const history = listUpdateFiles(this._projectInfo.updateFilesDir, updateUser);
        const outputFolders = listOutputFolders(this._projectInfo.updateDir, updateUser);
        this._filesLoaded = false;
        this._sqlLoaded = false;
        this._menusLoaded = false;
        this._allFiles = [];
        this._sqlGroups = [];
        this._menuItems = [];

        this._post({
            type: "init",
            payload: {
                project: this._projectInfo,
                updateUser,
                configDbPath,
                sourceRoot: this._currentSourceRoot,
                recentSourcePaths: this._getRecentSourcePaths(),
                history: history.items,
                historyExists: history.exists,
                outputFolders: outputFolders.items
            }
        });

        // 2. Chỉ đọc nhanh Web.config để sẵn sàng kết nối khi user cần (không query SQL Server)
        await this._loadWebConfigOnlyAsync();
    }

    async _loadWebConfigOnlyAsync() {
        try {
            const rootForWebConfig = this._projectInfo.localRootPath || this._projectInfo.webProgramDir;
            const conns = await loadProjectDbConnections(rootForWebConfig);
            this._dbConns = { app: conns.app, sys: conns.sys };
            this._post({
                type: "dbStatus",
                payload: {
                    appDb: conns.app ? conns.app.database : "",
                    sysDb: conns.sys ? conns.sys.database : "",
                    error: conns.error || ""
                }
            });
        } catch (e) {
            this._post({
                type: "dbStatus",
                payload: { appDb: "", sysDb: "", error: e.message }
            });
        }
    }

    async refreshSettingsAndHistory() {
        if (!this._projectInfo) return;
        const { updateUser, configDbPath } = this._getSettings();
        this._projectInfo = await resolveProjectFromConfigDb(configDbPath, this._groupLabel, this._groupRootPath);
        const history = listUpdateFiles(this._projectInfo.updateFilesDir, updateUser);
        const outputFolders = listOutputFolders(this._projectInfo.updateDir, updateUser);
        this._post({
            type: "historyLoaded",
            payload: {
                updateUser,
                updateFilesDir: this._projectInfo.updateFilesDir,
                history: history.items,
                historyExists: history.exists,
                outputFolders: outputFolders.items
            }
        });
    }

    async _loadFilesAsync(sourceRoot, query = "", chips = [], maxDays = 1) {
        this._currentSourceRoot = sourceRoot;
        this._post({ type: "loadingState", payload: { filesLoading: true } });
        try {
            this._allFiles = scanProjectFiles(sourceRoot);
            this._filesLoaded = true;
            const dayArg = maxDays === "*" || maxDays === null || maxDays === undefined ? null : Number(maxDays);
            const groups = buildFileGroups(this._allFiles, query, chips, dayArg, 400);
            this._post({
                type: "filesLoaded",
                payload: {
                    sourceRoot,
                    totalIndexed: this._allFiles.length,
                    groups
                }
            });
        } catch (e) {
            this._post({ type: "toast", payload: { message: `Lỗi quét file: ${e.message}` } });
        } finally {
            this._post({ type: "loadingState", payload: { filesLoading: false } });
        }
    }

    async _loadDbAndSqlAsync() {
        this._post({ type: "loadingState", payload: { sqlLoading: true } });
        try {
            if (!this._dbConns.app && !this._dbConns.sys) {
                await this._loadWebConfigOnlyAsync();
            }
            const conns = this._dbConns;
            const [appGroups, sysGroups] = await Promise.all([
                conns.app ? listSqlObjects(conns.app, "App").catch(() => []) : Promise.resolve([]),
                conns.sys ? listSqlObjects(conns.sys, "Sys").catch(() => []) : Promise.resolve([])
            ]);

            this._sqlGroups = [...appGroups, ...sysGroups];
            this._sqlLoaded = true;
            this._post({
                type: "sqlLoaded",
                payload: { groups: this._sqlGroups }
            });
        } catch (e) {
            this._post({
                type: "toast",
                payload: { message: `Lỗi tải SQL objects: ${e.message}` }
            });
        } finally {
            this._post({ type: "loadingState", payload: { sqlLoading: false } });
        }
    }

    async _loadMenusAsync() {
        this._post({ type: "loadingState", payload: { menusLoading: true } });
        try {
            if (!this._dbConns.sys) {
                await this._loadWebConfigOnlyAsync();
            }
            if (!this._dbConns.sys) {
                throw new Error("Thiếu kết nối SQL Sys trong Web.config.");
            }
            this._menuItems = await listMenuCommands(this._dbConns.sys);
            this._menusLoaded = true;
            this._post({
                type: "menusLoaded",
                payload: { items: this._menuItems }
            });
        } catch (e) {
            this._post({
                type: "toast",
                payload: { message: `Lỗi tải Menu (wcommand/command): ${e.message}` }
            });
        } finally {
            this._post({ type: "loadingState", payload: { menusLoading: false } });
        }
    }

    _extractFilePaths(rawInput) {
        if (Array.isArray(rawInput)) {
            return rawInput.map(s => String(s || "").trim()).filter(Boolean);
        }
        const lines = String(rawInput || "").split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith("#"));
        return lines.map(line => {
            if (/^file:\/\//i.test(line)) {
                try {
                    return vscode.Uri.parse(line).fsPath;
                } catch {
                    return line;
                }
            }
            return line.replace(/^"|"$/g, "");
        }).filter(Boolean);
    }

    async _resolveAndPostMenusForFile(rawInput) {
        const filePaths = this._extractFilePaths(rawInput);
        if (filePaths.length === 0) {
            this._post({ type: "toast", payload: { message: "Không nhận diện được đường dẫn file." } });
            return;
        }
        if (!this._menusLoaded) {
            await this._loadMenusAsync();
        }
        const sourceRoot = this._currentSourceRoot || (this._projectInfo && this._projectInfo.webProgramDir) || "";
        const idSet = new Set();
        for (const fp of filePaths) {
            const matched = findMenusByFile({
                filePath: toUnc(fp),
                menuItems: this._menuItems,
                sourceRoot
            });
            matched.forEach(m => idSet.add(m.wmenuId));
        }
        const fileName = filePaths.length === 1
            ? path.basename(filePaths[0])
            : `${filePaths.length} file`;
        this._post({
            type: "menusResolvedFromFile",
            payload: {
                fileName,
                filePath: filePaths[0],
                wmenuIds: Array.from(idSet)
            }
        });
    }

    async _handleMessage(msg) {
        if (!msg || !msg.type) return;

        switch (msg.type) {
            case "refreshAll": {
                await this.refreshSettingsAndHistory();
                const tasks = [
                    this._loadFilesAsync(this._currentSourceRoot, msg.query || "", msg.chips || [], msg.maxDays ?? 1),
                    this._loadDbAndSqlAsync()
                ];
                if (this._menusLoaded || msg.includeMenus) {
                    tasks.push(this._loadMenusAsync());
                }
                await Promise.all(tasks);
                this._post({ type: "toast", payload: { message: "Đã làm mới File, SQL, Menu và UpdateFiles" } });
                break;
            }

            case "resetPanel": {
                // nạp lại webview để về đúng trạng thái lúc mới mở; gán rỗng trước vì trùng html thì không nạp lại
                this._panel.webview.html = "";
                this._panel.webview.html = getUpdateWebviewHtml();
                await this.initialize();
                break;
            }

            case "loadMenus": {
                if (msg.force || !this._menusLoaded) {
                    await this._loadMenusAsync();
                }
                break;
            }

            case "analyzeMenuAll": {
                const menuItem = msg.menuItem;
                if (!menuItem || !menuItem.wmenuId) {
                    this._post({ type: "menuAnalyzed", payload: { ok: false, error: "Thiếu thông tin menu." } });
                    break;
                }
                try {
                    if (!this._dbConns.app && !this._dbConns.sys) {
                        await this._loadWebConfigOnlyAsync();
                    }
                    const result = await analyzeMenuForUpdate({
                        menuItem,
                        sourceRoot: this._currentSourceRoot || (this._projectInfo && this._projectInfo.webProgramDir) || "",
                        appConn: this._dbConns.app,
                        sysConn: this._dbConns.sys,
                        cachedSqlGroups: this._sqlLoaded ? this._sqlGroups : null
                    });
                    this._post({ type: "menuAnalyzed", payload: { ok: true, result } });
                } catch (e) {
                    this._post({ type: "menuAnalyzed", payload: { ok: false, error: e.message } });
                }
                break;
            }

            case "resolveMenusFromFile": {
                await this._resolveAndPostMenusForFile(msg.rawDrop || msg.filePath || "");
                break;
            }

            case "resolveMenusFromActiveEditor": {
                // Ưu tiên đọc danh sách đường dẫn file trong clipboard (nếu user vừa Copy Path 1 hoặc nhiều file)
                let clipPaths = [];
                try {
                    const clipText = await vscode.env.clipboard.readText();
                    const candidates = this._extractFilePaths(clipText);
                    clipPaths = candidates.filter(p =>
                        /^(\\\\|[a-zA-Z]:[\\/]|file:\/\/)/i.test(p) ||
                        /[\\/](App_Data|Controllers|Main|Dir|Grid|Filter|Report|Templates)[\\/]/i.test(p) ||
                        /\.(xml|f|aspx|xlsx|frx|rpt|html)$/i.test(p)
                    );
                } catch {
                    // ignore clipboard read error
                }
                if (clipPaths.length > 0) {
                    await this._resolveAndPostMenusForFile(clipPaths);
                    break;
                }

                // Fallback: lấy file đang mở trong editor
                const activePath =
                    (vscode.window.activeTextEditor && vscode.window.activeTextEditor.document.uri.scheme === "file" && vscode.window.activeTextEditor.document.uri.fsPath) ||
                    this._lastActiveFilePath ||
                    (vscode.window.visibleTextEditors.find(e => e.document && e.document.uri.scheme === "file")?.document.uri.fsPath) ||
                    "";
                if (!activePath) {
                    this._post({ type: "toast", payload: { message: "Clipboard không có đường dẫn file và chưa có file nào đang mở." } });
                    break;
                }
                await this._resolveAndPostMenusForFile(activePath);
                break;
            }

            case "loadSources": {
                const tasks = [];
                if (msg.files && (msg.force || !this._filesLoaded)) {
                    tasks.push(this._loadFilesAsync(this._currentSourceRoot, msg.query || "", msg.chips || [], msg.maxDays ?? 1));
                }
                if (msg.sql && (msg.force || !this._sqlLoaded)) {
                    tasks.push(this._loadDbAndSqlAsync());
                }
                if (tasks.length > 0) await Promise.all(tasks);
                break;
            }

            case "openSettings": {
                await vscode.commands.executeCommand("workbench.action.openSettings", "fbo-autocomplete.update");
                break;
            }

            case "openFolder": {
                openInExplorer(msg.path);
                break;
            }

            case "changeSourceRoot": {
                const newRoot = String(msg.sourceRoot || "").trim();
                if (!newRoot) return;
                const recent = await this._addRecentSourcePath(newRoot);
                this._post({ type: "recentSourcePathsUpdated", payload: { recentSourcePaths: recent } });
                await this._loadFilesAsync(newRoot, msg.query || "", msg.chips || [], msg.maxDays ?? 1);
                this._post({ type: "toast", payload: { message: `Đang quét file từ: ${newRoot}` } });
                break;
            }

            case "browseSourceRoot": {
                const defaultUri = this._currentSourceRoot && fs.existsSync(this._currentSourceRoot)
                    ? vscode.Uri.file(this._currentSourceRoot)
                    : undefined;
                const picked = await vscode.window.showOpenDialog({
                    canSelectFiles: false,
                    canSelectFolders: true,
                    canSelectMany: false,
                    defaultUri,
                    openLabel: "Chọn thư mục nguồn"
                });
                if (!picked || picked.length === 0) return;
                const folderPath = picked[0].fsPath;
                const recent = await this._addRecentSourcePath(folderPath);
                this._post({
                    type: "sourceRootPicked",
                    payload: { sourceRoot: folderPath, recentSourcePaths: recent }
                });
                await this._loadFilesAsync(folderPath, msg.query || "", msg.chips || [], msg.maxDays ?? 1);
                this._post({ type: "toast", payload: { message: `Đang quét file từ: ${folderPath}` } });
                break;
            }

            case "removeRecentSourcePath": {
                const recent = await this._removeRecentSourcePath(msg.path);
                this._post({ type: "recentSourcePathsUpdated", payload: { recentSourcePaths: recent } });
                break;
            }

            case "filterFiles": {
                const reqRoot = String(msg.sourceRoot || "").trim();
                const rootChanged = reqRoot && reqRoot.toLowerCase() !== String(this._currentSourceRoot || "").trim().toLowerCase();
                if (!this._filesLoaded || rootChanged) {
                    const targetRoot = reqRoot || this._currentSourceRoot;
                    if (rootChanged) {
                        const recent = await this._addRecentSourcePath(targetRoot);
                        this._post({ type: "recentSourcePathsUpdated", payload: { recentSourcePaths: recent } });
                    }
                    await this._loadFilesAsync(targetRoot, msg.query || "", msg.chips || [], msg.maxDays ?? 1);
                    break;
                }
                const maxDays = msg.maxDays === "*" || msg.maxDays === null || msg.maxDays === undefined
                    ? null
                    : Number(msg.maxDays);
                const groups = buildFileGroups(this._allFiles, msg.query || "", msg.chips || [], maxDays, 400);
                this._post({ type: "fileGroupsUpdated", payload: { groups } });
                break;
            }

            case "resolveBulkPaste": {
                const matched = [];
                let remaining = [];
                let timedOut = false;
                let errorMsg = "";

                const isSqlCandidate = (tok) => {
                    const s = String(tok || "").trim();
                    if (!s || /[\\/*?]/.test(s)) return false;
                    // Bỏ qua nếu kết thúc bằng đuôi file web/tài liệu phổ biến
                    if (/\.(xml|f|ashx|aspx|js|css|xlsx|xls|frx|dll|ent|txt|html|htm|cs|config|png|jpg|jpeg|gif|svg|rdlc|rpt|json|sql|xm)$/i.test(s)) {
                        return false;
                    }
                    return true;
                };

                try {
                    // Pass 1 (O(1), ~5ms): thử khớp trực tiếp bằng đường dẫn tuyệt đối / tương đối trước — không cần quét cả thư mục!
                    const pass1 = resolvePastedFiles(
                        this._currentSourceRoot,
                        msg.rawText || "",
                        this._filesLoaded ? this._allFiles : null
                    );
                    matched.push(...(pass1.matched || []));
                    remaining = pass1.notFound || [];

                    // Pass 2: nếu còn token có dạng SQL object -> đối chiếu SQL objects (App & Sys)
                    if (remaining.length > 0 && remaining.some(isSqlCandidate)) {
                        if (!this._sqlLoaded) {
                            await this._loadDbAndSqlAsync();
                        }
                        const sqlMap = new Map();
                        for (const g of this._sqlGroups || []) {
                            const kind = g.db === "Sys" ? "SQL_SYS" : "SQL_APP";
                            for (const it of g.items || []) {
                                const key = String(it.name || "").toLowerCase();
                                if (!sqlMap.has(key)) sqlMap.set(key, []);
                                sqlMap.get(key).push({ kind, badge: g.kind, label: it.name });
                            }
                        }

                        const stillNotFound = [];
                        const seenSql = new Set();
                        for (const rawLine of remaining) {
                            const tokens = parseBulkPasteTokens(rawLine);
                            for (const tok of tokens) {
                                if (!isSqlCandidate(tok)) {
                                    stillNotFound.push(tok);
                                    continue;
                                }
                                const clean = tok
                                    .replace(/^(store|proc|procedure|function|func|view|trigger|sql\s*\[[^\]]+\]\s*\w*)\s*:\s*/i, "")
                                    .replace(/\s*\((create|alter)\)\s*$/i, "")
                                    .replace(/^\[?dbo\]?\./i, "")
                                    .replace(/^\[|\]$/g, "")
                                    .trim();
                                const hits = sqlMap.get(clean.toLowerCase());
                                if (hits && hits.length > 0) {
                                    for (const h of hits) {
                                        const sk = `${h.kind}|${h.label.toLowerCase()}`;
                                        if (!seenSql.has(sk)) {
                                            seenSql.add(sk);
                                            matched.push(h);
                                        }
                                    }
                                } else {
                                    stillNotFound.push(tok);
                                }
                            }
                        }
                        remaining = stillNotFound;
                    }

                    // Pass 3: chỉ khi vẫn còn token chưa tìm ra và chưa load index -> tìm async không statSync có giới hạn thời gian
                    if (remaining.length > 0 && !this._filesLoaded && this._currentSourceRoot) {
                        const pass3 = await findFilesByTokensAsync(this._currentSourceRoot, remaining, {
                            timeoutMs: 8000,
                            maxDirs: 3000,
                            concurrency: 8
                        });
                        matched.push(...(pass3.matched || []));
                        remaining = pass3.notFound || [];
                        timedOut = !!pass3.timedOut;
                    }
                } catch (e) {
                    errorMsg = e && e.message ? e.message : String(e);
                } finally {
                    this._post({
                        type: "bulkPasteResolved",
                        payload: { matched, notFound: remaining, timedOut, error: errorMsg }
                    });
                }
                break;
            }

            case "loadUpdFiles": {
                const files = Array.isArray(msg.files) ? msg.files : [];
                const loaded = [];
                for (const f of files) {
                    try {
                        const data = loadUpdFile(f.fullPath, this._currentSourceRoot || this._projectInfo.webProgramDir);
                        loaded.push({
                            name: f.name,
                            fullPath: f.fullPath,
                            yc: parseUpdateEntryName(f.name).yc,
                            items: data.items,
                            appSql: data.appSql,
                            sysSql: data.sysSql
                        });
                    } catch (e) {
                        this._post({ type: "toast", payload: { message: `Lỗi đọc ${f.name}: ${e.message}` } });
                    }
                }
                this._post({ type: "updFilesLoaded", payload: { packages: loaded } });
                break;
            }

            case "browseLoadUpd": {
                const defaultUri = this._projectInfo && fs.existsSync(this._projectInfo.updateFilesDir)
                    ? vscode.Uri.file(this._projectInfo.updateFilesDir)
                    : undefined;
                const picked = await vscode.window.showOpenDialog({
                    canSelectMany: true,
                    defaultUri,
                    filters: { "FBO Update (*.upd)": ["upd"], "All Files": ["*"] }
                });
                if (!picked || picked.length === 0) return;
                const loaded = [];
                for (const uri of picked) {
                    const fp = uri.fsPath;
                    const name = path.basename(fp);
                    try {
                        const data = loadUpdFile(fp, this._currentSourceRoot || this._projectInfo.webProgramDir);
                        loaded.push({
                            name,
                            fullPath: fp,
                            yc: parseUpdateEntryName(name).yc,
                            items: data.items,
                            appSql: data.appSql,
                            sysSql: data.sysSql
                        });
                    } catch (e) {
                        this._post({ type: "toast", payload: { message: `Lỗi đọc ${name}: ${e.message}` } });
                    }
                }
                if (loaded.length > 0) {
                    this._post({ type: "updFilesLoaded", payload: { packages: loaded, replaceSelected: false } });
                }
                break;
            }

            case "saveUpd": {
                const { updateUser } = this._getSettings();
                const userName = updateUser || (this._projectInfo && this._projectInfo.currUser) || "";
                let targetPath = String(msg.updFilePath || "").trim();
                if (!targetPath && this._projectInfo && this._projectInfo.updateFilesDir) {
                    const now = new Date();
                    const pad = n => String(n).padStart(2, "0");
                    const ymd = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
                    const memo = String(msg.memo || "").trim().replace(/[<>:"/\\|?*]/g, "_");
                    const parts = ["01.00.00"];
                    if (userName) parts.push(userName);
                    parts.push(ymd);
                    if (memo) parts.push(memo);
                    targetPath = path.join(this._projectInfo.updateFilesDir, `${parts.join("_")}.upd`);
                }
                if (!targetPath) {
                    const uri = await vscode.window.showSaveDialog({
                        filters: { "FBO Update (*.upd)": ["upd"] }
                    });
                    if (!uri) return;
                    targetPath = uri.fsPath;
                }
                const renameFrom = String(msg.renameFrom || "").trim();
                const isRename = !!renameFrom && renameFrom.toLowerCase() !== targetPath.toLowerCase();
                if (isRename && fs.existsSync(targetPath)) {
                    const pick = await vscode.window.showWarningMessage(
                        `Đã có ${path.basename(targetPath)}, ghi đè?`, { modal: true }, "Ghi đè");
                    if (pick !== "Ghi đè") break;
                }
                try {
                    saveUpdFile(targetPath, {
                        items: msg.items || [],
                        appSql: msg.appSql || "",
                        sysSql: msg.sysSql || "",
                        programDir: msg.programDir || this._currentSourceRoot,
                        saveToDir: msg.saveToDir || this._projectInfo.updateDir
                    });
                    // ghi file mới xong mới xóa tên cũ
                    if (isRename && fs.existsSync(renameFrom)) fs.unlinkSync(renameFrom);
                    this._post({ type: "updSaved", payload: { updFilePath: targetPath, renamedFrom: isRename ? renameFrom : "" } });
                    await this.refreshSettingsAndHistory();
                } catch (e) {
                    this._post({ type: "toast", payload: { message: `Lỗi lưu .upd: ${e.message}` } });
                }
                break;
            }

            case "runDataQuery": {
                const conn = msg.role === "Sys" ? this._dbConns.sys : this._dbConns.app;
                try {
                    const res = await runSelectPreview(conn, msg.select, msg.from, msg.where, 50);
                    this._post({ type: "dataQueryResult", payload: { ok: true, role: msg.role, ...res } });
                } catch (e) {
                    this._post({ type: "dataQueryResult", payload: { ok: false, error: e.message } });
                }
                break;
            }

            case "loadTableColumns": {
                const conn = msg.role === "Sys" ? this._dbConns.sys : this._dbConns.app;
                try {
                    const cols = await getTableColumns(conn, msg.tableName);
                    this._post({ type: "tableColumnsLoaded", payload: { ok: true, tableName: msg.tableName, columns: cols } });
                } catch (e) {
                    this._post({ type: "tableColumnsLoaded", payload: { ok: false, error: e.message, columns: [] } });
                }
                break;
            }

            case "exportDeclareSql": {
                try {
                    await this._exportDeclareSql(msg.items || []);
                } catch (e) {
                    vscode.window.showErrorMessage(`Lỗi Export .sql: ${e.message}`);
                }
                break;
            }

            case "createUpdate": {
                const { updateUser } = this._getSettings();
                const userTag = updateUser || (this._projectInfo && this._projectInfo.currUser) || "";
                try {
                    const res = await createUpdatePackage({
                        maDaUpdate: (this._projectInfo && this._projectInfo.maDaUpdate) || "UPDATE",
                        currDept: (this._projectInfo && this._projectInfo.currDept) || "FSD",
                        userTag,
                        memo: msg.memo || "",
                        programDir: msg.programDir || this._currentSourceRoot,
                        saveToDir: msg.saveToDir || (this._projectInfo && this._projectInfo.updateDir) || "",
                        updFilePath: msg.updFilePath || "",
                        saveUpdWithCreate: Boolean(msg.saveUpdWithCreate),
                        items: msg.items || [],
                        appSql: msg.appSql || "",
                        sysSql: msg.sysSql || "",
                        appConn: this._dbConns.app,
                        sysConn: this._dbConns.sys
                    });
                    if (res.outputFolder) {
                        await vscode.env.clipboard.writeText(res.outputFolder);
                    }
                    this._post({ type: "createUpdateDone", payload: { ok: true, ...res } });
                    await this.refreshSettingsAndHistory();
                    const openBtn = "Mở thư mục";
                    const warnNote = res.warnings.length > 0 ? ` (${res.warnings.length} cảnh báo)` : "";
                    vscode.window.showInformationMessage(
                        `Đã tạo Update & copy đường dẫn: ${path.basename(res.outputFolder)} (${res.copiedFiles} Files, ${res.appObjCount + res.sysObjCount} SQL, ${res.appDataCount + res.sysDataCount} Data)${warnNote}`,
                        openBtn,
                        "Zip"
                    ).then(sel => {
                        if (sel === openBtn) openInExplorer(res.outputFolder);
                        else if (sel === "Zip") void this._zipAndReveal(res.outputFolder);
                    });
                } catch (e) {
                    this._post({ type: "createUpdateDone", payload: { ok: false, error: e.message } });
                    vscode.window.showErrorMessage(`Lỗi Create Update: ${e.message}`);
                }
                break;
            }

            case "checkOutputFolder": {
                const { folder } = this._outputFolderOf(msg);
                const exists = !!folder && await fs.promises.access(folder).then(() => true, () => false);
                this._post({ type: "outputFolderState", payload: { memo: msg.memo || "", exists } });
                break;
            }

            case "zipOutputFolder": {
                const { folder, folderName } = this._outputFolderOf(msg);
                if (!folder || !fs.existsSync(folder)) {
                    const message = `Lỗi Zip: chưa có thư mục ${folderName}, bấm Create Update trước.`;
                    this._post({ type: "zipDone", payload: { message } });
                    break;
                }
                await this._zipAndReveal(folder);
                break;
            }

            case "deleteOutputFolder": {
                const { saveToDir, folderName, folder: targetFolder } = this._outputFolderOf(msg);
                if (!targetFolder || !fs.existsSync(targetFolder)) {
                    this._post({ type: "toast", payload: { message: `Thư mục chưa tồn tại: ${folderName || "(trống)"}` } });
                    break;
                }
                // Bảo vệ: chỉ xóa thư mục con nằm bên trong saveToDir
                const normSave = path.resolve(saveToDir).toLowerCase();
                const normTarget = path.resolve(targetFolder).toLowerCase();
                if (!normTarget.startsWith(normSave + path.sep) || normTarget === normSave) {
                    this._post({ type: "toast", payload: { message: "Đường dẫn xóa không hợp lệ." } });
                    break;
                }
                const confirm = await vscode.window.showWarningMessage(
                    `Xóa thư mục update "${folderName}"?\n${targetFolder}`,
                    { modal: true },
                    "Xóa"
                );
                if (confirm !== "Xóa") break;
                try {
                    fs.rmSync(targetFolder, { recursive: true, force: true });
                    this._post({ type: "outputFolderDeleted", payload: { folderName } });
                    await this.refreshSettingsAndHistory();
                } catch (e) {
                    this._post({ type: "toast", payload: { message: `Lỗi xóa thư mục: ${e.message}` } });
                }
                break;
            }

            case "deleteSelectedUpds": {
                const files = Array.isArray(msg.files) ? msg.files.filter(f => f && f.fullPath) : [];
                if (files.length === 0) {
                    this._post({ type: "toast", payload: { message: "Chưa chọn file .upd nào để xóa." } });
                    break;
                }
                const previewList = files.slice(0, 6).map(f => `• ${f.name}`).join("\n")
                    + (files.length > 6 ? `\n... và ${files.length - 6} file khác` : "");
                const confirm = await vscode.window.showWarningMessage(
                    `Xóa ${files.length} file .upd đã chọn?\n\n${previewList}`,
                    { modal: true },
                    "Xóa"
                );
                if (confirm !== "Xóa") break;

                const deletedPaths = [];
                const errors = [];
                for (const f of files) {
                    try {
                        if (fs.existsSync(f.fullPath) && f.fullPath.toLowerCase().endsWith(".upd")) {
                            fs.unlinkSync(f.fullPath);
                            deletedPaths.push(f.fullPath);
                        }
                    } catch (e) {
                        errors.push(`${f.name}: ${e.message}`);
                    }
                }
                this._post({ type: "updsDeleted", payload: { deletedPaths, errors } });
                await this.refreshSettingsAndHistory();
                break;
            }

            case "deleteSelectedOutputFolders": {
                const folders = Array.isArray(msg.folders) ? msg.folders.filter(f => f && f.fullPath) : [];
                if (folders.length === 0) {
                    this._post({ type: "toast", payload: { message: "Chưa chọn thư mục nào để xóa." } });
                    break;
                }
                const baseDir = String((this._projectInfo && this._projectInfo.updateDir) || "").trim();
                const normBase = baseDir ? path.resolve(baseDir).toLowerCase() : "";
                const previewList = folders.slice(0, 6).map(f => `• ${f.name}`).join("\n")
                    + (folders.length > 6 ? `\n... và ${folders.length - 6} thư mục khác` : "");
                const confirm = await vscode.window.showWarningMessage(
                    `Xóa ${folders.length} thư mục update đã chọn?\n\n${previewList}`,
                    { modal: true },
                    "Xóa"
                );
                if (confirm !== "Xóa") break;

                const deletedPaths = [];
                const errors = [];
                for (const f of folders) {
                    try {
                        const normTarget = path.resolve(f.fullPath).toLowerCase();
                        if (!normBase || !normTarget.startsWith(normBase + path.sep) || normTarget === normBase) {
                            errors.push(`${f.name}: Đường dẫn xóa không hợp lệ`);
                            continue;
                        }
                        if (fs.existsSync(f.fullPath)) {
                            fs.rmSync(f.fullPath, { recursive: true, force: true });
                            deletedPaths.push(f.fullPath);
                        }
                    } catch (e) {
                        errors.push(`${f.name}: ${e.message}`);
                    }
                }
                this._post({ type: "outputFoldersDeleted", payload: { deletedPaths, errors } });
                await this.refreshSettingsAndHistory();
                break;
            }

            case "copyText": {
                if (typeof msg.text === "string") {
                    await vscode.env.clipboard.writeText(msg.text);
                }
                break;
            }
        }
    }
}

module.exports = { UpdatePackagePanel };
