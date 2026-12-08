const vscode = require("vscode");
const { formatSql } = require("./engine");
const { normalizeSqlFormatConfig } = require("./config");

/**
 * Read user SQL formatting config from VS Code settings (`fbo-autocomplete.formatSql`).
 */
function getSqlFormatConfig() {
    const cfg = vscode.workspace.getConfiguration("fbo-autocomplete");
    const raw = cfg.get("formatSql");
    return normalizeSqlFormatConfig(raw);
}

/**
 * @param {vscode.TextDocument} document
 * @returns {vscode.Range}
 */
function getFullDocumentRange(document) {
    const lastLine = Math.max(0, document.lineCount - 1);
    return new vscode.Range(0, 0, lastLine, document.lineAt(lastLine).range.end.character);
}

/**
 * Expand selection start to col 0 when only whitespace precedes it on the first selected line,
 * so the formatter accurately preserves/recomputes indentation for selected SQL blocks inside XML/SQL.
 * @param {vscode.TextDocument} document
 * @param {vscode.Selection|vscode.Range} range
 * @returns {vscode.Range}
 */
function normalizeSelectionRange(document, range) {
    const startLine = range.start.line;
    const prefix = document.lineAt(startLine).text.slice(0, range.start.character);
    if (prefix.trim() === "" && range.start.character > 0) {
        return new vscode.Range(startLine, 0, range.end.line, range.end.character);
    }
    return range;
}

/**
 * Register Format SQL command (editor/title on .sql + FBO context submenu on any file)
 * and native SQL document/range formatting providers.
 * @param {vscode.ExtensionContext} context
 */
function registerFormatSql(context) {
    const cmd = vscode.commands.registerCommand("fbo-autocomplete.formatSql", async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return;
        }

        const document = editor.document;
        const isSqlFile =
            document.languageId === "sql" ||
            document.fileName.toLowerCase().endsWith(".sql");
        const selection = editor.selection;
        const hasSelection = selection && !selection.isEmpty;

        if (!hasSelection && !isSqlFile) {
            vscode.window.showInformationMessage(
                "Hãy quét chọn đoạn SQL cần format trước khi bấm FBO -> Format SQL."
            );
            return;
        }

        const targetRange = hasSelection
            ? normalizeSelectionRange(document, selection)
            : getFullDocumentRange(document);
        const text = document.getText(targetRange);
        const cfg = getSqlFormatConfig();
        const res = formatSql(text, cfg);

        if (!res.tokenSafe || res.error) {
            vscode.window.showWarningMessage(`Format SQL bị hủy để đảm bảo an toàn: ${res.error}`);
            return;
        }

        if (!res.changed) {
            vscode.window.setStatusBarMessage("FBO Format SQL: Đã đúng chuẩn.", 2000);
            return;
        }

        await editor.edit((editBuilder) => {
            editBuilder.replace(targetRange, res.formatted);
        });
        vscode.window.setStatusBarMessage(
            `FBO Format SQL: Đã format ${res.blocksFormatted} khối truy vấn.`,
            2500
        );
    });

    const docProvider = vscode.languages.registerDocumentFormattingEditProvider(
        { language: "sql" },
        {
            provideDocumentFormattingEdits(document) {
                const cfg = getSqlFormatConfig();
                if (!cfg.enabled) return [];
                const res = formatSql(document.getText(), cfg);
                if (!res.tokenSafe || res.error || !res.changed) return [];
                return [vscode.TextEdit.replace(getFullDocumentRange(document), res.formatted)];
            },
        }
    );

    const rangeProvider = vscode.languages.registerDocumentRangeFormattingEditProvider(
        { language: "sql" },
        {
            provideDocumentRangeFormattingEdits(document, range) {
                const cfg = getSqlFormatConfig();
                if (!cfg.enabled) return [];
                const normRange = normalizeSelectionRange(document, range);
                const res = formatSql(document.getText(normRange), cfg);
                if (!res.tokenSafe || res.error || !res.changed) return [];
                return [vscode.TextEdit.replace(normRange, res.formatted)];
            },
        }
    );

    context.subscriptions.push(cmd, docProvider, rangeProvider);
}

module.exports = {
    registerFormatSql,
    getSqlFormatConfig,
};
