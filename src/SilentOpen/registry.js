// Ghi cổng + token của cửa sổ VS Code này vào thư mục đăng ký để hook open-in-editor.js của Claude Code tìm thấy.
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const os = require('os');

const REGISTRY_DIR = path.join(os.homedir(), '.claude', 'hooks', 'silent-open-registry');
const REGISTRY_FILE = path.join(REGISTRY_DIR, process.pid + '.json');

function writeRegistry(port, token) {
    const folders = (vscode.workspace.workspaceFolders || []).map((f) => f.uri.fsPath);
    fs.mkdirSync(REGISTRY_DIR, { recursive: true });
    fs.writeFileSync(REGISTRY_FILE, JSON.stringify({ pid: process.pid, port, token, folders }));
}

function removeRegistry() {
    try {
        fs.unlinkSync(REGISTRY_FILE);
    } catch (e) {
        // file đã bị xóa hoặc chưa từng tạo
    }
}

module.exports = { writeRegistry, removeRegistry };
