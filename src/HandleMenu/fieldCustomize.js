const sql = require("mssql");
const { withPool } = require("../UpdatePackage/UpdateSqlService");

const PARTITION_PERIOD_RE = /\$[1-9](\d{3}|\d{5})$/;
const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_$]*$/;
const UNSAFE_TYPE_RE = /[;'"]|--|\/\*/;
const LOG_META_COLS = new Set(["id", "id_log", "datetime_log"]);

const COL_TYPES_SQL = `
SELECT c.name, t.name AS base_type, c.max_length, c.precision, c.scale
FROM sys.columns c
JOIN sys.types t ON t.user_type_id = c.user_type_id
WHERE c.object_id = OBJECT_ID(@table)
ORDER BY c.column_id`;

const DETAILED_COLS_SQL = `
SELECT
    c.column_id,
    c.name,
    t.name AS base_type,
    c.max_length,
    c.precision,
    c.scale,
    c.is_nullable,
    c.is_identity,
    CAST(ic.seed_value AS BIGINT) AS seed_value,
    CAST(ic.increment_value AS BIGINT) AS increment_value,
    c.is_computed,
    cc.definition AS computed_definition,
    cc.is_persisted,
    dc.definition AS default_definition
FROM sys.columns c
JOIN sys.types t ON t.user_type_id = c.user_type_id
LEFT JOIN sys.identity_columns ic ON ic.object_id = c.object_id AND ic.column_id = c.column_id
LEFT JOIN sys.computed_columns cc ON cc.object_id = c.object_id AND cc.column_id = c.column_id
LEFT JOIN sys.default_constraints dc ON dc.parent_object_id = c.object_id AND dc.parent_column_id = c.column_id
WHERE c.object_id = OBJECT_ID(@table)
ORDER BY c.column_id`;

const TABLE_INDEXES_SQL = `
SELECT
    i.index_id,
    i.name AS index_name,
    i.type_desc,
    i.is_primary_key,
    i.is_unique,
    i.is_unique_constraint,
    i.filter_definition,
    c.name AS col_name,
    ic.key_ordinal,
    ic.is_descending_key,
    ic.is_included_column
FROM sys.indexes i
JOIN sys.index_columns ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id
JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
WHERE i.object_id = OBJECT_ID(@table)
  AND i.type IN (1, 2)
ORDER BY i.index_id, ic.is_included_column, ic.key_ordinal, ic.index_column_id`;

const TABLE_TRIGGERS_SQL = `
SELECT OBJECT_DEFINITION(object_id) AS definition
FROM sys.triggers
WHERE parent_id = OBJECT_ID(@table)`;

const TABLE_FK_COUNT_SQL = `
SELECT COUNT(*) AS cnt
FROM sys.foreign_keys
WHERE parent_object_id = OBJECT_ID(@table)
   OR referenced_object_id = OBJECT_ID(@table)`;

// Nội dung chuẩn từ fsd_fields.sql: tự tạo proc fsd_addFields / fsd_dropFields / fsd_alterFields nếu DB chưa có.
const FSD_FIELDS_SQL = String.raw`
IF OBJECT_ID('dbo.fsd_addFields', 'P') IS NULL EXEC('CREATE PROCEDURE dbo.fsd_addFields AS RETURN')
GO
ALTER PROCEDURE fsd_addFields
  @xTable VARCHAR(33),
  @xField VARCHAR(33),
  @xDataType VARCHAR(33),
  @isDebug CHAR(1) = 0
--C--HoaTV
AS
BEGIN
 DECLARE @q NVARCHAR(MAX), @def VARCHAR(33) = ''
 CREATE TABLE #dataType (id INT IDENTITY(1,1) ,data_type_name VARCHAR(255), xdefault VARCHAR(33))
 INSERT INTO #dataType SELECT 'BIT','0'
 INSERT INTO #dataType SELECT 'INT','0'
 INSERT INTO #dataType SELECT 'DECIMAL','0'
 INSERT INTO #dataType SELECT 'NUMERIC','0'
 INSERT INTO #dataType SELECT 'FLOAT','0'
 INSERT INTO #dataType SELECT 'REAL','0'
 INSERT INTO #dataType SELECT 'MONEY','0'
 INSERT INTO #dataType SELECT 'CHAR',''''''''''
 INSERT INTO #dataType SELECT 'TEXT',''''''''''
 INSERT INTO #dataType SELECT 'TIME','null'
 INSERT INTO #dataType SELECT 'DATE','null'

 SELECT @def = ISNULL(xdefault,'') FROM #dataType WHERE UPPER(@xDataType) LIKE '%' + data_type_name + '%'
 IF RIGHT(@xTable, 1) = '$'
 BEGIN
  SELECT @q = '
   DECLARE @ngay_ct1 SMALLDATETIME, @ngay_ct2 SMALLDATETIME
   SELECT @ngay_ct1 = ngay_gh1, @ngay_ct2 = ngay_gh2 from dmstt
   IF NOT EXISTS(SELECT 1 FROM syscolumns WHERE id IN (SELECT id FROM sysobjects WHERE name = ''@$t000000'') AND name = ''@$f'')
   BEGIN
    ALTER TABLE @$t000000 ADD @$f @$k
    DECLARE @strsql NVARCHAR(4000)
    SET @strsql = ''alter table @$t%Partition add @$f @$k''
    EXEC FastBusiness$Partition$Execute @strsql, '''', ''ngay_ct'', @ngay_ct1, @ngay_ct2, 1, 1
  ' + CASE WHEN @def <> '' AND @def <> 'null' THEN '
    SET @strsql = ''update @$t%Partition set @$f = @$d where %[@$f is null]%''
    EXEC FastBusiness$Partition$Execute @strsql, '''', ''ngay_ct'', @ngay_ct1, @ngay_ct2, 1, 1
  ' ELSE '' END + '
   END
  '
  SELECT @q =  REPLACE(REPLACE(REPLACE(REPLACE(@q,'@$t',@xTable),'@$f',@xField),'@$k',@xDataType),'@$d',@def)
  IF(@isDebug = '1') PRINT @q
  ELSE EXEC(@q)
 END ELSE
 BEGIN
  SELECT @q = '
  IF NOT EXISTS(SELECT 1 FROM syscolumns WHERE id IN (SELECT id FROM sysobjects WHERE name = ''@$t'') AND name = ''@$f'') BEGIN
   ALTER TABLE @$t ADD @$f @$k
  END
  '
  SELECT @q =  REPLACE(REPLACE(REPLACE(REPLACE(@q,'@$t',@xTable),'@$f',@xField),'@$k',@xDataType),'@$d',@def)
  IF(@isDebug = '1') PRINT @q
  ELSE EXEC(@q)

  IF @def <> '' AND @def <> 'null'
  BEGIN
   SELECT @q = '
    UPDATE @$t SET @$f = @$d WHERE @$f IS NULL
   '
   SELECT @def = REPLACE(@def,'''''','''')
   SELECT @q =  REPLACE(REPLACE(REPLACE(REPLACE(@q,'@$t',@xTable),'@$f',@xField),'@$k',@xDataType),'@$d',@def)
   IF(@isDebug = '1') PRINT @q
   ELSE EXEC(@q)
  END
 END
END
GO

IF OBJECT_ID('dbo.fsd_dropFields', 'P') IS NULL EXEC('CREATE PROCEDURE dbo.fsd_dropFields AS RETURN')
GO
ALTER PROCEDURE fsd_dropFields
  @xTable VARCHAR(33),
  @xField VARCHAR(33),
  @isDebug CHAR(1) = 0
--C--HoaTV
AS
BEGIN
 DECLARE @q NVARCHAR(MAX)

 /* ===== TABLE PARTITION ($) ===== */
 IF RIGHT(@xTable, 1) = '$'
 BEGIN
  SELECT @q = '
  DECLARE @ngay_ct1 SMALLDATETIME, @ngay_ct2 SMALLDATETIME
  SELECT @ngay_ct1 = ngay_gh1, @ngay_ct2 = ngay_gh2 FROM dmstt

  IF EXISTS(
   SELECT 1
   FROM syscolumns
   WHERE id IN (SELECT id FROM sysobjects WHERE name = ''@$t000000'')
     AND name = ''@$f''
  )
  BEGIN
   ALTER TABLE @$t000000 DROP COLUMN @$f

   DECLARE @strsql NVARCHAR(4000)
   SET @strsql = ''ALTER TABLE @$t%Partition DROP COLUMN @$f''
   EXEC FastBusiness$Partition$Execute
    @strsql, '''', ''ngay_ct'', @ngay_ct1, @ngay_ct2, 1, 1
  END
  '

  SELECT @q = REPLACE(REPLACE(@q,'@$t',@xTable),'@$f',@xField)

  IF(@isDebug = '1')
   PRINT @q
  ELSE
   EXEC(@q)
 END
 /* ===== TABLE THƯỜNG ===== */
 ELSE
 BEGIN
  SELECT @q = '
  IF EXISTS(
   SELECT 1
   FROM syscolumns
   WHERE id IN (SELECT id FROM sysobjects WHERE name = ''@$t'')
     AND name = ''@$f''
  )
  BEGIN
   ALTER TABLE @$t DROP COLUMN @$f
  END
  '

  SELECT @q = REPLACE(REPLACE(@q,'@$t',@xTable),'@$f',@xField)

  IF(@isDebug = '1')
   PRINT @q
  ELSE
   EXEC(@q)
 END
END
GO

IF OBJECT_ID('dbo.fsd_alterFields', 'P') IS NULL EXEC('CREATE PROCEDURE dbo.fsd_alterFields AS RETURN')
GO
ALTER PROCEDURE fsd_alterFields
  @xTable VARCHAR(33),
  @xField VARCHAR(33),
  @xDataType VARCHAR(33),
  @isDebug CHAR(1) = 0
--C--HoaTV
AS
BEGIN
 DECLARE @q NVARCHAR(MAX)

 /* ===== TABLE PARTITION ($) ===== */
 IF RIGHT(@xTable, 1) = '$'
 BEGIN
  SELECT @q = '
  DECLARE @ngay_ct1 SMALLDATETIME, @ngay_ct2 SMALLDATETIME
  SELECT @ngay_ct1 = ngay_gh1, @ngay_ct2 = ngay_gh2 FROM dmstt

  IF EXISTS(
   SELECT 1
   FROM syscolumns
   WHERE id IN (SELECT id FROM sysobjects WHERE name = ''@$t000000'')
     AND name = ''@$f''
  )
  BEGIN
   ALTER TABLE @$t000000 ALTER COLUMN @$f @$k

   DECLARE @strsql NVARCHAR(4000)
   SET @strsql = ''ALTER TABLE @$t%Partition ALTER COLUMN @$f @$k''
   EXEC FastBusiness$Partition$Execute
    @strsql, '''', ''ngay_ct'', @ngay_ct1, @ngay_ct2, 1, 1
  END
  '

  SELECT @q = REPLACE(
      REPLACE(
       REPLACE(@q,'@$t',@xTable),
      '@$f',@xField),
     '@$k',@xDataType)

  IF(@isDebug = '1')
   PRINT @q
  ELSE
   EXEC(@q)
 END
 /* ===== TABLE THƯỜNG ===== */
 ELSE
 BEGIN
  SELECT @q = '
  IF EXISTS(
   SELECT 1
   FROM syscolumns
   WHERE id IN (SELECT id FROM sysobjects WHERE name = ''@$t'')
     AND name = ''@$f''
  )
  BEGIN
   ALTER TABLE @$t ALTER COLUMN @$f @$k
  END
  '

  SELECT @q = REPLACE(
      REPLACE(
       REPLACE(@q,'@$t',@xTable),
      '@$f',@xField),
     '@$k',@xDataType)

  IF(@isDebug = '1')
   PRINT @q
  ELSE
   EXEC(@q)
 END
END
GO
`;

/** Kiểm tra tên bảng có phải bảng tách theo kỳ cụ thể ($202601, $2026...) không. */
function isPartitionPeriodTable(tableName) {
    return PARTITION_PERIOD_RE.test(String(tableName || ""));
}

/** Lấy tên gốc trước dấu $ (vd d81$000000 -> d81, d81$202601 -> d81, dmkh -> dmkh). */
function getBaseTableName(tableName) {
    const t = String(tableName || "").trim();
    if (/\$000000$/i.test(t)) return t.slice(0, -7);
    if (PARTITION_PERIOD_RE.test(t)) return t.slice(0, t.lastIndexOf("$"));
    return t;
}

/** Danh sách tên bảng log tiềm năng ({base}$log, {base}log) nếu bản thân bảng chưa phải bảng log. */
function getLogTableCandidates(tableName) {
    const t = String(tableName || "").trim();
    if (!t || /log$/i.test(t)) return [];
    const base = getBaseTableName(t);
    if (!base) return [];
    const low = t.toLowerCase();
    return [`${base}$log`, `${base}log`].filter(c => c.toLowerCase() !== low);
}

/** Chuẩn hóa và kiểm tra danh sách field cần thêm/sửa (bỏ qua dòng rỗng). */
function validateFields(fields) {
    const list = Array.isArray(fields) ? fields : [];
    const out = [];
    const seen = new Set();

    for (const raw of list) {
        const mode = raw && raw.mode === "edit" ? "edit" : "add";
        const name = String(raw?.name || "").trim();
        const type = String(raw?.type || "").trim();
        if (!name && !type) continue;
        if (!name) throw new Error("Có dòng chưa nhập tên cột.");
        if (!type) throw new Error(`Cột "${name}" chưa nhập kiểu dữ liệu.`);
        if (name.length > 33) throw new Error(`Tên cột "${name}" vượt quá 33 ký tự.`);
        if (!IDENT_RE.test(name)) throw new Error(`Tên cột "${name}" không hợp lệ.`);
        if (type.length > 33) throw new Error(`Kiểu dữ liệu "${type}" vượt quá 33 ký tự.`);
        if (UNSAFE_TYPE_RE.test(type)) throw new Error(`Kiểu dữ liệu "${type}" chứa ký tự không hợp lệ.`);

        const key = name.toLowerCase();
        if (seen.has(key)) throw new Error(`Trùng tên cột "${name}" trong danh sách.`);
        seen.add(key);
        out.push({ mode, name, type });
    }
    return out;
}

/** Định dạng kiểu dữ liệu SQL chuẩn từ sys.columns + sys.types để so sánh nhất quán. */
function formatSqlType(col) {
    const base = String(col.base_type || "").toLowerCase();
    if (base === "nvarchar" || base === "nchar") {
        return col.max_length === -1 ? `${base}(max)` : `${base}(${Math.floor(col.max_length / 2)})`;
    }
    if (base === "varchar" || base === "char" || base === "varbinary" || base === "binary") {
        return col.max_length === -1 ? `${base}(max)` : `${base}(${col.max_length})`;
    }
    if (base === "decimal" || base === "numeric") {
        return `${base}(${col.precision},${col.scale})`;
    }
    return base;
}

/** So sánh cột bảng cấu trúc với bảng log (tên, kiểu và thứ tự cột; bỏ qua cột đặc thù log như id, id_log, datetime_log). */
function compareMainAndLogColumns(mainCols, logCols) {
    const logMap = new Map();
    for (const c of logCols || []) {
        logMap.set(String(c.name || "").toLowerCase(), { name: c.name, type: c.type });
    }
    const missing = [];
    const diff = [];
    const mainDataCols = [];
    for (const c of mainCols || []) {
        const key = String(c.name || "").toLowerCase();
        if (!key || LOG_META_COLS.has(key)) continue;
        mainDataCols.push({ key, name: c.name, type: c.type });
        const hit = logMap.get(key);
        if (!hit) {
            missing.push({ name: c.name, type: c.type });
        } else if (hit.type.toLowerCase() !== String(c.type || "").toLowerCase()) {
            diff.push({ name: c.name, mainType: c.type, logType: hit.type });
        }
    }

    const mainKeySet = new Set(mainDataCols.map(c => c.key));
    const logSharedOrder = (logCols || [])
        .map(c => String(c.name || "").toLowerCase())
        .filter(k => mainKeySet.has(k));
    const mainSharedOrder = mainDataCols
        .filter(c => logMap.has(c.key))
        .map(c => c.key);

    let orderDiff = false;
    for (let i = 0; i < mainSharedOrder.length; i++) {
        if (logSharedOrder[i] !== mainSharedOrder[i]) {
            orderDiff = true;
            break;
        }
    }

    let firstMissingIdx = -1;
    let lastExistingIdx = -1;
    for (let i = 0; i < mainDataCols.length; i++) {
        if (logMap.has(mainDataCols[i].key)) lastExistingIdx = i;
        else if (firstMissingIdx === -1) firstMissingIdx = i;
    }
    const insertInMiddle = firstMissingIdx !== -1 && lastExistingIdx !== -1 && firstMissingIdx < lastExistingIdx;
    const needsRebuild = orderDiff || insertInMiddle;

    return { missing, diff, orderDiff, needsRebuild };
}

function sqlIdent(name) {
    return `[${String(name || "").replace(/\]/g, "]]")}]`;
}

function sqlNStr(val) {
    return `N'${String(val || "").replace(/'/g, "''")}'`;
}

function escapeSqlStr(val) {
    return String(val || "").replace(/'/g, "''");
}

function defaultLiteralForType(typeStr) {
    const up = String(typeStr || "").toUpperCase();
    if (/(BIT|INT|DECIMAL|NUMERIC|FLOAT|REAL|MONEY)/.test(up)) return "0";
    if (/(CHAR|TEXT)/.test(up)) return "''";
    return "NULL";
}

function groupIndexRows(rows) {
    const map = new Map();
    for (const r of rows || []) {
        let entry = map.get(r.index_id);
        if (!entry) {
            entry = {
                name: r.index_name,
                type_desc: r.type_desc,
                is_primary_key: Boolean(r.is_primary_key),
                is_unique: Boolean(r.is_unique),
                is_unique_constraint: Boolean(r.is_unique_constraint),
                filter_definition: r.filter_definition || "",
                keys: [],
                includes: []
            };
            map.set(r.index_id, entry);
        }
        if (r.is_included_column) {
            entry.includes.push(r.col_name);
        } else {
            entry.keys.push({ name: r.col_name, desc: Boolean(r.is_descending_key) });
        }
    }
    return Array.from(map.values());
}

/**
 * Dựng danh sách câu SQL rebuild bảng log đúng thứ tự cột bảng chính (giữ nguyên dữ liệu, cột meta log, IDENTITY, PK, index, default, trigger).
 * Mỗi phần tử là 1 batch chạy tuần tự trong cùng 1 SQL Transaction để tránh lỗi deferred name resolution và đảm bảo rollback nguyên vẹn nếu lỗi.
 */
function buildRebuildLogTableSteps({ schema = "dbo", logTable, tempTable, mainCols, logCols, indexes = [], triggers = [] }) {
    const schIdent = sqlIdent(schema);
    const logIdent = `${schIdent}.${sqlIdent(logTable)}`;
    const tmpName = tempTable || `${logTable}__rebuild_${Date.now().toString(36)}`;
    const tmpIdent = `${schIdent}.${sqlIdent(tmpName)}`;

    const mainDataCols = (mainCols || []).filter(c => {
        const k = String(c.name || "").toLowerCase();
        return k && !LOG_META_COLS.has(k);
    });
    const mainKeySet = new Set(mainDataCols.map(c => String(c.name || "").toLowerCase()));
    const logMap = new Map();
    for (const lc of logCols || []) {
        logMap.set(String(lc.name || "").toLowerCase(), lc);
    }

    // Giữ đúng vị trí các cột đặc thù của bảng log (đầu bảng hoặc cuối bảng).
    const firstSharedIdx = (logCols || []).findIndex(c => mainKeySet.has(String(c.name || "").toLowerCase()));
    const leadingLogOnly = [];
    const trailingLogOnly = [];
    (logCols || []).forEach((c, idx) => {
        const k = String(c.name || "").toLowerCase();
        if (mainKeySet.has(k)) return;
        if (firstSharedIdx === -1 || idx < firstSharedIdx) leadingLogOnly.push(c);
        else trailingLogOnly.push(c);
    });

    const targetCols = [];
    for (const lc of leadingLogOnly) {
        targetCols.push({ ...lc, fromLog: true, logName: lc.name });
    }
    for (const mc of mainDataCols) {
        const k = String(mc.name || "").toLowerCase();
        const lc = logMap.get(k);
        if (lc) {
            targetCols.push({
                ...lc,
                name: mc.name,
                type: mc.type,
                base_type: mc.base_type || lc.base_type,
                fromLog: true,
                logName: lc.name
            });
        } else {
            targetCols.push({
                name: mc.name,
                type: mc.type,
                base_type: mc.base_type,
                is_nullable: true,
                is_identity: false,
                is_computed: Boolean(mc.is_computed),
                computed_definition: mc.computed_definition,
                is_persisted: Boolean(mc.is_persisted),
                default_definition: null,
                fromLog: false,
                logName: null
            });
        }
    }
    for (const lc of trailingLogOnly) {
        targetCols.push({ ...lc, fromLog: true, logName: lc.name });
    }

    const colDefs = targetCols.map(c => {
        if (c.is_computed) {
            return `  ${sqlIdent(c.name)} AS ${c.computed_definition}${c.is_persisted ? " PERSISTED" : ""}`;
        }
        let def = `  ${sqlIdent(c.name)} ${c.type}`;
        if (c.is_identity) {
            const seed = c.seed_value != null ? c.seed_value : 1;
            const inc = c.increment_value != null ? c.increment_value : 1;
            def += ` IDENTITY(${seed},${inc})`;
        }
        def += c.is_nullable ? " NULL" : " NOT NULL";
        if (c.default_definition) def += ` DEFAULT ${c.default_definition}`;
        return def;
    });

    const steps = [];
    steps.push(`CREATE TABLE ${tmpIdent} (\n${colDefs.join(",\n")}\n)`);

    const insertCols = targetCols.filter(c => {
        const bt = String(c.base_type || "").toLowerCase();
        return !c.is_computed && bt !== "timestamp" && bt !== "rowversion";
    });
    const hasIdentity = insertCols.some(c => c.is_identity);
    const dstList = insertCols.map(c => sqlIdent(c.name)).join(", ");
    const srcList = insertCols.map(c => (c.fromLog ? sqlIdent(c.logName) : defaultLiteralForType(c.type))).join(", ");
    const copyParts = [];
    if (hasIdentity) copyParts.push(`SET IDENTITY_INSERT ${tmpIdent} ON;`);
    copyParts.push(`INSERT INTO ${tmpIdent} (${dstList})\nSELECT ${srcList}\nFROM ${logIdent};`);
    if (hasIdentity) copyParts.push(`SET IDENTITY_INSERT ${tmpIdent} OFF;`);
    steps.push(copyParts.join("\n"));

    steps.push(`DROP TABLE ${logIdent}`);
    steps.push(`EXEC sp_rename ${sqlNStr(`${schIdent}.${sqlIdent(tmpName)}`)}, ${sqlNStr(logTable)}, N'OBJECT'`);

    for (const idx of indexes || []) {
        const keyList = idx.keys.map(k => `${sqlIdent(k.name)}${k.desc ? " DESC" : " ASC"}`).join(", ");
        if (!keyList) continue;
        if (idx.is_primary_key) {
            steps.push(`ALTER TABLE ${logIdent} ADD CONSTRAINT ${sqlIdent(idx.name)} PRIMARY KEY ${idx.type_desc} (${keyList})`);
        } else if (idx.is_unique_constraint) {
            steps.push(`ALTER TABLE ${logIdent} ADD CONSTRAINT ${sqlIdent(idx.name)} UNIQUE ${idx.type_desc} (${keyList})`);
        } else {
            const uniq = idx.is_unique ? "UNIQUE " : "";
            const inc = idx.includes && idx.includes.length
                ? ` INCLUDE (${idx.includes.map(sqlIdent).join(", ")})`
                : "";
            const flt = idx.filter_definition ? ` WHERE ${idx.filter_definition}` : "";
            steps.push(`CREATE ${uniq}${idx.type_desc} INDEX ${sqlIdent(idx.name)} ON ${logIdent} (${keyList})${inc}${flt}`);
        }
    }

    for (const trg of triggers || []) {
        const def = String(trg || "").trim();
        if (def) steps.push(def);
    }

    return steps;
}

async function readNormalizedColumns(pool, tableName) {
    const res = await pool.request()
        .input("table", sql.NVarChar(128), tableName)
        .query(COL_TYPES_SQL);
    return (res.recordset || []).map(r => ({ name: r.name, type: formatSqlType(r) }));
}

async function readDetailedColumns(pool, tableName) {
    const res = await pool.request()
        .input("table", sql.NVarChar(128), tableName)
        .query(DETAILED_COLS_SQL);
    return (res.recordset || []).map(r => ({
        ...r,
        type: formatSqlType(r),
        is_nullable: Boolean(r.is_nullable),
        is_identity: Boolean(r.is_identity),
        is_computed: Boolean(r.is_computed),
        is_persisted: Boolean(r.is_persisted)
    }));
}

async function rebuildLogTable(pool, mainTable, logTable) {
    const fkRes = await pool.request()
        .input("table", sql.NVarChar(128), logTable)
        .query(TABLE_FK_COUNT_SQL);
    if (fkRes.recordset && fkRes.recordset[0] && fkRes.recordset[0].cnt > 0) {
        throw new Error(`Bảng ${logTable} đang có khóa ngoại (Foreign Key), không thể tự động dựng lại bảng.`);
    }

    const [schemaRes, mainCols, logCols, idxRes, trgRes] = await Promise.all([
        pool.request()
            .input("table", sql.NVarChar(128), logTable)
            .query("SELECT SCHEMA_NAME(schema_id) AS schema_name FROM sys.tables WHERE object_id = OBJECT_ID(@table)"),
        readDetailedColumns(pool, mainTable),
        readDetailedColumns(pool, logTable),
        pool.request().input("table", sql.NVarChar(128), logTable).query(TABLE_INDEXES_SQL),
        pool.request().input("table", sql.NVarChar(128), logTable).query(TABLE_TRIGGERS_SQL)
    ]);

    const schema = (schemaRes.recordset && schemaRes.recordset[0] && schemaRes.recordset[0].schema_name) || "dbo";
    const indexes = groupIndexRows(idxRes.recordset);
    const triggers = (trgRes.recordset || []).map(r => r.definition).filter(Boolean);
    const steps = buildRebuildLogTableSteps({ schema, logTable, mainCols, logCols, indexes, triggers });

    const tx = new sql.Transaction(pool);
    await tx.begin();
    try {
        for (const step of steps) {
            await new sql.Request(tx).batch(step);
        }
        await tx.commit();
    } catch (err) {
        try {
            await tx.rollback();
        } catch (_) { /* ignore rollback error */ }
        throw err;
    }
}

/** Phân tích bảng đích: chặn bảng kỳ đơn lẻ, gom prefix$ cho bảng tách, tìm bảng $log/log và so khớp cột. */
async function inspectFieldTarget(conn, tableName) {
    const table = String(tableName || "").trim();
    if (!table) throw new Error("Thiếu tên bảng.");

    if (isPartitionPeriodTable(table)) {
        return {
            blocked: true,
            templateTable: `${getBaseTableName(table)}$000000`,
            targetTable: "",
            isPartition: true,
            periodsCount: 0,
            logTables: [],
            logSync: []
        };
    }

    return withPool(conn, async pool => {
        let targetTable = table;
        let isPartition = false;
        let periodsCount = 0;

        if (/\$000000$/i.test(table)) {
            const prefix = table.slice(0, -6); // gồm dấu '$', vd 'd81$'
            const like = prefix.replace(/[[%_]/g, "[$&]") + "[1-9]%";
            const res = await pool.request()
                .input("like", sql.NVarChar(200), like)
                .query("SELECT name FROM sys.tables WHERE name LIKE @like");
            periodsCount = res.recordset.filter(r => PARTITION_PERIOD_RE.test(r.name)).length;
            if (periodsCount > 0) {
                targetTable = prefix;
                isPartition = true;
            }
        }

        const candidates = getLogTableCandidates(table);
        let logTables = [];
        let logSync = [];
        if (candidates.length) {
            const req = pool.request();
            const params = candidates.map((c, i) => {
                const p = `l${i}`;
                req.input(p, sql.NVarChar(128), c.toLowerCase());
                return `@${p}`;
            });
            const res = await req.query(`SELECT name FROM sys.tables WHERE LOWER(name) IN (${params.join(", ")})`);
            logTables = res.recordset.map(r => r.name).sort((a, b) => a.localeCompare(b));
            if (logTables.length) {
                const mainCols = await readNormalizedColumns(pool, table);
                logSync = await Promise.all(logTables.map(async lt => {
                    const logCols = await readNormalizedColumns(pool, lt);
                    const cmp = compareMainAndLogColumns(mainCols, logCols);
                    return {
                        name: lt,
                        missing: cmp.missing,
                        diff: cmp.diff,
                        orderDiff: cmp.orderDiff,
                        needsRebuild: cmp.needsRebuild
                    };
                }));
            }
        }

        return { blocked: false, templateTable: "", targetTable, isPartition, periodsCount, logTables, logSync };
    });
}

async function ensureFsdFieldsProcs(pool) {
    const check = await pool.request().query(`
        SELECT
            OBJECT_ID('dbo.fsd_addFields', 'P') AS addId,
            OBJECT_ID('dbo.fsd_alterFields', 'P') AS alterId,
            OBJECT_DEFINITION(OBJECT_ID('dbo.fsd_addFields', 'P')) AS addDef
    `);
    const row = check.recordset && check.recordset[0];
    const hasFixedAdd = Boolean(row && row.addDef && /IF\s+@def\s*<>\s*''/i.test(row.addDef));
    if (row && row.addId && row.alterId && hasFixedAdd) return;

    const batches = FSD_FIELDS_SQL.split(/^\s*GO\s*$/gim).map(b => b.trim()).filter(Boolean);
    for (const batch of batches) {
        await pool.request().batch(batch);
    }
}

/** Thực thi thêm/sửa hàng loạt cột qua fsd_addFields / fsd_alterFields. */
async function applyFieldCustomizations(conn, { table, fields, includeLogTables }) {
    const target = await inspectFieldTarget(conn, table);
    if (target.blocked) {
        throw new Error(`Không cho phép thêm/sửa đơn lẻ trên bảng tách theo kỳ (${table}). Hãy chọn ${target.templateTable}.`);
    }

    const valid = validateFields(fields);
    if (!valid.length) throw new Error("Không có cột hợp lệ để lưu.");

    const targets = [target.targetTable];
    if (includeLogTables && target.logTables.length) {
        for (const lt of target.logTables) {
            if (!targets.some(t => t.toLowerCase() === lt.toLowerCase())) targets.push(lt);
        }
    }

    await withPool(conn, async pool => {
        await ensureFsdFieldsProcs(pool);
        for (const tName of targets) {
            for (const f of valid) {
                const proc = f.mode === "edit" ? "dbo.fsd_alterFields" : "dbo.fsd_addFields";
                await pool.request()
                    .input("xTable", sql.VarChar(33), tName)
                    .input("xField", sql.VarChar(33), f.name)
                    .input("xDataType", sql.VarChar(33), f.type)
                    .execute(proc);
            }
        }
    });

    return { appliedTargets: targets, count: valid.length };
}

/** Đồng bộ cột bảng log theo bảng chính: thêm/sửa nhanh nếu đúng vị trí cuối bảng, hoặc rebuild trong transaction nếu lệch thứ tự / chèn cột giữa bảng. */
async function syncLogTable(conn, { mainTable, logTable }) {
    const main = String(mainTable || "").trim();
    const log = String(logTable || "").trim();
    if (!main || !log) throw new Error("Thiếu tên bảng cần đồng bộ.");

    return withPool(conn, async pool => {
        const [mainCols, logCols] = await Promise.all([
            readNormalizedColumns(pool, main),
            readNormalizedColumns(pool, log)
        ]);
        const { missing, diff, orderDiff, needsRebuild } = compareMainAndLogColumns(mainCols, logCols);
        if (!missing.length && !diff.length && !orderDiff) {
            return { logTable: log, added: 0, altered: 0, synced: 0, rebuilt: false };
        }
        if (needsRebuild) {
            await rebuildLogTable(pool, main, log);
            return {
                logTable: log,
                added: missing.length,
                altered: diff.length,
                synced: missing.length + diff.length + (orderDiff ? 1 : 0),
                rebuilt: true
            };
        }
        await ensureFsdFieldsProcs(pool);
        for (const col of missing) {
            await pool.request()
                .input("xTable", sql.VarChar(33), log)
                .input("xField", sql.VarChar(33), col.name)
                .input("xDataType", sql.VarChar(33), col.type)
                .execute("dbo.fsd_addFields");
        }
        for (const col of diff) {
            await pool.request()
                .input("xTable", sql.VarChar(33), log)
                .input("xField", sql.VarChar(33), col.name)
                .input("xDataType", sql.VarChar(33), col.mainType)
                .execute("dbo.fsd_alterFields");
        }
        return { logTable: log, added: missing.length, altered: diff.length, synced: missing.length + diff.length, rebuilt: false };
    });
}

/** Dựng danh sách lệnh SQL sửa PK (nhả NOT NULL cột rời PK, ép NOT NULL cột PK mới, tự drop/tạo lại index phụ thuộc) hoặc sửa Index. */
function buildAlterPkOrIndexSteps({
    schema = "dbo",
    tableName,
    kind,
    oldName,
    newName,
    newCols,
    isUnique = false,
    isClustered = null,
    tableCols = [],
    tableIndexes = []
}) {
    const cleanKind = String(kind || "").toUpperCase();
    if (cleanKind !== "PK" && cleanKind !== "IDX") {
        throw new Error(`Loại khóa/index không hỗ trợ: ${kind}`);
    }
    const cols = (Array.isArray(newCols) ? newCols : [])
        .map(c => String(c || "").trim())
        .filter(Boolean);
    if (!cols.length) throw new Error("Cần nhập ít nhất 1 cột.");

    const colMap = new Map();
    for (const c of tableCols) {
        colMap.set(String(c.name || "").toLowerCase(), c);
    }
    const seen = new Set();
    const resolvedCols = [];
    for (const c of cols) {
        const key = c.toLowerCase();
        if (seen.has(key)) throw new Error(`Trùng cột "${c}" trong danh sách.`);
        seen.add(key);
        const hit = colMap.get(key);
        if (!hit) throw new Error(`Cột "${c}" không tồn tại trong bảng ${tableName}.`);
        resolvedCols.push(hit);
    }

    const schIdent = sqlIdent(schema);
    const tblIdent = `${schIdent}.${sqlIdent(tableName)}`;
    const steps = [];

    const buildCreateIndexSql = idx => {
        const keyList = idx.keys.map(k => `${sqlIdent(k.name)}${k.desc ? " DESC" : " ASC"}`).join(", ");
        if (idx.is_unique_constraint) {
            return `ALTER TABLE ${tblIdent} ADD CONSTRAINT ${sqlIdent(idx.name)} UNIQUE ${idx.type_desc} (${keyList})`;
        }
        const uniq = idx.is_unique ? "UNIQUE " : "";
        const inc = idx.includes && idx.includes.length
            ? ` INCLUDE (${idx.includes.map(sqlIdent).join(", ")})`
            : "";
        const flt = idx.filter_definition ? ` WHERE ${idx.filter_definition}` : "";
        return `CREATE ${uniq}${idx.type_desc} INDEX ${sqlIdent(idx.name)} ON ${tblIdent} (${keyList})${inc}${flt}`;
    };

    const buildDropIndexSql = idx => (
        idx.is_unique_constraint
            ? `ALTER TABLE ${tblIdent} DROP CONSTRAINT ${sqlIdent(idx.name)}`
            : `DROP INDEX ${sqlIdent(idx.name)} ON ${tblIdent}`
    );

    if (cleanKind === "PK") {
        const existingPk = tableIndexes.find(i => i.is_primary_key);
        const pkCreateName = String(newName || (existingPk && existingPk.name) || oldName || `PK_${tableName}`).trim();
        if (!IDENT_RE.test(pkCreateName)) throw new Error(`Tên PK "${pkCreateName}" không hợp lệ.`);
        const pkTypeDesc = isClustered === false
            ? "NONCLUSTERED"
            : (isClustered === true ? "CLUSTERED" : (existingPk ? existingPk.type_desc : "CLUSTERED"));

        const oldPkSet = new Set((existingPk ? existingPk.keys : []).map(k => k.name.toLowerCase()));
        const newPkSet = new Set(resolvedCols.map(c => c.name.toLowerCase()));

        // Cột rời khỏi PK -> nhả NOT NULL về NULL; cột mới vào PK đang NULL -> fill default rồi ép NOT NULL.
        const colsToRelaxNull = [];
        for (const k of oldPkSet) {
            if (!newPkSet.has(k)) {
                const c = colMap.get(k);
                if (c && !c.is_nullable && !c.is_identity && !c.is_computed) {
                    colsToRelaxNull.push(c);
                }
            }
        }
        const colsToEnforceNotNull = resolvedCols.filter(c => c.is_nullable && !c.is_computed);

        const alteredSet = new Set([
            ...colsToRelaxNull.map(c => c.name.toLowerCase()),
            ...colsToEnforceNotNull.map(c => c.name.toLowerCase())
        ]);
        const dependentIndexes = tableIndexes.filter(i => {
            if (i.is_primary_key) return false;
            const refs = [
                ...(i.keys || []).map(k => k.name.toLowerCase()),
                ...(i.includes || []).map(n => n.toLowerCase())
            ];
            return refs.some(r => alteredSet.has(r));
        });

        if (existingPk) {
            steps.push(`ALTER TABLE ${tblIdent} DROP CONSTRAINT ${sqlIdent(existingPk.name)}`);
        }
        for (const dep of dependentIndexes) {
            steps.push(buildDropIndexSql(dep));
        }
        for (const c of colsToRelaxNull) {
            steps.push(`ALTER TABLE ${tblIdent} ALTER COLUMN ${sqlIdent(c.name)} ${c.type} NULL`);
        }
        for (const c of colsToEnforceNotNull) {
            const defLit = defaultLiteralForType(c.type);
            if (defLit !== "NULL") {
                steps.push(`UPDATE ${tblIdent} SET ${sqlIdent(c.name)} = ${defLit} WHERE ${sqlIdent(c.name)} IS NULL`);
            }
            steps.push(`ALTER TABLE ${tblIdent} ALTER COLUMN ${sqlIdent(c.name)} ${c.type} NOT NULL`);
        }
        const pkColList = resolvedCols.map(c => sqlIdent(c.name)).join(", ");
        steps.push(`ALTER TABLE ${tblIdent} ADD CONSTRAINT ${sqlIdent(pkCreateName)} PRIMARY KEY ${pkTypeDesc} (${pkColList})`);
        for (const dep of dependentIndexes) {
            steps.push(buildCreateIndexSql(dep));
        }
        return steps;
    }

    // IDX (non-PK)
    const oldLow = String(oldName || "").trim().toLowerCase();
    const existingIdx = tableIndexes.find(i => !i.is_primary_key && String(i.name || "").toLowerCase() === oldLow);
    const idxCreateName = String(newName || oldName || "").trim();
    if (!idxCreateName || !IDENT_RE.test(idxCreateName)) throw new Error(`Tên index "${idxCreateName}" không hợp lệ.`);
    const idxTypeDesc = isClustered ? "CLUSTERED" : "NONCLUSTERED";
    const uniqSql = isUnique ? "UNIQUE " : "";
    const colList = resolvedCols.map(c => sqlIdent(c.name)).join(", ");

    if (existingIdx) {
        steps.push(buildDropIndexSql(existingIdx));
    }
    steps.push(`CREATE ${uniqSql}${idxTypeDesc} INDEX ${sqlIdent(idxCreateName)} ON ${tblIdent} (${colList})`);
    return steps;
}

/**
 * Dựng script T-SQL động (tương thích SQL Server 2008+) tự quét toàn bộ bảng tách theo kỳ
 * ($000000 + $YYYY / $YYYYMM) có thật trên DB khách hàng để sửa PK / Index, tránh hardcode danh sách kỳ của DB dev.
 */
function buildPartitionPkOrIndexScript({
    templateTable,
    kind,
    oldName,
    newName,
    newCols,
    isUnique = false,
    isClustered = null,
    tableCols = [],
    tableIndexes = []
}) {
    const cleanKind = String(kind || "").toUpperCase();
    if (cleanKind !== "PK" && cleanKind !== "IDX") {
        throw new Error(`Loại khóa/index không hỗ trợ: ${kind}`);
    }
    const cols = (Array.isArray(newCols) ? newCols : [])
        .map(c => String(c || "").trim())
        .filter(Boolean);
    if (!cols.length) throw new Error("Cần nhập ít nhất 1 cột.");

    const colMap = new Map();
    for (const c of tableCols) {
        colMap.set(String(c.name || "").toLowerCase(), c);
    }
    const seen = new Set();
    const resolvedCols = [];
    for (const c of cols) {
        const key = c.toLowerCase();
        if (seen.has(key)) throw new Error(`Trùng cột "${c}" trong danh sách.`);
        seen.add(key);
        const hit = colMap.get(key);
        if (!hit) throw new Error(`Cột "${c}" không tồn tại trong bảng ${templateTable}.`);
        resolvedCols.push(hit);
    }

    const base = getBaseTableName(templateTable);
    const tplName = /\$000000$/i.test(templateTable) ? templateTable : `${base}$000000`;
    const prefix = `${base}$`;
    const likePrefix = prefix.replace(/[[%_]/g, "[$&]");

    const emitDropIndexIfExists = (lines, idxName) => {
        const ident = escapeSqlStr(sqlIdent(idxName));
        lines.push(`        SET @is_uq = NULL`);
        lines.push(`        SELECT @is_uq = is_unique_constraint`);
        lines.push(`        FROM sys.indexes`);
        lines.push(`        WHERE object_id = OBJECT_ID(@tbl) AND name = ${sqlNStr(idxName)}`);
        lines.push(`        IF @is_uq = 1`);
        lines.push(`        BEGIN`);
        lines.push(`            SET @sql = N'ALTER TABLE ' + @tbl + N' DROP CONSTRAINT ${ident}'`);
        lines.push(`            EXEC(@sql)`);
        lines.push(`        END`);
        lines.push(`        ELSE IF @is_uq = 0`);
        lines.push(`        BEGIN`);
        lines.push(`            SET @sql = N'DROP INDEX ${ident} ON ' + @tbl`);
        lines.push(`            EXEC(@sql)`);
        lines.push(`        END`);
    };

    const emitCreateDepIndex = (lines, idx) => {
        const keyList = idx.keys.map(k => `${sqlIdent(k.name)}${k.desc ? " DESC" : " ASC"}`).join(", ");
        if (idx.is_unique_constraint) {
            const stmt = escapeSqlStr(` ADD CONSTRAINT ${sqlIdent(idx.name)} UNIQUE ${idx.type_desc} (${keyList})`);
            lines.push(`        SET @sql = N'ALTER TABLE ' + @tbl + N'${stmt}'`);
            lines.push(`        EXEC(@sql)`);
            return;
        }
        const uniq = idx.is_unique ? "UNIQUE " : "";
        const inc = idx.includes && idx.includes.length
            ? ` INCLUDE (${idx.includes.map(sqlIdent).join(", ")})`
            : "";
        const flt = idx.filter_definition ? ` WHERE ${idx.filter_definition}` : "";
        const left = escapeSqlStr(`CREATE ${uniq}${idx.type_desc} INDEX ${sqlIdent(idx.name)} ON `);
        const right = escapeSqlStr(` (${keyList})${inc}${flt}`);
        lines.push(`        SET @sql = N'${left}' + @tbl + N'${right}'`);
        lines.push(`        EXEC(@sql)`);
    };

    const bodyLines = [];
    let declLine = `DECLARE @tbl NVARCHAR(260), @sql NVARCHAR(MAX), @is_uq BIT`;
    let selectCols = `QUOTENAME(SCHEMA_NAME(schema_id)) + N'.' + QUOTENAME(name)`;
    let fetchInto = `@tbl`;

    if (cleanKind === "PK") {
        const existingPk = tableIndexes.find(i => i.is_primary_key);
        const pkCreateName = String(newName || (existingPk && existingPk.name) || oldName || `PK_${tplName}`).trim();
        if (!IDENT_RE.test(pkCreateName)) throw new Error(`Tên PK "${pkCreateName}" không hợp lệ.`);
        const pkTypeDesc = isClustered === false
            ? "NONCLUSTERED"
            : (isClustered === true ? "CLUSTERED" : (existingPk ? existingPk.type_desc : "CLUSTERED"));

        const oldPkSet = new Set((existingPk ? existingPk.keys : []).map(k => k.name.toLowerCase()));
        const newPkSet = new Set(resolvedCols.map(c => c.name.toLowerCase()));

        const colsToRelaxNull = [];
        for (const k of oldPkSet) {
            if (!newPkSet.has(k)) {
                const c = colMap.get(k);
                if (c && !c.is_nullable && !c.is_identity && !c.is_computed) {
                    colsToRelaxNull.push(c);
                }
            }
        }
        const colsToEnforceNotNull = resolvedCols.filter(c => c.is_nullable && !c.is_computed);

        const alteredSet = new Set([
            ...colsToRelaxNull.map(c => c.name.toLowerCase()),
            ...colsToEnforceNotNull.map(c => c.name.toLowerCase())
        ]);
        const dependentIndexes = tableIndexes.filter(i => {
            if (i.is_primary_key) return false;
            const refs = [
                ...(i.keys || []).map(k => k.name.toLowerCase()),
                ...(i.includes || []).map(n => n.toLowerCase())
            ];
            return refs.some(r => alteredSet.has(r));
        });

        declLine = dependentIndexes.length
            ? `DECLARE @tbl_name SYSNAME, @tbl NVARCHAR(260), @sql NVARCHAR(MAX), @pk SYSNAME, @new_pk SYSNAME, @is_uq BIT`
            : `DECLARE @tbl_name SYSNAME, @tbl NVARCHAR(260), @sql NVARCHAR(MAX), @pk SYSNAME, @new_pk SYSNAME`;
        selectCols = `name, QUOTENAME(SCHEMA_NAME(schema_id)) + N'.' + QUOTENAME(name)`;
        fetchInto = `@tbl_name, @tbl`;

        bodyLines.push(`        SET @pk = NULL`);
        bodyLines.push(`        SELECT @pk = name`);
        bodyLines.push(`        FROM sys.indexes`);
        bodyLines.push(`        WHERE object_id = OBJECT_ID(@tbl) AND is_primary_key = 1`);
        bodyLines.push(`        IF @pk IS NOT NULL`);
        bodyLines.push(`        BEGIN`);
        bodyLines.push(`            SET @sql = N'ALTER TABLE ' + @tbl + N' DROP CONSTRAINT ' + QUOTENAME(@pk)`);
        bodyLines.push(`            EXEC(@sql)`);
        bodyLines.push(`        END`);

        for (const dep of dependentIndexes) {
            emitDropIndexIfExists(bodyLines, dep.name);
        }
        for (const c of colsToRelaxNull) {
            const tail = escapeSqlStr(` ALTER COLUMN ${sqlIdent(c.name)} ${c.type} NULL`);
            bodyLines.push(`        SET @sql = N'ALTER TABLE ' + @tbl + N'${tail}'`);
            bodyLines.push(`        EXEC(@sql)`);
        }
        for (const c of colsToEnforceNotNull) {
            const defLit = defaultLiteralForType(c.type);
            if (defLit !== "NULL") {
                const updTail = escapeSqlStr(` SET ${sqlIdent(c.name)} = ${defLit} WHERE ${sqlIdent(c.name)} IS NULL`);
                bodyLines.push(`        SET @sql = N'UPDATE ' + @tbl + N'${updTail}'`);
                bodyLines.push(`        EXEC(@sql)`);
            }
            const altTail = escapeSqlStr(` ALTER COLUMN ${sqlIdent(c.name)} ${c.type} NOT NULL`);
            bodyLines.push(`        SET @sql = N'ALTER TABLE ' + @tbl + N'${altTail}'`);
            bodyLines.push(`        EXEC(@sql)`);
        }
        const pkColList = escapeSqlStr(resolvedCols.map(c => sqlIdent(c.name)).join(", "));
        bodyLines.push(`        SET @new_pk = CASE WHEN @tbl_name = ${sqlNStr(tplName)} THEN ${sqlNStr(pkCreateName)} ELSE ISNULL(@pk, N'PK_' + @tbl_name) END`);
        bodyLines.push(`        SET @sql = N'ALTER TABLE ' + @tbl + N' ADD CONSTRAINT ' + QUOTENAME(@new_pk) + N' PRIMARY KEY ${pkTypeDesc} (${pkColList})'`);
        bodyLines.push(`        EXEC(@sql)`);

        for (const dep of dependentIndexes) {
            emitCreateDepIndex(bodyLines, dep);
        }
    } else {
        const idxCreateName = String(newName || oldName || "").trim();
        if (!idxCreateName || !IDENT_RE.test(idxCreateName)) throw new Error(`Tên index "${idxCreateName}" không hợp lệ.`);
        const idxTypeDesc = isClustered ? "CLUSTERED" : "NONCLUSTERED";
        const uniqSql = isUnique ? "UNIQUE " : "";
        const colList = escapeSqlStr(resolvedCols.map(c => sqlIdent(c.name)).join(", "));

        const dropNames = [];
        for (const n of [String(oldName || "").trim(), idxCreateName]) {
            if (n && !dropNames.some(d => d.toLowerCase() === n.toLowerCase())) {
                dropNames.push(n);
            }
        }
        for (const dn of dropNames) {
            emitDropIndexIfExists(bodyLines, dn);
        }
        const left = escapeSqlStr(`CREATE ${uniqSql}${idxTypeDesc} INDEX ${sqlIdent(idxCreateName)} ON `);
        bodyLines.push(`        SET @sql = N'${left}' + @tbl + N' (${colList})'`);
        bodyLines.push(`        EXEC(@sql)`);
    }

    const lines = [
        declLine,
        ``,
        `BEGIN TRY`,
        `    BEGIN TRAN`,
        ``,
        `    DECLARE cur CURSOR LOCAL FAST_FORWARD FOR`,
        `    SELECT ${selectCols}`,
        `    FROM sys.tables`,
        `    WHERE name = ${sqlNStr(tplName)}`,
        `       OR name LIKE ${sqlNStr(`${likePrefix}[1-9][0-9][0-9][0-9]`)}`,
        `       OR name LIKE ${sqlNStr(`${likePrefix}[1-9][0-9][0-9][0-9][0-9][0-9]`)}`,
        `    ORDER BY name`,
        ``,
        `    OPEN cur`,
        `    FETCH NEXT FROM cur INTO ${fetchInto}`,
        `    WHILE @@FETCH_STATUS = 0`,
        `    BEGIN`,
        ...bodyLines,
        `        FETCH NEXT FROM cur INTO ${fetchInto}`,
        `    END`,
        `    CLOSE cur`,
        `    DEALLOCATE cur`,
        ``,
        `    COMMIT TRAN`,
        `END TRY`,
        `BEGIN CATCH`,
        `    IF CURSOR_STATUS('local', 'cur') >= 0`,
        `    BEGIN`,
        `        CLOSE cur`,
        `        DEALLOCATE cur`,
        `    END`,
        `    IF @@TRANCOUNT > 0 ROLLBACK TRAN`,
        `    DECLARE @err NVARCHAR(4000)`,
        `    SET @err = ERROR_MESSAGE()`,
        `    RAISERROR(@err, 16, 1)`,
        `END CATCH`
    ];

    return lines.join("\r\n");
}

/** Áp dụng sửa PK / Index cho bảng chính (và toàn bộ bảng tách theo kỳ nếu là bảng partition $000000) trong 1 Transaction. */
async function applyIndexCustomization(conn, { table, kind, oldName, newName, cols, isUnique, isClustered }) {
    const target = await inspectFieldTarget(conn, table);
    if (target.blocked) {
        throw new Error(`Không cho phép sửa đơn lẻ trên bảng tách theo kỳ (${table}). Hãy chọn ${target.templateTable}.`);
    }

    return withPool(conn, async pool => {
        const isPartitionTemplate = target.isPartition && /\$000000$/i.test(table);
        const targetTables = [table];
        if (isPartitionTemplate) {
            const prefix = table.slice(0, -6);
            const like = prefix.replace(/[[%_]/g, "[$&]") + "[1-9]%";
            const res = await pool.request()
                .input("like", sql.NVarChar(200), like)
                .query("SELECT name FROM sys.tables WHERE name LIKE @like ORDER BY name");
            for (const r of res.recordset || []) {
                if (PARTITION_PERIOD_RE.test(r.name)) targetTables.push(r.name);
            }
        }

        const allSteps = [];
        let templateCols = [];
        let templateIndexes = [];
        for (const tName of targetTables) {
            const [schemaRes, tableCols, idxRes] = await Promise.all([
                pool.request()
                    .input("table", sql.NVarChar(128), tName)
                    .query("SELECT SCHEMA_NAME(schema_id) AS schema_name FROM sys.tables WHERE object_id = OBJECT_ID(@table)"),
                readDetailedColumns(pool, tName),
                pool.request().input("table", sql.NVarChar(128), tName).query(TABLE_INDEXES_SQL)
            ]);
            const schema = (schemaRes.recordset && schemaRes.recordset[0] && schemaRes.recordset[0].schema_name) || "dbo";
            const tableIndexes = groupIndexRows(idxRes.recordset);

            // Với bảng tách theo kỳ (d94$202601...), PK giữ tên theo chính bảng kỳ đó thay vì tên của bảng $000000.
            const isPeriodTable = tName.toLowerCase() !== table.toLowerCase();
            if (!isPeriodTable) {
                templateCols = tableCols;
                templateIndexes = tableIndexes;
            }
            let resolvedNewName = newName;
            if (String(kind || "").toUpperCase() === "PK" && isPeriodTable) {
                const existingPk = tableIndexes.find(i => i.is_primary_key);
                resolvedNewName = existingPk ? existingPk.name : `PK_${tName}`;
            }

            const steps = buildAlterPkOrIndexSteps({
                schema,
                tableName: tName,
                kind,
                oldName,
                newName: resolvedNewName,
                newCols: cols,
                isUnique: Boolean(isUnique),
                isClustered: isClustered === undefined ? null : Boolean(isClustered),
                tableCols,
                tableIndexes
            });
            allSteps.push(...steps);
        }

        const tx = new sql.Transaction(pool);
        await tx.begin();
        try {
            for (const step of allSteps) {
                await new sql.Request(tx).batch(step);
            }
            await tx.commit();
        } catch (err) {
            try {
                await tx.rollback();
            } catch (_) { /* ignore rollback error */ }
            throw err;
        }

        const script = isPartitionTemplate
            ? buildPartitionPkOrIndexScript({
                templateTable: table,
                kind,
                oldName,
                newName,
                newCols: cols,
                isUnique: Boolean(isUnique),
                isClustered: isClustered === undefined ? null : Boolean(isClustered),
                tableCols: templateCols,
                tableIndexes: templateIndexes
            })
            : allSteps.join("\r\nGO\r\n");

        return {
            appliedTables: targetTables.length,
            kind: String(kind || "").toUpperCase(),
            name: newName || oldName,
            script
        };
    });
}

module.exports = {
    PARTITION_PERIOD_RE,
    isPartitionPeriodTable,
    getBaseTableName,
    getLogTableCandidates,
    formatSqlType,
    compareMainAndLogColumns,
    buildRebuildLogTableSteps,
    buildAlterPkOrIndexSteps,
    buildPartitionPkOrIndexScript,
    validateFields,
    inspectFieldTarget,
    applyFieldCustomizations,
    applyIndexCustomization,
    syncLogTable
};
