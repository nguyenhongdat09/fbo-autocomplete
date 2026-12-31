const fs = require("fs");
const path = require("path");

const digits = text => {
    const m = String(text || "").match(/SP(\d[\d.]*)/i);
    const d = m ? m[1].replace(/\./g, "") : "";
    return d.length === 1 ? "0" + d : d;
};

/** Các thư mục phiên bản trong kho, mới nhất nằm trên. */
async function listVersions(root) {
    const entries = await fs.promises.readdir(root, { withFileTypes: true });
    return entries.filter(e => e.isDirectory() && !e.name.startsWith("_") && !e.name.startsWith("ZZZ"))
        .map(e => e.name)
        .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
}

/**
 * Phiên bản của dự án, vd "Messer HP (SP225) (FBOR2SP225)" -> FBOR2SP22.5.
 * Không có bản trùng số thì lấy bản gốc gần nhất (SP2259 -> FBOR2SP22.5).
 */
function guessVersion(versions, ...hints) {
    const folders = versions
        .map(name => ({ name, d: /^FBOR2SP[\d.]+$/i.test(name) ? digits(name) : "" }))
        .filter(v => v.d);
    for (const hint of hints) {
        // tên dự án thường ghi phiên bản trong ngoặc cuối cùng
        const found = String(hint || "").match(/SP\d[\d.]*/gi);
        const want = found ? digits(found[found.length - 1]) : "";
        if (!want) continue;
        const best = folders.filter(v => want.startsWith(v.d)).sort((a, b) => b.d.length - a.d.length)[0];
        if (best) return best.name;
    }
    return "";
}

const STANDARD = /^FBOR2SP[\d.]+$/i;

/** Các bản chuẩn liền trước bản đang xét, gần nhất đứng đầu; versions đã xếp mới nhất lên trên. */
function olderVersions(versions, current, max = 5) {
    const standard = versions.filter(v => STANDARD.test(v));
    const at = standard.indexOf(current);
    return at < 0 ? [] : standard.slice(at + 1, at + 1 + max);
}

/** Lùi dần từng phiên bản, dừng ở bản đầu tiên có file khớp. */
async function searchOlder(root, versions, current, pattern) {
    for (const version of olderVersions(versions, current)) {
        const files = await searchSource(path.join(root, version), pattern);
        if (files.length) return { version, files };
    }
    return null;
}

/** "SV*" khớp tên file .xml; mẫu có phần mở rộng thì khớp cả tên file. */
function toMatcher(pattern) {
    const text = String(pattern || "").trim();
    const full = /\.[A-Za-z0-9*]+$/.test(text) ? text : text + ".xml";
    const source = full.split("*").map(s => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");
    return new RegExp("^" + source + "$", "i");
}

async function searchSource(versionDir, pattern) {
    const matcher = toMatcher(pattern);
    const out = [];
    async function walk(dir) {
        let entries;
        try {
            entries = await fs.promises.readdir(dir, { withFileTypes: true });
        } catch (err) {
            // phiên bản không có App_Data thì coi như không có source
            if (err.code === "ENOENT") return;
            throw err;
        }
        await Promise.all(entries.map(e => {
            const full = path.join(dir, e.name);
            if (e.isDirectory()) return walk(full);
            if (matcher.test(e.name)) out.push(full);
            return null;
        }));
    }
    await walk(path.join(versionDir, "App_Data"));
    return out.sort((a, b) => path.dirname(a).localeCompare(path.dirname(b)) || a.localeCompare(b));
}

module.exports = { listVersions, guessVersion, toMatcher, searchSource, olderVersions, searchOlder };
