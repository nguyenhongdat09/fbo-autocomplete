/**
 * Safe dynamic SQL formatter for `SET @q = N'...' + expr + N'...'` / `SELECT @q = ...`.
 * 1-1 port of sql_formatter/dynamic_sql.py.
 */

const { codeTokens, tokenize, verifyTokenEquivalence } = require("./lexer");

const _DYN_TERMINATORS = new Set([
    "SELECT",
    "INSERT",
    "UPDATE",
    "DELETE",
    "MERGE",
    "DECLARE",
    "SET",
    "IF",
    "ELSE",
    "WHILE",
    "BEGIN",
    "END",
    "RETURN",
    "EXEC",
    "EXECUTE",
    "CREATE",
    "ALTER",
    "DROP",
    "TRUNCATE",
    "PRINT",
    "RAISERROR",
    "THROW",
    "COMMIT",
    "ROLLBACK",
    "TRY",
    "CATCH",
    "GO",
    "WITH",
    "OPEN",
    "FETCH",
    "CLOSE",
    "DEALLOCATE",
    "WAITFOR",
    "USE",
    "BREAK",
    "CONTINUE",
    "GOTO",
    "UNION",
    "EXCEPT",
    "INTERSECT",
    "OPTION",
    "FOR",
]);

function isStringLiteral(tok) {
    const t = tok.text;
    if (t.length < 2) return false;
    if (t[0] === "'" && t[t.length - 1] === "'") return true;
    if (t.length >= 3 && (t[0] === "N" || t[0] === "n") && t[1] === "'" && t[t.length - 1] === "'") {
        return true;
    }
    return false;
}

function stringPrefixLen(tok) {
    return tok.text[0] === "N" || tok.text[0] === "n" ? 2 : 1;
}

function unescapeSqlString(tok) {
    const plen = stringPrefixLen(tok);
    return tok.text.slice(plen, -1).replace(/''/g, "'");
}

function collectConcatChain(tokens, startIdx) {
    const n = tokens.length;
    let depth = 0;
    let caseDepth = 0;
    const parts = [];
    let curStart = startIdx;
    let j = startIdx;

    while (j < n) {
        const u = tokens[j].upper;
        if (u === "(") {
            depth++;
            j++;
            continue;
        }
        if (u === ")") {
            if (depth === 0) break;
            depth--;
            j++;
            continue;
        }
        if (depth > 0) {
            j++;
            continue;
        }

        if (u === "CASE") {
            caseDepth++;
            j++;
            continue;
        }
        if (u === "END" && caseDepth > 0) {
            caseDepth--;
            j++;
            continue;
        }
        if (caseDepth > 0) {
            j++;
            continue;
        }

        if (u === "+") {
            if (j > curStart) {
                parts.push([curStart, j - 1]);
            }
            curStart = j + 1;
            j++;
            continue;
        }

        if (u === ";" || u === "," || _DYN_TERMINATORS.has(u)) {
            break;
        }
        j++;
    }

    if (j > curStart) {
        parts.push([curStart, j - 1]);
    }
    return [parts, j];
}

function formatDynamicSqlBlocks(work, cfg, innerFormatter) {
    const allToks = tokenize(work);
    const cToks = codeTokens(allToks);
    const n = cToks.length;
    const edits = [];
    const innerCfg = { ...cfg, format_dynamic_sql: false };

    let i = 0;
    while (i < n - 3) {
        const u = cToks[i].upper;
        if (u !== "SET" && u !== "SELECT") {
            i++;
            continue;
        }
        const varTok = cToks[i + 1];
        const opTok = cToks[i + 2];
        if (!varTok.text.startsWith("@") || varTok.text.startsWith("@@")) {
            i++;
            continue;
        }
        if (opTok.text !== "=" && opTok.text !== "+=") {
            i++;
            continue;
        }

        const [parts, nextI] = collectConcatChain(cToks, i + 3);
        i = Math.max(i + 1, nextI);
        if (parts.length === 0) continue;

        const strIndices = [];
        for (let idxP = 0; idxP < parts.length; idxP++) {
            const [ps, pe] = parts[idxP];
            if (ps === pe && isStringLiteral(cToks[ps])) {
                strIndices.push(idxP);
            }
        }
        if (strIndices.length === 0) continue;

        const firstLitTok = cToks[parts[strIndices[0]][0]];
        const lastLitTok = cToks[parts[strIndices[strIndices.length - 1]][0]];
        const litTokens = strIndices.map((idxP) => cToks[parts[idxP][0]]);

        const maskedPieces = [];
        const splices = [];

        for (let m = 0; m < litTokens.length; m++) {
            const litTok = litTokens[m];
            if (m > 0) {
                const prevTok = litTokens[m - 1];
                const plen = stringPrefixLen(litTok);
                const rawSplice = work.slice(prevTok.stop, litTok.start + plen);
                const placeholder = `__FBO_DYN_${m - 1}__`;
                splices.push([placeholder, rawSplice]);
                maskedPieces.push(placeholder);
            }
            maskedPieces.push(unescapeSqlString(litTok));
        }

        const maskedSql = maskedPieces.join("");
        let sentinelConflict = false;
        for (const [ph] of splices) {
            if (maskedSql.split(ph).length - 1 !== 1) {
                sentinelConflict = true;
                break;
            }
        }
        if (sentinelConflict) continue;

        // If dynamic SQL starts right after opening quote (e.g. `SET @q = 'select ...` or `N'UPDATE ...`),
        // break onto a new line aligned with the `SET/SELECT @q =` line before formatting.
        let sqlToFormat = maskedSql;
        if (!maskedSql.replace(/^[ \t]+/, "").startsWith("\n")) {
            const assignLineStart = work.lastIndexOf("\n", firstLitTok.start - 1) + 1;
            const assignPrefix = work.slice(assignLineStart, firstLitTok.start);
            const mLead = assignPrefix.match(/^[ \t]*/);
            const assignIndent = mLead ? mLead[0].replace(/\t/g, "    ").length : 0;
            sqlToFormat = `\n${" ".repeat(assignIndent)}${maskedSql.replace(/^[ \t]+/, "")}`;
        }

        const innerRes = innerFormatter(sqlToFormat, innerCfg);
        if (!innerRes.tokenSafe || innerRes.blocksFormatted === 0 || innerRes.error) {
            continue;
        }
        if (!innerRes.changed && sqlToFormat === maskedSql) {
            continue;
        }

        const formattedInner = innerRes.formatted;

        // Safety 1: every placeholder must appear once in original order
        let ok = true;
        let lastPos = -1;
        for (const [ph] of splices) {
            if (formattedInner.split(ph).length - 1 !== 1) {
                ok = false;
                break;
            }
            const pos = formattedInner.indexOf(ph);
            if (pos <= lastPos) {
                ok = false;
                break;
            }
            lastPos = pos;
        }
        if (!ok) continue;

        // Safety 2: inner token equivalence
        const ignoreCase = cfg.keyword_case !== "preserve";
        if (cfg.safety.verify_tokens && !verifyTokenEquivalence(maskedSql, formattedInner, ignoreCase)) {
            continue;
        }

        let reEscaped = formattedInner.replace(/'/g, "''");
        for (const [ph, rawSplice] of splices) {
            const idx = reEscaped.indexOf(ph);
            reEscaped = reEscaped.slice(0, idx) + rawSplice + reEscaped.slice(idx + ph.length);
        }

        const openQuote = firstLitTok.text.slice(0, stringPrefixLen(firstLitTok));
        const reconstructed = `${openQuote}${reEscaped}'`;
        const spanStart = firstLitTok.start;
        const spanEnd = lastLitTok.stop + 1;

        if (reconstructed !== work.slice(spanStart, spanEnd)) {
            edits.push([spanStart, spanEnd, reconstructed]);
        }
    }

    if (edits.length === 0) return [work, 0];

    edits.sort((a, b) => b[0] - a[0]);
    let out = work;
    for (const [s, e, repl] of edits) {
        out = out.slice(0, s) + repl + out.slice(e);
    }
    return [out, edits.length];
}

module.exports = {
    formatDynamicSqlBlocks,
};
