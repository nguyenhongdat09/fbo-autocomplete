const sql = require("mssql");
const { withPool } = require("../UpdatePackage/UpdateSqlService");

const COLUMNS_SQL = `
SELECT c.name, t.name AS type, ISNULL(k.key_ordinal, 0) AS pk
FROM sys.columns c
JOIN sys.types t ON t.user_type_id = c.user_type_id
LEFT JOIN sys.indexes i ON i.object_id = c.object_id AND i.is_primary_key = 1
LEFT JOIN sys.index_columns k ON k.object_id = i.object_id AND k.index_id = i.index_id AND k.column_id = c.column_id
WHERE c.object_id = OBJECT_ID(@table)
ORDER BY c.column_id`;

const TABLES_SQL = `
SELECT name, type
FROM sys.objects
WHERE type IN ('U', 'V') AND is_ms_shipped = 0
ORDER BY name`;

const PARTITION = /\$[1-9](\d{3}|\d{5})$/;

/** Bảng và view của App, Sys cho ô chọn bảng; bảng tách vật lý không liệt kê. */
async function listTables(conns) {
    const out = [];
    for (const db of ["app", "sys"]) {
        const rows = await withPool(conns[db], async pool => (await pool.request().query(TABLES_SQL)).recordset);
        for (const row of rows) {
            if (!PARTITION.test(row.name)) out.push([row.name, db, row.type.trim() === "V" ? 1 : 0]);
        }
    }
    return out;
}

async function readColumns(pool, table) {
    return (await pool.request().input("table", sql.NVarChar(128), table).query(COLUMNS_SQL)).recordset;
}

/** Cột, khóa chính và các kỳ (yyyymm) có bảng tách của bảng $000000; tìm ở DB được chọn trước. */
async function tableInfo(conns, table, preferred) {
    for (const db of preferred === "sys" ? ["sys", "app"] : ["app", "sys"]) {
        const found = await withPool(conns[db], async pool => {
            const columns = await readColumns(pool, table);
            if (!columns.length) return null;
            let periods = [];
            if (table.endsWith("$000000")) {
                const prefix = table.slice(0, -6);
                const res = await pool.request()
                    .input("like", sql.NVarChar(200), prefix.replace(/[[%_]/g, "[$&]") + "[1-9][0-9][0-9][0-9][0-1][0-9]")
                    .query("SELECT name FROM sys.tables WHERE name LIKE @like");
                periods = res.recordset.map(r => r.name.slice(prefix.length)).sort();
            }
            let keys = columns;
            // bảng cấu trúc không khai khóa thì lấy khóa của bảng tách mới nhất
            if (periods.length && !columns.some(c => c.pk)) {
                keys = await readColumns(pool, table.slice(0, -6) + periods[periods.length - 1]);
            }
            return {
                db,
                columns: columns.map(c => [c.name, c.type]),
                keys: keys.filter(c => c.pk).sort((a, b) => a.pk - b.pk).map(c => c.name),
                periods
            };
        });
        if (found) return found;
    }
    throw new Error(`Không có bảng ${table} trong App và Sys.`);
}

module.exports = { listTables, tableInfo };
