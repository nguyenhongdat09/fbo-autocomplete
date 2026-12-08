const vscode = require('vscode');
const { GridConfigHoverProvider, OPEN_COMMAND } = require('./GridConfigHoverProvider');

async function openSource(file_path, line) {
    try {
        const document = await vscode.workspace.openTextDocument(file_path);
        const editor = await vscode.window.showTextDocument(document);
        const position = new vscode.Position(Math.max(0, Math.min(document.lineCount - 1, line - 1)), 0);
        editor.selection = new vscode.Selection(position, position);
        editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenter);
    } catch (err) {
        vscode.window.showErrorMessage(`Không thể mở file cấu hình lưới: ${err.message}`);
    }
}

function registerGridConfigHover(context) {
    context.subscriptions.push(
        vscode.languages.registerHoverProvider({ language: 'xml', scheme: 'file' }, new GridConfigHoverProvider()),
        vscode.commands.registerCommand(OPEN_COMMAND, openSource)
    );
}

module.exports = {
    registerGridConfigHover
};
