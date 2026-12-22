const { withPool } = require("./UpdateSqlService");

/**
 * Chuẩn hóa tên menu cha để hiển thị gọn làm hint (bỏ dấu '...' ở cuối).
 * @param {string} label
 */
function cleanParentLabel(label) {
    return String(label || "").trim().replace(/\.{2,}$/, "").trim();
}

/**
 * Tải toàn bộ danh sách menu từ wcommand + command trong DB Sys.
 * Phân biệt menu con (có sysid) với menu cha / dòng ngăn cách (sysid rỗng),
 * đồng thời tính sẵn chuỗi menu cha (parentPath) và gắn đầy đủ link, sysid, syscode.
 *
 * @param {object} sysConn
 */
async function listMenuCommands(sysConn) {
    if (!sysConn) return [];
    return withPool(sysConn, async pool => {
        // Số cột của wcommand/command khác nhau theo phiên bản: cột nào thiếu thì coi là rỗng
        const colsRes = await pool.request().query(`
            SELECT OBJECT_NAME(object_id) AS tbl, name FROM sys.columns
            WHERE object_id IN (OBJECT_ID(N'dbo.wcommand'), OBJECT_ID(N'dbo.command'))`);
        const has = new Set((colsRes.recordset || []).map(r => `${r.tbl}.${r.name}`.toLowerCase()));
        const w = name => has.has(`wcommand.${name}`) ? `RTRIM(ISNULL(w.${name}, ''))` : "''";
        const c = name => has.has(`command.${name}`) ? `ISNULL(c.${name}, '')` : "''";
        const res = await pool.request().query(`
            SELECT
                RTRIM(w.wmenu_id) AS wmenu_id,
                ${w("wmenu_id0")} AS wmenu_id0,
                ${w("menu_id")} AS menu_id,
                ${w("bar")} AS bar,
                ${w("bar2")} AS bar2,
                ${w("link")} AS link,
                RTRIM(ISNULL(NULLIF(${w("type")}, ''), ${c("type")})) AS type,
                ${w("sysid")} AS sysid,
                RTRIM(ISNULL(NULLIF(${w("syscode")}, ''), ${c("syscode")})) AS syscode,
                ${w("status")} AS status,
                CASE WHEN c.menu_id IS NOT NULL THEN 1 ELSE 0 END AS has_command
            FROM wcommand w WITH (NOLOCK)
            LEFT JOIN command c WITH (NOLOCK) ON w.menu_id = c.menu_id
            ORDER BY w.wmenu_id
        `);

        const rows = (res.recordset || []).map(r => {
            const wmenuId = String(r.wmenu_id || "").trim();
            const wmenuId0 = String(r.wmenu_id0 || "").trim();
            const menuId = String(r.menu_id || "").trim();
            const bar = String(r.bar || "").trim();
            const bar2 = String(r.bar2 || "").trim();
            const link = String(r.link || "").trim();
            const type = String(r.type || "").trim().toUpperCase();
            const sysid = String(r.sysid || "").trim();
            const syscode = String(r.syscode || "").trim();
            const status = String(r.status || "").trim();
            const hasCommand = Boolean(r.has_command);
            const isSeparator = bar === "-";
            const isChild = Boolean(sysid) && !isSeparator;

            return {
                wmenuId,
                wmenuId0,
                menuId,
                bar,
                bar2,
                type,
                link,
                sysid,
                syscode,
                status,
                hasCommand,
                isChild,
                isSeparator,
                parentPath: ""
            };
        });

        const byId = new Map();
        for (const it of rows) {
            if (it.wmenuId) byId.set(it.wmenuId, it);
        }

        for (const it of rows) {
            const chain = [];
            const visited = new Set([it.wmenuId]);
            let curParentId = it.wmenuId0;
            while (curParentId && !visited.has(curParentId)) {
                visited.add(curParentId);
                const parent = byId.get(curParentId);
                if (!parent) break;
                const pName = cleanParentLabel(parent.bar || parent.bar2 || parent.wmenuId);
                if (pName && pName !== "-") {
                    chain.unshift(pName);
                }
                curParentId = parent.wmenuId0;
            }
            it.parentPath = chain.join(" › ");
        }

        return rows;
    });
}

/**
 * Sinh danh sách Data Script (SQL_SYS / DATA) cập nhật wcommand & command cho 1 menu.
 * @param {{ wmenuId: string, menuId?: string, hasCommand?: boolean }} menuItem
 */
function buildCommandUpdateScripts(menuItem) {
    if (!menuItem || !menuItem.wmenuId) return [];
    const esc = s => String(s || "").replace(/'/g, "''");
    const out = [
        {
            kind: "SQL_SYS",
            badge: "DATA",
            label: `SELECT * FROM wcommand WHERE wmenu_id = '${esc(menuItem.wmenuId)}'`
        }
    ];
    if (menuItem.menuId && menuItem.hasCommand !== false) {
        out.push({
            kind: "SQL_SYS",
            badge: "DATA",
            label: `SELECT * FROM command WHERE menu_id = '${esc(menuItem.menuId)}'`
        });
    }
    return out;
}

module.exports = {
    listMenuCommands,
    buildCommandUpdateScripts
};
