// Đọc / ghi bảng dmda trong config.db của FSDStudio qua python sqlite3.
const { execFile } = require("child_process");

// cột cho phép sửa; mật khẩu (mã hóa riêng của FSDStudio) không nằm trong danh sách
const COLUMNS = [
    "ma_da", "ten_da", "ma_da_update", "stt", "ghi_chu", "status", "ma_td1", "ma_td2", "ma_td3", "z1",
    "server", "sysdatabase", "mode", "username", "web_host01", "web_host02",
    "webprogram_dir", "web_source", "mobile_dir", "update_dir", "fbprogram_dir", "fb_source"
];

const SCRIPT = String.raw`
import sys, json, sqlite3, os, glob, datetime
req = json.load(sys.stdin)
path, cols = req['db'], req['columns']

def connect(readonly):
    uri = 'file:' + path.replace('\\', '/').replace('?', '%3f').replace('#', '%23') + ('?mode=ro' if readonly else '?mode=rw')
    if uri.startswith('file://'):
        uri = 'file:////' + uri[5:].lstrip('/')
    return sqlite3.connect(uri, uri=True, timeout=5)

def text(v):
    return '' if v is None else str(v)

def record(cur, rowid):
    row = cur.execute('SELECT ' + ','.join(cols) + " FROM dmda WHERE rowid = ?", (rowid,)).fetchone()
    if row is None:
        raise Exception('Dự án không còn trong config.db, bấm tải lại.')
    return {c: text(v) for c, v in zip(cols, row)}

def backup(conn):
    folder = os.path.join(os.path.dirname(path), 'backup_fbo')
    os.makedirs(folder, exist_ok=True)
    target = sqlite3.connect(os.path.join(folder, datetime.datetime.now().strftime('config-%Y%m%d-%H%M%S-%f.db')))
    conn.backup(target)
    target.close()
    for old in sorted(glob.glob(os.path.join(folder, 'config-*.db')))[:-20]:
        os.remove(old)

def number(name, v):
    if name not in ('stt', 'status'):
        return v
    try:
        return int(str(v).strip() or 0)
    except ValueError:
        raise Exception('Số thứ tự phải là số nguyên.')

def run():
    action = req['action']
    conn = connect(action != 'save')
    cur = conn.cursor()
    if action == 'list':
        rows = cur.execute("SELECT rowid, ma_da, ten_da, webprogram_dir, status, stt FROM dmda ORDER BY stt, ma_da").fetchall()
        return [[r[0], text(r[1]), text(r[2]), text(r[3]), 0 if text(r[4]) == '0' else 1] for r in rows]
    if action == 'get':
        return record(cur, req['id'])

    changes = {k: v for k, v in req['changes'].items() if k in cols}
    rowid = req.get('id')
    now = datetime.datetime.now()
    stamp = now.strftime('%d/%m/%Y ') + str(now.hour % 12 or 12) + now.strftime(':%M:%S ') + ('PM' if now.hour >= 12 else 'AM')
    backup(conn)
    cur.execute('BEGIN IMMEDIATE')
    current = record(cur, rowid) if rowid else {}
    for k in changes:
        if rowid and current[k] != req['original'].get(k, ''):
            raise Exception('Dự án vừa được sửa ở nơi khác (cột ' + k + '), bấm tải lại rồi sửa tiếp.')
    if not rowid or 'ma_da' in changes:
        code = changes.get('ma_da', '').strip()
        if not code:
            raise Exception('Chưa nhập mã dự án.')
        changes['ma_da'] = code
        if cur.execute('SELECT 1 FROM dmda WHERE upper(ma_da) = upper(?) AND rowid <> ?', (code, rowid or 0)).fetchone():
            raise Exception('Mã dự án ' + code + ' đã có.')
    values = {k: number(k, v) for k, v in changes.items()}
    values['datetime2'] = stamp
    if rowid:
        cur.execute('UPDATE dmda SET ' + ','.join(k + ' = ?' for k in values) + ' WHERE rowid = ?', list(values.values()) + [rowid])
    else:
        # stt nhỏ hơn là mới hơn
        if not str(changes.get('stt', '')).strip():
            values['stt'] = (cur.execute('SELECT min(stt) FROM dmda').fetchone()[0] or 0) - 1
        values['datetime0'] = stamp
        values['pass_word'] = ''
        cur.execute('INSERT INTO dmda (' + ','.join(values) + ') VALUES (' + ','.join('?' * len(values)) + ')', list(values.values()))
        rowid = cur.lastrowid
    conn.commit()
    return rowid

try:
    print(json.dumps({'data': run()}))
except Exception as e:
    print(json.dumps({'error': str(e)}))
`;

function call(db, action, extra) {
    return new Promise((resolve, reject) => {
        const child = execFile("python", ["-c", SCRIPT], {
            encoding: "utf8",
            maxBuffer: 20 * 1024 * 1024,
            env: { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8" }
        }, (err, stdout, stderr) => {
            if (err) return reject(new Error(`Không chạy được python: ${stderr || err.message}`));
            const res = JSON.parse(stdout);
            if (res.error) return reject(new Error(res.error));
            resolve(res.data);
        });
        child.stdin.on("error", () => {});
        child.stdin.end(JSON.stringify({ db, action, columns: COLUMNS, ...extra }));
    });
}

module.exports = {
    listProjects: db => call(db, "list"),
    getProject: (db, id) => call(db, "get", { id }),
    /** id = 0 là thêm mới. Trả về rowid đã ghi. */
    saveProject: (db, id, original, changes) => call(db, "save", { id, original, changes })
};
