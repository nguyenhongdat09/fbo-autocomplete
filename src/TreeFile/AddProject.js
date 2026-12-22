const vscode = require("vscode");
const fs = require("fs");
const path = require("path");
const { loadConfigDb, normalizePathForMatch } = require("../UpdatePackage/ConfigDbService");
const { toUnc } = require("../Utils/toUnc");

/**
 * Danh sách dự án có đường dẫn web trong config.db; các bản ghi trỏ cùng thư mục gộp thành một dòng.
 * Xếp theo lần truy cập gần nhất: dự án vừa chọn ở đây, rồi tới stt của FSD Studio (nhỏ hơn là mới hơn).
 * @param {any[]} projects
 * @param {string[]} [recent] khóa thư mục đã chọn, mới nhất đứng đầu
 */
function buildProjectItems(projects, recent = []) {
    const byDir = new Map();
    for (const p of projects) {
        const dir = String(p.webProgramDir || "").trim().replace(/\//g, "\\").replace(/\\+$/, "");
        if (!dir || Number(p.status) === 0) continue;

        const key = normalizePathForMatch(dir);
        const code = String(p.maDa || "").trim();
        const item = byDir.get(key);
        if (item) {
            item.codes.push(code);
            item.stt = Math.min(item.stt, Number(p.stt) || 0);
            continue;
        }
        byDir.set(key, { codes: [code], name: String(p.tenDa || "").trim(), dir, stt: Number(p.stt) || 0 });
    }

    const rank = key => {
        const i = recent.indexOf(key);
        return i < 0 ? recent.length : i;
    };
    return [...byDir]
        .sort(([ka, a], [kb, b]) => rank(ka) - rank(kb) || a.stt - b.stt || a.codes[0].localeCompare(b.codes[0]))
        .map(([key, { codes, name, dir }]) => ({
            key,
            label: codes[0],
            description: name,
            detail: codes.length > 1 ? `${dir}   (${codes.slice(1).join(", ")})` : dir,
            dir
        }));
}

/**
 * Luôn mở theo UNC, kể cả khi config.db ghi đường dẫn ổ map.
 * @param {string} dir
 */
async function findWebConfig(dir) {
    const file = path.join(toUnc(dir), "Web.config");
    try {
        await fs.promises.access(file);
        return file;
    } catch {
        return "";
    }
}

/**
 * File mở ra khi thêm dự án: Dir\AITran.f, không có thì .xml, không có cả hai thì Web.config.
 * @param {string} webConfig
 */
async function findStartFile(webConfig) {
    const dir = path.join(path.dirname(webConfig), "App_Data", "Controllers", "Dir");
    for (const name of ["AITran.f", "AITran.xml"]) {
        const file = path.join(dir, name);
        try {
            await fs.promises.access(file);
            return file;
        } catch {
            // thử tên tiếp theo
        }
    }
    return webConfig;
}

const RECENT_KEY = "fbo.recentProjects";

/** @param {string[]} recent */
async function loadProjectItems(recent) {
    const cfg = vscode.workspace.getConfiguration("fbo-autocomplete");
    const dbPath = String(cfg.get("updateConfigDbPath", "E:\\FSDStudio\\config.db") || "").trim();
    const { projects, warning } = await loadConfigDb(dbPath);
    if (warning) throw new Error(warning);
    return buildProjectItems(projects, recent);
}

/** @param {vscode.ExtensionContext} context */
async function addProjectToTree(context) {
    const recent = /** @type {string[]} */ (context.globalState.get(RECENT_KEY, []));
    try {
        const picked = await vscode.window.showQuickPick(loadProjectItems(recent), {
            title: "Thêm dự án vào FBO Project",
            placeHolder: "Gõ mã dự án, tên khách hàng hoặc đường dẫn...",
            matchOnDescription: true,
            matchOnDetail: true
        });
        if (!picked) return;

        const webConfig = await findWebConfig(picked.dir);
        if (!webConfig) {
            vscode.window.showErrorMessage(`Không tìm thấy Web.config trong ${picked.dir}`);
            return;
        }
        await context.globalState.update(RECENT_KEY, [picked.key, ...recent.filter(k => k !== picked.key)].slice(0, 20));
        const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(await findStartFile(webConfig)));
        await vscode.window.showTextDocument(doc, { preview: false });

        // Có bật Update Package thì mở luôn màn Menu của dự án vừa chọn
        if (vscode.workspace.getConfiguration("fbo-autocomplete").get("enableUpdatePackage")) {
            const root = path.dirname(webConfig);
            require("../HandleMenu").openPanel(context, `${picked.label} - ${path.basename(root)}`, root);
        }
    } catch (err) {
        vscode.window.showErrorMessage(`Không thêm được dự án: ${err instanceof Error ? err.message : err}`);
    }
}

/** @param {vscode.ExtensionContext} context */
function registerAddProject(context) {
    context.subscriptions.push(
        vscode.commands.registerCommand("fbo-autocomplete.addProjectToTree", () => addProjectToTree(context))
    );
}

module.exports = { registerAddProject, buildProjectItems };
