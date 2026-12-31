const fs = require("fs");
const path = require("path");
const sql = require("mssql");
const AnalystWebConfig = require("../DBQuery/analystWebConfig");

function buildPoolConfig(conn) {
    return {
        user: conn.user,
        password: conn.password,
        server: conn.server,
        database: conn.database,
        connectionTimeout: 30000,
        requestTimeout: 60000,
        pool: {
            max: 4,
            min: 0,
            idleTimeoutMillis: 120000
        },
        options: {
            encrypt: false,
            trustServerCertificate: true,
            enableArithAbort: true,
            appName: "vscode-fbo-update"
        }
    };
}

/** @type {Map<string, Promise<sql.ConnectionPool>>} */
const pool_cache = new Map();

const CONN_ERROR_CODES = new Set(["ECONNCLOSED", "ESOCKET", "ENOTOPEN", "ECONNRESET", "ETIMEOUT", "ELOGIN"]);

function buildPoolKey(conn) {
    return [
        String(conn.server || "").trim().toLowerCase(),
        String(conn.database || "").trim().toLowerCase(),
        String(conn.user || "").trim().toLowerCase(),
        String(conn.password || "")
    ].join("|");
}

function evictPool(pool_key, expected_promise) {
    if (expected_promise && pool_cache.get(pool_key) !== expected_promise) return;
    const cached = pool_cache.get(pool_key);
    pool_cache.delete(pool_key);
    if (!cached) return;
    cached.then(pool => pool.close().catch(() => {})).catch(() => {});
}

async function getCachedPool(conn) {
    const pool_key = buildPoolKey(conn);
    const existing = pool_cache.get(pool_key);
    if (existing) {
        const pool = await existing;
        if (pool && pool.connected) return { pool, pool_key, pool_promise: existing };
        evictPool(pool_key, existing);
    }

    const pool = new sql.ConnectionPool(buildPoolConfig(conn));
    const pool_promise = pool.connect().then(() => {
        pool.on("error", () => {
            evictPool(pool_key, pool_promise);
        });
        return pool;
    }).catch(err => {
        if (pool_cache.get(pool_key) === pool_promise) {
            pool_cache.delete(pool_key);
        }
        pool.close().catch(() => {});
        throw err;
    });

    pool_cache.set(pool_key, pool_promise);
    const connected_pool = await pool_promise;
    return { pool: connected_pool, pool_key, pool_promise };
}

async function closeAllPools() {
    const entries = Array.from(pool_cache.entries());
    pool_cache.clear();
    await Promise.all(entries.map(([, pool_promise]) =>
        pool_promise.then(pool => pool.close().catch(() => {})).catch(() => {})
    ));
}

/**
 * Đọc cấu hình kết nối App & Sys từ Web.config của dự án (dùng đúng cơ chế hiện tại của extension).
 * @param {string} projectRoot
 */
async function loadProjectDbConnections(projectRoot) {
    const normRoot = String(projectRoot || "").trim().replace(/\//g, "\\").replace(/\\+$/, "");
    const webConfigPath = path.join(normRoot, "Web.config");
    if (!fs.existsSync(webConfigPath)) {
        return { app: null, sys: null, error: `Không tìm thấy Web.config tại: ${webConfigPath}` };
    }
    const analyst = new AnalystWebConfig();
    await analyst.loadConfig(webConfigPath);
    return {
        app: analyst.dbConnections.app || null,
        sys: analyst.dbConnections.sys || null,
        error: ""
    };
}

async function withPool(conn, fn) {
    if (!conn || !conn.server || !conn.database) {
        throw new Error("Thiếu thông tin kết nối SQL Server trong Web.config.");
    }
    const { pool, pool_key, pool_promise } = await getCachedPool(conn);
    try {
        return await fn(pool);
    } catch (err) {
        if (!pool.connected || (err && CONN_ERROR_CODES.has(err.code))) {
            evictPool(pool_key, pool_promise);
        }
        throw err;
    }
}

function mapSysTypeToGroup(typeCode) {
    const t = String(typeCode || "").trim().toUpperCase();
    if (t === "U") return { group: "Tables", kind: "TBL" };
    if (t === "P") return { group: "Stored Procedures", kind: "PROC" };
    if (t === "FN" || t === "IF" || t === "TF") return { group: "Functions", kind: "FUNC" };
    if (t === "V") return { group: "Views", kind: "VIEW" };
    if (t === "TR") return { group: "Triggers", kind: "TRG" };
    return null;
}

/**
 * Tải danh sách Table / Proc / Function / View / Trigger của 1 DB (App hoặc Sys) kèm số ngày sửa gần nhất.
 */
async function listSqlObjects(conn, dbRole, includePartitions = false) {
    if (!conn) return [];
    return withPool(conn, async pool => {
        const res = await pool.request().query(`
            SELECT
                o.name,
                RTRIM(o.type) AS type_code,
                DATEDIFF(DAY, o.modify_date, GETDATE()) + 1 AS days_ago,
                o.modify_date
            FROM sys.objects o WITH (NOLOCK)
            WHERE o.type IN ('U', 'P', 'FN', 'IF', 'TF', 'V', 'TR')
              AND o.is_ms_shipped = 0
              ${includePartitions ? "" : `AND NOT (
                  o.type = 'U'
                  AND (
                      o.name LIKE '%$[1-9][0-9][0-9][0-9][0-9][0-9]'
                      OR o.name LIKE '%$[1-9][0-9][0-9][0-9]'
                  )
              )`}
            ORDER BY o.modify_date DESC, o.name ASC
        `);
        const buckets = new Map();
        for (const r of res.recordset || []) {
            const info = mapSysTypeToGroup(r.type_code);
            if (!info) continue;
            if (!buckets.has(info.group)) {
                buckets.set(info.group, { group: info.group, kind: info.kind, db: dbRole, items: [] });
            }
            buckets.get(info.group).items.push({
                name: r.name,
                daysAgo: Math.max(1, Number(r.days_ago) || 1)
            });
        }
        const order = ["Tables", "Stored Procedures", "Functions", "Views", "Triggers"];
        return order.filter(k => buckets.has(k)).map(k => buckets.get(k));
    });
}

/**
 * Sinh script CREATE TABLE [dbo].[tableName] (...) kèm PRIMARY KEY nếu chưa tồn tại.
 */
async function getTableCreateScript(conn, tableName) {
    return withPool(conn, async pool => {
        const req = pool.request();
        req.input("tbl", sql.NVarChar(128), tableName);
        const colRes = await req.query(`
            SELECT
                c.name AS col_name,
                t.name AS type_name,
                c.max_length,
                c.precision,
                c.scale,
                c.is_nullable,
                c.is_identity,
                dc.definition AS default_def
            FROM sys.columns c WITH (NOLOCK)
            INNER JOIN sys.types t WITH (NOLOCK) ON c.user_type_id = t.user_type_id
            LEFT JOIN sys.default_constraints dc WITH (NOLOCK) ON dc.parent_object_id = c.object_id AND dc.parent_column_id = c.column_id
            WHERE c.object_id = OBJECT_ID(@tbl)
            ORDER BY c.column_id
        `);
        const cols = colRes.recordset || [];
        if (cols.length === 0) return "";

        const pkReq = pool.request();
        pkReq.input("tbl", sql.NVarChar(128), tableName);
        const pkRes = await pkReq.query(`
            SELECT
                i.name AS pk_name,
                c.name AS col_name,
                ic.is_descending_key
            FROM sys.indexes i WITH (NOLOCK)
            INNER JOIN sys.index_columns ic WITH (NOLOCK) ON i.object_id = ic.object_id AND i.index_id = ic.index_id
            INNER JOIN sys.columns c WITH (NOLOCK) ON ic.object_id = c.object_id AND ic.column_id = c.column_id
            WHERE i.object_id = OBJECT_ID(@tbl) AND i.is_primary_key = 1
            ORDER BY ic.key_ordinal
        `);
        const pkCols = pkRes.recordset || [];

        const colLines = cols.map(c => {
            const typ = formatSqlDataType(c);
            const idPart = c.is_identity ? " IDENTITY(1,1)" : "";
            const nullPart = c.is_nullable ? " NULL" : " NOT NULL";
            const defPart = c.default_def ? ` DEFAULT ${c.default_def}` : "";
            return `    [${c.col_name}] ${typ}${idPart}${nullPart}${defPart}`;
        });

        if (pkCols.length > 0) {
            const pkName = pkCols[0].pk_name || `PK_${tableName}`;
            const pkList = pkCols.map(p => `[${p.col_name}]${p.is_descending_key ? " DESC" : " ASC"}`).join(", ");
            colLines.push(`    CONSTRAINT [${pkName}] PRIMARY KEY (${pkList})`);
        }

        const esc = String(tableName).replace(/'/g, "''");
        return [
            `IF OBJECT_ID(N'dbo.${esc}', N'U') IS NULL`,
            `BEGIN`,
            `CREATE TABLE [dbo].[${tableName}] (`,
            colLines.join(",\r\n"),
            `);`,
            `END`
        ].join("\r\n");
    });
}

async function getObjectDefinition(conn, objectName) {
    return withPool(conn, async pool => {
        const req = pool.request();
        req.input("name", sql.NVarChar(256), objectName);
        const res = await req.query("SELECT OBJECT_DEFINITION(OBJECT_ID(@name)) AS def");
        return (res.recordset && res.recordset[0] && res.recordset[0].def) || "";
    });
}

function formatSqlDataType(r) {
    const t = String(r.type_name || "").toLowerCase();
    const maxLen = Number(r.max_length);
    const prec = Number(r.precision);
    const scale = Number(r.scale);
    if (["nvarchar", "nchar"].includes(t)) {
        return `${t}(${maxLen === -1 ? "max" : Math.floor(maxLen / 2)})`;
    }
    if (["varchar", "char", "varbinary", "binary"].includes(t)) {
        return `${t}(${maxLen === -1 ? "max" : maxLen})`;
    }
    if (["numeric", "decimal"].includes(t)) {
        return `${t}(${prec},${scale})`;
    }
    return t;
}

/**
 * Tải danh sách cột sẵn có của 1 bảng (hỗ trợ nhập m81$ -> tự tìm m81$000000).
 */
async function getTableColumns(conn, rawTableName) {
    let tableName = String(rawTableName || "").trim();
    if (!tableName) return [];
    if (tableName.endsWith("$")) tableName += "000000";

    return withPool(conn, async pool => {
        const req = pool.request();
        req.input("tbl", sql.NVarChar(128), tableName);
        const res = await req.query(`
            SELECT
                c.name AS col_name,
                t.name AS type_name,
                c.max_length,
                c.precision,
                c.scale,
                CASE WHEN ic.column_id IS NOT NULL THEN 1 ELSE 0 END AS is_pk
            FROM sys.columns c WITH (NOLOCK)
            INNER JOIN sys.types t WITH (NOLOCK) ON c.user_type_id = t.user_type_id
            LEFT JOIN sys.indexes i WITH (NOLOCK) ON i.object_id = c.object_id AND i.is_primary_key = 1
            LEFT JOIN sys.index_columns ic WITH (NOLOCK) ON ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.column_id = c.column_id
            WHERE c.object_id = OBJECT_ID(@tbl)
            ORDER BY c.column_id
        `);
        return (res.recordset || []).map(r => ({
            name: r.col_name,
            type: formatSqlDataType(r),
            pk: Boolean(r.is_pk)
        }));
    });
}

/**
 * Chạy preview câu SELECT ... FROM ... WHERE ... trong modal Data Script (giới hạn TOP 50).
 */
async function runSelectPreview(conn, selectCols, fromTable, whereClause, topN = 50) {
    const sel = String(selectCols || "*").trim() || "*";
    const tbl = String(fromTable || "").trim();
    const whr = String(whereClause || "").trim();
    if (!tbl) throw new Error("Vui lòng nhập tên bảng (FROM).");

    const previewSql = `SELECT TOP ${topN} ${sel} FROM ${tbl} WITH (NOLOCK)${whr ? ` WHERE ${whr}` : ""}`;
    const t0 = Date.now();
    return withPool(conn, async pool => {
        const res = await pool.request().query(previewSql);
        const rows = res.recordset || [];
        const columns = rows.length > 0
            ? Object.keys(rows[0])
            : (res.recordset && res.recordset.columns ? Object.keys(res.recordset.columns) : []);
        return {
            columns,
            rows: rows.map(r => {
                const obj = {};
                for (const c of columns) {
                    const v = r[c];
                    obj[c] = v instanceof Date ? v.toISOString().replace("T", " ").slice(0, 19) : (v === null || v === undefined ? "NULL" : String(v));
                }
                return obj;
            }),
            elapsedMs: Date.now() - t0,
            rowCount: rows.length
        };
    });
}

function formatSqlLiteral(val) {
    if (val === null || val === undefined) return "NULL";
    if (typeof val === "number") return Number.isFinite(val) ? String(val) : "NULL";
    if (typeof val === "boolean") return val ? "1" : "0";
    if (val instanceof Date) {
        const pad = n => String(n).padStart(2, "0");
        const s = `${val.getFullYear()}-${pad(val.getMonth() + 1)}-${pad(val.getDate())} ${pad(val.getHours())}:${pad(val.getMinutes())}:${pad(val.getSeconds())}`;
        return `'${s}'`;
    }
    if (Buffer.isBuffer(val)) return `0x${val.toString("hex")}`;
    return `N'${String(val).replace(/'/g, "''")}'`;
}

/**
 * Từ câu SELECT ... FROM table [WHERE ...] sinh ra script INSERT INTO [table] (...) VALUES (...)
 * để đóng gói vào 02.DataSQL_app.sql / 02.DataSQL_sys.sql khi Create Update.
 */
async function generateInsertScriptFromSelect(conn, selectSql) {
    const m = String(selectSql || "").trim().match(/^SELECT\s+(.+?)\s+FROM\s+([^\s;]+)(?:\s+WHERE\s+([\s\S]+))?$/i);
    if (!m) {
        throw new Error(`Câu lệnh Data Script không hợp lệ: ${selectSql}`);
    }
    const tableName = m[2].replace(/^\[|\]$/g, "");
    return withPool(conn, async pool => {
        const res = await pool.request().query(selectSql);
        const rows = res.recordset || [];
        if (rows.length === 0) {
            return `-- Không có dữ liệu cho: ${selectSql}\r\n`;
        }
        const cols = Object.keys(rows[0]);
        const colList = cols.map(c => `[${c}]`).join(", ");
        const lines = [
            `-- ============================================`,
            `-- DATA: ${selectSql} (${rows.length} rows)`,
            `-- ============================================`
        ];
        for (const r of rows) {
            const vals = cols.map(c => formatSqlLiteral(r[c])).join(", ");
            lines.push(`INSERT INTO [${tableName}] (${colList}) VALUES (${vals});`);
        }
        lines.push("GO", "");
        return lines.join("\r\n");
    });
}

module.exports = {
    withPool,
    closeAllPools,
    loadProjectDbConnections,
    listSqlObjects,
    getObjectDefinition,
    getTableCreateScript,
    getTableColumns,
    runSelectPreview,
    generateInsertScriptFromSelect
};
