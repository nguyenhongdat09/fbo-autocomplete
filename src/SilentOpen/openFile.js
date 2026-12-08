// Mở file thành tab nền: vào Open Editors nhưng không đổi focus, không kéo cửa sổ VS Code lên.
const vscode = require('vscode');

async function openFileSilently(file_path, line_no) {
    const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(file_path));
    const options = { preview: false, preserveFocus: true };
    if (line_no > 0) {
        const pos = new vscode.Position(line_no - 1, 0);
        options.selection = new vscode.Range(pos, pos);
    }
    await vscode.window.showTextDocument(doc, options);
}

module.exports = { openFileSilently };
