const vscode = require("vscode");
const { toUnc } = require("../Utils/toUnc");

/** Màn webview đang mở, hiện thành 1 dòng trong group dự án của cây FBO Project. */
const _panels = new Map();
const _changed = new vscode.EventEmitter();

// group có thể được mở từ ổ map còn panel dùng UNC
const normalize = p => toUnc(p).replace(/\//g, "\\").replace(/\\+$/, "").toLowerCase();

function addGroupPanel(root, label, panel, icon = "list-tree") {
    const id = `${panel.viewType}:${normalize(root)}`;
    _panels.set(id, { root: normalize(root), label, panel, icon });
    _changed.fire();
    panel.onDidDispose(() => {
        _panels.delete(id);
        _changed.fire();
    });
}

function groupPanelItems(groupRoot) {
    const root = normalize(groupRoot);
    return [..._panels].filter(([, p]) => p.root === root).map(([id, p]) => {
        const item = new vscode.TreeItem(p.label, vscode.TreeItemCollapsibleState.None);
        item.id = id;
        item.fboPanelId = id;
        item.contextValue = "fboPanel";
        item.iconPath = new vscode.ThemeIcon(p.icon);
        item.command = { command: "fbo-autocomplete.revealGroupPanel", title: "Mở", arguments: [id] };
        return item;
    });
}

function registerGroupPanels(context) {
    context.subscriptions.push(
        vscode.commands.registerCommand("fbo-autocomplete.revealGroupPanel", id => _panels.get(id)?.panel.reveal()),
        vscode.commands.registerCommand("fbo-autocomplete.closeGroupPanel", item => _panels.get(item?.fboPanelId)?.panel.dispose())
    );
}

module.exports = { addGroupPanel, groupPanelItems, registerGroupPanels, onDidChangeGroupPanels: _changed.event };
