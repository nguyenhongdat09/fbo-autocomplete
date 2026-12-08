const vscode = require("vscode");
const path = require("path");
const fs = require("fs");

/**
 * Loại bỏ comment SQL (-- ... và /* ... * /) để tránh match câu lệnh đã bị comment
 * @param {string} sql_text
 * @returns {string}
 */
function stripSqlComments(sql_text) {
    if (!sql_text || typeof sql_text !== "string") return "";
    return sql_text
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/--.*$/gm, "");
}

/**
 * Kiểm tra xem câu lệnh SQL có chứa ALTER TABLE thêm/sửa/xóa cột
 * hoặc gọi proc fsd_addFields / fsd_dropFields / fsd_alterFields hay không.
 * Khớp các trường hợp T-SQL phổ biến:
 * - ALTER TABLE <table_name> ADD <column_name> <type> ...
 * - ALTER TABLE <table_name> ADD COLUMN <column_name> ...
 * - ALTER TABLE <table_name> ADD (col1 ..., col2 ...)
 * - ALTER TABLE <table_name> DROP COLUMN <column_name>
 * - ALTER TABLE <table_name> ALTER COLUMN <column_name> ...
 * - EXEC [dbo.]fsd_addFields / fsd_dropFields / fsd_alterFields ...
 * - fsd_addFields / fsd_dropFields / fsd_alterFields 'table', ... (gọi trực tiếp đầu câu)
 * Loại trừ trường hợp: ALTER TABLE ... ADD CONSTRAINT / CHECK / FOREIGN KEY / PRIMARY KEY / UNIQUE
 * @param {string} sql_text
 * @returns {boolean}
 */
function hasAlterTableAddColumn(sql_text) {
    if (!sql_text || typeof sql_text !== "string") return false;
    const clean_sql = stripSqlComments(sql_text);

    const alter_table_column_regex = /\bALTER\s+TABLE\s+[\s\S]+?\b(?:ADD\s+(?:COLUMN\s+)?(?!(?:CONSTRAINT|CHECK|FOREIGN\s+KEY|PRIMARY\s+KEY|UNIQUE|PERIOD\s+FOR)\b)|DROP\s+COLUMN\b|ALTER\s+COLUMN\b)/i;
    if (alter_table_column_regex.test(clean_sql)) {
        return true;
    }

    const fsd_fields_exec_regex = /\bEXEC(?:UTE)?\s+(?:\[?\w+\]?\s*\.\s*)?\[?(?:fsd_addFields|fsd_dropFields|fsd_alterFields)\]?\b/i;
    if (fsd_fields_exec_regex.test(clean_sql)) {
        return true;
    }

    const fsd_fields_direct_regex = /(?:^|[;\r\n])\s*(?:\[?\w+\]?\s*\.\s*)?\[?(?:fsd_addFields|fsd_dropFields|fsd_alterFields)\]?\s+(?:'|N'|@)/i;
    return fsd_fields_direct_regex.test(clean_sql);
}

/**
 * Tìm project root path từ Document đang chạy hoặc từ Database Status Bar
 * @param {vscode.TextDocument} doc
 * @returns {string}
 */
function resolveProjectPathForDoc(doc) {
    if (!doc) return "";

    // 1. Nếu file document nằm trong cây thư mục project FastBusiness
    if (doc.uri && doc.uri.fsPath) {
        try {
            const AppDataPathHelper = require("../AppDataPathHelper");
            const helper = new AppDataPathHelper(doc.uri.fsPath);
            const project_path = helper.getProjectPath();
            if (project_path && fs.existsSync(project_path)) {
                return project_path;
            }
        } catch (e) {
            // ignore
        }
    }

    // 2. Nếu file là file temp SQL hoặc ở ngoài, lấy theo group đang được chọn trên status bar DB
    try {
        const DBStatusBarManager = require("../../DBQuery/dbBar");
        const db_status = DBStatusBarManager.current;
        if (db_status && db_status.dbInfoSelected && db_status.dbInfoSelected.groupLabel) {
            const group_label = db_status.dbInfoSelected.groupLabel;
            if (db_status.groupItems) {
                let group_item = db_status.groupItems.get(group_label);
                if (!group_item) {
                    for (const item of db_status.groupItems.values()) {
                        if (item && item.label === group_label) {
                            group_item = item;
                            break;
                        }
                    }
                }
                if (group_item && group_item.resourceUri && group_item.resourceUri.fsPath) {
                    const g_path = group_item.resourceUri.fsPath;
                    if (fs.existsSync(g_path)) {
                        return g_path;
                    }
                }
            }
        }
    } catch (e) {
        // ignore
    }

    // 3. Nếu là file temp SQL, thử lấy group_label từ manifest .fbo_sql_temp_source.json
    if (doc.uri && doc.uri.fsPath) {
        try {
            const manifest_path = path.join(path.dirname(doc.uri.fsPath), ".fbo_sql_temp_source.json");
            if (fs.existsSync(manifest_path)) {
                const manifest = JSON.parse(fs.readFileSync(manifest_path, "utf8"));
                const info = manifest[doc.uri.fsPath.toLowerCase()];
                if (info && info.group_label) {
                    const DBStatusBarManager = require("../../DBQuery/dbBar");
                    const db_status = DBStatusBarManager.current;
                    if (db_status && db_status.groupItems) {
                        for (const item of db_status.groupItems.values()) {
                            if (item && item.label === info.group_label && item.resourceUri && item.resourceUri.fsPath) {
                                if (fs.existsSync(item.resourceUri.fsPath)) {
                                    return item.resourceUri.fsPath;
                                }
                            }
                        }
                    }
                }
            }
        } catch (e) {
            // ignore
        }
    }

    // 4. Fallback: Workspace folder nếu có App_Data/Controllers/Structure
    try {
        if (vscode.workspace && vscode.workspace.workspaceFolders) {
            for (const wf of vscode.workspace.workspaceFolders) {
                const test_path = path.join(wf.uri.fsPath, "App_Data", "Controllers", "Structure");
                if (fs.existsSync(test_path)) {
                    return wf.uri.fsPath;
                }
            }
        }
    } catch (e) {
        // ignore
    }

    return "";
}

/**
 * Xóa cache trong Structure (App, Dir, Filter, Grid, Sys)
 * @param {any|string} target - TreeItem (có resourceUri), hoặc đường dẫn string tới thư mục project
 * @param {{ silent?: boolean, reason?: string }} [options]
 * @returns {Promise<number>} Số file đã xóa
 */
async function deleteStruct(target, options = {}) {
    if (!target) return 0;
    try {
        let root_path = "";
        if (typeof target === "string") {
            root_path = target;
        } else if (target.resourceUri && target.resourceUri.fsPath) {
            root_path = target.resourceUri.fsPath;
        } else if (target.fsPath) {
            root_path = target.fsPath;
        }

        if (!root_path || !fs.existsSync(root_path)) {
            return 0;
        }

        const folder_struct = path.join(root_path, "App_Data", "Controllers", "Structure");
        if (!fs.existsSync(folder_struct)) {
            return 0;
        }

        const folder_delete = ["App", "Dir", "Filter", "Grid", "Sys"];
        let deleted_count = 0;

        folder_delete.forEach((folder_name) => {
            const folder = path.join(folder_struct, folder_name);
            if (fs.existsSync(folder)) {
                const files = fs.readdirSync(folder);
                files.forEach((f) => {
                    const file_path = path.join(folder, f);
                    try {
                        const stat = fs.statSync(file_path);
                        if (stat.isFile()) {
                            fs.unlinkSync(file_path);
                            deleted_count++;
                        }
                    } catch (e) {
                        // ignore file unlink error
                    }
                });
            }
        });

        if (!options.silent) {
            const reason_msg = options.reason ? ` (${options.reason})` : "";
            vscode.window.showInformationMessage(`[FBO] Đã xóa ${deleted_count} file trong Structure${reason_msg}.`);
        }

        return deleted_count;
    } catch (err) {
        if (!options.silent) {
            vscode.window.showErrorMessage(`[FBO DeleteStruct] Lỗi: ${err.message}`);
        }
        return 0;
    }
}

/**
 * Tự động xóa Struct nếu câu SQL đang chạy F5 có ALTER TABLE
 * @param {string} sql_text
 * @param {vscode.TextDocument} doc
 * @returns {Promise<boolean>}
 */
async function autoDeleteStructIfAltered(sql_text, doc) {
    if (!sql_text) return false;

    try {
        const config = vscode.workspace.getConfiguration("fbo-autocomplete");
        const is_enabled = config.get("autoDeleteStructOnAlterTable", true);
        if (!is_enabled) {
            return false;
        }
    } catch (e) {
        // ignore
    }

    if (!hasAlterTableAddColumn(sql_text)) {
        return false;
    }

    const project_path = resolveProjectPathForDoc(doc);
    if (!project_path) {
        console.warn("[FBO autoDeleteStruct] Phát hiện ALTER TABLE nhưng không tìm được project root.");
        return false;
    }

    const deleted_count = await deleteStruct(project_path, { silent: true });
    if (deleted_count > 0) {
        vscode.window.showInformationMessage(
            `⚡ [FBO] Phát hiện thay đổi cột (ALTER TABLE / fsd_*Fields): Đã tự động xóa ${deleted_count} file trong Structure để làm mới cấu trúc.`
        );
    } else {
        vscode.window.showInformationMessage(
            `⚡ [FBO] Phát hiện thay đổi cột (ALTER TABLE / fsd_*Fields): Đã kiểm tra thư mục Structure (không có file cache cũ).`
        );
    }

    return true;
}

module.exports = {
    deleteStruct,
    stripSqlComments,
    hasAlterTableAddColumn,
    resolveProjectPathForDoc,
    autoDeleteStructIfAltered
};

