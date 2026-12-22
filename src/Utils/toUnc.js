const fs = require("fs");

const _drives = new Map(); // "z:" -> "\\\\server\\share"

/** Đổi đường dẫn ổ map (Z:\\...) sang UNC; ổ cục bộ và đường dẫn UNC giữ nguyên. */
function toUnc(filePath) {
    const s = String(filePath || "");
    const m = s.match(/^([a-z]:)(?=[\\/]|$)/i);
    if (!m) return s;
    const drive = m[1].toLowerCase();
    let share = _drives.get(drive);
    if (share === undefined) {
        try {
            const real = fs.realpathSync.native(drive + "\\");
            share = real.startsWith("\\\\") ? real.replace(/\\+$/, "") : "";
        } catch {
            return s; // ổ đang mất kết nối: lần sau thử lại
        }
        _drives.set(drive, share);
    }
    return share ? share + (s.slice(2).replace(/\//g, "\\") || "\\") : s;
}

module.exports = { toUnc };
