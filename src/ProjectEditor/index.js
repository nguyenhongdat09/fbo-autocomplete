const vscode = require("vscode");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { listProjects, getProject, saveProject } = require("./projectStore");
const { getProjectEditorHtml } = require("./webviewHtml");
const { normalizePathForMatch } = require("../UpdatePackage/ConfigDbService");
const { loadProjectDbConnections } = require("../UpdatePackage/UpdateSqlService");
const OpenLinkByChrome = require("../TreeFile/BrowserHandle/OpenLinkByChrome");
const { toUnc } = require("../Utils/toUnc");

let current = null; // { panel, wanted }

const dbPath = () => String(vscode.workspace.getConfiguration("fbo-autocomplete")
    .get("updateConfigDbPath", "E:\\FSDStudio\\config.db") || "").trim();

/** Dòng ứng với group trên cây: khớp đường dẫn web trước, rồi tới mã dự án. */
function findRow(rows, wanted) {
    if (!wanted) return 0;
    const root = normalizePathForMatch(wanted.root);
    const hit = rows.find(r => root && normalizePathForMatch(r[3]) === root)
        || rows.find(r => r[1].trim().toLowerCase() === wanted.code.toLowerCase());
    return hit ? hit[0] : 0;
}

/** Mật khẩu thật nằm trong Web.config của dự án (config.db chỉ giữ bản mã hóa). */
async function readPassword(dir, username) {
    if (!dir) throw new Error("Dự án chưa có đường dẫn web.");
    const conns = await loadProjectDbConnections(toUnc(dir));
    if (!conns.sys) throw new Error(conns.error || "Không đọc được Web.config.");
    if (String(conns.sys.user).toLowerCase() !== String(username).toLowerCase()) {
        throw new Error(`Web.config dùng tài khoản khác (${conns.sys.user}).`);
    }
    return conns.sys.password;
}

async function handleMessage(state, msg) {
    const post = data => state.panel.webview.postMessage(data);
    try {
        const db = dbPath();
        if (!fs.existsSync(db)) throw new Error(`Không tìm thấy config.db tại: ${db}`);
        switch (msg.type) {
            case "ready":
            case "reload": {
                const rows = await listProjects(db);
                const asked = findRow(rows, state.wanted);
                const select = asked || msg.id || (rows[0] ? rows[0][0] : 0);
                state.wanted = null;
                state.ready = true;
                post({ type: "list", rows, select, asked: Boolean(asked) });
                break;
            }
            case "get":
                post({ type: "record", id: msg.id, record: await getProject(db, msg.id) });
                break;
            case "save": {
                const id = await saveProject(db, msg.id, msg.original, msg.changes);
                post({ type: "saved", id, rows: await listProjects(db), record: await getProject(db, id) });
                break;
            }
            case "password":
                post({ type: "password", id: msg.id, value: await readPassword(msg.dir, msg.username) });
                break;
            case "copy":
                await vscode.env.clipboard.writeText(String(msg.text || ""));
                break;
            case "openFolder": {
                const dir = toUnc(String(msg.text || "").trim());
                await fs.promises.access(dir);
                await vscode.env.openExternal(vscode.Uri.file(path.normalize(dir)));
                break;
            }
            case "openWeb": {
                const url = String(msg.text || "").trim();
                if (!/^https?:\/\//i.test(url)) throw new Error("Địa chỉ web phải bắt đầu bằng http.");
                try {
                    await OpenLinkByChrome.openUrlInChrome(url);
                } catch {
                    await vscode.env.openExternal(vscode.Uri.parse(url));
                }
                break;
            }
        }
    } catch (err) {
        post({ type: "error", message: err instanceof Error ? err.message : String(err) });
    }
}

/** @param {{ code: string, root: string } | null} wanted dự án cần chọn sẵn */
function openProjectEditor(context, wanted) {
    if (current) {
        current.panel.reveal(vscode.ViewColumn.Active);
        if (wanted && current.ready) current.panel.webview.postMessage({ type: "find", ...wanted });
        else if (wanted) current.wanted = wanted;
        return;
    }
    const panel = vscode.window.createWebviewPanel("fboProjectEditor", "Dự án", vscode.ViewColumn.Active, {
        enableScripts: true,
        localResourceRoots: []
    });
    const state = { panel, wanted, ready: false };
    current = state;
    panel.onDidDispose(() => { current = null; });
    // tab bị ẩn thì webview được giải phóng, mở lại sẽ gửi "ready" lần nữa
    panel.onDidChangeViewState(() => { if (!panel.visible) state.ready = false; });
    panel.webview.onDidReceiveMessage(msg => handleMessage(state, msg));
    panel.webview.html = getProjectEditorHtml(crypto.randomBytes(16).toString("hex"));
}

/** @param {vscode.ExtensionContext} context */
function registerProjectEditor(context) {
    context.subscriptions.push(
        vscode.commands.registerCommand("fbo-autocomplete.openProjectEditor", group => {
            const label = typeof group?.label === "string" ? group.label : String(group?.label?.label || "");
            const root = group?.resourceUri?.fsPath || "";
            const code = label.split(/\s*-\s*/)[0].trim();
            openProjectEditor(context, root && code.toUpperCase() !== "OTHER" ? { code, root } : null);
        })
    );
}

module.exports = { registerProjectEditor };
