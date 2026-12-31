const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const vscode = require("vscode");
const {
    getMailConfig,
    getLatestInboxUid,
    fetchInboxMessages,
    fetchMessageByUid,
    saveAttachmentsToDir,
    extractArchive,
    matchesMailRule
} = require("./MailService");
const { openMailPanel, pushIncomingMessages } = require("./MailPanel");

let watcherState = null;

function isFeatureEnabled() {
    return !!vscode.workspace.getConfiguration("fbo-autocomplete").get("enableUpdatePackage", false);
}

function formatSize(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = v => String(v).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function matchesWatchFilter(msg, cfg) {
    const activeRules = (cfg.watchRules || []).filter(r => r.enabled);
    if (!activeRules.length) return false;
    return activeRules.some(r => matchesMailRule(msg, r));
}

function openInExplorer(targetPath, isDir = false) {
    const resolved = path.resolve(targetPath);
    const args = isDir ? [resolved] : ["/select,", resolved];
    execFile("explorer.exe", args, () => {});
}

async function viewMailContent(msg) {
    const attLines = msg.attachments.length
        ? msg.attachments.map(a => `  - ${a.filename} (${formatSize(a.size)})`).join("\n")
        : "  (Không có file đính kèm)";
    const content = [
        `From: ${msg.fromName}${msg.fromEmail && msg.fromEmail !== msg.fromName ? ` <${msg.fromEmail}>` : ""}`,
        `Date: ${msg.date ? new Date(msg.date).toLocaleString("vi-VN") : ""}`,
        `Subject: ${msg.subject}`,
        `Attachments:\n${attLines}`,
        "------------------------------------------------------------",
        msg.text || "(Nội dung trống)"
    ].join("\n");
    const doc = await vscode.workspace.openTextDocument({ content, language: "plaintext" });
    await vscode.window.showTextDocument(doc, { preview: true });
}

async function downloadMessageAttachments(context, msg, { extract = false, attachmentIndex = -1 } = {}) {
    const cfg = await getMailConfig(context);
    const result = await vscode.window.withProgress(
        {
            location: vscode.ProgressLocation.Notification,
            title: extract ? "Đang tải & giải nén file đính kèm…" : "Đang tải file đính kèm…",
            cancellable: false
        },
        async () => {
            const fullMsg = msg.attachments.some(a => a.content) ? msg : await fetchMessageByUid(context, msg.uid);
            const targets = attachmentIndex >= 0
                ? fullMsg.attachments.filter(a => a.index === attachmentIndex)
                : fullMsg.attachments;
            if (!targets.length) return { empty: true };

            const saved = saveAttachmentsToDir(targets, cfg.downloadDir);
            if (!saved.length) return { saveFailed: true };

            const extractedDirs = [];
            const extractErrors = [];
            if (extract) {
                for (const item of saved) {
                    if (!item.isArchive) continue;
                    try {
                        const { outDir } = await extractArchive(item.filePath);
                        extractedDirs.push(outDir);
                    } catch (err) {
                        extractErrors.push(err instanceof Error ? err.message : String(err));
                    }
                }
            }
            return { saved, extractedDirs, extractErrors };
        }
    );

    if (result.empty) {
        vscode.window.showWarningMessage("Mail này không có file đính kèm nào.");
        return;
    }
    if (result.saveFailed) {
        vscode.window.showWarningMessage("Không lưu được file đính kèm.");
        return;
    }

    const { saved, extractedDirs, extractErrors } = result;
    const names = saved.map(s => s.filename).join(", ");
    if (extractedDirs.length) {
        openInExplorer(extractedDirs[0], true);
        const choice = await vscode.window.showInformationMessage(
            `Đã tải & giải nén: ${names} → ${path.basename(extractedDirs[0])}`,
            "Mở thư mục"
        );
        if (choice === "Mở thư mục") openInExplorer(extractedDirs[0], true);
    } else {
        openInExplorer(saved[0].filePath, false);
        const warn = extractErrors.length ? ` (Lỗi giải nén: ${extractErrors[0]})` : "";
        const choice = await vscode.window.showInformationMessage(
            `Đã tải ${saved.length} file về ${cfg.downloadDir}: ${names}${warn}`,
            "Mở thư mục"
        );
        if (choice === "Mở thư mục") openInExplorer(cfg.downloadDir, true);
    }
}

async function notifyNewMessage(context, msg) {
    const sender = msg.fromName || msg.fromEmail || "Mail mới";
    const attText = msg.attachments.length
        ? ` (${msg.attachments.map(a => `${a.filename} · ${formatSize(a.size)}`).join(", ")})`
        : "";
    const hasArchive = msg.attachments.some(a => a.isArchive);
    const buttons = hasArchive
        ? ["Tải & giải nén", "Tải file", "Xem mail"]
        : msg.attachments.length
            ? ["Tải file", "Xem mail"]
            : ["Xem mail"];

    const picked = await vscode.window.showInformationMessage(
        `📩 ${sender}: ${msg.subject}${attText}`,
        ...buttons
    );
    if (!picked) return;
    try {
        if (picked === "Tải & giải nén") {
            await downloadMessageAttachments(context, msg, { extract: true });
        } else if (picked === "Tải file") {
            await downloadMessageAttachments(context, msg, { extract: false });
        } else if (picked === "Xem mail") {
            openMailPanel(context, {
                focusMsg: msg,
                onConfigSaved: () => { void reloadMailWatcher(context); }
            });
        }
    } catch (err) {
        vscode.window.showErrorMessage(`Lỗi xử lý mail: ${err instanceof Error ? err.message : String(err)}`);
    }
}

function updateStatusBar() {
    if (!watcherState) return;
    const { statusBar, cfg, unreadCount } = watcherState;
    if (!isFeatureEnabled() || !cfg || !cfg.user || !cfg.hasPassword) {
        statusBar.hide();
        return;
    }
    if (unreadCount > 0) {
        statusBar.text = `$(mail) ${unreadCount}`;
        statusBar.backgroundColor = new vscode.ThemeColor("statusBarItem.warningBackground");
        statusBar.tooltip = `Có ${unreadCount} mail mới (${cfg.user}) — Bấm để xem & tải file`;
    } else {
        statusBar.text = "$(mail)";
        statusBar.backgroundColor = undefined;
        statusBar.tooltip = `FBO Mail (${cfg.user})${cfg.watchEnabled ? " · đang theo dõi" : " · tắt thông báo"} — Bấm để xem mail`;
    }
    statusBar.show();
}

async function pollOnce(context, { manual = false } = {}) {
    if (!watcherState || watcherState.polling) return;
    if (!isFeatureEnabled()) {
        updateStatusBar();
        return;
    }
    if (!manual && watcherState.skipUntil && Date.now() < watcherState.skipUntil) return;
    watcherState.polling = true;
    try {
        const cfg = await getMailConfig(context);
        watcherState.cfg = cfg;
        updateStatusBar();
        if (!cfg.user || !cfg.hasPassword || (!cfg.watchEnabled && !manual)) return;

        const uidKey = `fboMail:lastSeenUid:${cfg.user.toLowerCase()}`;
        let lastUid = Number(context.globalState.get(uidKey, 0)) || 0;

        if (!lastUid) {
            const latest = await getLatestInboxUid(context);
            if (latest > 0) await context.globalState.update(uidKey, latest);
            watcherState.failCount = 0;
            watcherState.skipUntil = 0;
            return;
        }

        // Không giữ Buffer file đính kèm trong RAM khi poll nền — chỉ tải khi user bấm Tải/Giải nén
        const { messages, maxUid } = await fetchInboxMessages(context, {
            sinceUid: lastUid,
            limit: 10,
            keepContent: false
        });
        watcherState.failCount = 0;
        watcherState.skipUntil = 0;

        if (maxUid > lastUid) {
            await context.globalState.update(uidKey, maxUid);
        }

        if (!messages.length) return;

        // Nếu Webview FBO Mail đang mở sẵn thì đẩy thẳng mail mới lên đầu danh sách
        pushIncomingMessages(messages);

        const matched = messages.filter(m => matchesWatchFilter(m, cfg));
        if (!matched.length) return;

        watcherState.unreadCount += matched.length;
        updateStatusBar();

        // Thông báo tối đa 3 mail mới gần nhất để tránh tràn popup
        for (const msg of matched.slice(0, 3)) {
            void notifyNewMessage(context, msg);
        }
    } catch {
        // Mất mạng tạm thời: giãn chu kỳ sau 3 lần lỗi liên tiếp để tránh tốn tài nguyên
        if (watcherState) {
            watcherState.failCount = (watcherState.failCount || 0) + 1;
            if (watcherState.failCount >= 3) {
                watcherState.skipUntil = Date.now() + 180000;
            }
        }
    } finally {
        if (watcherState) watcherState.polling = false;
    }
}

async function openMessageActions(context, msg) {
    const items = [];
    const hasArchive = msg.attachments.some(a => a.isArchive);
    if (hasArchive) {
        items.push({
            label: "$(file-zip) Tải & giải nén tất cả",
            description: msg.attachments.map(a => a.filename).join(", "),
            action: "extractAll"
        });
    }
    if (msg.attachments.length) {
        items.push({
            label: "$(cloud-download) Tải tất cả file đính kèm",
            description: `${msg.attachments.length} file`,
            action: "downloadAll"
        });
        if (msg.attachments.length > 1) {
            for (const att of msg.attachments) {
                items.push({
                    label: `$(clippy) Tải riêng: ${att.filename}`,
                    description: formatSize(att.size),
                    action: "downloadOne",
                    attachmentIndex: att.index
                });
            }
        }
    }
    items.push({
        label: "$(eye) Xem nội dung mail",
        description: msg.fromName || msg.fromEmail,
        action: "view"
    });

    const picked = await vscode.window.showQuickPick(items, {
        title: msg.subject,
        placeHolder: "Chọn thao tác cho mail này"
    });
    if (!picked) return;

    try {
        if (picked.action === "extractAll") {
            await downloadMessageAttachments(context, msg, { extract: true });
        } else if (picked.action === "downloadAll") {
            await downloadMessageAttachments(context, msg, { extract: false });
        } else if (picked.action === "downloadOne") {
            await downloadMessageAttachments(context, msg, { extract: false, attachmentIndex: picked.attachmentIndex });
        } else if (picked.action === "view") {
            await viewMailContent(msg);
        }
    } catch (err) {
        vscode.window.showErrorMessage(`Lỗi xử lý mail: ${err instanceof Error ? err.message : String(err)}`);
    }
}

async function openMailInbox(context) {
    if (!isFeatureEnabled()) return;
    const hadUnread = !!(watcherState && watcherState.unreadCount > 0);
    if (watcherState) {
        watcherState.unreadCount = 0;
        updateStatusBar();
    }
    openMailPanel(context, {
        refresh: true,
        selectLatest: hadUnread,
        onConfigSaved: () => { void reloadMailWatcher(context); }
    });
}

async function restartTimer(context) {
    if (!watcherState) return;
    if (watcherState.timer) {
        clearInterval(watcherState.timer);
        watcherState.timer = null;
    }
    const cfg = await getMailConfig(context);
    watcherState.cfg = cfg;
    updateStatusBar();
    if (!isFeatureEnabled() || !cfg.user || !cfg.hasPassword || !cfg.watchEnabled) return;
    const ms = Math.max(15, Number(cfg.watchIntervalSec) || 45) * 1000;
    watcherState.timer = setInterval(() => {
        void pollOnce(context);
    }, ms);
}

/** Gọi lại sau khi người dùng lưu cấu hình mail để áp dụng ngay không cần reload VS Code. */
async function reloadMailWatcher(context) {
    if (!watcherState) return;
    watcherState.failCount = 0;
    watcherState.skipUntil = 0;
    await restartTimer(context);
    void pollOnce(context);
}

function registerMailWatcher(context) {
    const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 90);
    statusBar.command = "fbo-autocomplete.openMailInbox";
    watcherState = {
        statusBar,
        timer: null,
        cfg: null,
        unreadCount: 0,
        polling: false,
        failCount: 0,
        skipUntil: 0
    };

    context.subscriptions.push(
        statusBar,
        vscode.commands.registerCommand("fbo-autocomplete.openMailInbox", () => openMailInbox(context)),
        vscode.workspace.onDidChangeConfiguration(e => {
            if (e.affectsConfiguration("fbo-autocomplete.enableUpdatePackage")) {
                void reloadMailWatcher(context);
            }
        }),
        {
            dispose: () => {
                if (watcherState?.timer) clearInterval(watcherState.timer);
                watcherState = null;
            }
        }
    );

    // Trì hoãn 5 giây sau khi mở VS Code để không ảnh hưởng tốc độ khởi động
    const startupTimer = setTimeout(async () => {
        await restartTimer(context);
        void pollOnce(context);
    }, 5000);
    context.subscriptions.push({ dispose: () => clearTimeout(startupTimer) });
}

module.exports = { registerMailWatcher, reloadMailWatcher, openMailInbox };
