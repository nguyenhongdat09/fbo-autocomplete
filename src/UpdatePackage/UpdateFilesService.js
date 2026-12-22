const fs = require("fs");
const path = require("path");
const { XMLParser } = require("fast-xml-parser");

const xmlParser = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: false,
    trimValues: false
});

/**
 * Tách tên file .upd hoặc thư mục update dạng:
 * - {menu_id}_{User}_{yyyyMMdd}_{MaYC}[.upd]
 * - {MaDA}_{Dept}.{User}_{yyyyMMdd}_{MaYC}
 * Bỏ tiền tố dự án/phòng ban ({MaDA}_{Dept}.) để chỉ hiển thị phần mã YC (hoặc phần sau) thật gọn.
 * @param {string} rawName
 */
function parseUpdateEntryName(rawName) {
    const base = String(rawName || "").replace(/\.upd$/i, "").replace(/_+$/, "");
    // Bỏ tiền tố "{MA_DA}_{DEPT}." (vd "TOSOH_FSD.", "CVL_FSD.") nếu có
    const withoutProjDept = base.replace(/^[^_]+_[^._]+\./, "");
    const parts = base.split("_");
    const dateIdx = parts.findIndex(p => /^\d{8}$/.test(p));
    if (dateIdx >= 0) {
        const yc = parts.slice(dateIdx + 1).filter(Boolean).join("_");
        const rawUser = dateIdx > 0 ? parts[dateIdx - 1] : "";
        const user = rawUser.includes(".") ? rawUser.split(".").pop() : rawUser;
        const menuId = dateIdx > 1 ? parts.slice(0, dateIdx - 1).filter(Boolean).join("_") : "";
        const d = parts[dateIdx];
        const shortDate = `${d.slice(6, 8)}/${d.slice(4, 6)}/${d.slice(0, 4)}`;
        return { yc: yc || withoutProjDept || base, user, menuId, shortDate };
    }
    return { yc: withoutProjDept || base, user: "", menuId: "", shortDate: "" };
}

function formatDateTime(dt) {
    if (!(dt instanceof Date) || isNaN(dt.getTime())) return "";
    const pad = n => String(n).padStart(2, "0");
    return `${pad(dt.getDate())}/${pad(dt.getMonth() + 1)}/${dt.getFullYear()} ${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

/**
 * Liệt kê các file .upd trong UpdateFiles\{MA_DA}, lọc LIKE theo userFilter.
 * Nếu userFilter rỗng -> hiển thị tất cả.
 * @param {string} updateFilesDir
 * @param {string} userFilter
 */
function listUpdateFiles(updateFilesDir, userFilter) {
    if (!updateFilesDir || !fs.existsSync(updateFilesDir)) {
        return { exists: false, items: [] };
    }
    const filterLower = String(userFilter || "").trim().toLowerCase();
    const dirents = fs.readdirSync(updateFilesDir, { withFileTypes: true });
    const items = [];

    for (const d of dirents) {
        if (d.isDirectory()) continue;
        const name = d.name;
        if (!name.toLowerCase().endsWith(".upd")) continue;

        if (filterLower && !name.toLowerCase().includes(filterLower)) {
            continue;
        }

        const fullPath = path.join(updateFilesDir, name);
        let mtimeMs = 0;
        let dateStr = "";
        try {
            const st = fs.statSync(fullPath);
            mtimeMs = st.mtimeMs;
            dateStr = formatDateTime(st.mtime);
        } catch {
            // ignore stat error
        }

        const parsed = parseUpdateEntryName(name);
        items.push({
            name,
            fullPath,
            kind: "upd",
            date: dateStr,
            mtimeMs,
            yc: parsed.yc,
            user: parsed.user,
            menuId: parsed.menuId
        });
    }

    // Mới nhất lên đầu
    items.sort((a, b) => b.mtimeMs - a.mtimeMs || a.name.localeCompare(b.name));
    return { exists: true, items };
}

/**
 * Liệt kê các thư mục update đã tạo trong Save To Dir (vd \\172.168.5.14\CustomerUpdate\TOSOH\update),
 * lọc theo userFilter (nếu có), sắp xếp mới nhất lên đầu để copy đường dẫn gửi BA nhanh.
 * @param {string} updateDir
 * @param {string} userFilter
 */
function listOutputFolders(updateDir, userFilter) {
    if (!updateDir || !fs.existsSync(updateDir)) {
        return { exists: false, items: [] };
    }
    const filterLower = String(userFilter || "").trim().toLowerCase();
    const dirents = fs.readdirSync(updateDir, { withFileTypes: true });
    const items = [];

    for (const d of dirents) {
        if (!d.isDirectory()) continue;
        const name = d.name;
        if (filterLower && !name.toLowerCase().includes(filterLower)) {
            continue;
        }

        const fullPath = path.join(updateDir, name);
        let mtimeMs = 0;
        let dateStr = "";
        try {
            const st = fs.statSync(fullPath);
            mtimeMs = st.mtimeMs;
            dateStr = formatDateTime(st.mtime);
        } catch {
            // ignore stat error
        }

        const parsed = parseUpdateEntryName(name);
        items.push({
            name,
            fullPath,
            kind: "folder",
            date: dateStr,
            mtimeMs,
            yc: parsed.yc,
            user: parsed.user
        });
    }

    items.sort((a, b) => b.mtimeMs - a.mtimeMs || a.name.localeCompare(b.name));
    return { exists: true, items };
}

function getFileBadge(filePath) {
    const ext = path.extname(filePath || "").replace(/^\./, "").toUpperCase();
    return ext || "FILE";
}

function mapSqlTypeToBadge(sType, typeAttr) {
    const t = String(sType || typeAttr || "").toUpperCase();
    if (t === "U" || t === "TBL" || t === "TABLE" || t.startsWith("U0")) return "TBL";
    if (t === "P" || t.startsWith("S0") || t === "STORE" || t === "STOREDPROCEDURE") return "PROC";
    if (t === "FN" || t === "IF" || t === "TF" || t.startsWith("F0") || t === "FUNCTION") return "FUNC";
    if (t === "V" || t.startsWith("V0") || t === "VIEW") return "VIEW";
    if (t === "TR" || t.startsWith("T0") || t === "TRIGGER") return "TRG";
    return "PROC";
}

/**
 * Đọc file .upd (tương thích cả định dạng FSDStudio51 lẫn MyCodingStudio).
 * @param {string} updFilePath
 * @param {string} programDir
 */
function loadUpdFile(updFilePath, programDir) {
    const xml = fs.readFileSync(updFilePath, "utf8");
    const doc = xmlParser.parse(xml);
    const ds = doc && doc.NewDataSet ? doc.NewDataSet : {};

    const rawT1 = ds.Table1 ? (Array.isArray(ds.Table1) ? ds.Table1 : [ds.Table1]) : [];
    const rawT2 = ds.Table2 ? (Array.isArray(ds.Table2) ? ds.Table2 : [ds.Table2]) : [];

    const normRoot = String(programDir || "").trim().replace(/\//g, "\\").replace(/\\+$/, "");
    const items = [];
    const seen = new Set();

    for (const row of rawT1) {
        if (!row || typeof row !== "object") continue;
        const sView = String(row.sView || "").trim();
        const sDB = String(row.sDB || "").trim();
        const sType = String(row.sType || "").trim();
        const sValue = String(row.sValue || "").trim();
        const sCode = String(row.sCode || "").trim();
        const sUrl = String(row.sUrl || "").trim();
        const typeAttr = String(row.type || "").trim();
        const nameAttr = String(row.name || "").trim();

        // Case 1: DATA SELECT script (VD: sView = "SELECT * FROM dmkh WHERE ...")
        if (/^SELECT\s+/i.test(sView) || /^SELECT\s+/i.test(sValue) || sType.toUpperCase() === "DATA") {
            const sqlText = /^SELECT\s+/i.test(sView) ? sView : (sValue || sView);
            const kind = sDB.toLowerCase() === "sys" ? "SQL_SYS" : "SQL_APP";
            const key = `${kind}|DATA|${sqlText.toLowerCase()}`;
            if (!seen.has(key)) {
                seen.add(key);
                items.push({ kind, badge: "DATA", label: sqlText });
            }
            continue;
        }

        // Case 2: Web File (FSDStudio51: sView="File: \\..." / sType="X"; MyCodingStudio: sView="File")
        const isFile =
            sView.toLowerCase() === "file" ||
            sView.toLowerCase().startsWith("file:") ||
            typeAttr.toLowerCase() === "file" ||
            sType.toUpperCase() === "X";

        if (isFile) {
            let fullPath = "";
            if (sView.toLowerCase().startsWith("file:")) {
                fullPath = sView.slice(5).trim();
            } else if (sUrl && sValue && !sValue.includes("\\")) {
                fullPath = path.join(sUrl, sValue);
            } else {
                fullPath = sValue || nameAttr;
            }
            fullPath = fullPath.replace(/\//g, "\\");

            let relPath = nameAttr && nameAttr.includes("\\") ? nameAttr : fullPath;
            if (normRoot && fullPath.toLowerCase().startsWith(normRoot.toLowerCase() + "\\")) {
                relPath = fullPath.slice(normRoot.length + 1);
            } else {
                const appDataIdx = fullPath.toLowerCase().indexOf("\\app_data\\");
                const mainIdx = fullPath.toLowerCase().indexOf("\\main\\");
                if (appDataIdx >= 0) relPath = fullPath.slice(appDataIdx + 1);
                else if (mainIdx >= 0) relPath = fullPath.slice(mainIdx + 1);
            }

            const key = `FILE|${relPath.toLowerCase()}`;
            if (relPath && !seen.has(key)) {
                seen.add(key);
                items.push({
                    kind: "FILE",
                    badge: getFileBadge(relPath),
                    label: relPath,
                    fullPath
                });
            }
            continue;
        }

        // Case 3: SQL Object (Store / Func / View / Trigger)
        const objName = sCode || sValue || nameAttr;
        if (objName) {
            const kind = sDB.toLowerCase() === "sys" ? "SQL_SYS" : "SQL_APP";
            const badge = mapSqlTypeToBadge(sType, typeAttr);
            const key = `${kind}|${objName.toLowerCase()}`;
            if (!seen.has(key)) {
                seen.add(key);
                items.push({ kind, badge, label: objName });
            }
        }
    }

    const appSql = rawT2.map(r => String(r.AppSQL || "").trim()).filter(Boolean).join("\nGO\n");
    const sysSql = rawT2.map(r => String(r.SysSQL || "").trim()).filter(Boolean).join("\nGO\n");

    return { items, appSql, sysSql };
}

function escapeXml(s) {
    return String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function toUncPath(p) {
    const s = String(p || "").trim().replace(/\//g, "\\");
    if (/^z:\\/i.test(s)) {
        return "\\\\172.168.5.14\\CustomerPro\\" + s.slice(3);
    }
    return s;
}

/**
 * Ghi file .upd chuẩn SaveUpdateSchema (tương thích FSDStudio51 & MyCodingStudio).
 * Luôn chuyển ổ map Z:\ về đường dẫn UNC \\172.168.5.14\CustomerPro\ để máy khác mở được.
 */
function saveUpdFile(updFilePath, { items, appSql, sysSql, programDir, saveToDir }) {
    const dir = path.dirname(updFilePath);
    if (dir && !fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }

    const normProgram = toUncPath(programDir).replace(/\\+$/, "");
    const normSaveTo = toUncPath(saveToDir);
    const lines = ['<?xml version="1.0" standalone="yes"?>', "<NewDataSet>"];

    for (const it of items || []) {
        if (it.kind === "FILE") {
            const rawFull = it.fullPath || (normProgram ? path.join(normProgram, it.label) : it.label);
            const fullPath = toUncPath(rawFull);
            const fileDir = path.dirname(fullPath) + "\\";
            const fileName = path.basename(fullPath);
            lines.push("  <Table1>");
            lines.push(`    <sView>File: ${escapeXml(fullPath)}</sView>`);
            lines.push("    <sDB />");
            lines.push("    <sType>X</sType>");
            lines.push(`    <sValue>${escapeXml(fileName)}</sValue>`);
            lines.push(`    <sUrl>${escapeXml(fileDir)}</sUrl>`);
            lines.push(`    <sUrlSaveTo>${escapeXml(normSaveTo || fileDir)}</sUrlSaveTo>`);
            lines.push("    <type>File</type>");
            lines.push(`    <name>${escapeXml(it.label)}</name>`);
            lines.push("  </Table1>");
        } else if (it.badge === "DATA") {
            const dbLabel = it.kind === "SQL_SYS" ? "Sys" : "App";
            lines.push("  <Table1>");
            lines.push(`    <sView>${escapeXml(it.label)}</sView>`);
            lines.push(`    <sDB>${dbLabel}</sDB>`);
            lines.push("    <sType>DATA</sType>");
            lines.push(`    <sValue>${escapeXml(it.label)}</sValue>`);
            lines.push("    <type>Data</type>");
            lines.push(`    <name>${escapeXml(it.label)}</name>`);
            lines.push("  </Table1>");
        } else {
            const dbLabel = it.kind === "SQL_SYS" ? "Sys" : "App";
            const typeMap = { TBL: "U", PROC: "S00", FUNC: "F00", VIEW: "V00", TRG: "T00" };
            const labelMap = { TBL: "Table", PROC: "Store", FUNC: "Function", VIEW: "View", TRG: "Trigger" };
            const sType = typeMap[it.badge] || "S00";
            const typeName = labelMap[it.badge] || "Store";
            lines.push("  <Table1>");
            lines.push(`    <sView>${typeName}: ${escapeXml(it.label)} (CREATE)</sView>`);
            lines.push(`    <sDB>${dbLabel}</sDB>`);
            lines.push(`    <sType>${sType}</sType>`);
            lines.push(`    <sValue>${escapeXml(it.label)}</sValue>`);
            lines.push(`    <sCode>${escapeXml(it.label)}</sCode>`);
            lines.push(`    <type>${typeName}</type>`);
            lines.push(`    <name>${escapeXml(it.label)}</name>`);
            lines.push("  </Table1>");
        }
    }

    lines.push("  <Table2>");
    lines.push(appSql && appSql.trim() ? `    <AppSQL>${escapeXml(appSql)}</AppSQL>` : "    <AppSQL />");
    lines.push(sysSql && sysSql.trim() ? `    <SysSQL>${escapeXml(sysSql)}</SysSQL>` : "    <SysSQL />");
    lines.push("  </Table2>");
    lines.push("</NewDataSet>");

    fs.writeFileSync(updFilePath, lines.join("\r\n"), "utf8");
}

module.exports = {
    parseUpdateEntryName,
    listUpdateFiles,
    listOutputFolders,
    loadUpdFile,
    saveUpdFile
};
