const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const vscode = require("vscode");
const {
    getMailConfig,
    saveMailConfig,
    testConnection,
    sendMail,
    fetchInboxMessages,
    fetchMessageByUid,
    saveAttachmentsToDir,
    extractArchive
} = require("./MailService");
const { getMailPanelHtml } = require("./mailWebviewHtml");
const { readSettings, saveSetting } = require("../Utils/userSettings");

let currentPanel = null;

function openInExplorer(targetPath, isDir = false) {
    const resolved = path.resolve(targetPath);
    const args = isDir ? [resolved] : ["/select,", resolved];
    execFile("explorer.exe", args, () => {});
}

async function handleDownload(context, uid, attachmentIndex, extract) {
    const cfg = await getMailConfig(context);
    const fullMsg = await fetchMessageByUid(context, uid);
    const targets = attachmentIndex >= 0
        ? fullMsg.attachments.filter(a => a.index === attachmentIndex)
        : fullMsg.attachments;
    if (!targets.length) throw new Error("Mail này không có file đính kèm.");

    const saved = saveAttachmentsToDir(targets, cfg.downloadDir);
    if (!saved.length) throw new Error("Không lưu được file đính kèm.");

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

    const names = saved.map(s => s.filename).join(", ");
    if (extractedDirs.length) {
        openInExplorer(extractedDirs[0], true);
        return `Đã tải & giải nén: ${names} → ${path.basename(extractedDirs[0])}`;
    }
    openInExplorer(saved[0].filePath, false);
    const warn = extractErrors.length ? ` (Lỗi giải nén: ${extractErrors[0]})` : "";
    return `Đã tải ${saved.length} file: ${names}${warn}`;
}

function stripAttachmentBuffers(msg) {
    if (!msg) return msg;
    const { attachments = [], ...rest } = msg;
    return { ...rest, attachments: attachments.map(({ content, ...a }) => a) };
}

/** Đẩy ngay các mail mới nhận từ watcher vào Webview nếu đang mở sẵn. */
function pushIncomingMessages(messages) {
    if (!currentPanel || !Array.isArray(messages) || !messages.length) return;
    currentPanel.webview.postMessage({
        type: "incoming",
        messages: messages.map(stripAttachmentBuffers)
    });
}

/**
 * Mở (hoặc focus) Webview FBO Mail.
 * @param {vscode.ExtensionContext} context
 * @param {{ focusMsg?: any, refresh?: boolean, selectLatest?: boolean, onConfigSaved?: () => void }} [opts]
 */
function openMailPanel(context, opts = {}) {
    if (currentPanel) {
        currentPanel.reveal(vscode.ViewColumn.Active);
        if (opts.focusMsg) {
            currentPanel.webview.postMessage({
                type: "focusMail",
                message: stripAttachmentBuffers(opts.focusMsg)
            });
        } else if (opts.refresh) {
            currentPanel.webview.postMessage({
                type: "refresh",
                selectLatest: !!opts.selectLatest
            });
        }
        return currentPanel;
    }

    const panel = vscode.window.createWebviewPanel("fboMailInbox", "FBO Mail", vscode.ViewColumn.Active, {
        enableScripts: true,
        retainContextWhenHidden: true
    });
    currentPanel = panel;
    panel.onDidDispose(() => { currentPanel = null; });

    const post = msg => panel.webview.postMessage(msg);
    let pendingFocusUid = opts.focusMsg?.uid || 0;

    panel.webview.onDidReceiveMessage(async msg => {
        try {
            switch (msg.type) {
                case "ready": {
                    const config = await getMailConfig(context);
                    post({ type: "init", config, focusUid: pendingFocusUid });
                    pendingFocusUid = 0;
                    break;
                }
                case "saveTheme":
                    saveSetting("theme", msg.theme === "light" ? "light" : "dark");
                    break;
                case "load": {
                    const limit = Math.min(100, Math.max(10, Number(msg.limit) || 25));
                    const res = await fetchInboxMessages(context, { sinceUid: 0, limit, keepContent: false });
                    if (res.maxUid > 0) {
                        const cfg = await getMailConfig(context);
                        if (cfg.user) {
                            const uidKey = `fboMail:lastSeenUid:${cfg.user.toLowerCase()}`;
                            const curUid = Number(context.globalState.get(uidKey, 0)) || 0;
                            if (res.maxUid > curUid) await context.globalState.update(uidKey, res.maxUid);
                        }
                    }
                    post({ type: "messages", messages: res.messages, focusUid: msg.focusUid || 0, selectLatest: !!msg.selectLatest });
                    break;
                }
                case "download": {
                    const message = await handleDownload(context, msg.uid, msg.attachmentIndex, !!msg.extract);
                    post({ type: "downloadDone", ok: true, message });
                    break;
                }
                case "openDownloadDir": {
                    const cfg = await getMailConfig(context);
                    fs.mkdirSync(cfg.downloadDir, { recursive: true });
                    openInExplorer(cfg.downloadDir, true);
                    break;
                }
                case "pickDir": {
                    const picked = await vscode.window.showOpenDialog({
                        canSelectFiles: false,
                        canSelectFolders: true,
                        canSelectMany: false,
                        openLabel: "Chọn thư mục lưu file mail"
                    });
                    if (picked && picked[0]) post({ type: "dirPicked", dir: picked[0].fsPath });
                    break;
                }
                case "saveConfig": {
                    const config = await saveMailConfig(context, msg.config || {});
                    if (typeof opts.onConfigSaved === "function") opts.onConfigSaved();
                    post({ type: "configSaved", ok: true, config });
                    break;
                }
                case "testConfig": {
                    const res = await testConnection(context, msg.config || {});
                    post({ type: "testResult", ok: true, sentFolder: res.sentFolder || "" });
                    break;
                }
                case "sendMail": {
                    const res = await sendMail(context, msg.mail || {});
                    post({ type: "sendResult", ok: true, ...res });
                    break;
                }
            }
        } catch (err) {
            const error = err instanceof Error ? err.message : String(err);
            if (msg.type === "load") post({ type: "messages", error });
            else if (msg.type === "download") post({ type: "downloadDone", ok: false, error });
            else if (msg.type === "saveConfig") post({ type: "configSaved", ok: false, error });
            else if (msg.type === "testConfig") post({ type: "testResult", ok: false, error });
            else if (msg.type === "sendMail") post({ type: "sendResult", ok: false, error });
        }
    });

    panel.webview.html = getMailPanelHtml(readSettings());
    return panel;
}

module.exports = { openMailPanel, pushIncomingMessages };
