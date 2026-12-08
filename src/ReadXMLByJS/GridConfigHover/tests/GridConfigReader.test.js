// Chạy: node src/ReadXMLByJS/GridConfigHover/tests/GridConfigReader.test.js
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Module = require('module');

const load = Module._load;
Module._load = function (request, ...args) {
    if (request === 'vscode') return {};
    return load.call(this, request, ...args);
};
const { readGridConfig, parseArrangement, arrangeColumns } = require('../GridConfigReader');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'grid-config-'));
const grid = path.join(root, 'Controllers', 'Grid');

function put(relative, content) {
    const file = path.join(grid, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content.replace(/\n/g, '\r\n'));
}

put('Demo.xml', `<grid><fields>
<field name="so_ct"/>
<field name="status"/>
</fields><views><view id="Grid"><field name="so_ct"/></view></views></grid>`);

put('Config/Fields/Demo.xml', `<grid><fields>
<!-- <field name="bo_qua"/> -->
<field name="ma_nvbh" width="100" aliasName="a">
  <header v="Mã NVBH" e="Sales"/>
</field>
</fields><views><view id="Grid" arrangement="ma_nvbh:%a(so_ct);so_ct:%l0"><field name="ma_nvbh"/></view></views></grid>`);

put('Config/Include/Description', '<field name="dien_giai">\n<header v="Diễn giải" e="Memo"/>\n</field>');
put('Config/Initialize.xml', `<!DOCTYPE initialize [
  <!ENTITY % Switch "INCLUDE">
  <![%Switch;[
    <!ENTITY Description SYSTEM "Include\\Description">
  ]]>
  <!ENTITY Description "">
  <!ENTITY Controller '<controller name="Demo" group="001"/>'>
]>
<initialize><controllers>&Controller;</controllers><groups>
<group id="001"><fields>
&Description;
<field name="ma_nvbh"/>
<field name="status"/>
</fields><views><view id="Grid"><field name="dien_giai"/></view></views></group>
</groups></initialize>`);

try {
    const file = path.join(grid, 'Demo.xml');
    const config = readGridConfig(file, fs.readFileSync(file, 'utf8'));
    assert.deepStrictEqual(config.warnings, []);

    const [own_field] = config.from_fields.fields;
    assert.strictEqual(config.from_fields.fields.length, 1);
    assert.strictEqual(own_field.header_v, 'Mã NVBH');
    assert.strictEqual(own_field.line, 3);
    assert.deepStrictEqual(own_field.rule, { position: 'after', anchor: 'so_ct' });

    const group = config.from_group;
    assert.strictEqual(group.group_id, '001');
    assert.deepStrictEqual(group.fields.map(field => [field.name, field.overridden_by, field.shown]), [
        ['dien_giai', '', true],
        ['ma_nvbh', 'fields', true],
        ['status', 'controller', false]
    ]);
    assert.strictEqual(path.basename(group.fields[0].file), 'Description');
    assert.strictEqual(group.fields[0].line, 1);
    assert.deepStrictEqual(config.moved_columns, [{ name: 'so_ct', position: 'last', anchor: '' }]);
    assert.strictEqual(parseArrangement('a:%b(x%l)').get('a').anchor, 'x%l');

    // so_ct là cột cuối của controller nên so_ct:%l0 giữ nguyên chỗ
    assert.deepStrictEqual(config.merged_columns.map(column => [column.name, column.from_config]), [
        ['so_ct', false],
        ['ma_nvbh', true],
        ['dien_giai', true]
    ]);

    // Ví dụ trong tài liệu CONTROLLER-CONFIG.md mục 4.3
    assert.deepStrictEqual(arrangeColumns(
        ['so_ct', 'ten_kh%l', 'ma_nt', 'fax', 'dia_chi'],
        ['ma_nvbh', 't_ck_nt', 't_cp_nt', 'dien_giai'],
        parseArrangement('dien_giai:%l0;t_ck_nt:%b(ma_nt);t_cp_nt:%b(ma_nt);'
            + 'fax:%a(ten_kh%l);dia_chi:%a(ten_kh%l)')
    ), ['so_ct', 'ten_kh%l', 'dia_chi', 'fax', 't_ck_nt', 't_cp_nt', 'ma_nt', 'dien_giai', 'ma_nvbh']);
    assert.deepStrictEqual(
        arrangeColumns(['a'], ['b', 'c'], parseArrangement('b:%l0;c:%l0;x:%a(a);a:%b(y)')),
        ['a', 'b', 'c']
    );
    console.log('GridConfigReader: OK');
} finally {
    fs.rmSync(root, { recursive: true, force: true });
}
process.exit(0);
