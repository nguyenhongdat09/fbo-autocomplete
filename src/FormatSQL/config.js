/**
 * Configuration schema and normalizer for FBO FormatSQL.
 * Matches sql_format.json schema from fastbusiness-mcp.
 */

const DEFAULT_SQL_FORMAT_CONFIG = {
    enabled: true,
    indent_size: 4,
    max_line_length: 120,
    keyword_case: "preserve", // "preserve" | "upper" | "lower"
    format_dynamic_sql: true,
    format_proc_params: true,
    clause_indent: {
        dynamic_step: true,
        select: 0,
        into: 4,
        from: 8,
        where: 12,
        group_by: 12,
        having: 12,
        order_by: 12,
        insert_select_offset: 0,
        max_indent: 12,
    },
    join: {
        first_inline_with_from: true,
        align_subsequent: "join_keyword", // "join_keyword" | "from_keyword" | "indent"
    },
    where: {
        first_and_inline: true,
        align_subsequent_and: "and_keyword", // "and_keyword" | "where_keyword" | "indent"
        break_or: false,
    },
    select_list: {
        mode: "wrap", // "wrap" | "one_per_line" | "preserve"
        max_columns_per_line: 5,
        wrap_by_line_length: false,
        case_on_own_line: true,
        align_continuation: "first_column", // "first_column" | "indent"
    },
    safety: {
        verify_tokens: true,
        preserve_comments: true,
    },
};

function asInt(val, fallback) {
    const n = Number(val);
    return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

function asEnum(val, allowed, fallback) {
    const s = String(val || "").trim().toLowerCase();
    return allowed.includes(s) ? s : fallback;
}

/**
 * Merge partial user config object with defaults.
 * @param {object} [raw]
 */
function normalizeSqlFormatConfig(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const d = DEFAULT_SQL_FORMAT_CONFIG;
    const ci = src.clause_indent && typeof src.clause_indent === "object" ? src.clause_indent : {};
    const jn = src.join && typeof src.join === "object" ? src.join : {};
    const wh = src.where && typeof src.where === "object" ? src.where : {};
    const sl = src.select_list && typeof src.select_list === "object" ? src.select_list : {};
    const sf = src.safety && typeof src.safety === "object" ? src.safety : {};

    return {
        enabled: src.enabled !== undefined ? Boolean(src.enabled) : d.enabled,
        indent_size: Math.max(1, asInt(src.indent_size, d.indent_size)),
        max_line_length: Math.max(40, asInt(src.max_line_length, d.max_line_length)),
        keyword_case: asEnum(src.keyword_case, ["preserve", "upper", "lower"], d.keyword_case),
        format_dynamic_sql:
            src.format_dynamic_sql !== undefined ? Boolean(src.format_dynamic_sql) : d.format_dynamic_sql,
        format_proc_params:
            src.format_proc_params !== undefined ? Boolean(src.format_proc_params) : d.format_proc_params,
        clause_indent: {
            dynamic_step:
                ci.dynamic_step !== undefined ? Boolean(ci.dynamic_step) : d.clause_indent.dynamic_step,
            select: asInt(ci.select, d.clause_indent.select),
            into: asInt(ci.into, d.clause_indent.into),
            from: asInt(ci.from, d.clause_indent.from),
            where: asInt(ci.where, d.clause_indent.where),
            group_by: asInt(ci.group_by, d.clause_indent.group_by),
            having: asInt(ci.having, d.clause_indent.having),
            order_by: asInt(ci.order_by, d.clause_indent.order_by),
            insert_select_offset: asInt(ci.insert_select_offset, d.clause_indent.insert_select_offset),
            max_indent: asInt(ci.max_indent, d.clause_indent.max_indent),
        },
        join: {
            first_inline_with_from:
                jn.first_inline_with_from !== undefined
                    ? Boolean(jn.first_inline_with_from)
                    : d.join.first_inline_with_from,
            align_subsequent: asEnum(
                jn.align_subsequent,
                ["join_keyword", "from_keyword", "indent"],
                d.join.align_subsequent
            ),
        },
        where: {
            first_and_inline:
                wh.first_and_inline !== undefined ? Boolean(wh.first_and_inline) : d.where.first_and_inline,
            align_subsequent_and: asEnum(
                wh.align_subsequent_and,
                ["and_keyword", "where_keyword", "indent"],
                d.where.align_subsequent_and
            ),
            break_or: wh.break_or !== undefined ? Boolean(wh.break_or) : d.where.break_or,
        },
        select_list: {
            mode: asEnum(sl.mode, ["wrap", "one_per_line", "preserve"], d.select_list.mode),
            max_columns_per_line: Math.max(1, asInt(sl.max_columns_per_line, d.select_list.max_columns_per_line)),
            wrap_by_line_length:
                sl.wrap_by_line_length !== undefined
                    ? Boolean(sl.wrap_by_line_length)
                    : d.select_list.wrap_by_line_length,
            case_on_own_line:
                sl.case_on_own_line !== undefined
                    ? Boolean(sl.case_on_own_line)
                    : d.select_list.case_on_own_line,
            align_continuation: asEnum(
                sl.align_continuation,
                ["first_column", "indent"],
                d.select_list.align_continuation
            ),
        },
        safety: {
            verify_tokens: sf.verify_tokens !== undefined ? Boolean(sf.verify_tokens) : d.safety.verify_tokens,
            preserve_comments:
                sf.preserve_comments !== undefined ? Boolean(sf.preserve_comments) : d.safety.preserve_comments,
        },
    };
}

module.exports = {
    DEFAULT_SQL_FORMAT_CONFIG,
    normalizeSqlFormatConfig,
};
