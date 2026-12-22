const vscode = require("vscode");
const fs = require("fs");
const path = require("path");
const { listVersions, guessVersion, searchSource } = require("./sourceFinder");
const { resolveProjectFromConfigDb } = require("../UpdatePackage/ConfigDbService");

const VIEW_ID = "fbo_source_search";
const SCHEME = "fbo-source";
const URI_LIST = "text/uri-list";

const state = { version: "", pattern: "", files: [] };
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

async function runSearch() {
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
            : `Không có file nào khớp ${state.pattern}`;
    } catch (err) {
        treeView.message = "Không đọc được kho source: " + (err instanceof Error ? err.message : String(err));
    }
    changed.fire();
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
        state.version = guessVersion(versions, info.tenDa, from.root);
    }
    if (!state.version) state.version = await pickVersion(versions);
    if (!state.version) return;

    const value = from && from.controller ? from.controller + "*" : state.pattern;
    const pattern = await vscode.window.showInputBox({
        title: `Tìm source ${state.version}`,
        prompt: "Tên file, vd SVTran hoặc SVOrder*",
        value
    });
    if (!pattern || !pattern.trim()) return;
    state.pattern = pattern.trim();
    await runSearch();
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
