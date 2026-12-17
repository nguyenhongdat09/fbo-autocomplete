// @ts-nocheck

const CONTROLLER_XML_PREFER_FOLDERS = new Set(["grid", "filter", "dir"]);
const CONTROLLER_ALLOWED_PREFIXES = new Set(["", "controllers", "app_data/controllers"]);

class GroupFileQueryMatcher {
    /**
     * @param {string} rawQuery
     */
    constructor(rawQuery) {
        this.rawQuery = String(rawQuery || "").trim().toLowerCase();
        this.compiledTerms = this._compileTerms(this.rawQuery);
    }

    /**
     * @param {string} relPath
     * @returns {boolean}
     */
    matches(relPath) {
        if (!this.compiledTerms.length) return true;
        const target = String(relPath || "").toLowerCase();
        // OR semantics: at least one comma-separated group must match
        return this.compiledTerms.some((andGroup) => {
            // AND semantics: all space-separated terms within the group must match
            return andGroup.every((term) => {
                if (term.type === "regex") {
                    return term.regex.test(target);
                }
                return target.includes(term.value);
            });
        });
    }

    /**
     * @param {string} raw
     */
    _compileTerms(raw) {
        if (!raw) return [];
        // Split by comma for OR groups
        const orGroups = raw.split(',').map((x) => x.trim()).filter(Boolean);
        return orGroups.map((group) => {
            // Split by space for AND terms within the group
            const andTerms = group.split(/\s+/).map((x) => x.trim()).filter(Boolean);
            return andTerms.map((t) => this._compileOneTerm(t));
        });
    }

    /**
     * Supports:
     * - * and % => any number of chars
     * - ? and _ => exactly one char
     * @param {string} term
     */
    _compileOneTerm(term) {
        if (!/[*%?_]/.test(term)) {
            return { type: "plain", value: term };
        }
        const escaped = term.replace(/[.+^${}()|[\]\\*?]/g, "\\$&");
        const regexPattern = escaped
            .replace(/\\\*/g, ".*")
            .replace(/%/g, ".*")
            .replace(/\\\?/g, ".")
            .replace(/_/g, ".");
        return { type: "regex", regex: new RegExp(regexPattern, "i") };
    }

    /**
     * Kiểm tra đường dẫn tương đối có nằm trực tiếp trong thư mục Grid, Filter hoặc Dir
     * (không áp dụng cho file lồng thêm thư mục con như Grid/A/a.bat.f).
     * @param {string} rel_path
     * @returns {{ key_without_ext: string, ext: string } | null}
     */
    static _parseDirectControllerFile(rel_path) {
        const normalized = String(rel_path || "").replace(/\\/g, "/").trim();
        if (!normalized) return null;
        const segs = normalized.split("/").filter(Boolean);
        if (segs.length < 2) return null;

        const folder_name = segs[segs.length - 2].toLowerCase();
        if (!CONTROLLER_XML_PREFER_FOLDERS.has(folder_name)) return null;

        const prefix = segs.slice(0, -2).map((s) => s.toLowerCase()).join("/");
        if (!CONTROLLER_ALLOWED_PREFIXES.has(prefix)) return null;

        const file_name = segs[segs.length - 1].toLowerCase();
        let ext = "";
        let base_name = "";
        if (file_name.length > 4 && file_name.endsWith(".xml")) {
            ext = ".xml";
            base_name = file_name.slice(0, -4);
        } else if (file_name.length > 2 && file_name.endsWith(".f")) {
            ext = ".f";
            base_name = file_name.slice(0, -2);
        } else {
            return null;
        }

        const dir_key = prefix ? `${prefix}/${folder_name}` : folder_name;
        return {
            key_without_ext: `${dir_key}/${base_name}`,
            ext,
        };
    }

    /**
     * Ẩn file .f đứng trực tiếp trong Grid, Filter, Dir nếu kết quả đã có file .xml cùng tên.
     * @param {string[]} files_rel
     * @returns {string[]}
     */
    static filterDuplicateDotF(files_rel) {
        if (!Array.isArray(files_rel) || files_rel.length <= 1) {
            return files_rel || [];
        }

        const xml_keys = new Set();
        for (const rel of files_rel) {
            const parsed = GroupFileQueryMatcher._parseDirectControllerFile(rel);
            if (parsed && parsed.ext === ".xml") {
                xml_keys.add(parsed.key_without_ext);
            }
        }

        if (xml_keys.size === 0) {
            return files_rel;
        }

        return files_rel.filter((rel) => {
            const parsed = GroupFileQueryMatcher._parseDirectControllerFile(rel);
            if (parsed && parsed.ext === ".f" && xml_keys.has(parsed.key_without_ext)) {
                return false;
            }
            return true;
        });
    }
}

module.exports = GroupFileQueryMatcher;
