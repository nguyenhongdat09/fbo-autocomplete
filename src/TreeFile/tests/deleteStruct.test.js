const assert = require("assert");

function stripSqlComments(sql_text) {
    if (!sql_text || typeof sql_text !== "string") return "";
    return sql_text
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/--.*$/gm, "");
}

function hasAlterTableAddColumn(sql_text) {
    if (!sql_text || typeof sql_text !== "string") return false;
    const clean_sql = stripSqlComments(sql_text);

    const alter_table_column_regex = /\bALTER\s+TABLE\s+[\s\S]+?\b(?:ADD\s+(?:COLUMN\s+)?(?!(?:CONSTRAINT|CHECK|FOREIGN\s+KEY|PRIMARY\s+KEY|UNIQUE|PERIOD\s+FOR)\b)|DROP\s+COLUMN\b|ALTER\s+COLUMN\b)/i;
    return alter_table_column_regex.test(clean_sql);
}

function runTests() {
    console.log("=== Testing ALTER TABLE ADD COLUMN detection ===");

    // Case 1: Simple ADD column
    assert.strictEqual(hasAlterTableAddColumn("ALTER TABLE dmkh ADD ma_nv varchar(32)"), true, "Case 1 failed");

    // Case 2: ADD COLUMN
    assert.strictEqual(hasAlterTableAddColumn("alter table [dbo].[m01$000000] add column [ma_bp] varchar(33) null"), true, "Case 2 failed");

    // Case 3: ADD with parentheses
    assert.strictEqual(hasAlterTableAddColumn("ALTER TABLE dmbp ADD (ma_kho varchar(33), ten_kho nvarchar(100))"), true, "Case 3 failed");

    // Case 4: Multiple lines & indent
    const multiline_sql = `
        IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE name = 'ma_vt')
        BEGIN
            ALTER TABLE dmdt
            ADD ma_vt VARCHAR(32) NULL
        END
    `;
    assert.strictEqual(hasAlterTableAddColumn(multiline_sql), true, "Case 4 failed");

    // Case 5: Dynamic SQL in string
    assert.strictEqual(hasAlterTableAddColumn("EXEC('ALTER TABLE dmkh ADD ma_nv varchar(32)')"), true, "Case 5 failed");

    // Case 6: Single-line comment should NOT trigger
    assert.strictEqual(hasAlterTableAddColumn("-- ALTER TABLE dmkh ADD ma_nv varchar(32)\nSELECT * FROM dmkh"), false, "Case 6 failed");

    // Case 7: Block comment should NOT trigger
    assert.strictEqual(hasAlterTableAddColumn("/* ALTER TABLE dmkh ADD ma_nv varchar(32) */\nSELECT 1"), false, "Case 7 failed");

    // Case 8: ADD CONSTRAINT should NOT trigger
    assert.strictEqual(hasAlterTableAddColumn("ALTER TABLE dmkh ADD CONSTRAINT pk_dmkh PRIMARY KEY (ma_kh)"), false, "Case 8 failed");

    // Case 9: ADD CHECK should NOT trigger
    assert.strictEqual(hasAlterTableAddColumn("ALTER TABLE dmkh ADD CHECK (status in ('0', '1'))"), false, "Case 9 failed");

    // Case 10: ADD FOREIGN KEY should NOT trigger
    assert.strictEqual(hasAlterTableAddColumn("ALTER TABLE dmkh ADD FOREIGN KEY (ma_kh) REFERENCES dmkhtmp(ma_kh)"), false, "Case 10 failed");

    // Case 11: Normal SELECT should NOT trigger
    assert.strictEqual(hasAlterTableAddColumn("SELECT * FROM dmkh WHERE status = '1'"), false, "Case 11 failed");

    // Case 12: DROP COLUMN
    assert.strictEqual(hasAlterTableAddColumn("ALTER TABLE dmkh DROP COLUMN ma_nv"), true, "Case 12 failed");

    // Case 13: ALTER COLUMN
    assert.strictEqual(hasAlterTableAddColumn("ALTER TABLE dmkh ALTER COLUMN ten_kh nvarchar(255)"), true, "Case 13 failed");

    // Case 14: User example: "ALTER Table ALter Column" (mixed case)
    assert.strictEqual(hasAlterTableAddColumn("ALTER Table dmkh ALter Column ten_kh nvarchar(255)"), true, "Case 14 failed (ALTER Table ALter Column)");

    // Case 15: Mixed case: "alter TABLE dmkh Add ma_nv varchar(32)"
    assert.strictEqual(hasAlterTableAddColumn("alter TABLE dmkh Add ma_nv varchar(32)"), true, "Case 15 failed");

    // Case 16: Mixed case: "Alter Table [m01$000000] aDd CoLuMn [ma_bp] varchar(33)"
    assert.strictEqual(hasAlterTableAddColumn("Alter Table [m01$000000] aDd CoLuMn [ma_bp] varchar(33)"), true, "Case 16 failed");

    // Case 17: Mixed case: "aLtEr TaBlE dmkh dRoP cOlUmN ma_nv"
    assert.strictEqual(hasAlterTableAddColumn("aLtEr TaBlE dmkh dRoP cOlUmN ma_nv"), true, "Case 17 failed");

    // Case 18: Mixed case with ADD CONSTRAINT should NOT trigger
    assert.strictEqual(hasAlterTableAddColumn("Alter Table dmkh aDd CoNsTrAiNt pk_dmkh primary key (ma_kh)"), false, "Case 18 failed");

    // Case 19: Dynamic SQL partition pattern (User example)
    const partition_dynamic_sql = `
        -- Cap nhat Credit (ZCR): bo sung cot cho master (mcr$) va detail (dcr$) tren moi partition
        DECLARE @q nvarchar(max)

        SELECT @q = ''
        SELECT @q = @q + 'ALTER TABLE ' + QUOTENAME(a.name) + ' ADD ty_le_ht_td numeric(19, 4) NULL;' + CHAR(13) + CHAR(10)
        FROM sys.tables a
        WHERE a.name LIKE 'mcr$%'
          AND NOT EXISTS (SELECT 1 FROM sys.columns b WHERE b.object_id = a.object_id AND b.name = 'ty_le_ht_td')
        IF @q <> '' EXEC sp_executesql @q
    `;
    assert.strictEqual(hasAlterTableAddColumn(partition_dynamic_sql), true, "Case 19 failed (Dynamic SQL partition)");

    console.log("All 19 test cases passed successfully!");
}

runTests();
