/**
 * Lightweight token-stream clause parser for T-SQL SELECT queries.
 * 1-1 port of sql_formatter/clause_parser.py.
 */

const _STATEMENT_TERMINATORS = new Set([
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

const _JOIN_SEQUENCES = [
    ["LEFT", "OUTER", "JOIN"],
    ["RIGHT", "OUTER", "JOIN"],
    ["FULL", "OUTER", "JOIN"],
    ["INNER", "JOIN"],
    ["LEFT", "JOIN"],
    ["RIGHT", "JOIN"],
    ["FULL", "JOIN"],
    ["CROSS", "JOIN"],
    ["CROSS", "APPLY"],
    ["OUTER", "APPLY"],
    ["JOIN"],
];

const _INSERT_STOP_WORDS = new Set([
    ";",
    "GO",
    "SELECT",
    "UPDATE",
    "DELETE",
    "BEGIN",
    "END",
    "FROM",
    "WHERE",
    "VALUES",
    "EXEC",
    "EXECUTE",
]);

function matchJoin(tokens, idx, endIdx) {
    for (const seq of _JOIN_SEQUENCES) {
        const n = seq.length;
        if (idx + n - 1 <= endIdx) {
            let ok = true;
            for (let k = 0; k < n; k++) {
                if (tokens[idx + k].upper !== seq[k]) {
                    ok = false;
                    break;
                }
            }
            if (ok) return n;
        }
    }
    return 0;
}

function findPrecedingInsert(tokens, selectIdx) {
    if (selectIdx <= 0) return null;
    let depth = 0;
    const minIdx = Math.max(0, selectIdx - 60);
    for (let i = selectIdx - 1; i >= minIdx; i--) {
        const u = tokens[i].upper;
        if (u === ")") {
            depth++;
            continue;
        }
        if (u === "(") {
            depth--;
            if (depth < 0) return null;
            continue;
        }
        if (depth > 0) continue;
        if (u === "INSERT") return i;
        if (_INSERT_STOP_WORDS.has(u)) return null;
    }
    return null;
}

function parseFromClause(tokens, startIdx, endIdx) {
    if (startIdx > endIdx) return { fromBase: null, joins: [] };
    let depth = 0;
    const joinStarts = [];
    let i = startIdx;
    while (i <= endIdx) {
        const u = tokens[i].upper;
        if (u === "(") {
            depth++;
            i++;
            continue;
        }
        if (u === ")") {
            depth = Math.max(0, depth - 1);
            i++;
            continue;
        }
        if (depth === 0) {
            const jlen = matchJoin(tokens, i, endIdx);
            if (jlen > 0) {
                joinStarts.push([i, jlen]);
                i += jlen;
                continue;
            }
        }
        i++;
    }

    if (joinStarts.length === 0) {
        return { fromBase: { startIdx, endIdx }, joins: [] };
    }

    const firstJoinIdx = joinStarts[0][0];
    const fromBase = firstJoinIdx > startIdx ? { startIdx, endIdx: firstJoinIdx - 1 } : null;
    const joins = [];
    for (let pos = 0; pos < joinStarts.length; pos++) {
        const [jIdx, jLen] = joinStarts[pos];
        const nextStart = pos + 1 < joinStarts.length ? joinStarts[pos + 1][0] : endIdx + 1;
        const keywordSpan = { startIdx: jIdx, endIdx: jIdx + jLen - 1 };
        const bodyStart = jIdx + jLen;
        const bodyEnd = nextStart - 1;
        if (bodyStart <= bodyEnd) {
            joins.push({ keywordSpan, bodySpan: { startIdx: bodyStart, endIdx: bodyEnd } });
        }
    }
    return { fromBase, joins };
}

function parseWhereClause(tokens, startIdx, endIdx, breakOr = false) {
    if (startIdx > endIdx) return [];
    let depth = 0;
    let inBetween = false;
    const splits = [];

    for (let i = startIdx; i <= endIdx; i++) {
        const u = tokens[i].upper;
        if (u === "(") {
            depth++;
        } else if (u === ")") {
            depth = Math.max(0, depth - 1);
        } else if (depth === 0) {
            if (u === "BETWEEN") {
                inBetween = true;
            } else if (u === "AND") {
                if (inBetween) {
                    inBetween = false;
                } else {
                    splits.push(i);
                }
            } else if (u === "OR" && breakOr) {
                inBetween = false;
                splits.push(i);
            }
        }
    }

    if (splits.length === 0) {
        return [{ opTokenIdx: null, condSpan: { startIdx, endIdx } }];
    }

    const parts = [];
    let curStart = startIdx;
    let curOp = null;
    for (const sp of splits) {
        if (sp > curStart) {
            parts.push({ opTokenIdx: curOp, condSpan: { startIdx: curStart, endIdx: sp - 1 } });
        }
        curOp = sp;
        curStart = sp + 1;
    }
    if (curStart <= endIdx) {
        parts.push({ opTokenIdx: curOp, condSpan: { startIdx: curStart, endIdx } });
    }
    return parts;
}

function parseUpdateBlock(tokens, startIdx, breakOr = false) {
    const n = tokens.length;
    if (startIdx > 0 && (tokens[startIdx - 1].upper === "ON" || tokens[startIdx - 1].upper === "FOR")) {
        return [null, startIdx + 1];
    }

    let depth = 0;
    let caseDepth = 0;
    const clauses = [];
    let j = startIdx + 1;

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

        if (u === "SET" && !clauses.some((c) => c[0] === "SET")) {
            clauses.push(["SET", j, j]);
            j++;
            continue;
        }
        if (
            u === "FROM" &&
            clauses.some((c) => c[0] === "SET") &&
            !clauses.some((c) => c[0] === "FROM" || c[0] === "WHERE")
        ) {
            clauses.push(["FROM", j, j]);
            j++;
            continue;
        }
        if (u === "WHERE" && clauses.some((c) => c[0] === "SET") && !clauses.some((c) => c[0] === "WHERE")) {
            clauses.push(["WHERE", j, j]);
            j++;
            continue;
        }

        if (u === ";" || (_STATEMENT_TERMINATORS.has(u) && !(u === "WITH" && j + 1 < n && tokens[j + 1].upper === "("))) {
            break;
        }
        j++;
    }

    const endIdx = j - 1;
    if (!clauses.some((c) => c[0] === "SET")) {
        return [null, startIdx + 1];
    }

    const block = {
        kind: "update",
        startIdx,
        endIdx,
        updateKwIdx: startIdx,
        targetSpan: startIdx + 1 <= clauses[0][1] - 1 ? { startIdx: startIdx + 1, endIdx: clauses[0][1] - 1 } : null,
        setKwIdx: null,
        setBody: null,
        fromKwIdx: null,
        fromBase: null,
        joins: [],
        whereKwIdx: null,
        whereParts: [],
    };

    for (let idxC = 0; idxC < clauses.length; idxC++) {
        const [cname, kwS, kwE] = clauses[idxC];
        const bodyStart = kwE + 1;
        const bodyEnd = idxC + 1 < clauses.length ? clauses[idxC + 1][1] - 1 : endIdx;
        const bodySpan = bodyStart <= bodyEnd ? { startIdx: bodyStart, endIdx: bodyEnd } : null;

        if (cname === "SET") {
            block.setKwIdx = kwS;
            block.setBody = bodySpan;
        } else if (cname === "FROM") {
            block.fromKwIdx = kwS;
            if (bodySpan) {
                const parsed = parseFromClause(tokens, bodySpan.startIdx, bodySpan.endIdx);
                block.fromBase = parsed.fromBase;
                block.joins = parsed.joins;
            }
        } else if (cname === "WHERE") {
            block.whereKwIdx = kwS;
            if (bodySpan) {
                block.whereParts = parseWhereClause(tokens, bodySpan.startIdx, bodySpan.endIdx, breakOr);
            }
        }
    }

    return [block, endIdx + 1];
}

function parseDeleteBlock(tokens, startIdx, breakOr = false) {
    const n = tokens.length;
    if (startIdx > 0 && tokens[startIdx - 1].upper === "ON") {
        return [null, startIdx + 1];
    }

    let depth = 0;
    let caseDepth = 0;
    const clauses = [];
    let j = startIdx + 1;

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

        if (u === "FROM" && !clauses.some((c) => c[0] === "FROM" || c[0] === "WHERE")) {
            clauses.push(["FROM", j, j]);
            j++;
            continue;
        }
        if (u === "WHERE" && !clauses.some((c) => c[0] === "WHERE")) {
            clauses.push(["WHERE", j, j]);
            j++;
            continue;
        }

        if (u === ";" || (_STATEMENT_TERMINATORS.has(u) && !(u === "WITH" && j + 1 < n && tokens[j + 1].upper === "("))) {
            break;
        }
        j++;
    }

    const endIdx = j - 1;
    if (!clauses.some((c) => c[0] === "FROM")) {
        return [null, startIdx + 1];
    }

    const block = {
        kind: "delete",
        startIdx,
        endIdx,
        deleteKwIdx: startIdx,
        targetSpan: startIdx + 1 <= clauses[0][1] - 1 ? { startIdx: startIdx + 1, endIdx: clauses[0][1] - 1 } : null,
        fromKwIdx: null,
        fromBase: null,
        joins: [],
        whereKwIdx: null,
        whereParts: [],
    };

    for (let idxC = 0; idxC < clauses.length; idxC++) {
        const [cname, kwS, kwE] = clauses[idxC];
        const bodyStart = kwE + 1;
        const bodyEnd = idxC + 1 < clauses.length ? clauses[idxC + 1][1] - 1 : endIdx;
        const bodySpan = bodyStart <= bodyEnd ? { startIdx: bodyStart, endIdx: bodyEnd } : null;

        if (cname === "FROM") {
            block.fromKwIdx = kwS;
            if (bodySpan) {
                const parsed = parseFromClause(tokens, bodySpan.startIdx, bodySpan.endIdx);
                block.fromBase = parsed.fromBase;
                block.joins = parsed.joins;
            }
        } else if (cname === "WHERE") {
            block.whereKwIdx = kwS;
            if (bodySpan) {
                block.whereParts = parseWhereClause(tokens, bodySpan.startIdx, bodySpan.endIdx, breakOr);
            }
        }
    }

    if (
        block.joins.length === 0 &&
        block.whereParts.length <= 1 &&
        tokens[startIdx].line === tokens[endIdx].line
    ) {
        return [null, endIdx + 1];
    }

    return [block, endIdx + 1];
}

function parseInsertCols(tokens, startIdx) {
    const n = tokens.length;
    let j = startIdx + 1;
    if (j < n && tokens[j].upper === "INTO") j++;
    const stopSet = new Set(["SELECT", "VALUES", "EXEC", "EXECUTE", ";", "GO", "DEFAULT"]);
    while (j < n) {
        const u = tokens[j].upper;
        if (u === "(") {
            let depth = 1;
            let k = j + 1;
            while (k < n && depth > 0) {
                if (tokens[k].upper === "(") depth++;
                else if (tokens[k].upper === ")") {
                    depth--;
                    if (depth === 0) break;
                }
                k++;
            }
            if (k < n && k > j + 1) {
                return {
                    kind: "insert_cols",
                    insertKwIdx: startIdx,
                    openParenIdx: j,
                    closeParenIdx: k,
                    colsSpan: { startIdx: j + 1, endIdx: k - 1 },
                };
            }
            return null;
        }
        if (stopSet.has(u)) return null;
        j++;
    }
    return null;
}

function parseSelectAt(tokens, selectIdx, breakOr = false) {
    const n = tokens.length;

    // Skip single-line parenthesized subqueries like IF EXISTS(SELECT 1 FROM #ch1)
    if (selectIdx > 0 && tokens[selectIdx - 1].upper === "(") {
        let pDepth = 1;
        let k = selectIdx;
        while (k < n && pDepth > 0) {
            if (tokens[k].upper === "(") pDepth++;
            else if (tokens[k].upper === ")") {
                pDepth--;
                if (pDepth === 0) break;
            }
            k++;
        }
        if (k < n && tokens[selectIdx].line === tokens[k].line) {
            return [null, k + 1];
        }
    }

    let depth = 0;
    let caseDepth = 0;
    const clauses = [];
    let j = selectIdx + 1;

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

        if (u === ";" || (_STATEMENT_TERMINATORS.has(u) && !(u === "WITH" && j + 1 < n && tokens[j + 1].upper === "("))) {
            break;
        }

        if (u === "INTO" && !clauses.some((c) => c[0] === "INTO" || c[0] === "FROM" || c[0] === "WHERE")) {
            clauses.push(["INTO", j, j]);
            j++;
            continue;
        }
        if (
            u === "FROM" &&
            !clauses.some((c) => c[0] === "FROM" || c[0] === "WHERE" || c[0] === "GROUP_BY" || c[0] === "HAVING" || c[0] === "ORDER_BY")
        ) {
            clauses.push(["FROM", j, j]);
            j++;
            continue;
        }
        if (
            u === "WHERE" &&
            !clauses.some((c) => c[0] === "WHERE" || c[0] === "GROUP_BY" || c[0] === "HAVING" || c[0] === "ORDER_BY")
        ) {
            clauses.push(["WHERE", j, j]);
            j++;
            continue;
        }
        if (u === "GROUP" && j + 1 < n && tokens[j + 1].upper === "BY") {
            clauses.push(["GROUP_BY", j, j + 1]);
            j += 2;
            continue;
        }
        if (u === "HAVING") {
            clauses.push(["HAVING", j, j]);
            j++;
            continue;
        }
        if (u === "ORDER" && j + 1 < n && tokens[j + 1].upper === "BY") {
            clauses.push(["ORDER_BY", j, j + 1]);
            j += 2;
            continue;
        }

        j++;
    }

    const endIdx = j - 1;
    if (!clauses.some((c) => c[0] === "FROM")) {
        return [null, selectIdx + 1];
    }

    const insertIdx = findPrecedingInsert(tokens, selectIdx);
    const block = {
        kind: "select",
        startIdx: selectIdx,
        endIdx,
        selectKwIdx: selectIdx,
        selectBody: null,
        intoKwIdx: null,
        intoBody: null,
        fromKwIdx: null,
        fromBase: null,
        joins: [],
        whereKwIdx: null,
        whereParts: [],
        groupByKw: null,
        groupByBody: null,
        havingKwIdx: null,
        havingBody: null,
        orderByKw: null,
        orderByBody: null,
        isInsertSelect: insertIdx !== null,
        insertKwIdx: insertIdx,
    };

    const firstClauseStart = clauses[0][1];
    if (selectIdx + 1 <= firstClauseStart - 1) {
        block.selectBody = { startIdx: selectIdx + 1, endIdx: firstClauseStart - 1 };
    }

    for (let idxC = 0; idxC < clauses.length; idxC++) {
        const [cname, kwS, kwE] = clauses[idxC];
        const bodyStart = kwE + 1;
        const bodyEnd = idxC + 1 < clauses.length ? clauses[idxC + 1][1] - 1 : endIdx;
        const bodySpan = bodyStart <= bodyEnd ? { startIdx: bodyStart, endIdx: bodyEnd } : null;

        if (cname === "INTO") {
            block.intoKwIdx = kwS;
            block.intoBody = bodySpan;
        } else if (cname === "FROM") {
            block.fromKwIdx = kwS;
            if (bodySpan) {
                const parsed = parseFromClause(tokens, bodySpan.startIdx, bodySpan.endIdx);
                block.fromBase = parsed.fromBase;
                block.joins = parsed.joins;
            }
        } else if (cname === "WHERE") {
            block.whereKwIdx = kwS;
            if (bodySpan) {
                block.whereParts = parseWhereClause(tokens, bodySpan.startIdx, bodySpan.endIdx, breakOr);
            }
        } else if (cname === "GROUP_BY") {
            block.groupByKw = { startIdx: kwS, endIdx: kwE };
            block.groupByBody = bodySpan;
        } else if (cname === "HAVING") {
            block.havingKwIdx = kwS;
            block.havingBody = bodySpan;
        } else if (cname === "ORDER_BY") {
            block.orderByKw = { startIdx: kwS, endIdx: kwE };
            block.orderByBody = bodySpan;
        }
    }

    return [block, endIdx + 1];
}

function splitProcParams(tokens, startIdx, endIdx) {
    if (startIdx > endIdx) return null;
    const items = [];
    let depth = 0;
    let curStart = startIdx;
    for (let idx = startIdx; idx <= endIdx; idx++) {
        const u = tokens[idx].upper;
        if (u === "(") depth++;
        else if (u === ")") depth = Math.max(0, depth - 1);
        else if (depth === 0 && u === ",") {
            if (idx <= curStart || !tokens[curStart].text.startsWith("@")) return null;
            items.push({ span: { startIdx: curStart, endIdx: idx - 1 }, commaIdx: idx });
            curStart = idx + 1;
        }
    }
    if (curStart > endIdx || !tokens[curStart].text.startsWith("@")) return null;
    items.push({ span: { startIdx: curStart, endIdx }, commaIdx: null });
    return items;
}

function parseProcParamsBlock(tokens, startIdx) {
    const n = tokens.length;
    let j = startIdx + 1;
    if (
        tokens[startIdx].upper === "CREATE" &&
        j + 1 < n &&
        tokens[j].upper === "OR" &&
        tokens[j + 1].upper === "ALTER"
    ) {
        j += 2;
    }
    if (j >= n || (tokens[j].upper !== "PROC" && tokens[j].upper !== "PROCEDURE" && tokens[j].upper !== "FUNCTION")) {
        return [null, startIdx + 1];
    }

    const isFunc = tokens[j].upper === "FUNCTION";
    j++;

    const headerStops = new Set(["AS", "WITH", "FOR", "RETURNS", "GO"]);
    while (j < n) {
        const u = tokens[j].upper;
        if (u === "(" || tokens[j].text.startsWith("@")) break;
        if (headerStops.has(u)) return [null, j + 1];
        if (u === ";" && !(j + 1 < n && /^\d+$/.test(tokens[j + 1].text))) return [null, j + 1];
        j++;
    }

    if (j >= n) return [null, n];

    const afterParamKws = new Set(["AS", "RETURNS", "WITH", "FOR"]);
    if (tokens[j].upper === "(") {
        const openIdx = j;
        let depth = 1;
        let k = j + 1;
        while (k < n && depth > 0) {
            if (tokens[k].upper === "(") depth++;
            else if (tokens[k].upper === ")") {
                depth--;
                if (depth === 0) break;
            }
            k++;
        }
        if (k >= n || k <= openIdx + 1) return [null, k < n ? k + 1 : n];
        const items = splitProcParams(tokens, openIdx + 1, k - 1);
        if (!items) return [null, k + 1];
        const asKwIdx = k + 1 < n && afterParamKws.has(tokens[k + 1].upper) ? k + 1 : null;
        return [
            {
                kind: "proc_params",
                headerKwIdx: startIdx,
                startIdx: openIdx,
                endIdx: k,
                params: items,
                openParenIdx: openIdx,
                closeParenIdx: k,
                asKwIdx,
            },
            k + 1,
        ];
    }

    if (isFunc || !tokens[j].text.startsWith("@")) return [null, j + 1];

    const paramsStart = j;
    const unparenStops = new Set(["AS", "WITH", "FOR", ";", "GO"]);
    let depth = 0;
    let k = j;
    while (k < n) {
        const u = tokens[k].upper;
        if (u === "(") depth++;
        else if (u === ")") {
            if (depth === 0) break;
            depth--;
        } else if (depth === 0 && unparenStops.has(u)) {
            break;
        }
        k++;
    }

    const paramsEnd = k - 1;
    if (paramsEnd < paramsStart) return [null, k];
    const items = splitProcParams(tokens, paramsStart, paramsEnd);
    if (!items) return [null, k];
    const asKwIdx = k < n && (tokens[k].upper === "AS" || tokens[k].upper === "WITH" || tokens[k].upper === "FOR") ? k : null;
    return [
        {
            kind: "proc_params",
            headerKwIdx: startIdx,
            startIdx: paramsStart,
            endIdx: paramsEnd,
            params: items,
            openParenIdx: null,
            closeParenIdx: null,
            asKwIdx,
        },
        k,
    ];
}

function parseStatementBlocks(tokens, breakOr = false) {
    const n = tokens.length;
    const blocks = [];
    let i = 0;

    while (i < n) {
        const u = tokens[i].upper;
        if (u === "CREATE" || u === "ALTER") {
            const [procBlk, nextI] = parseProcParamsBlock(tokens, i);
            if (procBlk) blocks.push(procBlk);
            i = nextI;
            continue;
        }
        if (u === "INSERT") {
            const insBlk = parseInsertCols(tokens, i);
            if (insBlk) {
                blocks.push(insBlk);
                i = insBlk.closeParenIdx + 1;
                continue;
            }
            i++;
            continue;
        }
        if (u === "UPDATE") {
            const [updBlk, nextI] = parseUpdateBlock(tokens, i, breakOr);
            if (updBlk) blocks.push(updBlk);
            i = nextI;
            continue;
        }
        if (u === "DELETE") {
            const [delBlk, nextI] = parseDeleteBlock(tokens, i, breakOr);
            if (delBlk) blocks.push(delBlk);
            i = nextI;
            continue;
        }
        if (u === "SELECT") {
            const [selBlk, nextI] = parseSelectAt(tokens, i, breakOr);
            if (selBlk) blocks.push(selBlk);
            i = nextI;
            continue;
        }
        i++;
    }

    return blocks;
}

function parseSelectBlocks(tokens, breakOr = false) {
    return parseStatementBlocks(tokens, breakOr).filter((b) => b.kind === "select");
}

module.exports = {
    parseStatementBlocks,
    parseSelectBlocks,
};
