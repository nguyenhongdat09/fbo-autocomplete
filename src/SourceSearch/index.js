const vscode = require("vscode");
const fs = require("fs");
const path = require("path");
const { listVersions, guessVersion, searchSource, searchOlder } = require("./sourceFinder");
const { pasteWithReport } = require("../TreeFile/PasteReport");
const { resolveProjectFromConfigDb } = require("../UpdatePackage/ConfigDbService");

const VIEW_ID = "fbo_source_search";
const SCHEME = "fbo-source";
const URI_LIST = "text/uri-list";

// base: phiên bản của dự án; version: phiên bản đang hiển thị (có thể đã lùi về bản cũ)
const state = { base: "", version: "", versions: [], pattern: "", files: [] };
let treeView;
const changed = new vscode.EventEmitter();

const getRoot = () => String(vscode.workspace.getConfiguration("fbo-autocomplete")
    .get("sourceCollectionPath", "\\\\172.168.5.14\\SourceCollection\\FBO-FBI")).trim();

const provider = {
    onDidChangeTreeData: changed.event,
    getChildren: element => (element ? [] : state.files),
    getTreeItem(full) {
        const item = new vscode.TreeItem(vscode.Uri.file(full), vscode.TreeItemCollapsibleState.None);
        const folder = path.relative(path.join(getRoot(), state.version, "App_Data"), path.dirname(full));
        item.description = folder.replace(/^Controllers[\\/]/i, "");
        item.tooltip = full;
        // mở bản chỉ đọc để không lỡ sửa vào kho nguồn chung
        item.command = { command: "fbo-autocomplete.previewSource", title: "Xem", arguments: [full] };
        return item;
    }
};

// cùng mime với cây FBO Project nên thả được vào group
const dragController = {
    dragMimeTypes: [URI_LIST],
    dropMimeTypes: [],
    handleDrag(source, dataTransfer) {
        const list = source.map(full => vscode.Uri.file(full).toString()).join("\r\n");
        dataTransfer.set(URI_LIST, new vscode.DataTransferItem(list));
    }
};

async function pickVersion(versions) {
    const picked = await vscode.window.showQuickPick(versions, { placeHolder: "Chọn phiên bản source" });
    return picked || "";
}

/** Bản hiện tại không có file thì tìm ở các bản trước, hỏi xác nhận trước khi dùng. */
async function searchFallback() {
    treeView.message = `${state.base} chưa có, đang tìm ở các phiên bản trước…`;
    const older = await searchOlder(getRoot(), state.versions, state.base, state.pattern);
    if (!older) return `Không có file nào khớp ${state.pattern} (đã lùi tối đa 5 phiên bản)`;

    const accept = `Dùng ${older.version}`;
    const picked = await vscode.window.showWarningMessage(
        `Chưa có source ${state.pattern} cho phiên bản hiện tại ${state.base}, chỉ có ở ${older.version}.`,
        { modal: true, detail: `Tìm thấy ${older.files.length} file. Xác nhận để chạy tiếp với ${older.version}.` },
        accept);
    if (picked !== accept) return `${state.base} chưa có ${state.pattern} · đã hủy dùng ${older.version}`;

    state.version = older.version;
    state.files = older.files;
    treeView.title = `Tìm Source · ${state.version}`;
    return `${state.base} chưa có, đang dùng ${state.version} · ${state.pattern} · ${state.files.length} file`;
}

async function runSearch() {
    state.version = state.base;
    treeView.title = `Tìm Source · ${state.version}`;
    treeView.message = "Đang tìm…";
    state.files = [];
    changed.fire();
    await vscode.commands.executeCommand("setContext", "fbo-autocomplete.hasSourceSearch", true);
    await vscode.commands.executeCommand(`${VIEW_ID}.focus`);
    try {
        state.files = await searchSource(path.join(getRoot(), state.version), state.pattern);
        treeView.message = state.files.length
            ? `${state.pattern} · ${state.files.length} file · kéo vào group để chép`
            : await searchFallback();
    } catch (err) {
        treeView.message = "Không đọc được kho source: " + (err instanceof Error ? err.message : String(err));
    }
    changed.fire();
}

/** Hỏi có chép thẳng kết quả vào dự án không; trả undefined nếu bấm Escape. */
async function askQuickCopy(root) {
    const picked = await vscode.window.showQuickPick([
        { label: "Chép nhanh", detail: "Thay file .f bằng .xml và thêm file chưa có; file .xml đã có giữ nguyên", quick: true },
        { label: "Không", detail: "Chỉ hiện danh sách tìm được", quick: false }
    ], { title: `Chép nhanh vào ${root}?`, ignoreFocusOut: true });
    return picked?.quick;
}

/** Chép kết quả tìm được vào đúng vị trí tương ứng trong dự án. */
async function quickCopy(root) {
    const versionDir = path.join(getRoot(), state.version);
    const files = state.files.map(src => ({ src, dest: path.join(root, path.relative(versionDir, src)) }));
    await pasteWithReport(root, files, { quick: true });
}

/**
 * @param {{controller?: string, project?: string, root?: string}} [from] dự án và controller đang mở ở màn menu
 */
async function searchCommand(from) {
    let versions;
    try {
        versions = await listVersions(getRoot());
    } catch {
        vscode.window.showErrorMessage(`Không mở được kho source: ${getRoot()}`);
        return;
    }
    if (from && from.root) {
        const dbPath = String(vscode.workspace.getConfiguration("fbo-autocomplete")
            .get("updateConfigDbPath", "E:\\FSDStudio\\config.db")).trim();
        const info = await resolveProjectFromConfigDb(dbPath, from.project, from.root);
        state.base = guessVersion(versions, info.tenDa, from.root);
    }
    state.versions = versions;
    if (!state.base) state.base = await pickVersion(versions);
    if (!state.base) return;

    const value = from && from.controller ? from.controller + "*" : state.pattern;
    const pattern = await vscode.window.showInputBox({
        title: `Tìm source ${state.base}`,
        prompt: "Tên file, vd SVTran hoặc SVOrder*",
        value
    });
    if (!pattern || !pattern.trim()) return;
    state.pattern = pattern.trim();

    // chỉ chép được khi biết dự án đích (tìm từ màn Menu)
    const root = from?.root || "";
    const quick = root ? await askQuickCopy(root) : false;
    if (quick === undefined) return;
    await runSearch();
    if (quick && state.files.length) await quickCopy(root);
}

function registerSourceSearch(context) {
    treeView = vscode.window.createTreeView(VIEW_ID, {
        treeDataProvider: provider,
        dragAndDropController: dragController,
        canSelectMany: true
    });
    const command = (name, fn) => vscode.commands.registerCommand("fbo-autocomplete." + name, fn);
    context.subscriptions.push(
        treeView,
        vscode.workspace.registerTextDocumentContentProvider(SCHEME, {
            provideTextDocumentContent: uri => fs.promises.readFile(uri.query, "utf8")
        }),
        command("searchSource", searchCommand),
        command("openSourceFolder", () =>
            vscode.env.openExternal(vscode.Uri.file(path.join(getRoot(), state.version)))),
        command("closeSourceSearch", () =>
            vscode.commands.executeCommand("setContext", "fbo-autocomplete.hasSourceSearch", false)),
        command("previewSource", full => vscode.window.showTextDocument(
            vscode.Uri.from({ scheme: SCHEME, path: full.replace(/\\/g, "/").replace(/^\/*/, "/"), query: full }),
            { preview: true }))
    );
}

module.exports = { registerSourceSearch };
