const assert = require("assert");
const GroupFileQueryMatcher = require("../SearchFile/GroupFileQueryMatcher");

function filterWithQuery(files, query) {
    const matcher = new GroupFileQueryMatcher(query);
    const matched = files.filter((rel) => matcher.matches(rel));
    return GroupFileQueryMatcher.filterDuplicateDotF(matched);
}

function run() {
    console.log("=== Testing GroupFileQueryMatcher.filterDuplicateDotF ===");

    const sample_files = [
        "App_Data\\Controllers\\Grid\\BIPOTran.f",
        "App_Data\\Controllers\\Grid\\BIPOTran.xml",
        "App_Data\\Controllers\\Grid\\BIOPOTran.f",
        "App_Data\\Controllers\\Grid\\A\\a.bat.f",
        "App_Data\\Controllers\\Grid\\A\\a.bat.xml",
        "App_Data\\Controllers\\Grid\\Dir\\nested.f",
        "App_Data\\Controllers\\Grid\\Dir\\nested.xml",
        "App_Data\\Controllers\\Filter\\BIPOTran.f",
        "App_Data\\Controllers\\Filter\\BIPOTran.xml",
        "App_Data\\Controllers\\Dir\\BIPOTran.f",
        "App_Data\\Controllers\\Dir\\BIPOTran.xml",
        "App_Data\\Controllers\\Lookup\\BIPOTran.f",
        "App_Data\\Controllers\\Lookup\\BIPOTran.xml",
        "Grid\\k.f",
        "Grid\\k.xml",
        "Filter\\OnlyDotF.f",
        "Dir\\CaseTest.F",
        "Dir\\casetest.XML",
    ];

    // 1. Search "BIPOTr grid" -> có cả .xml và .f trong Grid -> chỉ hiện .xml
    assert.deepStrictEqual(
        filterWithQuery(sample_files, "BIPOTr grid"),
        ["App_Data\\Controllers\\Grid\\BIPOTran.xml"]
    );

    // 2. Search "BIPOTr grid f" -> chỉ khớp .f -> không ẩn .f
    assert.deepStrictEqual(
        filterWithQuery(sample_files, "BIPOTr grid f"),
        ["App_Data\\Controllers\\Grid\\BIPOTran.f"]
    );

    // 3. Search "BIOPOTr gri" -> chỉ có file .f (không có .xml cùng tên) -> vẫn hiện .f
    assert.deepStrictEqual(
        filterWithQuery(sample_files, "BIOPOTr gri"),
        ["App_Data\\Controllers\\Grid\\BIOPOTran.f"]
    );

    // 4. File lồng Grid/A/a.bat.f + a.bat.xml -> không ẩn .f
    assert.deepStrictEqual(
        filterWithQuery(sample_files, "a.bat grid"),
        [
            "App_Data\\Controllers\\Grid\\A\\a.bat.f",
            "App_Data\\Controllers\\Grid\\A\\a.bat.xml",
        ]
    );

    // 5. File lồng Grid/Dir/nested.f + nested.xml -> không ẩn .f (không nằm trực tiếp dưới Dir)
    assert.deepStrictEqual(
        filterWithQuery(sample_files, "nested"),
        [
            "App_Data\\Controllers\\Grid\\Dir\\nested.f",
            "App_Data\\Controllers\\Grid\\Dir\\nested.xml",
        ]
    );

    // 6. Áp dụng cho cả Filter và Dir, không áp dụng cho Lookup
    assert.deepStrictEqual(
        filterWithQuery(sample_files, "BIPOTr"),
        [
            "App_Data\\Controllers\\Grid\\BIPOTran.xml",
            "App_Data\\Controllers\\Filter\\BIPOTran.xml",
            "App_Data\\Controllers\\Dir\\BIPOTran.xml",
            "App_Data\\Controllers\\Lookup\\BIPOTran.f",
            "App_Data\\Controllers\\Lookup\\BIPOTran.xml",
        ]
    );

    // 7. Dạng ngắn Grid/k.f + Grid/k.xml -> chỉ hiện Grid/k.xml
    assert.deepStrictEqual(
        filterWithQuery(sample_files, "grid\\k"),
        ["Grid\\k.xml"]
    );

    // 8. Filter/OnlyDotF.f không có .xml -> vẫn hiện
    assert.deepStrictEqual(
        filterWithQuery(sample_files, "OnlyDotF"),
        ["Filter\\OnlyDotF.f"]
    );

    // 9. Không phân biệt hoa thường tên file và phần mở rộng
    assert.deepStrictEqual(
        filterWithQuery(sample_files, "casetest"),
        ["Dir\\casetest.XML"]
    );

    // 10. .xml ở Dir không ẩn .f cùng tên ở Grid
    assert.deepStrictEqual(
        filterWithQuery(
            ["App_Data\\Controllers\\Dir\\SameName.xml", "App_Data\\Controllers\\Grid\\SameName.f"],
            "SameName"
        ),
        ["App_Data\\Controllers\\Dir\\SameName.xml", "App_Data\\Controllers\\Grid\\SameName.f"]
    );

    console.log("=== All GroupFileQueryMatcher tests passed! ===");
}

module.exports = { run };

if (require.main === module) {
    run();
}
