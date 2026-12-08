/**
 * Pure-JS T-SQL Tokenizer + Token-Equality Safety Guard.
 * Zero external dependencies (~2-5ms for 500-line SQL files).
 *
 * Handles:
 * - Line comments: -- ...
 * - Block comments: /* ... *\/ (including nested block comments)
 * - Strings: N'...' / '...' with '' escape
 * - Bracketed identifiers: [...]
 * - Quoted identifiers: "..."
 * - Identifiers / variables / FBO tokens: @var, @@table, #tmp, ##tmp, $%Partition, word
 * - Numbers, multi-char operators (<>, <=, >=, !=, +=, -=, *=, /=, ::), punctuation
 */

const _TWO_CHAR_OPS = new Set(["<>", "<=", ">=", "!=", "!<", "!>", "+=", "-=", "*=", "/=", "%=", "::"]);

function isIdentStart(ch) {
    return (
        (ch >= "A" && ch <= "Z") ||
        (ch >= "a" && ch <= "z") ||
        ch === "_" ||
        ch === "@" ||
        ch === "#" ||
        ch === "$"
    );
}

function isIdentPart(ch) {
    return (
        isIdentStart(ch) ||
        (ch >= "0" && ch <= "9") ||
        ch === "%"
    );
}

function isDigit(ch) {
    return ch >= "0" && ch <= "9";
}

function isWhitespace(ch) {
    return ch === " " || ch === "\t" || ch === "\r" || ch === "\n";
}

/**
 * Tokenize T-SQL source into token list with exact character offsets and line numbers.
 * @param {string} sql
 * @returns {Array<{text: string, upper: string, start: number, stop: number, line: number, column: number, channel: number, isComment: boolean, isLineComment: boolean}>}
 */
function tokenize(sql) {
    const tokens = [];
    const n = sql.length;
    let i = 0;
    let line = 1;
    let lineStart = 0;

    while (i < n) {
        const ch = sql[i];

        // Whitespace
        if (isWhitespace(ch)) {
            if (ch === "\n") {
                line++;
                lineStart = i + 1;
            }
            i++;
            continue;
        }

        const start = i;
        const startLine = line;
        const startCol = i - lineStart;

        // Line comment: -- ...
        if (ch === "-" && i + 1 < n && sql[i + 1] === "-") {
            i += 2;
            while (i < n && sql[i] !== "\n" && sql[i] !== "\r") {
                i++;
            }
            const text = sql.slice(start, i);
            tokens.push({
                text,
                upper: text.toUpperCase(),
                start,
                stop: i - 1,
                line: startLine,
                column: startCol,
                channel: 1,
                isComment: true,
                isLineComment: true,
            });
            continue;
        }

        // Block comment: /* ... */
        if (ch === "/" && i + 1 < n && sql[i + 1] === "*") {
            i += 2;
            let depth = 1;
            while (i < n && depth > 0) {
                if (sql[i] === "\n") {
                    line++;
                    lineStart = i + 1;
                    i++;
                } else if (sql[i] === "/" && i + 1 < n && sql[i + 1] === "*") {
                    depth++;
                    i += 2;
                } else if (sql[i] === "*" && i + 1 < n && sql[i + 1] === "/") {
                    depth--;
                    i += 2;
                } else {
                    i++;
                }
            }
            const text = sql.slice(start, i);
            tokens.push({
                text,
                upper: text.toUpperCase(),
                start,
                stop: i - 1,
                line: startLine,
                column: startCol,
                channel: 1,
                isComment: true,
                isLineComment: false,
            });
            continue;
        }

        // Unicode string literal: N'...'
        if ((ch === "N" || ch === "n") && i + 1 < n && sql[i + 1] === "'") {
            i += 2;
            while (i < n) {
                if (sql[i] === "\n") {
                    line++;
                    lineStart = i + 1;
                    i++;
                } else if (sql[i] === "'") {
                    if (i + 1 < n && sql[i + 1] === "'") {
                        i += 2;
                    } else {
                        i++;
                        break;
                    }
                } else {
                    i++;
                }
            }
            const text = sql.slice(start, i);
            tokens.push({
                text,
                upper: text.toUpperCase(),
                start,
                stop: i - 1,
                line: startLine,
                column: startCol,
                channel: 0,
                isComment: false,
                isLineComment: false,
            });
            continue;
        }

        // Single-quoted string literal: '...'
        if (ch === "'") {
            i++;
            while (i < n) {
                if (sql[i] === "\n") {
                    line++;
                    lineStart = i + 1;
                    i++;
                } else if (sql[i] === "'") {
                    if (i + 1 < n && sql[i + 1] === "'") {
                        i += 2;
                    } else {
                        i++;
                        break;
                    }
                } else {
                    i++;
                }
            }
            const text = sql.slice(start, i);
            tokens.push({
                text,
                upper: text.toUpperCase(),
                start,
                stop: i - 1,
                line: startLine,
                column: startCol,
                channel: 0,
                isComment: false,
                isLineComment: false,
            });
            continue;
        }

        // Bracketed identifier: [...]
        if (ch === "[") {
            i++;
            while (i < n) {
                if (sql[i] === "\n") {
                    line++;
                    lineStart = i + 1;
                    i++;
                } else if (sql[i] === "]") {
                    if (i + 1 < n && sql[i + 1] === "]") {
                        i += 2;
                    } else {
                        i++;
                        break;
                    }
                } else {
                    i++;
                }
            }
            const text = sql.slice(start, i);
            tokens.push({
                text,
                upper: text.toUpperCase(),
                start,
                stop: i - 1,
                line: startLine,
                column: startCol,
                channel: 0,
                isComment: false,
                isLineComment: false,
            });
            continue;
        }

        // Double-quoted identifier: "..."
        if (ch === '"') {
            i++;
            while (i < n) {
                if (sql[i] === "\n") {
                    line++;
                    lineStart = i + 1;
                    i++;
                } else if (sql[i] === '"') {
                    if (i + 1 < n && sql[i + 1] === '"') {
                        i += 2;
                    } else {
                        i++;
                        break;
                    }
                } else {
                    i++;
                }
            }
            const text = sql.slice(start, i);
            tokens.push({
                text,
                upper: text.toUpperCase(),
                start,
                stop: i - 1,
                line: startLine,
                column: startCol,
                channel: 0,
                isComment: false,
                isLineComment: false,
            });
            continue;
        }

        // Number literal (int / decimal / hex)
        if (isDigit(ch)) {
            if (ch === "0" && i + 1 < n && (sql[i + 1] === "x" || sql[i + 1] === "X")) {
                i += 2;
                while (i < n && /[0-9a-fA-F]/.test(sql[i])) i++;
            } else {
                while (i < n && isDigit(sql[i])) i++;
                if (i < n && sql[i] === "." && i + 1 < n && isDigit(sql[i + 1])) {
                    i++;
                    while (i < n && isDigit(sql[i])) i++;
                }
            }
            const text = sql.slice(start, i);
            tokens.push({
                text,
                upper: text.toUpperCase(),
                start,
                stop: i - 1,
                line: startLine,
                column: startCol,
                channel: 0,
                isComment: false,
                isLineComment: false,
            });
            continue;
        }

        // Identifier / keyword / @var / @@table / #temp / FBO $%Partition
        if (isIdentStart(ch)) {
            i++;
            while (i < n && isIdentPart(sql[i])) {
                i++;
            }
            const text = sql.slice(start, i);
            tokens.push({
                text,
                upper: text.toUpperCase(),
                start,
                stop: i - 1,
                line: startLine,
                column: startCol,
                channel: 0,
                isComment: false,
                isLineComment: false,
            });
            continue;
        }

        // Two-char operator
        if (i + 1 < n && _TWO_CHAR_OPS.has(sql.slice(i, i + 2))) {
            const text = sql.slice(i, i + 2);
            i += 2;
            tokens.push({
                text,
                upper: text,
                start,
                stop: i - 1,
                line: startLine,
                column: startCol,
                channel: 0,
                isComment: false,
                isLineComment: false,
            });
            continue;
        }

        // Single-char symbol / punctuation
        i++;
        tokens.push({
            text: ch,
            upper: ch.toUpperCase(),
            start,
            stop: i - 1,
            line: startLine,
            column: startCol,
            channel: 0,
            isComment: false,
            isLineComment: false,
        });
    }

    return tokens;
}

function codeTokens(tokens) {
    return tokens.filter((t) => t.channel === 0);
}

/**
 * Verify that formatting did not drop, add, glue, or alter any SQL token or comment.
 * @param {string} before
 * @param {string} after
 * @param {boolean} [ignoreCase=false]
 * @returns {boolean}
 */
function verifyTokenEquivalence(before, after, ignoreCase = false) {
    const a = tokenize(before);
    const b = tokenize(after);
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
        if (a[i].channel !== b[i].channel) return false;
        if (a[i].isComment) {
            if (a[i].text !== b[i].text) return false;
            continue;
        }
        if (ignoreCase) {
            if (a[i].upper !== b[i].upper) return false;
        } else {
            if (a[i].text !== b[i].text) return false;
        }
    }
    return true;
}

module.exports = {
    tokenize,
    codeTokens,
    verifyTokenEquivalence,
};
