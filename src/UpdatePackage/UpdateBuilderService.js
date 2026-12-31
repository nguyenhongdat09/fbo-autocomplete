const fs = require("fs");
const path = require("path");
const archiver = require("archiver");
const { getObjectDefinition, getTableCreateScript, generateInsertScriptFromSelect } = require("./UpdateSqlService");
const { saveUpdFile } = require("./UpdateFilesService");

function formatYyyymmdd(d = new Date()) {
    const pad = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

function buildOutputFolderName(projectUpdateCode, dept, user, memo, date = new Date()) {
    const parts = [];
    if (projectUpdateCode && projectUpdateCode.trim()) parts.push(projectUpdateCode.trim());
    const userTag = [dept, user].map(s => String(s || "").trim()).filter(Boolean).join(".");
    if (userTag) parts.push(userTag);
    parts.push(formatYyyymmdd(date));
    if (memo && memo.trim()) parts.push(memo.trim());
    return parts.join("_").replace(/[<>:"/\\|?*]/g, "_");
}

function buildDropHeader(badge, objName) {
    const esc = String(objName || "").replace(/'/g, "''");
    if (badge === "PROC") return `IF OBJECT_ID(N'${esc}', N'P') IS NOT NULL DROP PROCEDURE [${objName}];`;
    if (badge === "VIEW") return `IF OBJECT_ID(N'${esc}', N'V') IS NOT NULL DROP VIEW [${objName}];`;
    if (badge === "FUNC") return `IF OBJECT_ID(N'${esc}') IS NOT NULL DROP FUNCTION [${objName}];`;
    if (badge === "TRG") return `IF OBJECT_ID(N'${esc}', N'TR') IS NOT NULL DROP TRIGGER [${objName}];`;
    return "";
}

function writeUtf8Bom(filePath, content) {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, "\uFEFF" + content, "utf8");
}

async function exportSqlObjects(conn, objects, outPath, warnings) {
    if (!objects.length) return 0;
    if (!conn) {
        warnings.push(`Thiếu kết nối SQL để xuất ${objects.length} object ra ${path.basename(outPath)}.`);
        return 0;
    }
    const chunks = [];
    let exported = 0;
    // Xuất Table trước để các Proc/View/Func bên dưới tham chiếu được
    const ordered = [
        ...objects.filter(o => o.badge === "TBL"),
        ...objects.filter(o => o.badge !== "TBL")
    ];
    for (const obj of ordered) {
        try {
            if (obj.badge === "TBL") {
                const tblScript = await getTableCreateScript(conn, obj.label);
                if (!tblScript || !tblScript.trim()) {
                    warnings.push(`Không lấy được cấu trúc bảng '${obj.label}'.`);
                    continue;
                }
                chunks.push(`-- ============================================`);
                chunks.push(`-- TABLE: ${obj.label}`);
                chunks.push(`-- ============================================`);
                chunks.push(tblScript.trim());
                chunks.push("GO");
                chunks.push("");
                exported++;
                continue;
            }
            const def = await getObjectDefinition(conn, obj.label);
            if (!def || !def.trim()) {
                warnings.push(`Không lấy được OBJECT_DEFINITION cho '${obj.label}'.`);
                continue;
            }
            const drop = buildDropHeader(obj.badge, obj.label);
            chunks.push(`-- ============================================`);
            chunks.push(`-- ${obj.badge}: ${obj.label}`);
            chunks.push(`-- ============================================`);
            if (drop) {
                chunks.push(drop);
                chunks.push("GO");
            }
            chunks.push(def.trim());
            chunks.push("GO");
            chunks.push("");
            exported++;
        } catch (e) {
            warnings.push(`Lỗi xuất '${obj.label}': ${e.message}`);
        }
    }
    if (exported > 0) {
        writeUtf8Bom(outPath, chunks.join("\r\n"));
    }
    return exported;
}

async function exportDataScripts(conn, dataItems, outPath, warnings) {
    if (!dataItems.length) return 0;
    if (!conn) {
        warnings.push(`Thiếu kết nối SQL để xuất ${dataItems.length} Data Script ra ${path.basename(outPath)}.`);
        return 0;
    }
    const chunks = [];
    let count = 0;
    for (const item of dataItems) {
        try {
            const script = await generateInsertScriptFromSelect(conn, item.label);
            chunks.push(script);
            count++;
        } catch (e) {
            warnings.push(`Lỗi xuất Data Script (${item.label}): ${e.message}`);
        }
    }
    if (count > 0) {
        writeUtf8Bom(outPath, chunks.join("\r\n"));
    }
    return count;
}

/**
 * Gộp INSERT của các bảng khai báo thành 1 script, chia khối theo database.
 * @param {{db: string, label: string}[]} items
 */
async function buildDeclareSql(items, conns) {
    const parts = [];
    const warnings = [];
    for (const role of ["App", "Sys"]) {
        const picked = items.filter(x => x.db === role);
        if (!picked.length) continue;
        const conn = role === "App" ? conns.app : conns.sys;
        if (!conn) {
            warnings.push(`Thiếu kết nối SQL ${role}.`);
            continue;
        }
        parts.push(`USE [${conn.database}]`, "GO", "");
        for (const item of picked) {
            try {
                parts.push(await generateInsertScriptFromSelect(conn, item.label));
            } catch (e) {
                warnings.push(`${item.label}: ${e.message}`);
                parts.push(`-- Lỗi xuất: ${item.label}`, "");
            }
        }
    }
    return { content: parts.join("\r\n"), warnings };
}

/**
 * Thực thi Create Update:
 * 1. Tạo thư mục {SaveToDir}\{ma_da_update}_{Dept}.{User}_{yyyyMMdd}_{Memo}
 * 2. Copy Web files -> Web\{relPath}
 * 3. Xuất SQL objects -> Script\App\01.GenSQL_app.sql & Script\Sys\01.GenSQL_sys.sql
 * 4. Xuất Data Scripts -> Script\App\02.DataSQL_app.sql & Script\Sys\02.DataSQL_sys.sql
 * 5. Xuất Custom SQL -> Script\App\00.OtherSQL_app.sql & Script\Sys\00.OtherSQL_sys.sql
 * 6. Lưu .upd nếu có updFilePath
 */
async function createUpdatePackage(req) {
    const folderName = buildOutputFolderName(req.maDaUpdate, req.currDept, req.userTag, req.memo);
    const outputFolder = path.join(String(req.saveToDir || "").trim(), folderName);
    if (!fs.existsSync(outputFolder)) {
        fs.mkdirSync(outputFolder, { recursive: true });
    }

    const warnings = [];
    let copiedFiles = 0;
    const normProgram = String(req.programDir || "").trim().replace(/\//g, "\\").replace(/\\+$/, "");
    const items = req.items || [];

    // 1. Copy Web Files
    for (const it of items.filter(x => x.kind === "FILE")) {
        const srcPath = it.fullPath && fs.existsSync(it.fullPath)
            ? it.fullPath
            : path.join(normProgram, it.label);
        if (!fs.existsSync(srcPath)) {
            warnings.push(`Không tìm thấy file nguồn: ${srcPath}`);
            continue;
        }
        const destPath = path.join(outputFolder, "Web", it.label);
        const destDir = path.dirname(destPath);
        if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
        fs.copyFileSync(srcPath, destPath);
        copiedFiles++;
    }

    // 2. Export SQL Objects
    const appObjects = items.filter(x => x.kind === "SQL_APP" && x.badge !== "DATA");
    const sysObjects = items.filter(x => x.kind === "SQL_SYS" && x.badge !== "DATA");
    const appObjCount = await exportSqlObjects(
        req.appConn, appObjects, path.join(outputFolder, "Script", "App", "01.GenSQL_app.sql"), warnings
    );
    const sysObjCount = await exportSqlObjects(
        req.sysConn, sysObjects, path.join(outputFolder, "Script", "Sys", "01.GenSQL_sys.sql"), warnings
    );

    // 3. Export Data Scripts (SELECT -> INSERT)
    const appData = items.filter(x => x.kind === "SQL_APP" && x.badge === "DATA");
    const sysData = items.filter(x => x.kind === "SQL_SYS" && x.badge === "DATA");
    const appDataCount = await exportDataScripts(
        req.appConn, appData, path.join(outputFolder, "Script", "App", "02.DataSQL_app.sql"), warnings
    );
    const sysDataCount = await exportDataScripts(
        req.sysConn, sysData, path.join(outputFolder, "Script", "Sys", "02.DataSQL_sys.sql"), warnings
    );

    // 4. Export Custom SQL (00.OtherSQL_app.sql / 00.OtherSQL_sys.sql)
    if (req.appSql && req.appSql.trim()) {
        writeUtf8Bom(path.join(outputFolder, "Script", "App", "00.OtherSQL_app.sql"), req.appSql);
    }
    if (req.sysSql && req.sysSql.trim()) {
        writeUtf8Bom(path.join(outputFolder, "Script", "Sys", "00.OtherSQL_sys.sql"), req.sysSql);
    }

    // 5. Save .upd if path provided
    if (req.saveUpdWithCreate && req.updFilePath && req.updFilePath.trim()) {
        try {
            saveUpdFile(req.updFilePath.trim(), {
                items,
                appSql: req.appSql || "",
                sysSql: req.sysSql || "",
                programDir: req.programDir,
                saveToDir: req.saveToDir
            });
        } catch (e) {
            warnings.push(`Không lưu được file .upd: ${e.message}`);
        }
    }

    return {
        outputFolder,
        copiedFiles,
        appObjCount,
        sysObjCount,
        appDataCount,
        sysDataCount,
        warnings
    };
}

/**
 * Nén thư mục update thành <thư mục>.zip nằm cạnh nó, trong zip giữ nguyên tên thư mục.
 * @returns {Promise<string>} đường dẫn file zip
 */
async function zipUpdateFolder(folder) {
    const zipPath = `${folder}.zip`;
    const temp = `${zipPath}.tmp`;
    try {
        await new Promise((resolve, reject) => {
            const output = fs.createWriteStream(temp);
            const archive = archiver("zip", { zlib: { level: 9 } });
            output.on("close", resolve);
            output.on("error", reject);
            // file đọc không được cũng coi là lỗi, tránh gửi đi bản zip thiếu
            archive.on("warning", reject);
            archive.on("error", reject);
            archive.pipe(output);
            archive.directory(folder, path.basename(folder));
            archive.finalize();
        });
        await fs.promises.rename(temp, zipPath);
    } finally {
        await fs.promises.rm(temp, { force: true });
    }
    return zipPath;
}

module.exports = {
    zipUpdateFolder,
    buildOutputFolderName,
    buildDeclareSql,
    createUpdatePackage
};
