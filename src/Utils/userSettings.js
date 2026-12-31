// Thiết lập giao diện của người dùng, để ngoài thư mục extension nên cập nhật gói không mất.
const fs = require("fs");
const os = require("os");
const path = require("path");

const FILE = path.join(os.homedir(), ".fbo-autocomplete", "settings.json");

/** @returns {Record<string, any>} */
function readSettings() {
    try {
        return JSON.parse(fs.readFileSync(FILE, "utf8")) || {};
    } catch {
        return {};
    }
}

/** Ghi một khóa; đọc lại file trước để không đè thiết lập do cửa sổ VS Code khác vừa lưu. */
function saveSetting(key, value) {
    const settings = { ...readSettings(), [key]: value };
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    const temp = `${FILE}.${process.pid}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(settings, null, 2), "utf8");
    fs.renameSync(temp, FILE);
}

module.exports = { readSettings, saveSetting };
