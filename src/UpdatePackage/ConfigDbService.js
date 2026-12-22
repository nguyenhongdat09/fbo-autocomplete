const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const UNC_CUSTOMER_PRO = "\\\\172.168.5.14\\CustomerPro\\";

/** @type {{ dbPath: string, mtimeMs: number, projects: any[], options: Record<string, string> } | null} */
let _cache = null;

function normalizePathForMatch(p) {
    if (!p) return "";
    let s = String(p).trim().replace(/\//g, "\\").replace(/\\+$/, "");
    if (/^z:\\/i.test(s)) {
        s = UNC_CUSTOMER_PRO + s.slice(3);
    }
    return s.toLowerCase();
}

function ensureTrailingSlash(p) {
    if (!p) return "";
    const s = String(p).trim().replace(/\//g, "\\");
    return s.endsWith("\\") ? s : s + "\\";
}

/**
 * Thử đọc SQLite bằng node:sqlite (Node 22+) trước, fallback sang python sqlite3 (chế độ chỉ đọc).
 * @param {string} dbPath
 * @returns {Promise<{ projects: any[], options: Record<string, string> }>}
 */
async function readConfigDbRaw(dbPath) {
    // 1. Thử node:sqlite (nếu runtime hỗ trợ)
    try {
        // Dùng eval('require') để webpack không cố bundle module built-in node:sqlite
        const nodeSqlite = eval("require")("node:sqlite");
        if (nodeSqlite && typeof nodeSqlite.DatabaseSync === "function") {
            const db = new nodeSqlite.DatabaseSync(dbPath, { readOnly: true });
            try {
                const projects = db.prepare(`
                    SELECT
                        IFNULL(ma_da, '') AS maDa,
                        IFNULL(ten_da, '') AS tenDa,
                        IFNULL(webprogram_dir, '') AS webProgramDir,
                        IFNULL(update_dir, '') AS updateDir,
                        IFNULL(ma_da_update, '') AS maDaUpdate,
                        IFNULL(server, '') AS server,
                        IFNULL(sysdatabase, '') AS sysDatabase,
                        IFNULL(status, 0) AS status,
                        IFNULL(web_host01, '') AS webHost01,
                        IFNULL(web_host02, '') AS webHost02,
                        IFNULL(stt, 0) AS stt
                    FROM dmda
                `).all();

                const opts = {};
                try {
                    const optRows = db.prepare("SELECT IFNULL(name, '') AS name, IFNULL(val, '') AS val FROM options").all();
                    for (const r of optRows) {
                        if (r.name) opts[String(r.name)] = String(r.val || "");
                    }
                } catch {
                    // Bảng options có thể khác schema ở bản cũ — thử fallback theo index cột ở nhánh python hoặc bỏ qua
                }
                if (Object.keys(opts).length > 0) {
                    return { projects, options: opts };
                }
            } finally {
                db.close();
            }
        }
    } catch {
        // Fallback sang python
    }

    // 2. Fallback: python sqlite3 (read-only URI để không bao giờ khóa file của FSDStudio)
    const pyScript = [
        "import json, sqlite3, sys",
        "p = sys.argv[1]",
        "uri = 'file:' + p.replace('\\\\', '/') + '?mode=ro'",
        "conn = sqlite3.connect(uri, uri=True)",
        "cur = conn.cursor()",
        "projects = []",
        "for r in cur.execute('SELECT IFNULL(ma_da,\"\"), IFNULL(ten_da,\"\"), IFNULL(webprogram_dir,\"\"), IFNULL(update_dir,\"\"), IFNULL(ma_da_update,\"\"), IFNULL(server,\"\"), IFNULL(sysdatabase,\"\"), IFNULL(status,0), IFNULL(web_host01,\"\"), IFNULL(web_host02,\"\"), IFNULL(stt,0) FROM dmda'):",
        "    projects.append({'maDa': r[0], 'tenDa': r[1], 'webProgramDir': r[2], 'updateDir': r[3], 'maDaUpdate': r[4], 'server': r[5], 'sysDatabase': r[6], 'status': r[7], 'webHost01': r[8], 'webHost02': r[9], 'stt': r[10]})",
        "opts = {}",
        "try:",
        "    cols = [d[1].lower() for d in cur.execute('PRAGMA table_info(options)').fetchall()]",
        "    name_i = cols.index('name') if 'name' in cols else 3",
        "    val_i = cols.index('val') if 'val' in cols else (cols.index('value') if 'value' in cols else 7)",
        "    for r in cur.execute('SELECT * FROM options'):",
        "        k = r[name_i] if name_i < len(r) else None",
        "        v = r[val_i] if val_i < len(r) else ''",
        "        if k: opts[str(k)] = '' if v is None else str(v)",
        "except Exception:",
        "    pass",
        "conn.close()",
        "print(json.dumps({'projects': projects, 'options': opts}, ensure_ascii=True))"
    ].join("\n");

    return new Promise((resolve, reject) => {
        execFile(
            "python",
            ["-c", pyScript, dbPath],
            {
                encoding: "utf8",
                maxBuffer: 20 * 1024 * 1024,
                env: { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8" }
            },
            (err, stdout, stderr) => {
            if (err) {
                reject(new Error(`Không đọc được config.db (${dbPath}): ${stderr || err.message}`));
                return;
            }
            try {
                resolve(JSON.parse(stdout));
            } catch (parseErr) {
                reject(new Error(`Lỗi parse dữ liệu config.db: ${parseErr.message}`));
            }
        });
    });
}

async function loadConfigDb(dbPath) {
    if (!dbPath || !fs.existsSync(dbPath)) {
        return { projects: [], options: {}, warning: `Không tìm thấy config.db tại: ${dbPath || "(trống)"}` };
    }
    const stat = fs.statSync(dbPath);
    if (_cache && _cache.dbPath === dbPath && _cache.mtimeMs === stat.mtimeMs) {
        return { projects: _cache.projects, options: _cache.options, warning: "" };
    }
    try {
        const data = await readConfigDbRaw(dbPath);
        _cache = { dbPath, mtimeMs: stat.mtimeMs, projects: data.projects || [], options: data.options || {} };
        return { projects: _cache.projects, options: _cache.options, warning: "" };
    } catch (e) {
        return { projects: [], options: {}, warning: e.message };
    }
}

/**
 * Khớp group đang chọn trên cây FBO Project với bản ghi trong config.db.
 * @param {string} dbPath
 * @param {string} groupLabel VD: "TOSOH - FBISP30" hoặc "CVL - FBISP30"
 * @param {string} groupRootPath VD: "Z:\\FBI\\TOSOH\\FBISP30" hoặc "\\\\172.168.5.14\\CustomerPro\\FBI\\CVL\\FBISP30"
 */
async function resolveProjectFromConfigDb(dbPath, groupLabel, groupRootPath) {
    const { projects, options, warning } = await loadConfigDb(dbPath);
    const normRoot = normalizePathForMatch(groupRootPath);
    const codeGuess = String(groupLabel || "").split(/\s*-\s*/)[0].trim();

    let matched = null;
    if (normRoot) {
        matched = projects.find(p => normalizePathForMatch(p.webProgramDir) === normRoot) || null;
    }
    if (!matched && codeGuess) {
        matched = projects.find(p => String(p.maDa || "").trim().toLowerCase() === codeGuess.toLowerCase()) || null;
    }
    if (!matched && normRoot) {
        // So sánh theo tên thư mục cha chứa tên dự án (vd ...\CVL\FBISP30)
        matched = projects.find(p => {
            const pNorm = normalizePathForMatch(p.webProgramDir);
            return pNorm && (normRoot.includes(pNorm) || pNorm.includes(normRoot));
        }) || null;
    }

    const maDa = (matched && matched.maDa) || codeGuess || path.basename(groupRootPath || "PROJECT");
    const maDaUpdate = (matched && matched.maDaUpdate) || maDa;
    const webProgramDir = ensureTrailingSlash((matched && matched.webProgramDir) || groupRootPath || "");
    const updateDir = ensureTrailingSlash((matched && matched.updateDir) || `\\\\172.168.5.14\\CustomerUpdate\\${maDa}\\update\\`);
    const baseUpdateFilesDir = ensureTrailingSlash(options.m_updatefile_dir || "\\\\172.168.5.14\\CustomerUpdate\\UpdateFiles\\");
    const updateFilesDir = ensureTrailingSlash(path.join(baseUpdateFilesDir, maDa));

    return {
        maDa,
        tenDa: (matched && matched.tenDa) || groupLabel || maDa,
        maDaUpdate,
        // ưu tiên địa chỉ nội bộ (web_host02)
        webHost: String((matched && (matched.webHost02 || matched.webHost01)) || "").trim(),
        webProgramDir,
        localRootPath: groupRootPath || webProgramDir,
        updateDir,
        updateFilesDir,
        currDept: (options.CurrDept || "FSD").trim(),
        currUser: (options.CurrUser || "").trim(),
        matchedInConfigDb: Boolean(matched),
        warning
    };
}

module.exports = {
    loadConfigDb,
    resolveProjectFromConfigDb,
    normalizePathForMatch,
    ensureTrailingSlash
};
