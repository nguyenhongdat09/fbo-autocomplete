const { listSqlObjects, getObjectDefinition, withPool } = require("../UpdatePackage/UpdateSqlService");
const TABLE_SCHEMA_SQL = require("./tableSchema");
const PeekSql = require("../DBQuery/PeekSql");

const KINDS = { "Tables": "U", "Stored Procedures": "P", "Functions": "FN", "Views": "V", "Triggers": "TR" };

/** Object của cả App và Sys, mới sửa nằm trên. */
async function listObjects(conns) {
    const out = [];
    for (const db of ["app", "sys"]) {
        for (const group of await listSqlObjects(conns[db], db, true)) {
            for (const item of group.items) out.push([item.name, KINDS[group.group], db, item.daysAgo]);
        }
    }
    return out.sort((a, b) => a[3] - b[3]);
}

async function tableScript(conn, name) {
    const sql = TABLE_SCHEMA_SQL.replace("{{table_name}}", () => name.replace(/'/g, "''"));
    const result = await withPool(conn, pool => pool.request().batch(sql));
    return (result.recordset || []).map(row => row.val).join("").trim();
}

async function objectScript(conn, name, type) {
    const text = type === "U" ? await tableScript(conn, name) : await getObjectDefinition(conn, name);
    if (!text) throw new Error("Không lấy được nội dung (object bị mã hóa hoặc đã xóa).");
    return text;
}

/** Script để sửa: proc/view/function/trigger đổi CREATE thành ALTER. */
async function editableScript(conn, name, type) {
    const script = await objectScript(conn, name, type);
    return type === "U" ? script : new PeekSql()._transformDefinitionForAlter(type, script);
}

module.exports = { listObjects, objectScript, editableScript };
