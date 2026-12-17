/**
 * Core SQL formatting engine: 3-tier staircase + dynamic JOIN/AND alignment + 5-col SELECT wrap.
 * 1-1 port of sql_formatter/engine.py.
 */

const { normalizeSqlFormatConfig } = require("./config");
const { formatDynamicSqlBlocks } = require("./dynamicSql");
const { codeTokens, tokenize, verifyTokenEquivalence } = require("./lexer");
const { parseStatementBlocks } = require("./clauseParser");

function applyKeywordCase(text, mode) {
    if (mode === "upper") return text.toUpperCase();
    if (mode === "lower") return text.toLowerCase();
    return text;
}

function spanCharRange(tokens, span) {
    return [tokens[span.startIdx].start, tokens[span.endIdx].stop + 1];
}

function lineIndentOfPos(source, charPos) {
    const lineStart = source.lastIndexOf("\n", charPos - 1) + 1;
    const prefix = source.slice(lineStart, charPos);
    if (prefix.trim() === "") {
        return prefix.replace(/\t/g, "    ").length;
    }
    const m = prefix.match(/^[ \t]*/);
    return m ? m[0].replace(/\t/g, "    ").length : 0;
}

function hasLineComment(allTokens, charStart, charEnd) {
    for (const t of allTokens) {
        if (t.stop < charStart) continue;
        if (t.start >= charEnd) break;
        if (t.isLineComment) return true;
    }
    return false;
}

function collapseWhitespacePreservingStrings(source, allTokens, cStart, cEnd) {
    const parts = [];
    let prevStop = null;
    for (const t of allTokens) {
        if (t.stop < cStart) continue;
        if (t.start >= cEnd) break;
        if (prevStop !== null) {
            const gap = source.slice(prevStop + 1, t.start);
            if (gap) parts.push(" ");
        }
        parts.push(source.slice(t.start, t.stop + 1));
        prevStop = t.stop;
    }
    return parts.join("");
}

function sliceSpan(source, tokens, allTokens, span) {
    const [cStart, cEnd] = spanCharRange(tokens, span);
    const raw = source.slice(cStart, cEnd);
    if (hasLineComment(allTokens, cStart, cEnd)) {
        return raw.trim();
    }
    return collapseWhitespacePreservingStrings(source, allTokens, cStart, cEnd);
}

function splitSelectItems(source, tokens, allTokens, span) {
    const items = [];
    let depth = 0;
    let caseDepth = 0;
    let curStart = span.startIdx;

    const renderItem = (sIdx, eIdx) => {
        const [cStart, cEnd] = spanCharRange(tokens, { startIdx: sIdx, endIdx: eIdx });
        const raw = source.slice(cStart, cEnd);
        if (raw.includes("\n")) {
            for (let k = sIdx; k <= eIdx; k++) {
                if (tokens[k].upper === "CASE") {
                    return raw.trim();
                }
            }
        }
        return sliceSpan(source, tokens, allTokens, { startIdx: sIdx, endIdx: eIdx });
    };

    for (let idx = span.startIdx; idx <= span.endIdx; idx++) {
        const u = tokens[idx].upper;
        if (u === "(") {
            depth++;
        } else if (u === ")") {
            depth = Math.max(0, depth - 1);
        } else if (depth === 0) {
            if (u === "CASE") {
                caseDepth++;
            } else if (u === "END" && caseDepth > 0) {
                caseDepth--;
            } else if (u === "," && caseDepth === 0) {
                if (idx > curStart) {
                    items.push(renderItem(curStart, idx - 1));
                }
                curStart = idx + 1;
            }
        }
    }
    if (curStart <= span.endIdx) {
        items.push(renderItem(curStart, span.endIdx));
    }
    return items;
}

function formatSelectList(source, tokens, allTokens, selectKw, bodySpan, selectIndent, cfg) {
    const prefix = `${" ".repeat(selectIndent)}${selectKw}`;
    if (!bodySpan) return [prefix];

    const [cStart, cEnd] = spanCharRange(tokens, bodySpan);
    if (cfg.select_list.mode === "preserve" || hasLineComment(allTokens, cStart, cEnd)) {
        const raw = source.slice(cStart, cEnd);
        if (!raw.includes("\n")) {
            return [`${prefix} ${sliceSpan(source, tokens, allTokens, bodySpan)}`];
        }
        return [`${prefix} ${raw.trim()}`];
    }

    const items = splitSelectItems(source, tokens, allTokens, bodySpan);
    if (items.length === 0) return [prefix];

    const contIndent =
        cfg.select_list.align_continuation === "first_column"
            ? prefix.length + 1
            : selectIndent + cfg.indent_size;

    if (cfg.select_list.mode === "one_per_line") {
        const out = [`${prefix} ${items[0]}${items.length > 1 ? "," : ""}`];
        for (let idx = 1; idx < items.length; idx++) {
            const comma = idx < items.length - 1 ? "," : "";
            out.push(`${" ".repeat(contIndent)}${items[idx]}${comma}`);
        }
        return out;
    }

    // mode === "wrap"
    const maxCols = cfg.select_list.max_columns_per_line;
    const maxLen = cfg.max_line_length;
    const useLen = cfg.select_list.wrap_by_line_length;
    const caseOwn = cfg.select_list.case_on_own_line;
    const caseRe = /\bCASE\b/i;
    const lines = [];
    let curLine = `${prefix} ${items[0]}`;
    let curCount = 1;
    let prevIsCase = Boolean(caseOwn && caseRe.test(items[0]));

    for (let i = 1; i < items.length; i++) {
        const item = items[i];
        const isCase = Boolean(caseOwn && caseRe.test(item));
        const candidate = `${curLine}, ${item}`;
        const exceededLen = useLen && candidate.length > maxLen;
        if (item.includes("\n") || isCase || prevIsCase || curCount >= maxCols || exceededLen) {
            lines.push(`${curLine},`);
            curLine = `${" ".repeat(contIndent)}${item}`;
            curCount = 1;
        } else {
            curLine = candidate;
            curCount++;
        }
        prevIsCase = isCase;
    }
    lines.push(curLine);
    return lines;
}

function renderJoinPart(jp, joinCol, source, tokens, allTokens, cfg) {
    const kwCase = cfg.keyword_case;
    const jKw = applyKeywordCase(sliceSpan(source, tokens, allTokens, jp.keywordSpan), kwCase);
    const bs = jp.bodySpan;

    if (tokens[bs.startIdx].upper === "(") {
        let pDepth = 1;
        let closeIdx = bs.startIdx + 1;
        while (closeIdx <= bs.endIdx && pDepth > 0) {
            if (tokens[closeIdx].upper === "(") pDepth++;
            else if (tokens[closeIdx].upper === ")") {
                pDepth--;
                if (pDepth === 0) break;
            }
            closeIdx++;
        }
        if (
            closeIdx <= bs.endIdx &&
            closeIdx > bs.startIdx + 1 &&
            tokens[bs.startIdx + 1].upper === "SELECT" &&
            tokens[bs.startIdx].line !== tokens[closeIdx].line
        ) {
            const innerStart = tokens[bs.startIdx + 1].start;
            const innerEnd = tokens[closeIdx - 1].stop + 1;
            const innerRaw = source.slice(innerStart, innerEnd).trim();
            const innerIndent = " ".repeat(joinCol + cfg.indent_size);
            const innerRes = formatSql(innerIndent + innerRaw, cfg);
            const innerFormatted = innerRes.tokenSafe ? innerRes.formatted : innerIndent + innerRaw;
            let afterClose = "";
            if (closeIdx + 1 <= bs.endIdx) {
                afterClose =
                    " " +
                    sliceSpan(source, tokens, allTokens, { startIdx: closeIdx + 1, endIdx: bs.endIdx });
            }
            return `${jKw} (\n${innerFormatted}\n${" ".repeat(joinCol)})${afterClose}`;
        }
    }

    const jBody = sliceSpan(source, tokens, allTokens, jp.bodySpan);
    return `${jKw} ${jBody}`;
}

function renderFromAndJoins(fromKwIdx, fromBase, joins, fromIndent, source, tokens, allTokens, cfg) {
    const lines = [];
    const fromKw = applyKeywordCase(tokens[fromKwIdx].text, cfg.keyword_case);
    const fromPrefix = `${" ".repeat(fromIndent)}${fromKw} `;
    const baseText = fromBase ? sliceSpan(source, tokens, allTokens, fromBase) : "";

    if (joins.length === 0) {
        lines.push(`${fromPrefix}${baseText}`.trimEnd());
        return lines;
    }

    if (cfg.join.first_inline_with_from && baseText && !baseText.includes("\n")) {
        const joinCol =
            cfg.join.align_subsequent === "join_keyword"
                ? fromPrefix.length + baseText.length + 1
                : cfg.join.align_subsequent === "from_keyword"
                  ? fromIndent
                  : fromIndent + cfg.indent_size;
        lines.push(
            `${fromPrefix}${baseText} ${renderJoinPart(joins[0], joinCol, source, tokens, allTokens, cfg)}`
        );
        for (let k = 1; k < joins.length; k++) {
            lines.push(
                `${" ".repeat(joinCol)}${renderJoinPart(joins[k], joinCol, source, tokens, allTokens, cfg)}`
            );
        }
    } else {
        lines.push(`${fromPrefix}${baseText}`.trimEnd());
        const joinCol =
            cfg.join.align_subsequent === "from_keyword" ? fromIndent : fromIndent + cfg.indent_size;
        for (const jp of joins) {
            lines.push(
                `${" ".repeat(joinCol)}${renderJoinPart(jp, joinCol, source, tokens, allTokens, cfg)}`
            );
        }
    }
    return lines;
}

function renderWhereCondition(condSpan, baseCol, source, tokens, allTokens, cfg) {
    for (let idx = condSpan.startIdx; idx < condSpan.endIdx; idx++) {
        if (tokens[idx].upper === "(" && tokens[idx + 1].upper === "SELECT") {
            let pDepth = 1;
            let closeIdx = idx + 1;
            while (closeIdx <= condSpan.endIdx && pDepth > 0) {
                if (tokens[closeIdx].upper === "(") pDepth++;
                else if (tokens[closeIdx].upper === ")") {
                    pDepth--;
                    if (pDepth === 0) break;
                }
                closeIdx++;
            }
            if (closeIdx <= condSpan.endIdx && closeIdx > idx + 1) {
                const innerStart = tokens[idx + 1].start;
                const innerEnd = tokens[closeIdx - 1].stop + 1;
                const isMultiline = tokens[idx].line !== tokens[closeIdx].line;
                let hasWhereOrJoin = false;
                for (let k = idx + 1; k < closeIdx; k++) {
                    if (tokens[k].upper === "WHERE" || tokens[k].upper === "JOIN") {
                        hasWhereOrJoin = true;
                        break;
                    }
                }
                if (isMultiline || hasWhereOrJoin || innerEnd - innerStart > 60) {
                    let beforeOpen = "";
                    if (idx > condSpan.startIdx) {
                        beforeOpen =
                            sliceSpan(source, tokens, allTokens, { startIdx: condSpan.startIdx, endIdx: idx - 1 }) + " ";
                    }
                    const innerRaw = source.slice(innerStart, innerEnd).trim();
                    const innerIndent = " ".repeat(baseCol + cfg.indent_size);
                    const innerRes = formatSql(innerIndent + innerRaw, cfg);
                    const innerFormatted = innerRes.tokenSafe ? innerRes.formatted : innerIndent + innerRaw;
                    let afterClose = "";
                    if (closeIdx + 1 <= condSpan.endIdx) {
                        afterClose =
                            " " +
                            sliceSpan(source, tokens, allTokens, {
                                startIdx: closeIdx + 1,
                                endIdx: condSpan.endIdx,
                            });
                    }
                    return `${beforeOpen}(\n${innerFormatted}\n${" ".repeat(baseCol)})${afterClose}`;
                }
            }
        }
    }
    return sliceSpan(source, tokens, allTokens, condSpan);
}

function renderWhereClause(whereKwIdx, whereParts, whereIndent, source, tokens, allTokens, cfg) {
    const lines = [];
    const kwCase = cfg.keyword_case;
    const whereKw = applyKeywordCase(tokens[whereKwIdx].text, kwCase);
    const wherePrefix = `${" ".repeat(whereIndent)}${whereKw} `;
    const firstCond = renderWhereCondition(whereParts[0].condSpan, whereIndent, source, tokens, allTokens, cfg);

    if (whereParts.length === 1) {
        lines.push(`${wherePrefix}${firstCond}`);
        return lines;
    }

    if (cfg.where.first_and_inline && !firstCond.includes("\n")) {
        const andCol =
            cfg.where.align_subsequent_and === "and_keyword"
                ? wherePrefix.length + firstCond.length + 1
                : cfg.where.align_subsequent_and === "where_keyword"
                  ? whereIndent
                  : whereIndent + cfg.indent_size;
        const second = whereParts[1];
        const secondOp = applyKeywordCase(tokens[second.opTokenIdx].text, kwCase);
        const secondCond = renderWhereCondition(second.condSpan, andCol, source, tokens, allTokens, cfg);
        lines.push(`${wherePrefix}${firstCond} ${secondOp} ${secondCond}`);
        for (let k = 2; k < whereParts.length; k++) {
            const part = whereParts[k];
            const op = applyKeywordCase(tokens[part.opTokenIdx].text, kwCase);
            const cond = renderWhereCondition(part.condSpan, andCol, source, tokens, allTokens, cfg);
            lines.push(`${" ".repeat(andCol)}${op} ${cond}`);
        }
    } else {
        lines.push(`${wherePrefix}${firstCond}`);
        const andCol =
            cfg.where.align_subsequent_and === "where_keyword" ? whereIndent : whereIndent + cfg.indent_size;
        for (let k = 1; k < whereParts.length; k++) {
            const part = whereParts[k];
            const op = applyKeywordCase(tokens[part.opTokenIdx].text, kwCase);
            const cond = renderWhereCondition(part.condSpan, andCol, source, tokens, allTokens, cfg);
            lines.push(`${" ".repeat(andCol)}${op} ${cond}`);
        }
    }
    return lines;
}

function formatUpdateBlock(block, source, tokens, allTokens, cfg) {
    const kwCase = cfg.keyword_case;
    const ci = cfg.clause_indent;
    const stmtRootIndent = lineIndentOfPos(source, tokens[block.updateKwIdx].start);
    const cap = stmtRootIndent + ci.max_indent;
    const step = cfg.indent_size;
    let tier1, fromIndent, whereIndent;
    if (ci.dynamic_step) {
        tier1 = stmtRootIndent;
        fromIndent = Math.min(tier1 + step, cap);
        whereIndent = Math.min((block.fromKwIdx !== null ? fromIndent : tier1) + step, cap);
    } else {
        tier1 = Math.min(stmtRootIndent + ci.select, cap);
        fromIndent = Math.min(stmtRootIndent + ci.from, cap);
        whereIndent = Math.min(stmtRootIndent + ci.where, cap);
    }

    const lines = [];
    const updKw = applyKeywordCase(tokens[block.updateKwIdx].text, kwCase);
    const targetText = block.targetSpan ? sliceSpan(source, tokens, allTokens, block.targetSpan) : "";
    const setKw = block.setKwIdx !== null ? applyKeywordCase(tokens[block.setKwIdx].text, kwCase) : "SET";
    const headerPrefix = `${" ".repeat(tier1)}${updKw} ${targetText} ${setKw}`.trimEnd();

    if (block.setBody) {
        const [cStart, cEnd] = spanCharRange(tokens, block.setBody);
        if (hasLineComment(allTokens, cStart, cEnd)) {
            lines.push(`${headerPrefix} ${source.slice(cStart, cEnd).trim()}`);
        } else {
            const items = splitSelectItems(source, tokens, allTokens, block.setBody);
            if (items.length === 0) {
                lines.push(headerPrefix);
            } else {
                const contIndent = headerPrefix.length + 1;
                const maxCols = cfg.select_list.max_columns_per_line;
                let curLine = `${headerPrefix} ${items[0]}`;
                let curCount = 1;
                for (let i = 1; i < items.length; i++) {
                    const item = items[i];
                    const candidate = `${curLine}, ${item}`;
                    if (item.includes("\n") || curCount >= maxCols || candidate.length > cfg.max_line_length) {
                        lines.push(`${curLine},`);
                        curLine = `${" ".repeat(contIndent)}${item}`;
                        curCount = 1;
                    } else {
                        curLine = candidate;
                        curCount++;
                    }
                }
                lines.push(curLine);
            }
        }
    } else {
        lines.push(headerPrefix);
    }

    if (block.fromKwIdx !== null) {
        lines.push(
            ...renderFromAndJoins(
                block.fromKwIdx,
                block.fromBase,
                block.joins,
                fromIndent,
                source,
                tokens,
                allTokens,
                cfg
            )
        );
    }

    if (block.whereKwIdx !== null && block.whereParts.length > 0) {
        lines.push(
            ...renderWhereClause(
                block.whereKwIdx,
                block.whereParts,
                whereIndent,
                source,
                tokens,
                allTokens,
                cfg
            )
        );
    }

    const formatted = lines.join("\n");
    const tokStart = tokens[block.startIdx].start;
    const tokEnd = tokens[block.endIdx].stop + 1;
    const lineStart = source.lastIndexOf("\n", tokStart - 1) + 1;
    if (source.slice(lineStart, tokStart).trim() === "") {
        return [lineStart, tokEnd, formatted];
    }
    if (block.isInsertSelect) {
        let wsStart = tokStart;
        while (wsStart > lineStart && (source[wsStart - 1] === " " || source[wsStart - 1] === "\t")) {
            wsStart--;
        }
        return [wsStart, tokEnd, "\n" + formatted];
    }
    return [tokStart, tokEnd, formatted.replace(/^ +/, "")];
}

function formatDeleteBlock(block, source, tokens, allTokens, cfg) {
    const kwCase = cfg.keyword_case;
    const ci = cfg.clause_indent;
    const stmtRootIndent = lineIndentOfPos(source, tokens[block.deleteKwIdx].start);
    const cap = stmtRootIndent + ci.max_indent;
    const step = cfg.indent_size;
    let tier1, fromIndent, whereIndent;
    if (ci.dynamic_step) {
        tier1 = stmtRootIndent;
        fromIndent = Math.min(tier1 + step, cap);
        whereIndent = Math.min((block.fromKwIdx !== null ? fromIndent : tier1) + step, cap);
    } else {
        tier1 = Math.min(stmtRootIndent + ci.select, cap);
        fromIndent = Math.min(stmtRootIndent + ci.from, cap);
        whereIndent = Math.min(stmtRootIndent + ci.where, cap);
    }

    const delKw = applyKeywordCase(tokens[block.deleteKwIdx].text, kwCase);
    const targetText = block.targetSpan ? " " + sliceSpan(source, tokens, allTokens, block.targetSpan) : "";
    const lines = [`${" ".repeat(tier1)}${delKw}${targetText}`];

    if (block.fromKwIdx !== null) {
        lines.push(
            ...renderFromAndJoins(
                block.fromKwIdx,
                block.fromBase,
                block.joins,
                fromIndent,
                source,
                tokens,
                allTokens,
                cfg
            )
        );
    }

    if (block.whereKwIdx !== null && block.whereParts.length > 0) {
        lines.push(
            ...renderWhereClause(
                block.whereKwIdx,
                block.whereParts,
                whereIndent,
                source,
                tokens,
                allTokens,
                cfg
            )
        );
    }

    const formatted = lines.join("\n");
    const tokStart = tokens[block.startIdx].start;
    const tokEnd = tokens[block.endIdx].stop + 1;
    const lineStart = source.lastIndexOf("\n", tokStart - 1) + 1;
    if (source.slice(lineStart, tokStart).trim() === "") {
        return [lineStart, tokEnd, formatted];
    }
    if (block.isInsertSelect) {
        let wsStart = tokStart;
        while (wsStart > lineStart && (source[wsStart - 1] === " " || source[wsStart - 1] === "\t")) {
            wsStart--;
        }
        return [wsStart, tokEnd, "\n" + formatted];
    }
    return [tokStart, tokEnd, formatted.replace(/^ +/, "")];
}

function formatInsertColsBlock(block, source, tokens, allTokens, cfg) {
    if (cfg.select_list.mode === "preserve") return null;
    const [cStart, cEnd] = spanCharRange(tokens, block.colsSpan);
    if (hasLineComment(allTokens, cStart, cEnd)) return null;
    const items = splitSelectItems(source, tokens, allTokens, block.colsSpan);
    const maxCols = cfg.select_list.max_columns_per_line;
    if (items.length <= maxCols) return null;

    const insertIndent = lineIndentOfPos(source, tokens[block.insertKwIdx].start);
    const colIndent = " ".repeat(insertIndent + cfg.indent_size);
    const closeIndent = " ".repeat(insertIndent);

    const chunks = [];
    for (let start = 0; start < items.length; start += maxCols) {
        const group = items.slice(start, start + maxCols);
        const trailing = start + maxCols < items.length ? "," : "";
        chunks.push(`${colIndent}${group.join(", ")}${trailing}`);
    }

    const repl = "(\n" + chunks.join("\n") + `\n${closeIndent})`;
    return [tokens[block.openParenIdx].start, tokens[block.closeParenIdx].stop + 1, repl];
}

function commentsInRange(allTokens, charStart, charEnd) {
    const out = [];
    for (const t of allTokens) {
        if (t.stop < charStart) continue;
        if (t.start >= charEnd) break;
        if (t.isComment) out.push(t);
    }
    return out;
}

function formatProcParamsBlock(block, source, tokens, allTokens, cfg) {
    if (!cfg.format_proc_params || !block.params || block.params.length === 0) return null;

    const headerIndent = lineIndentOfPos(source, tokens[block.headerKwIdx].start);
    const paramIndent = " ".repeat(headerIndent + cfg.indent_size);

    // Case 1: Parenthesized parameter list — FUNCTION (...) or PROC (...)
    if (block.openParenIdx !== null && block.closeParenIdx !== null) {
        const openTok = tokens[block.openParenIdx];
        const closeTok = tokens[block.closeParenIdx];
        if (openTok.line === closeTok.line) {
            if (commentsInRange(allTokens, openTok.start, closeTok.stop + 1).length > 0) return null;
            const parts = block.params.map((item) => sliceSpan(source, tokens, allTokens, item.span));
            return [openTok.start, closeTok.stop + 1, `(${parts.join(", ")})`];
        }

        const lines = [];
        const leadCmts = commentsInRange(allTokens, openTok.stop + 1, tokens[block.params[0].span.startIdx].start);
        let openLine = "(";
        const leadNext = [];
        for (const c of leadCmts) {
            if (c.line === openTok.line) openLine += " " + c.text;
            else leadNext.push(c);
        }
        lines.push(openLine);
        for (const c of leadNext) lines.push(`${paramIndent}${c.text}`);

        for (let idx = 0; idx < block.params.length; idx++) {
            const item = block.params[idx];
            const pText = sliceSpan(source, tokens, allTokens, item.span);
            const comma = item.commaIdx !== null ? "," : "";
            const anchorTok = item.commaIdx !== null ? tokens[item.commaIdx] : tokens[item.span.endIdx];
            const nextStart =
                idx + 1 < block.params.length ? tokens[block.params[idx + 1].span.startIdx].start : closeTok.start;
            const gapCmts = commentsInRange(allTokens, anchorTok.stop + 1, nextStart);
            const sameLine = gapCmts.filter((c) => c.line === anchorTok.line);
            const nextLines = gapCmts.filter((c) => c.line > anchorTok.line);
            let line = `${paramIndent}${pText}${comma}`;
            if (sameLine.length > 0) line += " " + sameLine.map((c) => c.text).join(" ");
            lines.push(line);
            for (const c of nextLines) lines.push(`${paramIndent}${c.text}`);
        }

        lines.push(`${" ".repeat(headerIndent)})`);
        return [openTok.start, closeTok.stop + 1, lines.join("\n")];
    }

    // Case 2: Unparenthesized parameter list — PROC[EDURE]
    const firstTok = tokens[block.params[0].span.startIdx];
    const lastTok = tokens[block.params[block.params.length - 1].span.endIdx];
    const headerTok = tokens[block.headerKwIdx];

    if (
        block.params.length === 1 &&
        headerTok.line === firstTok.line &&
        block.asKwIdx !== null &&
        tokens[block.asKwIdx].line === lastTok.line
    ) {
        const repl = sliceSpan(source, tokens, allTokens, block.params[0].span);
        return [firstTok.start, lastTok.stop + 1, repl];
    }

    const lines = [];
    for (let idx = 0; idx < block.params.length; idx++) {
        const item = block.params[idx];
        const pText = sliceSpan(source, tokens, allTokens, item.span);
        const comma = item.commaIdx !== null ? "," : "";
        let line = `${paramIndent}${pText}${comma}`;
        if (idx + 1 < block.params.length) {
            const anchorTok = item.commaIdx !== null ? tokens[item.commaIdx] : tokens[item.span.endIdx];
            const nextStart = tokens[block.params[idx + 1].span.startIdx].start;
            const gapCmts = commentsInRange(allTokens, anchorTok.stop + 1, nextStart);
            const sameLine = gapCmts.filter((c) => c.line === anchorTok.line);
            const nextLines = gapCmts.filter((c) => c.line > anchorTok.line);
            if (sameLine.length > 0) line += " " + sameLine.map((c) => c.text).join(" ");
            lines.push(line);
            for (const c of nextLines) lines.push(`${paramIndent}${c.text}`);
        } else {
            lines.push(line);
        }
    }

    const formatted = lines.join("\n");
    const lineStart = source.lastIndexOf("\n", firstTok.start - 1) + 1;
    if (source.slice(lineStart, firstTok.start).trim() === "") {
        return [lineStart, lastTok.stop + 1, formatted];
    }
    let wsStart = firstTok.start;
    while (wsStart > lineStart && (source[wsStart - 1] === " " || source[wsStart - 1] === "\t")) {
        wsStart--;
    }
    return [wsStart, lastTok.stop + 1, "\n" + formatted];
}

function formatBlock(block, source, tokens, allTokens, cfg) {
    const kwCase = cfg.keyword_case;
    const ci = cfg.clause_indent;

    let stmtRootIndent;
    let baseIndent;
    if (block.isInsertSelect && block.insertKwIdx !== null) {
        stmtRootIndent = lineIndentOfPos(source, tokens[block.insertKwIdx].start);
        baseIndent = stmtRootIndent + ci.insert_select_offset;
    } else {
        stmtRootIndent = lineIndentOfPos(source, tokens[block.selectKwIdx].start);
        baseIndent = stmtRootIndent;
    }

    const cap = stmtRootIndent + ci.max_indent;
    const step = cfg.indent_size;
    let selectIndent, intoIndent, fromIndent, whereIndent, groupIndent, havingIndent, orderIndent;
    if (ci.dynamic_step) {
        let cur = Math.min(baseIndent, cap);
        selectIndent = cur;
        if (block.intoKwIdx !== null && block.intoBody) {
            cur = Math.min(cur + step, cap);
            intoIndent = cur;
        } else {
            intoIndent = cur;
        }
        if (block.fromKwIdx !== null) {
            cur = Math.min(cur + step, cap);
            fromIndent = cur;
        } else {
            fromIndent = cur;
        }
        const postFrom = Math.min(cur + step, cap);
        whereIndent = postFrom;
        groupIndent = postFrom;
        havingIndent = postFrom;
        orderIndent = postFrom;
    } else {
        selectIndent = Math.min(baseIndent + ci.select, cap);
        intoIndent = Math.min(baseIndent + ci.into, cap);
        fromIndent = Math.min(baseIndent + ci.from, cap);
        whereIndent = Math.min(baseIndent + ci.where, cap);
        groupIndent = Math.min(baseIndent + ci.group_by, cap);
        havingIndent = Math.min(baseIndent + ci.having, cap);
        orderIndent = Math.min(baseIndent + ci.order_by, cap);
    }

    const lines = [];

    // 1. SELECT
    const selectKw = applyKeywordCase(tokens[block.selectKwIdx].text, kwCase);
    lines.push(...formatSelectList(source, tokens, allTokens, selectKw, block.selectBody, selectIndent, cfg));

    // 2. INTO
    if (block.intoKwIdx !== null && block.intoBody) {
        const intoKw = applyKeywordCase(tokens[block.intoKwIdx].text, kwCase);
        const intoText = sliceSpan(source, tokens, allTokens, block.intoBody);
        lines.push(`${" ".repeat(intoIndent)}${intoKw} ${intoText}`);
    }

    // 3. FROM + JOIN
    if (block.fromKwIdx !== null) {
        lines.push(
            ...renderFromAndJoins(
                block.fromKwIdx,
                block.fromBase,
                block.joins,
                fromIndent,
                source,
                tokens,
                allTokens,
                cfg
            )
        );
    }

    // 4. WHERE + AND
    if (block.whereKwIdx !== null && block.whereParts.length > 0) {
        lines.push(
            ...renderWhereClause(
                block.whereKwIdx,
                block.whereParts,
                whereIndent,
                source,
                tokens,
                allTokens,
                cfg
            )
        );
    }

    // 5. GROUP BY
    if (block.groupByKw && block.groupByBody) {
        const gbKw = applyKeywordCase(sliceSpan(source, tokens, allTokens, block.groupByKw), kwCase);
        const gbBody = sliceSpan(source, tokens, allTokens, block.groupByBody);
        lines.push(`${" ".repeat(groupIndent)}${gbKw} ${gbBody}`);
    }

    // 6. HAVING
    if (block.havingKwIdx !== null && block.havingBody) {
        const hvKw = applyKeywordCase(tokens[block.havingKwIdx].text, kwCase);
        const hvBody = sliceSpan(source, tokens, allTokens, block.havingBody);
        lines.push(`${" ".repeat(havingIndent)}${hvKw} ${hvBody}`);
    }

    // 7. ORDER BY
    if (block.orderByKw && block.orderByBody) {
        const obKw = applyKeywordCase(sliceSpan(source, tokens, allTokens, block.orderByKw), kwCase);
        const obBody = sliceSpan(source, tokens, allTokens, block.orderByBody);
        lines.push(`${" ".repeat(orderIndent)}${obKw} ${obBody}`);
    }

    const formatted = lines.join("\n");
    const tokStart = tokens[block.startIdx].start;
    const tokEnd = tokens[block.endIdx].stop + 1;
    const lineStart = source.lastIndexOf("\n", tokStart - 1) + 1;

    if (source.slice(lineStart, tokStart).trim() === "") {
        return [lineStart, tokEnd, formatted];
    }
    if (block.isInsertSelect) {
        let wsStart = tokStart;
        while (wsStart > lineStart && (source[wsStart - 1] === " " || source[wsStart - 1] === "\t")) {
            wsStart--;
        }
        return [wsStart, tokEnd, "\n" + formatted];
    }
    return [tokStart, tokEnd, formatted.replace(/^ +/, "")];
}

/**
 * Format T-SQL source string according to config.
 * @param {string} sql
 * @param {object} [rawConfig]
 * @returns {{formatted: string, changed: boolean, blocksFormatted: number, tokenSafe: boolean, error: string}}
 */
function formatSql(sql, rawConfig) {
    const cfg = normalizeSqlFormatConfig(rawConfig);
    if (!sql || !sql.trim()) {
        return { formatted: sql, changed: false, blocksFormatted: 0, tokenSafe: true, error: "" };
    }

    const crlfCount = (sql.match(/\r\n/g) || []).length;
    const lfCount = (sql.match(/\n/g) || []).length - crlfCount;
    const eol = crlfCount > 0 && crlfCount >= lfCount ? "\r\n" : "\n";
    const work = sql.replace(/\r\n/g, "\n");

    const allToks = tokenize(work);
    const cToks = codeTokens(allToks);
    if (cToks.length === 0) {
        return { formatted: sql, changed: false, blocksFormatted: 0, tokenSafe: true, error: "" };
    }

    const blocks = parseStatementBlocks(cToks, cfg.where.break_or);
    const edits = [];
    for (const blk of blocks) {
        let edit = null;
        if (blk.kind === "select") edit = formatBlock(blk, work, cToks, allToks, cfg);
        else if (blk.kind === "update") edit = formatUpdateBlock(blk, work, cToks, allToks, cfg);
        else if (blk.kind === "delete") edit = formatDeleteBlock(blk, work, cToks, allToks, cfg);
        else if (blk.kind === "insert_cols") edit = formatInsertColsBlock(blk, work, cToks, allToks, cfg);
        else if (blk.kind === "proc_params") edit = formatProcParamsBlock(blk, work, cToks, allToks, cfg);
        if (!edit) continue;
        const [cStart, cEnd, repl] = edit;
        if (cfg.safety.preserve_comments) {
            const origCmts = tokenize(work.slice(cStart, cEnd))
                .filter((t) => t.isComment)
                .map((t) => t.text);
            if (origCmts.length > 0) {
                const newCmts = tokenize(repl)
                    .filter((t) => t.isComment)
                    .map((t) => t.text);
                if (origCmts.length !== newCmts.length || origCmts.some((c, idx) => c !== newCmts[idx])) {
                    continue;
                }
            }
        }
        edits.push([cStart, cEnd, repl]);
    }

    edits.sort((a, b) => b[0] - a[0]);
    let out = work;
    for (const [s, e, repl] of edits) {
        out = out.slice(0, s) + repl + out.slice(e);
    }

    if (edits.length > 0 && cfg.safety.verify_tokens) {
        const ignoreCase = cfg.keyword_case !== "preserve";
        if (!verifyTokenEquivalence(work, out, ignoreCase)) {
            return {
                formatted: sql,
                changed: false,
                blocksFormatted: 0,
                tokenSafe: false,
                error: "Token-equality guard failed: giữ nguyên nội dung gốc để bảo toàn logic SQL.",
            };
        }
    }

    let dynCount = 0;
    if (cfg.format_dynamic_sql) {
        [out, dynCount] = formatDynamicSqlBlocks(out, cfg, formatSql);
    }

    const totalBlocks = edits.length + dynCount;
    if (totalBlocks === 0) {
        return { formatted: sql, changed: false, blocksFormatted: 0, tokenSafe: true, error: "" };
    }

    if (eol !== "\n") {
        out = out.replace(/\n/g, eol);
    }

    return {
        formatted: out,
        changed: out !== sql,
        blocksFormatted: totalBlocks,
        tokenSafe: true,
        error: "",
    };
}

module.exports = {
    formatSql,
};
