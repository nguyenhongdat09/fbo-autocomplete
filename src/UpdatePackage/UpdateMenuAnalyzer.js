const fs = require("fs");
const path = require("path");
const { withPool, listSqlObjects } = require("./UpdateSqlService");
const { buildCommandUpdateScripts } = require("./UpdateMenuService");
const { filterPreferDotF } = require("./UpdateFileScanner");
const { findDeclarationFiles } = require("./DeclarationIndex");

const CONTROLLER_FOLDERS = ["Dir", "Grid", "Filter", "Report", "Lookup", "Query", "Notify"];
const TEMPLATE_FOLDERS = [
    "Templates\\Excel",
    "Templates\\Frx",
    "Templates\\Report",
    "Templates\\Upload",
    "Templates\\Mail"
];

const CUSTOM_PREFIX_RE = /^(?:zc|zs|rs_|z_|fn_zc|fn_zs|v_zc|v_zs)/i;
const SYSTEM_PREFIX_RE = /^(?:FastBusiness\$|fsd_|sys|sp_|xp_|fn_Get|dm[a-z0-9_]+$)/i;
const TRANSACTION_TABLE_RE = /^(?:ct\d|ct0|bk\d|bk_|gl\d|in\d|ar\d|ap\d|fa\d|co\d|hr\d|log_|audit_|temp|tmp_|ph\d|[mdchir]\d{2}|c\d{2}|s\d{2})/i;
const DECLARE_KEY_COLS = ["ma_ct", "controller", "basetable", "xfile", "sysid", "wmenu_id", "menu_id"];

function computeDaysAgo(mtimeMs) {
    if (!mtimeMs) return 9999;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const fileDate = new Date(mtimeMs);
    const fileDayStart = new Date(fileDate.getFullYear(), fileDate.getMonth(), fileDate.getDate()).getTime();
    return Math.max(1, Math.floor((todayStart - fileDayStart) / 86400000) + 1);
}

function getExtBadge(relPath) {
    const ext = path.extname(relPath || "").replace(/^\./, "").toUpperCase();
    return ext || "FILE";
}

function readTextSafe(filePath) {
    try {
        const buf = fs.readFileSync(filePath);
        if (buf.length >= 2 && buf[0] === 0xFF && buf[1] === 0xFE) {
            return buf.slice(2).toString("utf16le");
        }
        return buf.toString("utf8");
    } catch {
        return "";
    }
}

/**
 * Chuẩn hóa tên bảng phân kỳ (r00$202601, r00$%Partition, r00$$partition$current, r00$) -> r00$000000.
 */
function normalizePartitionTableName(rawName) {
    const clean = String(rawName || "").trim().replace(/^\[?dbo\]?\./i, "").replace(/^\[|\]$/g, "");
    if (!clean) return "";
    if (/\$[1-9]\d{5}$/.test(clean)) return clean.replace(/\$[1-9]\d{5}$/, "$000000");
    if (/\$[1-9]\d{3}$/.test(clean)) return clean.replace(/\$[1-9]\d{3}$/, "$000000");
    if (/\$%(?:Partition|Year)/i.test(clean)) return clean.replace(/\$%(?:Partition|Year).*$/i, "$000000");
    if (/\$\$partition/i.test(clean)) return clean.replace(/\$\$partition.*$/i, "$000000");
    if (clean.endsWith("$")) return clean + "000000";
    return clean;
}

/**
 * Tìm file không phân biệt hoa thường trong 1 thư mục cụ thể.
 */
function listDirCache(dirPath, cache) {
    const key = dirPath.toLowerCase();
    if (cache.has(key)) return cache.get(key);
    let entries = [];
    try {
        if (fs.existsSync(dirPath)) {
            entries = fs.readdirSync(dirPath, { withFileTypes: true })
                .filter(d => d.isFile())
                .map(d => d.name);
        }
    } catch {
        entries = [];
    }
    cache.set(key, entries);
    return entries;
}

function findFileInDirCI(dirPath, targetFileName, cache) {
    const want = String(targetFileName || "").toLowerCase();
    if (!want) return null;
    const files = listDirCache(dirPath, cache);
    const hit = files.find(f => f.toLowerCase() === want);
    return hit ? path.join(dirPath, hit) : null;
}

/**
 * Đọc file .aspx (Main\*.aspx) để tìm tên controller gốc.
 */
function extractControllersFromAspx(aspxContent) {
    const found = new Set();
    const reList = [
        /\bController\s*=\s*["']([^"']+)["']/gi,
        /\bdata-controller\s*=\s*["']([^"']+)["']/gi,
        /\bcontroller\s*:\s*["']([^"']+)["']/gi
    ];
    for (const re of reList) {
        let m;
        while ((m = re.exec(aspxContent)) !== null) {
            const val = String(m[1] || "").trim();
            if (val && /^[A-Za-z0-9_.-]+$/.test(val)) found.add(val);
        }
    }
    return Array.from(found);
}

/**
 * Đọc App_Data/PageMetadata.xml để tra controller từ link id (dạng không có .aspx).
 */
function findControllerInPageMetadata(sourceRoot, linkId) {
    const metaPath = path.join(sourceRoot, "App_Data", "PageMetadata.xml");
    if (!fs.existsSync(metaPath)) return { metaPath: null, controllers: [] };
    const text = readTextSafe(metaPath);
    const esc = String(linkId || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`<page\\b[^>]*\\bid\\s*=\\s*["']${esc}["'][^>]*>`, "gi");
    const controllers = new Set();
    let m;
    while ((m = re.exec(text)) !== null) {
        const tag = m[0];
        const cm = tag.match(/\bcontroller\s*=\s*["']([^"']+)["']/i);
        if (cm && cm[1]) controllers.add(cm[1].trim());
    }
    return { metaPath, controllers: Array.from(controllers) };
}

/**
 * Trích xuất các tham chiếu từ nội dung XML controller:
 * - entity includes (SYSTEM "..\Include\...")
 * - sub-controllers (controller="...", showForm('...'))
 * - template files (reportFile="...", templateFile="...")
 */
function parseXmlReferences(xmlText) {
    const entities = new Set();
    const subControllers = new Set();
    const templateRefs = new Set();

    let m;
    // 1. <!ENTITY ... SYSTEM "...">
    const entRe = /<!ENTITY\s+[^\s>]+\s+SYSTEM\s+["']([^"']+)["']/gi;
    while ((m = entRe.exec(xmlText)) !== null) {
        if (m[1]) entities.add(m[1].trim());
    }

    // 2. controller="..." — bỏ lookup (AutoComplete/Lookup); lưới chi tiết (Grid) chỉ cần thư mục Grid
    const gridControllers = new Set();
    const tagRe = /<items\b(?:[^>"']|"[^"]*"|'[^']*')*>|\bcontroller\s*=\s*["']([A-Za-z_][A-Za-z0-9_]*)["']/gi;
    while ((m = tagRe.exec(xmlText)) !== null) {
        if (m[1]) {
            subControllers.add(m[1].trim());
            continue;
        }
        const ctrl = m[0].match(/\bcontroller\s*=\s*["']([A-Za-z_][A-Za-z0-9_]*)["']/i);
        const style = m[0].match(/\bstyle\s*=\s*["']([A-Za-z]+)["']/i);
        const kind = style ? style[1].toLowerCase() : "";
        if (!ctrl || kind === "autocomplete" || kind === "lookup") continue;
        (kind === "grid" ? gridControllers : subControllers).add(ctrl[1].trim());
    }

    // 3. showForm('...')
    const formRe = /\bshowForm\s*\(\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]\s*\)/gi;
    while ((m = formRe.exec(xmlText)) !== null) {
        if (m[1]) subControllers.add(m[1].trim());
    }

    // 4. reportFile / templateFile / excelTemplate / mailTemplate
    const tplRe = /\b(?:reportFile|templateFile|excelFile|mailFile)\s*=\s*["']([^"']+)["']/gi;
    while ((m = tplRe.exec(xmlText)) !== null) {
        const v = String(m[1] || "").trim();
        if (v && !v.includes("{") && !v.includes("$")) templateRefs.add(v);
    }

    return {
        entities: Array.from(entities),
        subControllers: Array.from(subControllers),
        gridControllers: Array.from(gridControllers).filter(c => !subControllers.has(c)),
        templateRefs: Array.from(templateRefs)
    };
}

/**
 * Thu thập các tên object SQL ứng viên từ toàn bộ nội dung XML & Include.
 */
function extractSqlCandidatesFromText(allText, sqlNameSet) {
    const matched = new Set();

    // 1. Chuẩn hóa bảng phân kỳ trước (r00$202601, r00$%Partition, r00$$partition -> r00$000000)
    const partRe = /\b([A-Za-z_][A-Za-z0-9_]*\$(?:\d{4,6}|%[A-Za-z]+|\$partition(?:\$[A-Za-z]+)?|\b))/gi;
    let m;
    while ((m = partRe.exec(allText)) !== null) {
        const norm = normalizePartitionTableName(m[1]);
        if (norm && sqlNameSet.has(norm.toLowerCase())) {
            matched.add(norm.toLowerCase());
        }
    }

    // 2. Quét mọi identifier (kể cả có dấu $ như FastBusiness$... hoặc r00$000000)
    const tokRe = /\b[A-Za-z_][A-Za-z0-9_$]{2,}\b/g;
    while ((m = tokRe.exec(allText)) !== null) {
        const lower = m[0].toLowerCase();
        if (sqlNameSet.has(lower)) {
            matched.add(lower);
        }
    }

    return Array.from(matched);
}

/**
 * Truy vết thêm 1 cấp phụ thuộc trong SQL Server qua sys.sql_expression_dependencies
 * (chỉ chạy cho các Proc / Func / View đã tìm thấy).
 */
async function querySqlDependenciesOneHop(conn, objectNames) {
    if (!conn || !objectNames || objectNames.length === 0) return [];
    const safeList = objectNames
        .slice(0, 80)
        .map(n => `N'${String(n).replace(/'/g, "''")}'`)
        .join(", ");
    if (!safeList) return [];

    try {
        return await withPool(conn, async pool => {
            const res = await pool.request().query(`
                SELECT DISTINCT
                    d.referenced_entity_name AS ref_name
                FROM sys.sql_expression_dependencies d WITH (NOLOCK)
                INNER JOIN sys.objects o WITH (NOLOCK) ON d.referencing_id = o.object_id
                WHERE o.name IN (${safeList})
                  AND d.referenced_entity_name IS NOT NULL
                  AND d.referenced_entity_name <> ''
            `);
            return (res.recordset || []).map(r => normalizePartitionTableName(r.ref_name)).filter(Boolean);
        });
    } catch {
        return [];
    }
}

function isCustomSqlObject(name, kind) {
    const n = String(name || "").trim();
    if (!n) return false;
    if (/^FastBusiness\$/i.test(n) || /^fsd_/i.test(n)) return false;
    if (CUSTOM_PREFIX_RE.test(n)) return true;
    // Bảng cấu trúc phân kỳ $000000: không tự tick trừ khi custom hoặc mới sửa
    if (kind === "TBL" && SYSTEM_PREFIX_RE.test(n)) return false;
    return false;
}

function isStandardInclude(filePath, seedControllers) {
    const base = path.basename(filePath || "").toLowerCase();
    if (CUSTOM_PREFIX_RE.test(base)) return false;
    for (const s of seedControllers || []) {
        const sl = String(s || "").toLowerCase();
        if (sl.length >= 3 && base.includes(sl)) return false;
    }
    // Mọi file nằm trong thư mục Include\* mà không mang tên custom/controller riêng đều là file dùng chung chuẩn FBO
    return true;
}

/**
 * Gom file web liên quan tới 1 menu (chưa áp quy tắc ưu tiên .f / .xml).
 */
async function collectMenuFiles({ menuItem, sourceRoot, onProgress }) {
    const normRoot = String(sourceRoot || "").trim().replace(/\//g, "\\").replace(/\\+$/, "");
    const controllersRoot = path.join(normRoot, "App_Data", "Controllers");
    const dirCache = new Map();

    // 2. Web Files BFS
    const fileMap = new Map(); // relLower -> { rel, full, ext, daysAgo, checked, isStandard, reason }
    const xmlTexts = [];
    const seedControllers = new Set();

    const addFile = (fullPath, { checked = true, isStandard = false, reason = "" } = {}) => {
        if (!fullPath || !fs.existsSync(fullPath)) return;
        const rel = path.relative(normRoot, fullPath);
        const key = rel.toLowerCase();
        if (fileMap.has(key)) return;
        let mtimeMs = 0;
        try { mtimeMs = fs.statSync(fullPath).mtimeMs; } catch { /* ignore */ }
        const daysAgo = computeDaysAgo(mtimeMs);
        fileMap.set(key, {
            rel,
            full: fullPath,
            ext: getExtBadge(rel),
            daysAgo,
            checked: isStandard ? daysAgo <= 3 : checked,
            isStandard,
            reason
        });
    };

    // trả dần file đã thấy để màn hình không phải chờ tìm xong hết
    let sent = 0;
    const flush = async () => {
        if (!onProgress || fileMap.size === sent) return;
        sent = fileMap.size;
        onProgress(fileMap);
        await new Promise(resolve => setImmediate(resolve));
    };

    const link = String(menuItem.link || "").trim();
    const sysid = String(menuItem.sysid || "").trim();

    if (link && link !== ".") {
        if (/\.aspx$/i.test(link)) {
            const aspxFull = findFileInDirCI(path.join(normRoot, "Main"), link, dirCache);
            if (aspxFull) {
                addFile(aspxFull, { checked: true, reason: "Trang .aspx" });
                const aspxText = readTextSafe(aspxFull);
                extractControllersFromAspx(aspxText).forEach(c => seedControllers.add(c));
            }
        } else {
            const pm = findControllerInPageMetadata(normRoot, link);
            pm.controllers.forEach(c => seedControllers.add(c));
            if (pm.metaPath && pm.controllers.length > 0) {
                addFile(pm.metaPath, { checked: false, isStandard: true, reason: "PageMetadata" });
            }
        }
    }
    if (sysid) seedControllers.add(sysid);

    // BFS qua các controller liên quan
    const visitedCtrls = new Set();
    const queue = Array.from(seedControllers).map(c => ({ name: c, depth: 0 }));
    const templateHints = new Set();

    while (queue.length > 0 && visitedCtrls.size < 25) {
        const { name: ctrlName, depth, gridOnly } = queue.shift();
        const ctrlLower = String(ctrlName || "").trim().toLowerCase();
        const visitKey = gridOnly ? `${ctrlLower}|grid` : ctrlLower;
        if (!ctrlLower || visitedCtrls.has(ctrlLower) || visitedCtrls.has(visitKey)) continue;
        visitedCtrls.add(visitKey);

        const isSeed = depth === 0;
        const candidates = [ctrlName];
        if (isSeed) {
            candidates.push(`${ctrlName}Form`, `${ctrlName}Filter`, `${ctrlName}MultiForm`, `${ctrlName}MultiGrid`);
        }

        for (const cand of candidates) {
            for (const folder of gridOnly ? ["Grid"] : CONTROLLER_FOLDERS) {
                const folderPath = path.join(controllersRoot, folder);
                const xmlPath = findFileInDirCI(folderPath, `${cand}.xml`, dirCache);
                const fPath = findFileInDirCI(folderPath, `${cand}.f`, dirCache);

                if (xmlPath) {
                    addFile(xmlPath, { checked: true, reason: isSeed ? folder : `Liên kết (${folder})` });
                    const xmlText = readTextSafe(xmlPath);
                    if (xmlText) {
                        xmlTexts.push(xmlText);
                        const refs = parseXmlReferences(xmlText);

                        // Include / Entity files
                        for (const entRel of refs.entities) {
                            const resolved = path.resolve(folderPath, entRel);
                            if (resolved.toLowerCase().startsWith(normRoot.toLowerCase() + "\\") && fs.existsSync(resolved)) {
                                const std = isStandardInclude(resolved, seedControllers);
                                addFile(resolved, { checked: !std, isStandard: std, reason: "Include" });
                                if (!std) {
                                    const entText = readTextSafe(resolved);
                                    if (entText) xmlTexts.push(entText);
                                }
                            }
                        }

                        // Sub-controllers (giới hạn depth <= 2)
                        if (depth < 2) {
                            const subs = [
                                ...refs.subControllers.map(name => ({ name, gridOnly: false })),
                                ...refs.gridControllers.map(name => ({ name, gridOnly: true }))
                            ];
                            for (const sub of subs) {
                                const sl = sub.name.toLowerCase();
                                if (!visitedCtrls.has(sl)) {
                                    // Bỏ qua các danh mục lõi trừ khi custom hoặc cùng gốc; lưới chi tiết luôn lấy
                                    if (sub.gridOnly || CUSTOM_PREFIX_RE.test(sub.name) || sl.includes(ctrlLower) || sl.endsWith("detail") || sl.endsWith("form") || sl.endsWith("filter") || sl.endsWith("grid")) {
                                        queue.push({ ...sub, depth: depth + 1 });
                                    }
                                }
                            }
                        }

                        // Template refs
                        refs.templateRefs.forEach(t => templateHints.add(t));
                    }
                }
                if (fPath) {
                    addFile(fPath, { checked: true, reason: isSeed ? folder : `Liên kết (${folder})` });
                }
                await flush();
            }
        }
    }

    // Tìm các file Template (Excel, Frx, Report, Upload, Mail) khớp tên controller hoặc templateHints
    const seedPrefixes = Array.from(seedControllers).map(s => s.toLowerCase()).filter(s => s.length >= 3);
    for (const tplRelFolder of TEMPLATE_FOLDERS) {
        const tplDir = path.join(controllersRoot, tplRelFolder);
        const files = listDirCache(tplDir, dirCache);
        for (const fn of files) {
            const fl = fn.toLowerCase();
            const baseNoExt = fl.replace(/\.[^.]+$/, "");
            const byHint = Array.from(templateHints).some(h => {
                const hl = path.basename(h).toLowerCase();
                return fl === hl || baseNoExt === hl.replace(/\.[^.]+$/, "");
            });
            const bySeed = seedPrefixes.some(p =>
                baseNoExt === p || baseNoExt.startsWith(p + "_") || baseNoExt.startsWith(p + ".")
            );
            if (byHint || bySeed) {
                addFile(path.join(tplDir, fn), { checked: true, reason: tplRelFolder.replace("Templates\\", "Template ") });
            }
        }
    }

    // Chứng từ: mẫu import đặt theo mã chứng từ (PVTran -> PVMaster, PVDetail)
    const isVoucher = String(menuItem.type || "").trim().toUpperCase() === "V" || /Tran$/.test(sysid);
    const prefix = sysid.replace(/Tran$/, "");
    if (isVoucher && prefix && prefix !== sysid) {
        const uploadDir = path.join(controllersRoot, "Templates", "Upload");
        for (const name of [sysid, `${prefix}Master`, `${prefix}Detail`]) {
            const hit = findFileInDirCI(uploadDir, `${name}.xml`, dirCache);
            if (hit) addFile(hit, { checked: true, reason: "Template Upload" });
        }
    }

    // File khai báo có nhắc tới controller (Config, Include, Options, Post); lâu nhất nên làm sau cùng
    await flush();
    for (const d of await findDeclarationFiles(normRoot, Array.from(seedControllers))) {
        addFile(d.full, { checked: d.own, isStandard: !d.own, reason: "Khai báo" });
        const added = fileMap.get(path.relative(normRoot, d.full).toLowerCase());
        if (added) added.declared = true;
    }

    return { normRoot, fileMap, xmlTexts, seedControllers, visitedCtrls };
}

/**
 * Phân tích toàn bộ thành phần cần update từ 1 dòng Menu:
 * - Command (wcommand + command)
 * - Web Files (Main/*.aspx, Controllers/{Dir,Grid,Filter,Report,Lookup,Query,Notify}, Templates/*, Include custom)
 * - SQL Objects (App & Sys: Proc, Func, View, Trigger, Table cấu trúc $000000) + 1 cấp phụ thuộc trong DB
 */
async function analyzeMenuForUpdate({ menuItem, sourceRoot, appConn, sysConn, cachedSqlGroups }) {
    // 1. Command scripts
    const commands = buildCommandUpdateScripts(menuItem).map(c => ({
        ...c,
        checked: true,
        reason: "Command"
    }));

    // 2. Web Files
    const { fileMap, xmlTexts, seedControllers, visitedCtrls } = await collectMenuFiles({ menuItem, sourceRoot });

    // Áp dụng quy tắc ưu tiên .f thay .xml trong Dir/Grid/Filter (y như màn hình chính)
    const rawFiles = Array.from(fileMap.values());
    const preferredFiles = filterPreferDotF(rawFiles);
    preferredFiles.sort((a, b) => Number(a.isStandard) - Number(b.isStandard) || a.rel.localeCompare(b.rel));

    // 3. SQL Objects (App & Sys)
    let sqlGroups = Array.isArray(cachedSqlGroups) && cachedSqlGroups.length > 0 ? cachedSqlGroups : null;
    if (!sqlGroups) {
        const [appG, sysG] = await Promise.all([
            appConn ? listSqlObjects(appConn, "App").catch(() => []) : Promise.resolve([]),
            sysConn ? listSqlObjects(sysConn, "Sys").catch(() => []) : Promise.resolve([])
        ]);
        sqlGroups = [...appG, ...sysG];
    }

    // Index theo tên (lowercase) -> danh sách { name, kind, db, daysAgo }
    const sqlIndex = new Map();
    for (const g of sqlGroups) {
        for (const it of g.items || []) {
            const key = String(it.name || "").toLowerCase();
            if (!sqlIndex.has(key)) sqlIndex.set(key, []);
            sqlIndex.get(key).push({
                name: it.name,
                kind: g.kind,
                db: g.db,
                daysAgo: it.daysAgo ?? 9999
            });
        }
    }

    const combinedXmlText = xmlTexts.join("\n");
    const directMatchedKeys = extractSqlCandidatesFromText(combinedXmlText, sqlIndex);

    // 1-hop dependency crawl trong SQL Server cho các Proc / Func / View tìm được
    const appCodeObjs = [];
    const sysCodeObjs = [];
    for (const key of directMatchedKeys) {
        for (const obj of sqlIndex.get(key) || []) {
            if (obj.kind !== "TBL") {
                if (obj.db === "Sys") sysCodeObjs.push(obj.name);
                else appCodeObjs.push(obj.name);
            }
        }
    }

    const [appDeps, sysDeps] = await Promise.all([
        querySqlDependenciesOneHop(appConn, appCodeObjs),
        querySqlDependenciesOneHop(sysConn, sysCodeObjs)
    ]);

    const allMatchedSql = new Map(); // `${db}|${name.toLowerCase()}` -> item
    const addSqlMatch = (obj, reason) => {
        // Không bao giờ đưa bảng phân kỳ theo tháng/năm ($YYYYMM / $YYYY)
        if (obj.kind === "TBL" && (/\$[1-9]\d{5}$/.test(obj.name) || /\$[1-9]\d{3}$/.test(obj.name))) return;
        const mapKey = `${obj.db}|${obj.name.toLowerCase()}`;
        if (allMatchedSql.has(mapKey)) return;

        const custom = isCustomSqlObject(obj.name, obj.kind);
        const recent = obj.daysAgo <= 7;
        const isSysCore = /^FastBusiness\$/i.test(obj.name) || /^fsd_/i.test(obj.name) || obj.name.toLowerCase() === "wcommand" || obj.name.toLowerCase() === "command";
        const isStandard = isSysCore || (!custom && !recent);
        // Proc/Func/View/Trigger custom hoặc mới sửa -> tick sẵn; Table chỉ tick sẵn khi custom hoặc mới sửa (và luôn là bảng cấu trúc $000000)
        const checked = !isStandard && (obj.kind !== "TBL" ? true : (custom || recent));

        allMatchedSql.set(mapKey, {
            kind: obj.db === "Sys" ? "SQL_SYS" : "SQL_APP",
            badge: obj.kind,
            label: obj.name,
            db: obj.db,
            daysAgo: obj.daysAgo,
            checked,
            isStandard,
            reason
        });
    };

    for (const key of directMatchedKeys) {
        for (const obj of sqlIndex.get(key) || []) {
            addSqlMatch(obj, "Khai báo trong XML");
        }
    }
    for (const depName of appDeps) {
        for (const obj of sqlIndex.get(depName.toLowerCase()) || []) {
            if (obj.db === "App") addSqlMatch(obj, "Gọi trong SQL");
        }
    }
    for (const depName of sysDeps) {
        for (const obj of sqlIndex.get(depName.toLowerCase()) || []) {
            if (obj.db === "Sys") addSqlMatch(obj, "Gọi trong SQL");
        }
    }

    const sqlItems = Array.from(allMatchedSql.values()).sort((a, b) => {
        if (a.isStandard !== b.isStandard) return Number(a.isStandard) - Number(b.isStandard);
        const kindOrder = { PROC: 0, FUNC: 1, VIEW: 2, TRG: 3, TBL: 4 };
        const ka = kindOrder[a.badge] ?? 9;
        const kb = kindOrder[b.badge] ?? 9;
        if (ka !== kb) return ka - kb;
        return a.label.localeCompare(b.label);
    });

    // 4. Khai báo (Data Declare) — tự động dò theo sys.columns trên cả App & Sys (bắt được cả bảng lạ của từng phiên bản)
    const declares = await discoverDeclareTables({
        menuItem,
        controllers: Array.from(visitedCtrls),
        seedControllers: Array.from(seedControllers),
        detectedTables: sqlItems.filter(x => x.badge === "TBL").map(x => x.label),
        appConn,
        sysConn
    });

    return {
        menu: menuItem,
        controllers: Array.from(seedControllers),
        commands,
        files: preferredFiles,
        sql: sqlItems,
        declares
    };
}

function sqlQuote(val) {
    return `'${String(val || "").replace(/'/g, "''")}'`;
}

function buildEqOrInClause(colName, values) {
    const seen = new Set();
    const uniq = [];
    for (const v of values) {
        const s = String(v || "").trim();
        if (s && !seen.has(s.toLowerCase())) {
            seen.add(s.toLowerCase());
            uniq.push(s);
        }
    }
    if (uniq.length === 0) return "";
    if (uniq.length === 1) return `${colName} = ${sqlQuote(uniq[0])}`;
    return `${colName} IN (${uniq.map(sqlQuote).join(", ")})`;
}

/**
 * Tra nhanh tên bảng chứng từ gốc (m71$000000, d71$000000...) từ voucherinfo (Sys) / dmct (App)
 * để tìm khai báo trong sysgendata / systransfer.
 */
async function lookupVoucherBaseTables(sysConn, maCtList) {
    if (!sysConn || !maCtList || maCtList.length === 0) return [];
    const where = buildEqOrInClause("ma_ct", maCtList);
    if (!where) return [];
    try {
        return await withPool(sysConn, async pool => {
            const chk = await pool.request().query(`SELECT OBJECT_ID(N'dbo.voucherinfo', N'U') AS oid`);
            if (!chk.recordset || !chk.recordset[0] || !chk.recordset[0].oid) return [];
            const res = await pool.request().query(`
                SELECT TOP 5 *
                FROM dbo.voucherinfo WITH (NOLOCK)
                WHERE ${where}
            `);
            const found = new Set();
            for (const r of res.recordset || []) {
                for (const val of Object.values(r)) {
                    const s = String(val || "").trim();
                    if (/^[a-zA-Z_][a-zA-Z0-9_]*\$000000$/i.test(s)) {
                        found.add(s.toLowerCase());
                    } else if (/^[a-zA-Z_][a-zA-Z0-9_]*\$$/i.test(s)) {
                        found.add(s.toLowerCase() + "000000");
                    }
                }
            }
            return Array.from(found);
        });
    } catch {
        return [];
    }
}

/**
 * Quét động các bảng khai báo trong 1 DB (App hoặc Sys) dựa trên sys.columns + row_count,
 * chỉ trả về các bảng thực sự có > 0 dòng khớp với menu hiện tại.
 */
async function scanDeclareTablesInDb(conn, dbRole, ctx) {
    if (!conn) return [];
    try {
        return await withPool(conn, async pool => {
            // 1. Tìm tất cả bảng cấu hình (không rỗng, <= 50.000 dòng, không phân kỳ) có chứa các cột khóa
            const metaRes = await pool.request().query(`
                SELECT
                    t.name AS table_name,
                    LOWER(c.name) AS col_name
                FROM sys.tables t WITH (NOLOCK)
                INNER JOIN sys.columns c WITH (NOLOCK) ON t.object_id = c.object_id
                INNER JOIN (
                    SELECT object_id, SUM(row_count) AS total_rows
                    FROM sys.dm_db_partition_stats WITH (NOLOCK)
                    WHERE index_id IN (0, 1)
                    GROUP BY object_id
                ) ps ON ps.object_id = t.object_id
                WHERE t.is_ms_shipped = 0
                  AND t.name NOT LIKE '%$%'
                  AND ps.total_rows > 0
                  AND ps.total_rows <= 50000
                  AND NOT EXISTS (
                      SELECT 1 FROM sys.columns c2 WITH (NOLOCK)
                      WHERE c2.object_id = t.object_id
                        AND LOWER(c2.name) IN ('stt_rec', 'ngay_ct')
                  )
                  AND LOWER(c.name) IN ('ma_ct', 'controller', 'basetable', 'xfile', 'sysid', 'wmenu_id', 'menu_id')
                ORDER BY t.name
            `);

            // Gom danh sách cột khóa theo từng bảng
            const tableCols = new Map();
            for (const r of metaRes.recordset || []) {
                const tbl = String(r.table_name || "").trim();
                const tl = tbl.toLowerCase();
                if (!tbl) continue;
                // Bỏ wcommand/command (đã có ở mục Command) và các bảng giao dịch / log
                if (tl === "wcommand" || tl === "command") continue;
                if (TRANSACTION_TABLE_RE.test(tl)) continue;
                if (!tableCols.has(tbl)) tableCols.set(tbl, new Set());
                tableCols.get(tbl).add(String(r.col_name || "").toLowerCase());
            }

            // 2. Xây dựng câu kiểm tra (table, where) theo độ ưu tiên cột khóa
            const checks = [];
            for (const [tbl, cols] of tableCols.entries()) {
                let whr = "";
                if (cols.has("ma_ct") && ctx.maCtList.length > 0) {
                    whr = buildEqOrInClause("ma_ct", ctx.maCtList);
                } else if (cols.has("controller") && ctx.controllerList.length > 0) {
                    whr = buildEqOrInClause("controller", ctx.controllerList);
                } else if (cols.has("basetable") && ctx.baseTables.length > 0) {
                    whr = buildEqOrInClause("basetable", ctx.baseTables);
                } else if (cols.has("xfile") && ctx.xfiles.length > 0) {
                    whr = buildEqOrInClause("xfile", ctx.xfiles);
                } else if (cols.has("sysid") && ctx.sysid) {
                    whr = `sysid = ${sqlQuote(ctx.sysid)}`;
                } else if (cols.has("wmenu_id") && ctx.wmenuId) {
                    whr = `wmenu_id = ${sqlQuote(ctx.wmenuId)}`;
                } else if (cols.has("menu_id") && ctx.menuId) {
                    whr = `menu_id = ${sqlQuote(ctx.menuId)}`;
                }
                if (whr) {
                    checks.push({ tbl, whr });
                }
            }

            if (checks.length === 0) return [];

            // 3. Chạy gom từng đợt 35 bảng bằng UNION ALL để tối ưu tốc độ
            const results = [];
            const chunkSize = 35;
            for (let i = 0; i < checks.length; i += chunkSize) {
                const slice = checks.slice(i, i + chunkSize);
                const unionSql = slice.map(ch =>
                    `SELECT N'${ch.tbl.replace(/'/g, "''")}' AS tbl, N'${ch.whr.replace(/'/g, "''")}' AS whr, COUNT(*) AS cnt FROM [dbo].[${ch.tbl}] WITH (NOLOCK) WHERE ${ch.whr}`
                ).join("\nUNION ALL\n");

                try {
                    const cntRes = await pool.request().query(`SELECT tbl, whr, cnt FROM (\n${unionSql}\n) x WHERE cnt > 0 ORDER BY tbl`);
                    for (const row of cntRes.recordset || []) {
                        results.push({
                            kind: dbRole === "Sys" ? "SQL_SYS" : "SQL_APP",
                            badge: "DATA",
                            table: row.tbl,
                            where: row.whr,
                            rowCount: Number(row.cnt) || 0,
                            label: `SELECT * FROM ${row.tbl} WHERE ${row.whr}`,
                            db: dbRole,
                            checked: false
                        });
                    }
                } catch {
                    // Nếu 1 bảng trong batch lỗi kiểu dữ liệu, bỏ qua batch nhỏ hoặc không làm sập toàn bộ
                }
            }

            return results;
        });
    } catch {
        return [];
    }
}

async function discoverDeclareTables({ menuItem, controllers, seedControllers, detectedTables, appConn, sysConn }) {
    const maCtSet = new Set();
    const syscode = String((menuItem && menuItem.syscode) || "").trim();
    const sysid = String((menuItem && menuItem.sysid) || "").trim();
    if (syscode) maCtSet.add(syscode);
    // Chứng từ kiểu PVTran -> thêm mã 2 ký tự PV (như FSD Studio dùng PV, PNA)
    const mTran = sysid.match(/^([A-Z]{2,3})Tran$/);
    if (mTran && mTran[1]) maCtSet.add(mTran[1]);

    const maCtList = Array.from(maCtSet);
    const controllerSet = new Set();
    (seedControllers || []).forEach(c => { if (c) controllerSet.add(String(c).trim()); });
    (controllers || []).forEach(c => { if (c) controllerSet.add(String(c).trim()); });
    if (sysid) controllerSet.add(sysid);

    // Thu thập tên bảng $000000 từ voucherinfo + từ SQL đã phân tích
    const baseTableSet = new Set();
    (detectedTables || []).forEach(t => {
        if (/\$000000$/i.test(t)) baseTableSet.add(t.toLowerCase());
    });
    const vTables = await lookupVoucherBaseTables(sysConn, maCtList);
    vTables.forEach(t => baseTableSet.add(t.toLowerCase()));
    const baseTables = Array.from(baseTableSet);
    const xfiles = baseTables.map(t => t.replace(/\$000000$/i, "$%Partition"));

    const ctx = {
        maCtList,
        controllerList: Array.from(controllerSet),
        baseTables,
        xfiles,
        sysid,
        wmenuId: String((menuItem && menuItem.wmenuId) || "").trim(),
        menuId: String((menuItem && menuItem.menuId) || "").trim()
    };

    const [appDeclares, sysDeclares] = await Promise.all([
        scanDeclareTablesInDb(appConn, "App", ctx),
        scanDeclareTablesInDb(sysConn, "Sys", ctx)
    ]);

    return [...appDeclares, ...sysDeclares];
}

/**
 * Dò ngược danh sách Menu tương ứng từ đường dẫn/tên 1 file bất kỳ
 * (vd zctaopnk.xml, ITDetail.f, zcbctbnn_01.xlsx, inctpxb.aspx...).
 */
function findMenusByFile({ filePath, menuItems, sourceRoot }) {
    const raw = String(filePath || "").trim();
    if (!raw || !Array.isArray(menuItems) || menuItems.length === 0) return [];

    const normPath = raw.replace(/\//g, "\\");
    const fileName = path.basename(normPath);
    const fileNameLower = fileName.toLowerCase();
    const baseName = fileName.replace(/\.[^.]+$/, "");
    const baseLower = baseName.toLowerCase();

    // Sinh các ứng viên tên controller từ tên file
    const ctrlCandidates = new Set([baseLower]);
    const strippedSuffixes = [
        /(?:multiform|multigrid|form|filter|detail|grid|dir|report|lookup)$/i,
        /_\d{1,3}$/i,
        /_bk_\d+$/i
    ];
    for (const re of strippedSuffixes) {
        const s = baseLower.replace(re, "");
        if (s && s.length >= 3) ctrlCandidates.add(s);
    }

    // Nếu là .aspx và tồn tại trên đĩa -> đọc Controller="..." bên trong
    if (/\.aspx$/i.test(fileName) && fs.existsSync(normPath)) {
        const aspxText = readTextSafe(normPath);
        extractControllersFromAspx(aspxText).forEach(c => ctrlCandidates.add(c.toLowerCase()));
    }

    // Tra ngược PageMetadata.xml nếu có <page id="..." controller="..."> khớp ứng viên
    const linkCandidates = new Set([fileNameLower, baseLower]);
    if (sourceRoot) {
        const metaPath = path.join(String(sourceRoot).replace(/\//g, "\\").replace(/\\+$/, ""), "App_Data", "PageMetadata.xml");
        if (fs.existsSync(metaPath)) {
            const metaText = readTextSafe(metaPath);
            const pageRe = /<page\b[^>]*>/gi;
            let m;
            while ((m = pageRe.exec(metaText)) !== null) {
                const tag = m[0];
                const cm = tag.match(/\bcontroller\s*=\s*["']([^"']+)["']/i);
                const im = tag.match(/\bid\s*=\s*["']([^"']+)["']/i);
                if (cm && im && ctrlCandidates.has(cm[1].trim().toLowerCase())) {
                    linkCandidates.add(im[1].trim().toLowerCase());
                }
            }
        }
    }

    // Bước 1: Khớp chính xác sysid hoặc link
    const exact = menuItems.filter(it => {
        if (!it.isChild) return false;
        const sl = String(it.sysid || "").toLowerCase();
        const ll = String(it.link || "").toLowerCase();
        const llNoExt = ll.replace(/\.aspx$/i, "");
        return (sl && ctrlCandidates.has(sl)) ||
            (ll && (linkCandidates.has(ll) || linkCandidates.has(llNoExt)));
    });
    if (exact.length > 0) return exact;

    // Bước 2: Fallback khớp gần đúng (sysid hoặc link chứa tên gốc >= 4 ký tự)
    if (baseLower.length >= 4) {
        return menuItems.filter(it => {
            if (!it.isChild) return false;
            const sl = String(it.sysid || "").toLowerCase();
            const ll = String(it.link || "").toLowerCase();
            return sl.includes(baseLower) || ll.includes(baseLower);
        });
    }
    return [];
}

module.exports = {
    analyzeMenuForUpdate,
    collectMenuFiles,
    normalizePartitionTableName,
    findMenusByFile
};
