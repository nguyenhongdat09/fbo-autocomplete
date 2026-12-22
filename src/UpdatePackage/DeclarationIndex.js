const fs = require("fs");
const path = require("path");

// Nơi khai báo controller / chứng từ. Không quét Dir, Grid, Filter... vì quá nhiều file.
const DECLARE_DIRS = [
    "Grid/Config", "Filter/Config", "Dir/Config", "Lookup/Config", "Report/Config",
    "Include", "Options", "Post", "Templates/Upload/Config"
];
const SKIP_EXT = /\.(f|xsd|png|jpe?g|gif|dll|xlsx?|frx|rpt|zip|db)$/i;
const MAX_AGE_MS = 5 * 60 * 1000;
const IDLE_RELEASE_MS = 10 * 60 * 1000; // không ai hỏi tới trong 10 phút thì nhả chỉ mục khỏi RAM
const WORKERS = 3; // chừa luồng đọc file cho phần còn lại của extension

/** @type {Map<string, { files: Map<string, any>, builtAt: number, building: Promise<any> | null }>} */
const _indexes = new Map();

async function listFiles(dir, out) {
    let entries = [];
    try {
        entries = await fs.promises.readdir(dir, { withFileTypes: true });
    } catch {
        return out;
    }
    for (const e of entries) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) await listFiles(full, out);
        else if (!SKIP_EXT.test(e.name)) out.push(full);
    }
    return out;
}

async function build(root, previous) {
    const controllers = path.join(root, "App_Data", "Controllers");
    const all = [];
    for (const dir of DECLARE_DIRS) await listFiles(path.join(controllers, dir), all);

    const files = new Map();
    let next = 0;
    await Promise.all(Array.from({ length: WORKERS }, async () => {
        while (next < all.length) {
            const full = all[next++];
            try {
                const old = previous.get(full);
                const { mtimeMs } = await fs.promises.stat(full);
                if (old && old.mtimeMs === mtimeMs) {
                    files.set(full, old);
                    continue;
                }
                const text = await fs.promises.readFile(full, "utf8");
                const tokens = new Set((text.match(/[A-Za-z_][A-Za-z0-9_]*/g) || []).map(t => t.toLowerCase()));
                files.set(full, { mtimeMs, tokens });
            } catch {
                // file vừa bị xóa hoặc đang khóa
            }
        }
    }));
    return files;
}

let _timer = null;
function startReleaseTimer() {
    if (_timer) return;
    _timer = setInterval(() => {
        const now = Date.now();
        for (const [key, entry] of _indexes) {
            if (!entry.building && now - entry.usedAt > IDLE_RELEASE_MS) _indexes.delete(key);
        }
        if (!_indexes.size) {
            clearInterval(_timer);
            _timer = null;
        }
    }, 60 * 1000);
    if (_timer.unref) _timer.unref();
}

/** Lập chỉ mục (hoặc dùng lại); bản đã cũ vẫn trả ngay và được làm mới ở nền. */
function loadDeclarationIndex(root) {
    const key = root.toLowerCase();
    let entry = _indexes.get(key);
    if (!entry) {
        entry = { files: new Map(), builtAt: 0, building: null, usedAt: 0 };
        _indexes.set(key, entry);
    }
    entry.usedAt = Date.now();
    startReleaseTimer();
    if (!entry.building && Date.now() - entry.builtAt > MAX_AGE_MS) {
        entry.building = build(root, entry.files).then(files => {
            entry.files = files;
            entry.builtAt = Date.now();
            entry.building = null;
            return files;
        }, () => {
            entry.building = null;
            return entry.files;
        });
    }
    return entry.builtAt ? Promise.resolve(entry.files) : entry.building;
}

/**
 * File khai báo có nhắc đến controller.
 * own = tên file gắn riêng cho controller (vd Extender.ARTran).
 */
async function findDeclarationFiles(root, controllers) {
    const names = controllers.map(c => String(c || "").trim().toLowerCase()).filter(c => c.length >= 3);
    if (!names.length) return [];
    const files = await loadDeclarationIndex(root);
    const out = [];
    for (const [full, info] of files) {
        const parts = path.basename(full).toLowerCase().split(".");
        const own = names.some(n => parts.includes(n));
        if (own || names.some(n => info.tokens.has(n))) out.push({ full, own });
    }
    return out;
}

module.exports = { loadDeclarationIndex, findDeclarationFiles };
