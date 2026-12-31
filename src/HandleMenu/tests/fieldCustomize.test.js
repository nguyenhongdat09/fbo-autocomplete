const assert = require("assert");
const {
    isPartitionPeriodTable,
    getBaseTableName,
    getLogTableCandidates,
    formatSqlType,
    compareMainAndLogColumns,
    buildRebuildLogTableSteps,
    buildAlterPkOrIndexSteps,
    buildPartitionPkOrIndexScript,
    validateFields
} = require("../fieldCustomize");
const { findSqlTypeHint, parseTableScript } = require("../sqlView");
const { getHandleMenuHtml } = require("../webviewHtml");

// 1. Partition period detection
assert.strictEqual(isPartitionPeriodTable("d81$202601"), true);
assert.strictEqual(isPartitionPeriodTable("m81$202512"), true);
assert.strictEqual(isPartitionPeriodTable("ct00$2026"), true);
assert.strictEqual(isPartitionPeriodTable("d81$000000"), false);
assert.strictEqual(isPartitionPeriodTable("d81$log"), false);
assert.strictEqual(isPartitionPeriodTable("d81log"), false);
assert.strictEqual(isPartitionPeriodTable("gndmloaiduyet"), false);

// 2. Base table & log table candidates
assert.strictEqual(getBaseTableName("d81$000000"), "d81");
assert.strictEqual(getBaseTableName("d81$202601"), "d81");
assert.strictEqual(getBaseTableName("gndmloaiduyet"), "gndmloaiduyet");
assert.deepStrictEqual(getLogTableCandidates("d81$000000"), ["d81$log", "d81log"]);
assert.deepStrictEqual(getLogTableCandidates("dmkh"), ["dmkh$log", "dmkhlog"]);
assert.deepStrictEqual(getLogTableCandidates("d81$log"), []);
assert.deepStrictEqual(getLogTableCandidates("d81log"), []);

// 3. Field validation (skips empty rows, validates non-empty)
const valid = validateFields([
    { mode: "add", name: "", type: "" },
    { mode: "add", name: "  ", type: "  " },
    { mode: "add", name: "ma_du_an", type: "varchar(32)" },
    { mode: "edit", name: "ten_loai", type: "nvarchar(256)" }
]);
assert.deepStrictEqual(valid, [
    { mode: "add", name: "ma_du_an", type: "varchar(32)" },
    { mode: "edit", name: "ten_loai", type: "nvarchar(256)" }
]);
assert.throws(() => validateFields([{ mode: "add", name: "abc", type: "" }]), /chưa nhập kiểu/);
assert.throws(() => validateFields([{ mode: "add", name: "", type: "int" }]), /chưa nhập tên/);
assert.throws(() => validateFields([{ mode: "add", name: "1bad", type: "int" }]), /không hợp lệ/);
assert.throws(() => validateFields([
    { mode: "add", name: "col_a", type: "int" },
    { mode: "add", name: "COL_A", type: "bit" }
]), /Trùng tên cột/);

// 4. SQL type ghost hint
assert.deepStrictEqual(findSqlTypeHint("var"), { full: "varchar()", suffix: "char()", insideParens: true });
assert.deepStrictEqual(findSqlTypeHint("nvar"), { full: "nvarchar()", suffix: "char()", insideParens: true });
assert.deepStrictEqual(findSqlTypeHint("char"), { full: "char()", suffix: "()", insideParens: true });
assert.deepStrictEqual(findSqlTypeHint("num"), { full: "numeric()", suffix: "eric()", insideParens: true });
assert.deepStrictEqual(findSqlTypeHint("dec"), { full: "decimal()", suffix: "imal()", insideParens: true });
assert.deepStrictEqual(findSqlTypeHint("smalld"), { full: "smalldatetime", suffix: "atetime", insideParens: false });
assert.strictEqual(findSqlTypeHint("int"), null);
assert.strictEqual(findSqlTypeHint("varchar(50)"), null);
assert.strictEqual(findSqlTypeHint(""), null);

// 5. Generated webview HTML & inline script syntax check
const html = getHandleMenuHtml({ css: [], js: [] }, {});
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "Inline script block should exist in webview HTML");
new Function(scriptMatch[1]); // throws SyntaxError if inline JS has any syntax bug
assert.ok(html.includes("Customize Field"), "Customize Field panel title should be present");
assert.ok(!html.includes("Cột <span>"), "Old 'Cột N' section header should be removed");

// 6. Existing parseTableScript still works
const parsed = parseTableScript("CREATE TABLE gndmloaiduyet(\n\t[loai_duyet] char(5) NOT NULL,\n\t[ma_ct] char(3) NULL\n)");
assert.strictEqual(parsed.columns.length, 2);

// 7. SQL type formatting & main vs log column comparison
assert.strictEqual(formatSqlType({ base_type: "nvarchar", max_length: 256 }), "nvarchar(128)");
assert.strictEqual(formatSqlType({ base_type: "nvarchar", max_length: -1 }), "nvarchar(max)");
assert.strictEqual(formatSqlType({ base_type: "varchar", max_length: 32 }), "varchar(32)");
assert.strictEqual(formatSqlType({ base_type: "numeric", precision: 19, scale: 4 }), "numeric(19,4)");
assert.strictEqual(formatSqlType({ base_type: "int" }), "int");

const cmp = compareMainAndLogColumns(
    [
        { name: "stt_rec", type: "char(13)" },
        { name: "ma_vt", type: "varchar(32)" },
        { name: "ghi_chu", type: "nvarchar(256)" },
        { name: "ma_du_an", type: "varchar(16)" }
    ],
    [
        { name: "id", type: "int" },
        { name: "id_log", type: "int" },
        { name: "datetime_log", type: "datetime" },
        { name: "stt_rec", type: "char(13)" },
        { name: "ma_vt", type: "varchar(32)" },
        { name: "ghi_chu", type: "nvarchar(128)" }
    ]
);
assert.deepStrictEqual(cmp.missing, [{ name: "ma_du_an", type: "varchar(16)" }]);
assert.deepStrictEqual(cmp.diff, [{ name: "ghi_chu", mainType: "nvarchar(256)", logType: "nvarchar(128)" }]);
assert.strictEqual(cmp.orderDiff, false);
assert.strictEqual(cmp.needsRebuild, false); // ma_du_an nằm cuối bảng -> không cần rebuild

// 8. Column order mismatch & middle missing column detection
const cmpMid = compareMainAndLogColumns(
    [
        { name: "stt_rec", type: "char(13)" },
        { name: "ma_kh2", type: "varchar(16)" },
        { name: "ma_vt", type: "varchar(32)" }
    ],
    [
        { name: "id", type: "int" },
        { name: "datetime_log", type: "datetime" },
        { name: "stt_rec", type: "char(13)" },
        { name: "ma_vt", type: "varchar(32)" }
    ]
);
assert.deepStrictEqual(cmpMid.missing, [{ name: "ma_kh2", type: "varchar(16)" }]);
assert.strictEqual(cmpMid.orderDiff, false);
assert.strictEqual(cmpMid.needsRebuild, true);

const cmpOrder = compareMainAndLogColumns(
    [
        { name: "stt_rec", type: "char(13)" },
        { name: "ma_kh2", type: "varchar(16)" },
        { name: "ma_vt", type: "varchar(32)" }
    ],
    [
        { name: "id", type: "int" },
        { name: "stt_rec", type: "char(13)" },
        { name: "ma_vt", type: "varchar(32)" },
        { name: "ma_kh2", type: "varchar(16)" }
    ]
);
assert.deepStrictEqual(cmpOrder.missing, []);
assert.strictEqual(cmpOrder.orderDiff, true);
assert.strictEqual(cmpOrder.needsRebuild, true);

// 9. Rebuild SQL generation (preserves data, column order, identity, PK, index, triggers)
const steps = buildRebuildLogTableSteps({
    schema: "dbo",
    logTable: "d81$log",
    tempTable: "d81$log__rebuild_test",
    mainCols: [
        { name: "stt_rec", type: "char(13)", base_type: "char", is_nullable: false },
        { name: "ma_kh2", type: "varchar(16)", base_type: "varchar", is_nullable: true },
        { name: "so_luong", type: "numeric(19,4)", base_type: "numeric", is_nullable: true },
        { name: "ma_vt", type: "varchar(32)", base_type: "varchar", is_nullable: true }
    ],
    logCols: [
        { name: "id", type: "int", base_type: "int", is_nullable: false, is_identity: true, seed_value: 1, increment_value: 1 },
        { name: "stt_rec", type: "char(13)", base_type: "char", is_nullable: false },
        { name: "ma_vt", type: "varchar(32)", base_type: "varchar", is_nullable: true, default_definition: "('')" },
        { name: "datetime_log", type: "datetime", base_type: "datetime", is_nullable: true, default_definition: "(getdate())" }
    ],
    indexes: [
        {
            name: "PK_d81$log",
            type_desc: "CLUSTERED",
            is_primary_key: true,
            is_unique: true,
            is_unique_constraint: false,
            filter_definition: "",
            keys: [{ name: "id", desc: false }],
            includes: []
        },
        {
            name: "IX_d81$log_stt_rec",
            type_desc: "NONCLUSTERED",
            is_primary_key: false,
            is_unique: false,
            is_unique_constraint: false,
            filter_definition: "",
            keys: [{ name: "stt_rec", desc: false }],
            includes: ["ma_vt"]
        }
    ],
    triggers: ["CREATE TRIGGER trg_d81log ON dbo.[d81$log] AFTER INSERT AS BEGIN SET NOCOUNT ON END"]
});

assert.ok(steps[0].includes("[id] int IDENTITY(1,1) NOT NULL"));
// Đúng thứ tự cột: id -> stt_rec -> ma_kh2 -> so_luong -> ma_vt -> datetime_log
const idxId = steps[0].indexOf("[id]");
const idxStt = steps[0].indexOf("[stt_rec]");
const idxKh2 = steps[0].indexOf("[ma_kh2]");
const idxSl = steps[0].indexOf("[so_luong]");
const idxVt = steps[0].indexOf("[ma_vt]");
const idxDt = steps[0].indexOf("[datetime_log]");
assert.ok(idxId < idxStt && idxStt < idxKh2 && idxKh2 < idxSl && idxSl < idxVt && idxVt < idxDt, "Column order must match main table while preserving leading/trailing log columns");
assert.ok(steps[1].includes("SET IDENTITY_INSERT [dbo].[d81$log__rebuild_test] ON;"));
assert.ok(steps[1].includes("SELECT [id], [stt_rec], '', 0, [ma_vt], [datetime_log]"));
assert.ok(steps[1].includes("SET IDENTITY_INSERT [dbo].[d81$log__rebuild_test] OFF;"));
assert.strictEqual(steps[2], "DROP TABLE [dbo].[d81$log]");
assert.strictEqual(steps[3], "EXEC sp_rename N'[dbo].[d81$log__rebuild_test]', N'd81$log', N'OBJECT'");
assert.ok(steps[4].includes("PRIMARY KEY CLUSTERED ([id] ASC)"));
assert.ok(steps[5].includes("CREATE NONCLUSTERED INDEX [IX_d81$log_stt_rec] ON [dbo].[d81$log] ([stt_rec] ASC) INCLUDE ([ma_vt])"));
assert.ok(steps[6].includes("CREATE TRIGGER trg_d81log"));

// 10. Alter PK (drop PK -> drop dependent index -> relax removed PK col to NULL -> fill & enforce NOT NULL on new PK col -> add PK -> recreate dependent index)
const pkSteps = buildAlterPkOrIndexSteps({
    schema: "dbo",
    tableName: "d94$000000",
    kind: "PK",
    oldName: "PK_d94$000000",
    newName: "PK_d94$000000",
    newCols: ["stt_rec", "ma_vt"],
    tableCols: [
        { name: "stt_rec", type: "char(13)", is_nullable: false, is_identity: false, is_computed: false },
        { name: "stt_rec0", type: "char(3)", is_nullable: false, is_identity: false, is_computed: false },
        { name: "ma_vt", type: "varchar(16)", is_nullable: true, is_identity: false, is_computed: false }
    ],
    tableIndexes: [
        { name: "PK_d94$000000", type_desc: "CLUSTERED", is_primary_key: true, is_unique: true, is_unique_constraint: false, keys: [{ name: "stt_rec" }, { name: "stt_rec0" }], includes: [] },
        { name: "IX_ma_vt", type_desc: "NONCLUSTERED", is_primary_key: false, is_unique: false, is_unique_constraint: false, keys: [{ name: "ma_vt" }], includes: [] }
    ]
});
assert.strictEqual(pkSteps[0], "ALTER TABLE [dbo].[d94$000000] DROP CONSTRAINT [PK_d94$000000]");
assert.strictEqual(pkSteps[1], "DROP INDEX [IX_ma_vt] ON [dbo].[d94$000000]");
assert.strictEqual(pkSteps[2], "ALTER TABLE [dbo].[d94$000000] ALTER COLUMN [stt_rec0] char(3) NULL");
assert.strictEqual(pkSteps[3], "UPDATE [dbo].[d94$000000] SET [ma_vt] = '' WHERE [ma_vt] IS NULL");
assert.strictEqual(pkSteps[4], "ALTER TABLE [dbo].[d94$000000] ALTER COLUMN [ma_vt] varchar(16) NOT NULL");
assert.strictEqual(pkSteps[5], "ALTER TABLE [dbo].[d94$000000] ADD CONSTRAINT [PK_d94$000000] PRIMARY KEY CLUSTERED ([stt_rec], [ma_vt])");
assert.strictEqual(pkSteps[6], "CREATE NONCLUSTERED INDEX [IX_ma_vt] ON [dbo].[d94$000000] ([ma_vt] ASC)");

// 11. Alter non-PK Index
const idxSteps = buildAlterPkOrIndexSteps({
    schema: "dbo",
    tableName: "d94$000000",
    kind: "IDX",
    oldName: "ngay_ct",
    newName: "ngay_ct",
    newCols: ["ngay_ct", "so_ct"],
    isUnique: false,
    isClustered: false,
    tableCols: [
        { name: "ngay_ct", type: "smalldatetime", is_nullable: false },
        { name: "so_ct", type: "varchar(16)", is_nullable: false }
    ],
    tableIndexes: [
        { name: "ngay_ct", type_desc: "NONCLUSTERED", is_primary_key: false, is_unique: false, is_unique_constraint: false, keys: [{ name: "ngay_ct" }], includes: [] }
    ]
});
assert.strictEqual(idxSteps[0], "DROP INDEX [ngay_ct] ON [dbo].[d94$000000]");
assert.strictEqual(idxSteps[1], "CREATE NONCLUSTERED INDEX [ngay_ct] ON [dbo].[d94$000000] ([ngay_ct], [so_ct])");

// 12. Dynamic partition script for non-PK Index (no hardcoded periods)
const partIdxScript = buildPartitionPkOrIndexScript({
    templateTable: "d64$000000",
    kind: "IDX",
    oldName: "ngay_giao",
    newName: "ngay_giao",
    newCols: ["ngay_giao"],
    isUnique: false,
    isClustered: false,
    tableCols: [{ name: "ngay_giao", type: "smalldatetime", is_nullable: true }],
    tableIndexes: [
        { name: "ngay_giao", type_desc: "NONCLUSTERED", is_primary_key: false, is_unique: false, is_unique_constraint: false, keys: [{ name: "ngay_giao" }], includes: [] }
    ]
});
assert.ok(partIdxScript.includes("FROM sys.tables"));
assert.ok(partIdxScript.includes("WHERE name = N'd64$000000'"));
assert.ok(partIdxScript.includes("OR name LIKE N'd64$[1-9][0-9][0-9][0-9]'"));
assert.ok(partIdxScript.includes("OR name LIKE N'd64$[1-9][0-9][0-9][0-9][0-9][0-9]'"));
assert.ok(partIdxScript.includes("DROP INDEX [ngay_giao] ON ' + @tbl"));
assert.ok(partIdxScript.includes("CREATE NONCLUSTERED INDEX [ngay_giao] ON ' + @tbl + N' ([ngay_giao])'"));
assert.ok(!partIdxScript.includes("d64$202601"), "Partition script must not hardcode specific periods");
assert.ok(partIdxScript.includes("RAISERROR(@err, 16, 1)"), "Must use SQL Server 2008-compatible RAISERROR");

// 13. Dynamic partition script for PK (preserves per-period PK name, handles NULL/NOT NULL + dependent index)
const partPkScript = buildPartitionPkOrIndexScript({
    templateTable: "d94$000000",
    kind: "PK",
    oldName: "PK_d94$000000",
    newName: "PK_d94$000000",
    newCols: ["stt_rec", "ma_vt"],
    tableCols: [
        { name: "stt_rec", type: "char(13)", is_nullable: false, is_identity: false, is_computed: false },
        { name: "stt_rec0", type: "char(3)", is_nullable: false, is_identity: false, is_computed: false },
        { name: "ma_vt", type: "varchar(16)", is_nullable: true, is_identity: false, is_computed: false }
    ],
    tableIndexes: [
        { name: "PK_d94$000000", type_desc: "CLUSTERED", is_primary_key: true, is_unique: true, is_unique_constraint: false, keys: [{ name: "stt_rec" }, { name: "stt_rec0" }], includes: [] },
        { name: "IX_ma_vt", type_desc: "NONCLUSTERED", is_primary_key: false, is_unique: false, is_unique_constraint: false, keys: [{ name: "ma_vt" }], includes: [] }
    ]
});
assert.ok(partPkScript.includes("WHERE object_id = OBJECT_ID(@tbl) AND is_primary_key = 1"));
assert.ok(partPkScript.includes("DROP INDEX [IX_ma_vt] ON ' + @tbl"));
assert.ok(partPkScript.includes("ALTER COLUMN [stt_rec0] char(3) NULL'"));
assert.ok(partPkScript.includes("SET [ma_vt] = '''' WHERE [ma_vt] IS NULL'"));
assert.ok(partPkScript.includes("ALTER COLUMN [ma_vt] varchar(16) NOT NULL'"));
assert.ok(partPkScript.includes("CASE WHEN @tbl_name = N'd94$000000' THEN N'PK_d94$000000' ELSE ISNULL(@pk, N'PK_' + @tbl_name) END"));
assert.ok(partPkScript.includes("CREATE NONCLUSTERED INDEX [IX_ma_vt] ON ' + @tbl + N' ([ma_vt] ASC)'"));

console.log("fieldCustomize.test.js: ALL PASSED");
