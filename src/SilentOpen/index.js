// Silent open: nhận yêu cầu mở file từ hook open-in-editor.js (Claude Code) qua HTTP localhost.
const vscode = require('vscode');
const http = require('http');
const crypto = require('crypto');
const { writeRegistry, removeRegistry } = require('./registry');
const { openFileSilently } = require('./openFile');

const MAX_BODY_SIZE = 65536;

function createServer(token) {
    return http.createServer((req, res) => {
        if (req.method !== 'POST' || req.url !== '/open' || req.headers['x-token'] !== token) {
            res.statusCode = 403;
            res.end();
            return;
        }
        let body = '';
        req.on('data', (chunk) => {
            body += chunk;
            if (body.length > MAX_BODY_SIZE) req.destroy();
        });
        req.on('end', async () => {
            try {
                const { file, line } = JSON.parse(body);
                await openFileSilently(String(file), Number(line) || 0);
                res.end('ok');
            } catch (e) {
                res.statusCode = 500;
                res.end(String(e && e.message));
            }
        });
    });
}

function registerSilentOpen(context) {
    const token = crypto.randomBytes(16).toString('hex');
    const server = createServer(token);
    server.on('error', (e) => console.error('SilentOpen server error:', e));
    server.listen(0, '127.0.0.1', () => {
        const port = server.address().port;
        writeRegistry(port, token);
        context.subscriptions.push(
            vscode.workspace.onDidChangeWorkspaceFolders(() => writeRegistry(port, token))
        );
    });
    context.subscriptions.push({
        dispose: () => {
            removeRegistry();
            server.close();
        },
    });
}

module.exports = { registerSilentOpen };
