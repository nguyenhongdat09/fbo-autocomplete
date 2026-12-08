/**
 * Đọc "cấu hình ẩn" của lưới: các cột mà Grid\\Config\\Fields\\<Tên>.xml và nhóm trong
 * Grid\\Config\\Initialize.xml ghép thêm vào controller. Module không phụ thuộc vscode.
 */
const fs = require('fs');
const path = require('path');
const entityResolver = require('../entityResolver');

const MAX_DEPTH = 20;
// Phần thuộc tính của một thẻ, cho phép ký tự '>' nằm trong giá trị
const ATTRS = `((?:[^>"']|"[^"]*"|'[^']*')*?)`;

function blankKeepLines(text) {
    return text.replace(/[^\n]/g, ' ');
}

function stripCommentsAndDoctype(text) {
    return text
        .replace(/(<!\[CDATA\[[\s\S]*?\]\]>)|<!--[\s\S]*?-->/g, (match, cdata) => cdata || blankKeepLines(match))
        .replace(/<!DOCTYPE\s+[\w-]+[^\[>]*(?:\[[\s\S]*?\]\s*)?>/i, blankKeepLines);
}

function countLines(text, end = text.length) {
    let count = 0;
    for (let i = text.indexOf('\n'); i !== -1 && i < end; i = text.indexOf('\n', i + 1)) count++;
    return count;
}

/**
 * Bung entity của một đoạn XML, giữ lại bảng ánh xạ vị trí -> (file, dòng) gốc.
 * @returns {{ text: string, locate: (offset: number) => { file: string, line: number } }}
 */
function expandWithSource(source_text, file_path, entities) {
    const segments = [];
    let output = '';

    function append(raw, file, first_line, from, to) {
        if (to <= from) return;
        const piece = raw.slice(from, to);
        segments.push({ start: output.length, file, line: first_line + countLines(raw, from), piece });
        output += piece;
    }

    function walk(text, file, first_line, stack) {
        const raw = stripCommentsAndDoctype(text);
        const token_re = /<!\[CDATA\[[\s\S]*?\]\]>|&([A-Za-z_][\w.-]*);/g;
        let copied = 0;
        let match;

        while ((match = token_re.exec(raw)) !== null) {
            const name = match[1];
            const decl = name && Object.prototype.hasOwnProperty.call(entities, name) ? entities[name] : null;
            if (!decl || stack.includes(name) || stack.length >= MAX_DEPTH) continue;

            let content = decl.value || '';
            let content_file = decl.sourceFile || file;
            let content_line = decl.line || 1;
            if (decl.systemUrl) {
                try {
                    content = entityResolver.readFileContent(content_file);
                    content_line = 1;
                } catch (err) {
                    continue;
                }
            }

            append(raw, file, first_line, copied, match.index);
            walk(content, content_file, content_line, stack.concat(name));
            copied = token_re.lastIndex;
        }
        append(raw, file, first_line, copied, raw.length);
    }

    walk(source_text, file_path, 1, []);

    function locate(offset) {
        let low = 0;
        let high = segments.length - 1;
        while (low < high) {
            const mid = (low + high + 1) >> 1;
            if (segments[mid].start <= offset) low = mid;
            else high = mid - 1;
        }
        const segment = segments[low];
        if (!segment) return { file: file_path, line: 1 };
        return { file: segment.file, line: segment.line + countLines(segment.piece, offset - segment.start) };
    }

    return { text: output, locate };
}

function getAttr(attrs, name) {
    const match = attrs.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(["'])([\\s\\S]*?)\\1`));
    return match ? match[2] : '';
}

/** Danh sách phần tử <tag> trong text, kèm vị trí tuyệt đối */
function findElements(text, tag, base_offset = 0) {
    const re = new RegExp(`<${tag}(?=[\\s/>])${ATTRS}(?:/>|>([\\s\\S]*?)</${tag}\\s*>)`, 'g');
    const result = [];
    let match;
    while ((match = re.exec(text)) !== null) {
        const body = match[2] || '';
        const close_length = match[2] === undefined ? 0 : match[0].length - match[0].lastIndexOf('</');
        result.push({
            attrs: match[1],
            body,
            offset: base_offset + match.index,
            body_offset: base_offset + match.index + match[0].length - close_length - body.length
        });
    }
    return result;
}

/** Đọc <fields>, <views>, <queries> trong một khối cấu hình (file Fields hoặc một <group>) */
function parseConfigBlock(text, base_offset, locate) {
    const fields = [];
    const fields_block = findElements(text, 'fields', base_offset)[0];
    if (fields_block) {
        for (const element of findElements(fields_block.body, 'field', fields_block.body_offset)) {
            const name = getAttr(element.attrs, 'name');
            if (!name) continue;
            const header = findElements(element.body, 'header')[0];
            fields.push({
                name,
                header_v: header ? getAttr(header.attrs, 'v') : '',
                header_e: header ? getAttr(header.attrs, 'e') : '',
                width: getAttr(element.attrs, 'width'),
                type: getAttr(element.attrs, 'type'),
                alias_name: getAttr(element.attrs, 'aliasName'),
                external: getAttr(element.attrs, 'external') === 'true',
                hidden: getAttr(element.attrs, 'hidden') === 'true',
                aggregate: getAttr(element.attrs, 'aggregate'),
                ...locate(element.offset)
            });
        }
    }

    const view_names = new Set();
    let arrangement = '';
    const views_block = findElements(text, 'views', base_offset)[0];
    if (views_block) {
        for (const view of findElements(views_block.body, 'view', views_block.body_offset)) {
            if (getAttr(view.attrs, 'id') !== 'Grid') continue;
            arrangement = getAttr(view.attrs, 'arrangement') || arrangement;
            for (const element of findElements(view.body, 'field')) {
                view_names.add(getAttr(element.attrs, 'name'));
            }
        }
    }

    const query_events = [];
    for (const query of findElements(text, 'query', base_offset)) {
        const event = getAttr(query.attrs, 'event');
        if (event) query_events.push({ event, ...locate(query.offset) });
    }

    return { fields, view_names, arrangement, query_events };
}

/** "a:%a(b);c:%l0" -> Map { a => {position:'after', anchor:'b'}, c => {position:'last'} } */
function parseArrangement(arrangement) {
    const rules = new Map();
    for (const part of arrangement.split(';')) {
        const match = part.trim().match(/^([^:]+):%(?:(a|b)\((.+)\)|l0)$/);
        if (!match) continue;
        const position = match[2] === 'a' ? 'after' : match[2] === 'b' ? 'before' : 'last';
        rules.set(match[1].trim(), { position, anchor: (match[3] || '').trim() });
    }
    return rules;
}

function expandFile(file_path, source_text) {
    const entities = entityResolver.getEntitiesForFile(file_path) || {};
    const text = source_text !== undefined ? source_text : entityResolver.readFileContent(file_path);
    return expandWithSource(text, file_path, entities);
}

function readFieldsConfig(file_path) {
    if (!fs.existsSync(file_path)) return null;
    const expanded = expandFile(file_path);
    return { file: file_path, ...parseConfigBlock(expanded.text, 0, expanded.locate) };
}

function readGroupConfig(file_path, controller_name) {
    if (!fs.existsSync(file_path)) return null;
    const expanded = expandFile(file_path);
    const wanted = controller_name.toLowerCase();

    const controller = findElements(expanded.text, 'controller')
        .find(element => getAttr(element.attrs, 'name').toLowerCase() === wanted);
    if (!controller) return null;

    const group_id = getAttr(controller.attrs, 'group');
    const group = findElements(expanded.text, 'group').find(element => getAttr(element.attrs, 'id') === group_id);
    const block = group
        ? parseConfigBlock(group.body, group.body_offset, expanded.locate)
        : { fields: [], view_names: new Set(), arrangement: '', query_events: [] };

    return {
        group_id,
        group_found: !!group,
        declared_at: expanded.locate(controller.offset),
        group_at: group ? expanded.locate(group.offset) : null,
        ...block
    };
}

/**
 * Thứ tự cột cuối cùng: view controller -> view Config\\Fields -> view nhóm, sau đó áp arrangement
 * lần lượt từ trái sang phải. Cột hoặc mốc không tồn tại thì cột đứng yên.
 */
function arrangeColumns(controller_columns, config_columns, rules) {
    const columns = [...new Set([...controller_columns, ...config_columns])];
    // %l0 neo vào cột cuối của controller; các cột %l0 kế tiếp nối sau nhau để giữ thứ tự khai
    let tail = controller_columns[controller_columns.length - 1];

    for (const [name, rule] of rules) {
        const anchor = rule.position === 'last' ? tail : rule.anchor;
        if (anchor === name || !columns.includes(name) || !columns.includes(anchor)) continue;

        columns.splice(columns.indexOf(name), 1);
        columns.splice(columns.indexOf(anchor) + (rule.position === 'before' ? 0 : 1), 0, name);
        if (rule.position === 'last') tail = name;
    }
    return columns;
}

/**
 * Gộp cấu hình ẩn của một lưới theo thứ tự ưu tiên: controller > Config\\Fields > nhóm Initialize.
 * @param {string} grid_file_path - File Grid\\<Tên>.xml
 * @param {string} source_text - Nội dung hiện tại của controller
 */
function readGridConfig(grid_file_path, source_text) {
    const controller_name = path.basename(grid_file_path, path.extname(grid_file_path));
    const config_dir = path.join(path.dirname(grid_file_path), 'Config');
    const warnings = [];

    function safeRead(label, read) {
        try {
            return read();
        } catch (err) {
            warnings.push(`${label}: ${err.message}`);
            return null;
        }
    }

    const own = safeRead('Controller', () => {
        const expanded = expandFile(grid_file_path, source_text);
        return parseConfigBlock(expanded.text, 0, expanded.locate);
    });
    const from_fields = safeRead('Config\\Fields', () =>
        readFieldsConfig(path.join(config_dir, 'Fields', `${controller_name}.xml`)));
    const from_group = safeRead('Config\\Initialize.xml', () =>
        readGroupConfig(path.join(config_dir, 'Initialize.xml'), controller_name));

    const view_names = new Set();
    for (const block of [own, from_fields, from_group]) {
        if (block) block.view_names.forEach(name => view_names.add(name));
    }

    const arrangement = (from_fields && from_fields.arrangement) || (from_group && from_group.arrangement) || '';
    const rules = parseArrangement(arrangement);
    const taken = new Map((own ? own.fields : []).map(field => [field.name, 'controller']));

    function markFields(block, origin) {
        if (!block) return;
        for (const field of block.fields) {
            field.overridden_by = taken.get(field.name) || '';
            field.shown = view_names.has(field.name);
            field.rule = rules.get(field.name) || null;
            if (!field.overridden_by) taken.set(field.name, origin);
        }
    }
    markFields(from_fields, 'fields');
    markFields(from_group, 'group');

    // Luật dời các cột không do cấu hình khai báo (cột của controller)
    const config_names = new Set();
    for (const block of [from_fields, from_group]) {
        if (block) block.fields.filter(field => !field.overridden_by).forEach(field => config_names.add(field.name));
    }
    const moved_columns = [...rules]
        .filter(([name]) => !config_names.has(name) && taken.has(name))
        .map(([name, rule]) => ({ name, ...rule }));

    const controller_columns = own ? [...own.view_names] : [];
    const config_columns = [from_fields, from_group].flatMap(block => (block ? [...block.view_names] : []));
    // Thuộc tính của cột lấy từ khai báo thắng (controller > Config\\Fields > nhóm)
    const definitions = new Map();
    for (const block of [own, from_fields, from_group]) {
        if (!block) continue;
        for (const field of block.fields) {
            if (!definitions.has(field.name)) definitions.set(field.name, field);
        }
    }
    const merged_columns = arrangeColumns(controller_columns, config_columns, rules).map(name => {
        const field = definitions.get(name);
        return {
            name,
            from_config: !controller_columns.includes(name),
            hidden: !!field && (field.hidden || field.width === '0'),
            location: field ? { file: field.file, line: field.line } : null
        };
    });

    return { controller_name, from_fields, from_group, moved_columns, merged_columns, warnings };
}

module.exports = {
    readGridConfig,
    parseArrangement,
    arrangeColumns,
    expandWithSource
};
