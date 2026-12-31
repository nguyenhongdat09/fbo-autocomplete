const fs = require("fs");
const path = require("path");

const PREFER_DOT_F_FOLDERS = new Set(["dir", "grid", "filter"]);
const ALLOWED_PREFIXES = new Set(["", "controllers", "app_data/controllers"]);

/**
 * Compile lazy search query:
 * - ',' = OR
 * - space = AND
 * - '*', '%' = .* ; '?', '_' = .
 */
function compileQuery(rawQuery) {
    const raw = String(rawQuery || "").trim();
    if (!raw) return [];
    const orParts = raw.split(",").map(s => s.trim()).filter(Boolean);
    return orParts.map(group => {
        return group.split(/\s+/).filter(Boolean).map(rawToken => {
            const token = rawToken.replace(/\\/g, "/");
            if (!/[*%?_]/.test(token)) {
                return { plain: token.toLowerCase(), regex: null };
            }
            let pat = "";
            for (const ch of token) {
                if (ch === "*" || ch === "%") pat += ".*";
                else if (ch === "?" || ch === "_") pat += ".";
                else pat += ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            }
            return { plain: null, regex: new RegExp(pat, "i") };
        });
    }).filter(g => g.length > 0);
}

function matchesCompiledQuery(relPath, orGroups) {
    if (!orGroups || orGroups.length === 0) return true;
    const target = String(relPath || "").replace(/\\/g, "/");
    const targetLower = target.toLowerCase();
    for (const andGroup of orGroups) {
        let ok = true;
        for (const term of andGroup) {
            const hit = term.regex ? term.regex.test(target) : targetLower.includes(term.plain);
            if (!hit) { ok = false; break; }
        }
        if (ok) return true;
    }
    return false;
}

function parseDirectControllerFile(relPath) {
    const norm = String(relPath || "").replace(/\\/g, "/").trim();
    const segs = norm.split("/").filter(Boolean);
    if (segs.length < 2) return null;
    const folder = segs[segs.length - 2].toLowerCase();
    if (!PREFER_DOT_F_FOLDERS.has(folder)) return null;
    const prefix = segs.slice(0, -2).join("/").toLowerCase();
    if (!ALLOWED_PREFIXES.has(prefix)) return null;

    const fileName = segs[segs.length - 1];
    const lower = fileName.toLowerCase();
    if (lower.endsWith(".xml") && fileName.length > 4) {
        return { key: `${prefix}/${folder}/${lower.slice(0, -4)}`, ext: ".xml" };
    }
    if (lower.endsWith(".f") && fileName.length > 2) {
        return { key: `${prefix}/${folder}/${lower.slice(0, -2)}`, ext: ".f" };
    }
    return null;
}

function filterPreferDotF(files) {
    if (files.length <= 1) return files;
    const dotFKeys = new Set();
    for (const f of files) {
        const parsed = parseDirectControllerFile(f.rel);
        if (parsed && parsed.ext === ".f") dotFKeys.add(parsed.key);
    }
    if (dotFKeys.size === 0) return files;
    return files.filter(f => {
        const parsed = parseDirectControllerFile(f.rel);
        return !(parsed && parsed.ext === ".xml" && dotFKeys.has(parsed.key));
    });
}

function computeDaysAgo(mtimeMs) {
    if (!mtimeMs) return 9999;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const fileDate = new Date(mtimeMs);
    const fileDayStart = new Date(fileDate.getFullYear(), fileDate.getMonth(), fileDate.getDate()).getTime();
    const diffDays = Math.floor((todayStart - fileDayStart) / 86400000);
    return Math.max(1, diffDays + 1);
}

function walkDir(rootDir, currentDir, out, maxCount) {
    if (out.length >= maxCount) return;
    let entries;
    try {
        entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
        return;
    }
    for (const e of entries) {
        if (out.length >= maxCount) return;
        const full = path.join(currentDir, e.name);
        if (e.isDirectory()) {
            const lower = e.name.toLowerCase();
            if (lower === "node_modules" || lower === ".git" || lower === "obj" || lower === ".vs" || lower === "structure") continue;
            walkDir(rootDir, full, out, maxCount);
        } else if (e.isFile()) {
            if (e.name.toLowerCase().endsWith(".xsd")) continue;
            const rel = path.relative(rootDir, full);
            let mtimeMs = 0;
            try { mtimeMs = fs.statSync(full).mtimeMs; } catch { /* ignore */ }
            out.push({ rel, full, mtimeMs, daysAgo: computeDaysAgo(mtimeMs) });
        }
    }
}

/**
 * Quét toàn bộ thư mục nguồn (kể cả App_Data, Main, bin, Handler/ashx, Script, Images, file ở root, ...).
 * @param {string} sourceRoot
 * @param {number} [maxScan=100000]
 */
function scanProjectFiles(sourceRoot, maxScan = 100000) {
    const normRoot = String(sourceRoot || "").trim().replace(/\//g, "\\").replace(/\\+$/, "");
    if (!normRoot || !fs.existsSync(normRoot)) return [];

    const all = [];
    walkDir(normRoot, normRoot, all, maxScan);
    return all;
}

/**
 * Nhóm danh sách file theo folder ngắn gọn (Dir, Grid, Filter, Report, Templates\Excel, Main...)
 * Hỗ trợ lọc theo số ngày sửa gần nhất (maxDays = null là tất cả) và sort file sửa mới nhất lên đầu.
 */
function buildFileGroups(allFiles, rawQuery, filterChips, maxDays = null, maxReturn = 400) {
    const compiled = compileQuery(rawQuery);
    const hasSearchQuery = compiled.length > 0;
    const chips = (filterChips || []).map(c => String(c).toLowerCase());
    const explicitXml = chips.includes(".xml") && !chips.includes(".f");
    // Khi user chủ ý gõ từ khóa tìm kiếm -> bỏ qua lọc theo số ngày; ô tìm kiếm trống -> lọc theo combobox ngày
    const dayLimit = (!hasSearchQuery && maxDays !== null && maxDays !== undefined && maxDays !== "*" && Number(maxDays) > 0)
        ? Number(maxDays)
        : null;

    let matched = [];
    for (const f of allFiles) {
        if (dayLimit !== null && (f.daysAgo || 9999) > dayLimit) continue;
        if (!matchesCompiledQuery(f.rel, compiled)) continue;
        if (chips.length > 0) {
            const lower = f.rel.toLowerCase();
            if (!chips.some(ch => lower.includes(ch))) continue;
        }
        matched.push(f);
    }

    if (!explicitXml) {
        matched = filterPreferDotF(matched);
    }
    // Sort file sửa gần nhất lên đầu
    matched.sort((a, b) => (b.mtimeMs || 0) - (a.mtimeMs || 0) || a.rel.localeCompare(b.rel));
    if (matched.length > maxReturn) {
        matched = matched.slice(0, maxReturn);
    }

    const groupMap = new Map();
    for (const f of matched) {
        const norm = f.rel.replace(/\//g, "\\");
        let folderLabel = path.dirname(norm);
        folderLabel = folderLabel
            .replace(/^App_Data\\Controllers\\/i, "")
            .replace(/^App_Data\\/i, "")
            .replace(/^\.$/, "(Root)");
        const fileName = path.basename(norm);
        const ext = (path.extname(fileName).replace(/^\./, "") || "FILE").toUpperCase();

        if (!groupMap.has(folderLabel)) groupMap.set(folderLabel, { files: [], latestMtime: 0 });
        const bucket = groupMap.get(folderLabel);
        if ((f.mtimeMs || 0) > bucket.latestMtime) bucket.latestMtime = f.mtimeMs || 0;
        bucket.files.push({
            name: fileName,
            rel: norm,
            full: f.full,
            ext,
            mtimeMs: f.mtimeMs || 0,
            daysAgo: f.daysAgo || 1
        });
    }

    const groups = [];
    for (const [folder, bucket] of groupMap.entries()) {
        bucket.files.sort((a, b) => (b.mtimeMs || 0) - (a.mtimeMs || 0) || a.name.localeCompare(b.name));
        groups.push({ folder, latestMtime: bucket.latestMtime, files: bucket.files });
    }
    groups.sort((a, b) => (b.latestMtime || 0) - (a.latestMtime || 0) || a.folder.localeCompare(b.folder));
    return groups;
}

const BULK_SKIP_DIRS = new Set([
    "node_modules", ".git", "obj", ".vs", "structure",
    "logs", "log", "temp", "tmp", "backup", "backups", "updatefiles", "packages"
]);

/**
 * Tách chuỗi user dán vào modal "Dán" theo xuống dòng (\r\n, \n, \r), dấu phẩy (,), chấm phẩy (;), tab (\t).
 */
function parseBulkPasteTokens(rawText) {
    const rawTokens = String(rawText || "")
        .split(/[\r\n,;\t]+/)
        .map(l => {
            let s = l.trim();
            if (/^file:/i.test(s)) s = s.slice(5).trim();
            s = s.replace(/^(?:[-•*]|\d+[.)])\s+/, "").trim();
            s = s.replace(/^["'`]|["'`]$/g, "").trim();
            if (/^z:[\\/]/i.test(s)) {
                s = "\\\\172.168.5.14\\CustomerPro\\" + s.slice(3).replace(/\//g, "\\");
            }
            return s;
        })
        .filter(Boolean);

    const out = [];
    const seen = new Set();
    for (const t of rawTokens) {
        const k = t.toLowerCase();
        if (!seen.has(k)) {
            seen.add(k);
            out.push(t);
        }
    }
    return out;
}

function safeIsFile(p) {
    try {
        return fs.existsSync(p) && fs.statSync(p).isFile();
    } catch {
        return false;
    }
}

/**
 * Phân giải danh sách file user dán vào modal "Dán".
 */
function resolvePastedFiles(sourceRoot, rawText, allFiles) {
    const normRoot = String(sourceRoot || "").trim().replace(/\//g, "\\").replace(/\\+$/, "");
    const lines = parseBulkPasteTokens(rawText);

    const matched = [];
    const notFound = [];
    const seen = new Set();

    for (const line of lines) {
        let hits = [];
        // 1. Đường dẫn tuyệt đối tồn tại trực tiếp
        if (path.isAbsolute(line) && safeIsFile(line)) {
            const rel = normRoot && line.toLowerCase().startsWith(normRoot.toLowerCase() + "\\")
                ? line.slice(normRoot.length + 1)
                : path.basename(line);
            hits.push({ rel, full: line });
        } else {
            // 2. Đường dẫn tương đối
            const cleanRel = line.replace(/\//g, "\\").replace(/^\\+/, "");
            if (normRoot && cleanRel) {
                const probes = [
                    path.join(normRoot, cleanRel),
                    path.join(normRoot, "App_Data", cleanRel),
                    path.join(normRoot, "App_Data", "Controllers", cleanRel),
                    path.join(normRoot, "Main", cleanRel),
                    path.join(normRoot, "AppHandler", cleanRel),
                    path.join(normRoot, "Handler", cleanRel),
                    path.join(normRoot, "Script", cleanRel),
                    path.join(normRoot, "bin", cleanRel)
                ];
                if (!cleanRel.includes("\\")) {
                    probes.push(
                        path.join(normRoot, "App_Data", "Controllers", "Dir", cleanRel),
                        path.join(normRoot, "App_Data", "Controllers", "Grid", cleanRel),
                        path.join(normRoot, "App_Data", "Controllers", "Filter", cleanRel),
                        path.join(normRoot, "App_Data", "Controllers", "Report", cleanRel),
                        path.join(normRoot, "App_Data", "Controllers", "Lookup", cleanRel),
                        path.join(normRoot, "App_Data", "Controllers", "Include", cleanRel),
                        path.join(normRoot, "App_Data", "Controllers", "Templates", "Excel", cleanRel),
                        path.join(normRoot, "App_Data", "Controllers", "Templates", "Frx", cleanRel),
                        path.join(normRoot, "App_Data", "Controllers", "Templates", "Upload", cleanRel)
                    );
                }
                for (const p of probes) {
                    if (safeIsFile(p)) {
                        hits.push({ rel: path.relative(normRoot, p), full: p });
                        break;
                    }
                }
            }
            // 3. Quét trong index đã load
            if (hits.length === 0 && Array.isArray(allFiles)) {
                const compiled = compileQuery(cleanRel);
                hits = allFiles.filter(f => matchesCompiledQuery(f.rel, compiled));
                if (!cleanRel.toLowerCase().endsWith(".xml") && hits.length > 1) {
                    hits = filterPreferDotF(hits);
                }
            }
        }

        if (hits.length === 0) {
            notFound.push(line);
        } else {
            for (const h of hits) {
                const k = h.rel.toLowerCase();
                if (!seen.has(k)) {
                    seen.add(k);
                    const ext = (path.extname(h.rel).replace(/^\./, "") || "FILE").toUpperCase();
                    matched.push({ kind: "FILE", badge: ext, label: h.rel, fullPath: h.full });
                }
            }
        }
    }

    return { matched, notFound };
}

/**
 * Tìm file bất đồng bộ theo danh sách token ngắn khi chưa load full index.
 * Không gọi statSync cho từng file nên nhanh hơn nhiều lần trên thư mục mạng và có giới hạn thời gian để không bị treo.
 */
async function findFilesByTokensAsync(sourceRoot, tokens, options = {}) {
    const normRoot = String(sourceRoot || "").trim().replace(/\//g, "\\").replace(/\\+$/, "");
    const list = Array.isArray(tokens) ? tokens.filter(Boolean) : [];
    if (!normRoot || list.length === 0) {
        return { matched: [], notFound: list, timedOut: false };
    }
    try {
        if (!fs.existsSync(normRoot)) {
            return { matched: [], notFound: list, timedOut: false };
        }
    } catch {
        return { matched: [], notFound: list, timedOut: false };
    }

    const timeoutMs = Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : 8000;
    const maxDirs = Number(options.maxDirs) > 0 ? Number(options.maxDirs) : 3000;
    const concurrency = Number(options.concurrency) > 0 ? Number(options.concurrency) : 8;
    const deadline = Date.now() + timeoutMs;

    const specs = list.map(tok => {
        const cleanRel = String(tok).replace(/\//g, "\\").replace(/^\\+/, "");
        return {
            tok,
            cleanRel,
            explicitXml: cleanRel.toLowerCase().endsWith(".xml"),
            compiled: compileQuery(cleanRel),
            hits: []
        };
    });

    const queue = [normRoot];
    let dirCount = 0;
    let timedOut = false;

    async function scanOneDir(dir) {
        let entries;
        try {
            entries = await fs.promises.readdir(dir, { withFileTypes: true });
        } catch {
            return;
        }
        for (const e of entries) {
            const full = path.join(dir, e.name);
            if (e.isDirectory()) {
                if (BULK_SKIP_DIRS.has(e.name.toLowerCase())) continue;
                queue.push(full);
            } else if (e.isFile()) {
                if (e.name.toLowerCase().endsWith(".xsd")) continue;
                const rel = path.relative(normRoot, full);
                for (const sp of specs) {
                    if (matchesCompiledQuery(rel, sp.compiled)) {
                        sp.hits.push({ rel, full });
                    }
                }
            }
        }
    }

    while (queue.length > 0) {
        if (Date.now() > deadline || dirCount >= maxDirs) {
            timedOut = true;
            break;
        }
        const batch = queue.splice(0, concurrency);
        dirCount += batch.length;
        await Promise.all(batch.map(scanOneDir));
    }

    const matched = [];
    const notFound = [];
    const seen = new Set();

    for (const sp of specs) {
        let hits = sp.hits;
        if (!sp.explicitXml && hits.length > 1) {
            hits = filterPreferDotF(hits);
        }
        if (hits.length === 0) {
            notFound.push(sp.tok);
        } else {
            for (const h of hits) {
                const k = h.rel.toLowerCase();
                if (!seen.has(k)) {
                    seen.add(k);
                    const ext = (path.extname(h.rel).replace(/^\./, "") || "FILE").toUpperCase();
                    matched.push({ kind: "FILE", badge: ext, label: h.rel, fullPath: h.full });
                }
            }
        }
    }

    return { matched, notFound, timedOut };
}

module.exports = {
    scanProjectFiles,
    buildFileGroups,
    parseBulkPasteTokens,
    resolvePastedFiles,
    findFilesByTokensAsync,
    filterPreferDotF
};
