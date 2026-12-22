const vscode = require("vscode");
const fs = require("fs");
const { listSqlObjects, getObjectDefinition, withPool } = require("../UpdatePackage/UpdateSqlService");
const TABLE_SCHEMA_SQL = require("./tableSchema");
const { createSqlTempFile, resolveSqlTempFolder } = require("../Utils/sqlTempFile");
const SqlObjectLinkProvider = require("../DBQuery/SqlObjectLinkProvider");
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

/** Đưa script ra file .sql temp như New SQL Temp; proc/view/function đổi CREATE thành ALTER. */
async function editObject({ context, conn, db, name, type, groupLabel, root }) {
    const folder = resolveSqlTempFolder(vscode.workspace.getConfiguration("fbo-autocomplete").get("sqlTempFolder"));
    if (!folder || !fs.existsSync(folder)) {
        throw new Error("Kiểm tra cấu hình 'fbo-autocomplete.sqlTempFolder' (thư mục tạo file .sql).");
    }
    const script = await objectScript(conn, name, type);
    const content = type === "U" ? script : new PeekSql()._transformDefinitionForAlter(type, script);
    const { filePath } = createSqlTempFile(folder, name, content);
    await SqlObjectLinkProvider.recordSource(context, filePath, {
        object_name: name,
        group_label: groupLabel,
        db_type: db,
        server: conn.server || "",
        database: conn.database || "",
        project_path: root
    });
    const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(filePath));
    await vscode.window.showTextDocument(doc, { preview: false });
}

module.exports = { listObjects, objectScript, editObject };
