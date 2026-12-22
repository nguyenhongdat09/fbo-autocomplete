const vscode = require("vscode");
const { UpdatePackagePanel } = require("./UpdatePackagePanel");
const { loadDeclarationIndex } = require("./DeclarationIndex");
const { toUnc } = require("../Utils/toUnc");

/**
 * Lấy tên group và đường dẫn gốc của dự án từ node group trên cây FBO Project.
 * @param {any} groupElement
 */
function extractGroupInfo(groupElement) {
    if (!groupElement) return { label: "", rootPath: "" };
    const label = typeof groupElement.label === "string"
        ? groupElement.label
        : (groupElement.label && groupElement.label.label ? groupElement.label.label : "");
    const rootPath = (groupElement.resourceUri && groupElement.resourceUri.fsPath) || "";
    return { label: String(label || "").trim(), rootPath: toUnc(String(rootPath || "").trim()) };
}

/**
 * Nhúng nhẹ tính năng Update Package vào extension chính.
 * @param {vscode.ExtensionContext} context
 */
function registerUpdatePackage(context) {
    const disposable = vscode.commands.registerCommand("fbo-autocomplete.openUpdatePackage", async (groupElement) => {
        const enabled = vscode.workspace.getConfiguration("fbo-autocomplete").get("enableUpdatePackage", false);
        if (!enabled) {
            vscode.window.showInformationMessage("Tính năng Update Package đang tắt. Vào Settings bật 'fbo-autocomplete.enableUpdatePackage' để sử dụng.");
            return;
        }
        const { label, rootPath } = extractGroupInfo(groupElement);
        if (!label && !rootPath) {
            vscode.window.showWarningMessage("Vui lòng bấm nút Update trên một group dự án trong FBO Project.");
            return;
        }
        if (label.toUpperCase() === "OTHER") {
            vscode.window.showWarningMessage("Nhóm OTHER không thuộc dự án FBO.");
            return;
        }
        if (rootPath) void loadDeclarationIndex(rootPath); // lập chỉ mục khai báo ở nền
        try {
            await UpdatePackagePanel.createOrShow(context, label, rootPath);
        } catch (err) {
            vscode.window.showErrorMessage(`Không mở được Update Package: ${err.message}`);
        }
    });
    const findMenuCmd = vscode.commands.registerCommand("fbo-autocomplete.findMenuInUpdate", async (clickedItem, selectedItems) => {
        const enabled = vscode.workspace.getConfiguration("fbo-autocomplete").get("enableUpdatePackage", false);
        if (!enabled) {
            vscode.window.showInformationMessage("Tính năng Update Package đang tắt. Vào Settings bật 'fbo-autocomplete.enableUpdatePackage' để sử dụng.");
            return;
        }
        const rawList = Array.isArray(selectedItems) && selectedItems.length > 0 ? selectedItems : (clickedItem ? [clickedItem] : []);
        const filePaths = rawList
            .map(it => (it && it.resourceUri && it.resourceUri.fsPath) || (it && it.fsPath) || "")
            .filter(Boolean);
        if (filePaths.length === 0) {
            vscode.window.showWarningMessage("Không tìm thấy đường dẫn file được chọn.");
            return;
        }
        const panel = UpdatePackagePanel.findOpenPanelForFiles(filePaths);
        if (!panel) {
            vscode.window.showInformationMessage("Vui lòng mở màn hình Update Package của dự án trước rồi thử lại.");
            return;
        }
        panel._panel.reveal(vscode.ViewColumn.Active);
        await panel._resolveAndPostMenusForFile(filePaths);
    });
    const cfgWatcher = vscode.workspace.onDidChangeConfiguration(e => {
        if (e.affectsConfiguration("fbo-autocomplete.updateUser") || e.affectsConfiguration("fbo-autocomplete.updateConfigDbPath")) {
            UpdatePackagePanel.refreshAllOpenPanels();
        }
    });
    context.subscriptions.push(disposable, findMenuCmd, cfgWatcher);
}

module.exports = { registerUpdatePackage };
