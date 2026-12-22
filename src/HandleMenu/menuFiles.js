const fs = require("fs");
const path = require("path");
const { collectMenuFiles, normalizePartitionTableName } = require("../UpdatePackage/UpdateMenuAnalyzer");

const TABS = ["Dir", "Grid", "Filter", "Report", "Upload"];
const HIDDEN_EXT = /\.(frx|xlsx?|rpt)$/i;
const TABLE_TABS = new Set(["Dir", "Grid", "Filter"]);
const ROOT_TABLE = /<(?:dir|grid)\s[^>]*?\btable\s*=\s*"([^"]+)"/;

/** Bảng khai ở thẻ gốc <dir>/<grid>; bảng kỳ quy về $000000, tên ghép từ entity thì bỏ qua. */
function tableOf(full, cache) {
    if (!cache.has(full)) {
        let name = "";
        try {
            const m = fs.readFileSync(full, "utf8").match(ROOT_TABLE);
            if (m) name = normalizePartitionTableName(m[1]);
        } catch {
            // không đọc được file thì không hiện bảng
        }
        cache.set(full, /^[A-Za-z_][A-Za-z0-9_$]*$/.test(name) ? name : "");
    }
    return cache.get(full);
}

/** Tab của file trong App_Data\Controllers, "Khác" cho phần còn lại. */
function tabOf(rel) {
    const m = rel.match(/^App_Data\\Controllers\\(?:Templates\\)?([^\\]+)\\[^\\]+\.(xml|f)$/i);
    return (m && TABS.find(t => t.toLowerCase() === m[1].toLowerCase())) || "Khác";
}

/** Cùng tên thì chỉ giữ .xml, không có .xml mới lấy .f. */
function preferXml(files) {
    const xml = new Set(files.filter(f => /\.xml$/i.test(f.rel)).map(f => f.rel.toLowerCase()));
    return files.filter(f => !/\.f$/i.test(f.rel) || !xml.has(f.rel.toLowerCase().replace(/\.f$/, ".xml")));
}

function toView(fileMap, tables) {
    return preferXml([...fileMap.values()])
        // include dùng chung không nhắc tới controller thì không phải file của menu này
        .filter(f => !HIDDEN_EXT.test(f.rel) && !(f.reason === "Include" && f.isStandard && !f.declared))
        .map(f => ({
            tab: tabOf(f.rel),
            table: TABLE_TABS.has(tabOf(f.rel)) ? tableOf(f.full, tables) : "",
            name: path.basename(f.rel),
            dir: path.dirname(f.rel).replace(/^App_Data\\Controllers\\?/i, ""),
            rel: f.rel,
            declare: f.declared === true
        }))
        .sort((a, b) => Number(a.declare) - Number(b.declare) || a.rel.localeCompare(b.rel));
}

/** onPartial nhận danh sách tạm mỗi khi tìm thêm được file. */
async function listMenuFiles(root, menu, onPartial) {
    const tables = new Map();
    const onProgress = onPartial && (found => onPartial(toView(found, tables)));
    const { fileMap } = await collectMenuFiles({ menuItem: menu, sourceRoot: root, onProgress });
    return toView(fileMap, tables);
}

module.exports = { listMenuFiles, preferXml, tabOf };
