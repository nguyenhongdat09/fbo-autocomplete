const vscode = require('vscode');
const path = require('path');
const { readGridConfig } = require('./GridConfigReader');

const OPEN_COMMAND = 'fbo-autocomplete.openGridConfigSource';
// Chỉ file .xml nằm trực tiếp trong Controllers\Grid (không tính Grid\Config)
const GRID_FILE_RE = /[\\/]Controllers[\\/]Grid[\\/][^\\/]+\.xml$/i;

function escapeCell(value) {
    return String(value)
        .replace(/\r?\n/g, ' ')
        .replace(/[\\`*_{}\[\]()<>#|~]/g, '\\$&')
        .replace(/\$\(/g, '\\$(');
}

function openLink(label, location) {
    const args = encodeURIComponent(JSON.stringify([location.file, location.line]));
    return `[${label}](command:${OPEN_COMMAND}?${args})`;
}

function describeRule(rule) {
    if (!rule) return '';
    if (rule.position === 'last') return 'sau cột cuối của controller';
    return `${rule.position === 'after' ? 'sau' : 'trước'} ${escapeCell(rule.anchor)}`;
}

function describeNote(field) {
    const notes = [];
    if (field.overridden_by === 'controller') notes.push('⚠ trùng controller, bị bỏ qua');
    else if (field.overridden_by) notes.push('⚠ trùng Config/Fields, bị bỏ qua');
    else if (!field.shown) notes.push('không có trong view (chỉ tham chiếu)');
    if (field.hidden) notes.push('hidden');
    if (field.external) notes.push('external');
    if (field.alias_name) notes.push(`alias ${field.alias_name}`);
    if (field.type) notes.push(field.type);
    if (field.aggregate) notes.push(`aggregate ${field.aggregate}`);
    return escapeCell(notes.join(', '));
}

function renderSection(title, block) {
    const lines = [title, ''];
    if (block.fields.length === 0) {
        lines.push('*Không thêm cột nào (không khai báo hoặc công tắc đang tắt).*', '');
    } else {
        lines.push('| Cột | Tiêu đề | Rộng | Vị trí | Ghi chú |', '|:--|:--|--:|:--|:--|');
        for (const field of block.fields) {
            lines.push(`| ${openLink(escapeCell(field.name), field)} | ${escapeCell(field.header_v || field.header_e)} `
                + `| ${escapeCell(field.width)} | ${describeRule(field.rule)} | ${describeNote(field)} |`);
        }
        lines.push('');
    }
    if (block.query_events.length > 0) {
        const queries = block.query_events.map(query => openLink(escapeCell(query.event), query));
        lines.push(`Vá query: ${queries.join(' · ')}`, '');
    }
    return lines.join('\n');
}

function renderColumnOrder(columns) {
    const items = columns.map((column, index) => {
        let label = escapeCell(column.name);
        if (column.location) label = openLink(label, column.location);
        if (column.from_config) label = `**${label}**`;
        if (column.hidden) label = `~~${label}~~`;
        return `${index + 1}.&nbsp;${label}`;
    });
    return [
        `**Thứ tự cột sau khi gộp** (${columns.length} cột — in đậm: từ cấu hình, gạch ngang: ẩn)`,
        items.join(' · ')
    ].join('\n\n');
}

function renderMarkdown(config) {
    const { controller_name, from_fields, from_group, moved_columns, merged_columns, warnings } = config;
    const parts = [`**Cấu hình ẩn của lưới \`${controller_name}\`**`];

    if (from_fields) {
        const title = `$(file) ${openLink(`Config/Fields/${escapeCell(path.basename(from_fields.file))}`,
            { file: from_fields.file, line: 1 })}`;
        parts.push(renderSection(title, from_fields));
    }

    if (from_group) {
        const title = `$(symbol-namespace) Initialize.xml · `
            + openLink(`nhóm ${escapeCell(from_group.group_id)}`, from_group.group_at || from_group.declared_at)
            + ` · ${openLink('khai báo controller', from_group.declared_at)}`;
        parts.push(from_group.group_found
            ? renderSection(title, from_group)
            : `${title}\n\n⚠ Không tìm thấy \`<group>\` tương ứng.`);
    }

    if (!from_fields && !from_group) {
        parts.push('Không có cột nào từ `Config/Fields` hoặc `Config/Initialize.xml`.');
    }

    if (moved_columns.length > 0) {
        const moved = moved_columns.map(column => `${escapeCell(column.name)} → ${describeRule(column)}`);
        parts.push(`Dời cột controller: ${moved.join('; ')}`);
    }

    // Không có cấu hình thì thứ tự chính là view của controller, không cần lặp lại
    if ((from_fields || from_group) && merged_columns.length > 0) {
        parts.push(renderColumnOrder(merged_columns));
    }

    for (const warning of warnings) {
        parts.push(`⚠ ${escapeCell(warning)}`);
    }

    return parts.join('\n\n');
}

class GridConfigHoverProvider {
    /**
     * @param {vscode.TextDocument} document
     * @param {vscode.Position} position
     */
    provideHover(document, position) {
        if (!GRID_FILE_RE.test(document.uri.fsPath)) return null;

        const range = document.getWordRangeAtPosition(position, /<\/fields\s*>/);
        if (!range) return null;

        const config = readGridConfig(document.uri.fsPath, document.getText());
        const markdown = new vscode.MarkdownString(renderMarkdown(config), true);
        // Chỉ cho phép đúng lệnh mở file nguồn vì nội dung hover lấy từ file dự án
        markdown.isTrusted = { enabledCommands: [OPEN_COMMAND] };
        return new vscode.Hover(markdown, range);
    }
}

module.exports = {
    GridConfigHoverProvider,
    OPEN_COMMAND,
    renderMarkdown
};
