const sql = require("mssql");
const { withPool } = require("../UpdatePackage/UpdateSqlService");

const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const txt = v => String(v === null || v === undefined ? "" : v).trim();
const isSeparator = row => txt(row.bar) === "-";

/** Tăng 2 ký tự cuối: 01..99 theo số thập phân, sau 99 theo cơ số 36 (99 -> 9A .. ZZ). */
function increaseSuffix(suffix) {
    if (suffix < "99" && /^\d\d$/.test(suffix)) {
        return String(Number(suffix) + 1).padStart(2, "0");
    }
    const value = ALPHABET.indexOf(suffix[0]) * 36 + ALPHABET.indexOf(suffix[1]) + 1;
    if (value >= 36 * 36) throw new Error("Đã hết dải menu_id customize.");
    return ALPHABET[Math.floor(value / 36)] + ALPHABET[value % 36];
}

/** Mã menu trống kế tiếp, giữ nguyên 2 đoạn đầu (riêng menu gốc NN.00.00 tăng đoạn đầu). */
function nextMenuCode(id, usedIds) {
    const used = new Set(usedIds.map(x => txt(x).toUpperCase()));
    const root = /\.00\.00$/.test(id);
    const prefix = root ? "" : id.slice(0, 6);
    const tail = root ? ".00.00" : "";
    let code = (root ? id.slice(0, 2) : id.slice(6)).toUpperCase();
    do {
        code = increaseSuffix(code);
    } while (used.has(prefix + code + tail));
    return prefix + code + tail;
}

/**
 * menu_id kế tiếp của dải customize, lớn hơn mọi mã đang có ở cả command lẫn wcommand.
 * @param {string} type
 * @param {string[]} usedIds
 */
function nextMenuId(type, usedIds) {
    const prefix = type === "D" || type === "V" ? "88.01." : "88.02.";
    const used = new Set(usedIds.map(x => txt(x).toUpperCase()));
    let max = "00";
    for (const id of used) {
        const suffix = id.slice(prefix.length);
        // mã sai định dạng không được tính, tránh làm dãy đứng yên
        if (id.startsWith(prefix) && /^[0-9A-Z]{2}$/.test(suffix) && suffix > max) max = suffix;
    }
    let suffix = increaseSuffix(max);
    while (used.has(prefix + suffix)) suffix = increaseSuffix(suffix);
    return prefix + suffix;
}

/**
 * Cột thật của bảng trên từng DB (mỗi phiên bản FBO có số cột khác nhau).
 * Bỏ cột identity, tính toán, timestamp vì không ghi được.
 */
const _columns = new Map();
const COLUMNS_TTL_MS = 10 * 60 * 1000;
const keyOf = pool => `${pool.config.server}|${pool.config.database}`.toLowerCase();

async function columnsOf(tx, table) {
    const key = `${tx.fboKey}|${table}`;
    const hit = _columns.get(key);
    if (hit && Date.now() - hit.at < COLUMNS_TTL_MS) return hit.set;
    const rows = await run(tx, `
        SELECT c.name, c.is_identity, c.is_computed, t.name AS type_name
        FROM sys.columns c JOIN sys.types t ON t.user_type_id = c.user_type_id
        WHERE c.object_id = OBJECT_ID(@table)`, { table: "dbo." + table });
    const set = new Set(rows.map(r => String(r.name).toLowerCase()));
    const writable = new Set(rows
        .filter(r => !r.is_identity && !r.is_computed && !/^(timestamp|rowversion)$/i.test(r.type_name))
        .map(r => String(r.name).toLowerCase()));
    const info = { all: set, writable };
    _columns.set(key, { at: Date.now(), set: info });
    return info;
}

/** Chỉ giữ cột có trong bảng. */
function only(list, info) {
    return list.filter(name => info.writable.has(name));
}

/** Chạy 1 câu SQL có tham số trong transaction. */
async function run(tx, query, params = {}) {
    const request = new sql.Request(tx);
    for (const [name, value] of Object.entries(params)) {
        request.input(name, sql.NVarChar, value);
    }
    return (await request.query(query)).recordset || [];
}

/**
 * Transaction có khóa ứng dụng: hai người lưu cùng lúc sẽ xếp hàng, không cấp trùng mã.
 */
async function withMenuTransaction(conn, fn) {
    return withPool(conn, async pool => {
        const tx = new sql.Transaction(pool);
        tx.fboKey = keyOf(pool);
        await tx.begin();
        try {
            const lock = await run(tx, `
                DECLARE @kq INT
                EXEC @kq = sp_getapplock @Resource = 'fbo_handle_menu', @LockMode = 'Exclusive',
                    @LockOwner = 'Transaction', @LockTimeout = 15000
                SELECT @kq AS kq`);
            if (!lock.length || lock[0].kq < 0) throw new Error("Menu đang được người khác lưu, thử lại sau.");
            const result = await fn(tx);
            await tx.commit();
            return result;
        } catch (err) {
            try { await tx.rollback(); } catch { /* transaction đã bị hủy */ }
            throw err;
        }
    });
}

const LIST_COLUMNS = ["wmenu_id", "wmenu_id0", "menu_id", "bar", "bar2", "link", "parameter", "sysid", "type",
    "syscode", "status", "icon", "icon_url", "icon_nav"];

async function listMenus(conn) {
    return withPool(conn, async pool => {
        for (const key of [..._columns.keys()]) if (key.startsWith(keyOf(pool) + "|")) _columns.delete(key); // Refresh đọc lại cấu trúc bảng
        const have = new Set((await pool.request().query(
            "SELECT name FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.wcommand')")).recordset
            .map(r => String(r.name).toLowerCase()));
        const select = LIST_COLUMNS.filter(name => have.has(name));
        const res = await pool.request().query(`
            SELECT ${select.join(", ")}
            FROM wcommand WITH (NOLOCK)
            ORDER BY wmenu_id`);
        return res.recordset.map(r => {
            const item = {};
            for (const name of LIST_COLUMNS) item[name] = ""; // cột bản này không có thì để trống
            for (const [key, value] of Object.entries(r)) item[key] = txt(value);
            item.id = item.wmenu_id;
            item.p = item.wmenu_id0;
            return item;
        });
    });
}

async function getMenu(tx, id) {
    const rows = await run(tx, "SELECT * FROM wcommand WHERE wmenu_id = @id", { id });
    if (!rows.length) throw new Error(`Không còn menu ${id}, bấm Refresh.`);
    return rows[0];
}

async function allocateMenuId(tx, type) {
    const rows = await run(tx, `
        SELECT menu_id FROM command WHERE menu_id LIKE '88.%'
        UNION
        SELECT menu_id FROM wcommand WHERE menu_id LIKE '88.%'`);
    return nextMenuId(type, rows.map(r => r.menu_id));
}

/** Số menu (không tính đường kẻ) khác menu đang xét cùng dùng 1 menu_id. */
async function listSharing(tx, menu_id, id) {
    return run(tx, "SELECT wmenu_id, bar FROM wcommand WHERE menu_id = @menu_id AND wmenu_id <> @id AND bar <> '-'",
        { menu_id, id });
}

/** Đồng bộ dòng command; menu_id dùng chung thì giữ nguyên dòng đang có. */
async function syncCommand(tx, id) {
    const m = await getMenu(tx, id);
    const menu_id = txt(m.menu_id);
    if (!menu_id || isSeparator(m)) return;

    const exists = (await run(tx, "SELECT 1 AS co FROM command WHERE menu_id = @menu_id", { menu_id })).length > 0;
    if (exists && (await listSharing(tx, menu_id, id)).length) return;

    const params = {
        menu_id,
        sysid: txt(m.sysid),
        syscode: txt(m.syscode),
        bar: txt(m.bar),
        bar2: txt(m.bar2),
        type: txt(m.type),
        exe: txt(m.link)
    };
    const info = await columnsOf(tx, "command");
    if (exists) {
        const sets = only(["sysid", "syscode", "bar", "bar2", "type", "exe"], info).map(c => `${c} = @${c}`);
        if (sets.length) await run(tx, `UPDATE command SET ${sets.join(", ")} WHERE menu_id = @menu_id`, params);
        return;
    }
    // msys, menu_id0 không có trên form nên ghi giá trị mặc định
    const values = { menu_id: "@menu_id", sysid: "@sysid", syscode: "@syscode", msys: "0", menu_id0: "''",
        bar: "@bar", bar2: "@bar2", type: "@type", exe: "@exe" };
    const cols = only(Object.keys(values), info);
    await run(tx, `INSERT INTO command (${cols.join(", ")}) VALUES (${cols.map(c => values[c]).join(", ")})`, params);
}

const EDITABLE = ["bar", "bar2", "link", "sysid", "syscode", "type", "parameter", "status"];

function readData(data) {
    const d = {};
    for (const key of [...EDITABLE, "id", "p", "icon", "icon_url", "icon_nav"]) d[key] = txt(data[key]);
    d.type = d.type.toUpperCase();
    if (!/^[0-9A-Z]{2}\.[0-9A-Z]{2}\.[0-9A-Z]{2}$/i.test(d.id)) throw new Error("Mã menu phải có dạng 00.00.00.");
    if (!d.bar) throw new Error("Chưa nhập tên menu.");
    if (d.bar === "-") {
        Object.assign(d, { bar2: "-", link: ".", sysid: "", syscode: "", type: "" });
    }
    return d;
}

async function assertFree(tx, id) {
    if ((await run(tx, "SELECT 1 AS co FROM wcommand WHERE wmenu_id = @id", { id })).length) {
        throw new Error(`Mã menu ${id} đã tồn tại.`);
    }
}

/**
 * Tạo menu mới: các cột không có trên form lấy theo menu gốc, menu_id cấp tại đây.
 * @param {object} tx
 * @param {object} data
 * @param {string} sourceId
 */
async function createMenu(tx, data, sourceId, autoId = false) {
    const d = readData(data);
    if (autoId) {
        // mã do hệ thống gợi ý mà vừa bị người khác lấy thì tự nhảy sang mã trống kế tiếp
        const used = (await run(tx, "SELECT wmenu_id FROM wcommand")).map(r => txt(r.wmenu_id).toUpperCase());
        if (used.includes(d.id.toUpperCase())) d.id = nextMenuCode(d.id, used);
    }
    await assertFree(tx, d.id);

    let menu_id;
    if (d.bar === "-") {
        const prev = await run(tx, `
            SELECT TOP 1 menu_id FROM wcommand
            WHERE wmenu_id0 = @p AND wmenu_id < @id AND bar <> '-'
            ORDER BY wmenu_id DESC`, { p: d.p, id: d.id });
        const parent = prev.length ? prev : await run(tx, "SELECT menu_id FROM wcommand WHERE wmenu_id = @p", { p: d.p });
        menu_id = parent.length ? txt(parent[0].menu_id) : "";
    } else {
        menu_id = await allocateMenuId(tx, d.type);
    }

    // Cột có trên form lấy theo form; cột còn lại (tùy phiên bản) lấy theo menu gốc
    const info = await columnsOf(tx, "wcommand");
    const fromForm = { wmenu_id: "@id", wmenu_id0: "@p", menu_id: "@menu_id", bar: "@bar", bar2: "@bar2", link: "@link",
        parameter: "@parameter", icon_url: "@icon_url", status: "@status", icon: "@icon", sysid: "@sysid",
        type: "@type", syscode: "@syscode", icon_nav: "@icon_nav" };
    const fromSource = { msys: "ISNULL(s.msys, 0)", xtype: "ISNULL(s.xtype, '00')", expl_icon: "ISNULL(s.expl_icon, 0)" };
    const cols = only([...info.writable], info);
    const values = cols.map(c => fromForm[c] || fromSource[c] || `s.${c}`);
    await run(tx, `
        INSERT INTO wcommand (${cols.join(", ")})
        SELECT ${values.join(", ")}
        FROM (SELECT 1 AS n) one
            LEFT JOIN wcommand s ON s.wmenu_id = @source`, { ...d, menu_id, source: txt(sourceId) });
    await syncCommand(tx, d.id);
    return d.id;
}

/** Sửa menu; đổi mã menu thì kéo theo menu con và cấu hình gắn theo mã. */
async function updateMenu(tx, data, oldId) {
    const d = readData(data);
    await getMenu(tx, oldId);
    if (d.id !== oldId) {
        await assertFree(tx, d.id);
        const ids = { id: d.id, old_id: oldId };
        await run(tx, `
            UPDATE wcommand SET wmenu_id = @id WHERE wmenu_id = @old_id
            UPDATE wcommand SET wmenu_id0 = @id WHERE wmenu_id0 = @old_id`, ids);
        // bảng gắn theo mã menu: có bảng nào / cột nào thì sửa theo đó
        for (const table of ["wicon", "sysvaluelimitsdeclare"]) {
            const exists = (await run(tx, "SELECT OBJECT_ID(@t) AS id", { t: "dbo." + table }))[0].id;
            if (!exists) continue;
            const info = await columnsOf(tx, table);
            for (const col of ["wmenu_id", "wmenu_id0"]) {
                if (info.all.has(col)) await run(tx, `UPDATE ${table} SET ${col} = @id WHERE ${col} = @old_id`, ids);
            }
        }
    }
    const info = await columnsOf(tx, "wcommand");
    const sets = only(["bar", "bar2", "link", "sysid", "syscode", "type", "parameter", "status", "icon", "icon_url", "icon_nav"], info)
        .map(c => `${c} = @${c}`);
    await run(tx, `UPDATE wcommand SET ${sets.join(", ")} WHERE wmenu_id = @id`, d);
    await syncCommand(tx, d.id);
    return d.id;
}

/** Chỉ xóa wcommand, giữ command để không ảnh hưởng phân quyền. */
async function deleteMenu(tx, id) {
    if ((await run(tx, "SELECT 1 AS co FROM wcommand WHERE wmenu_id0 = @id", { id })).length) {
        throw new Error("Nhóm còn menu con, không xóa được.");
    }
    await run(tx, "DELETE FROM wcommand WHERE wmenu_id = @id", { id });
}

/**
 * Cấp menu_id mới cho 1 menu. Dòng command cũ chỉ bị xóa khi không còn menu nào khác dùng.
 */
async function reissueMenuId(tx, id) {
    const m = await getMenu(tx, id);
    const old_id = txt(m.menu_id);
    const menu_id = await allocateMenuId(tx, txt(m.type));
    const shared = old_id ? await listSharing(tx, old_id, id) : [];

    await run(tx, "UPDATE wcommand SET menu_id = @menu_id WHERE wmenu_id = @id", { menu_id, id });
    await syncCommand(tx, id);

    if (old_id && !shared.length) {
        await run(tx, `
            UPDATE wcommand SET menu_id = @menu_id WHERE menu_id = @old_id AND bar = '-'
            DELETE FROM command WHERE menu_id = @old_id`, { menu_id, old_id });
    }
    return menu_id;
}

module.exports = {
    increaseSuffix,
    nextMenuCode,
    nextMenuId,
    listMenus,
    withMenuTransaction,
    createMenu,
    updateMenu,
    deleteMenu,
    reissueMenuId,
    run
};
