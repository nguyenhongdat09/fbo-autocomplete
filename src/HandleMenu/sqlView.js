// Giao diện xem Table (cấu trúc cột, khóa, index, default, trigger), tìm kiếm (Ctrl+F) và Customize Field trong tab SQL.

const PARSE_TABLE_SRC = String.raw`function parseTableScript(sql) {
    if (!sql) return null;
    const text = String(sql).replace(/\r\n/g, "\n");
    const createMatch = text.match(/CREATE\s+TABLE\s+([^\s(]+)\s*\(([\s\S]*?)\n\s*\)/i);
    if (!createMatch) return null;

    const tableName = createMatch[1].replace(/^\[|\]$/g, "");
    const bodyLines = createMatch[2].split("\n");
    const columns = [];
    for (let i = 0; i < bodyLines.length; i++) {
        const line = bodyLines[i].trim();
        if (!line) continue;
        const m = line.match(/^\[([^\]]+)\]\s+(.+?)\s+(NOT\s+NULL|NULL)\s*,?\s*$/i);
        if (!m) continue;
        const rawType = m[2].trim();
        const idMatch = rawType.match(/\s+identity\s*\(([^)]+)\)/i);
        const type = idMatch ? rawType.slice(0, idMatch.index).trim() : rawType;
        columns.push({
            order: columns.length + 1,
            name: m[1],
            type,
            identity: idMatch ? "identity(" + idMatch[1].trim() + ")" : "",
            nullable: !/^NOT\s+NULL$/i.test(m[3]),
            pk: false,
            fk: "",
            indexes: [],
            defaultVal: "",
            defaultName: ""
        });
    }
    if (!columns.length) return null;

    const colMap = new Map(columns.map(c => [c.name.toLowerCase(), c]));
    const keys = [];
    const indexes = [];
    const defaults = [];
    const triggers = [];

    const splitCols = s => s.split(",").map(x => x.trim().replace(/^\[|\]$/g, "")).filter(Boolean);

    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        let m = line.match(/^ALTER\s+TABLE\s+\S+.*?\s+ADD\s+CONSTRAINT\s+\[?([^\]\s]+)\]?\s+PRIMARY\s+KEY\s+(?:(CLUSTERED|NONCLUSTERED)\s*)?\(([^)]+)\)/i);
        if (m) {
            const cols = splitCols(m[3]);
            keys.push({ kind: "PK", name: m[1], detail: m[2] ? m[2].toUpperCase() : "CLUSTERED", cols });
            cols.forEach(c => { const col = colMap.get(c.toLowerCase()); if (col) col.pk = true; });
            continue;
        }

        m = line.match(/^ALTER\s+TABLE\s+\S+.*?\s+ADD\s+CONSTRAINT\s+\[?([^\]\s]+)\]?\s+FOREIGN\s+KEY\s*\(([^)]+)\)\s+REFERENCES\s+([^\s(]+)\s*\(([^)]+)\)/i);
        if (m) {
            const cols = splitCols(m[2]);
            const refTable = m[3].replace(/^\[|\]$/g, "");
            const refCols = splitCols(m[4]);
            keys.push({ kind: "FK", name: m[1], cols, refTable, refCols });
            cols.forEach(c => { const col = colMap.get(c.toLowerCase()); if (col) col.fk = refTable + "(" + refCols.join(", ") + ")"; });
            continue;
        }

        m = line.match(/^CREATE\s+(?:(UNIQUE)\s+)?(?:(CLUSTERED|NONCLUSTERED)\s+)?INDEX\s+\[?([^\]\s]+)\]?\s+ON\s+\S+\s*\(([^)]+)\)/i);
        if (m) {
            const cols = splitCols(m[4]);
            const name = m[3];
            indexes.push({ kind: "IDX", name, unique: !!m[1], detail: (m[1] ? "UNIQUE " : "") + (m[2] ? m[2].toUpperCase() : ""), cols });
            cols.forEach(c => { const col = colMap.get(c.toLowerCase()); if (col) col.indexes.push(name); });
            continue;
        }

        m = line.match(/^ALTER\s+TABLE\s+\S+.*?\s+ADD\s+CONSTRAINT\s+\[?([^\]\s]+)\]?\s+DEFAULT\s+(.+?)\s+FOR\s+\[?([^\]\s]+)\]?\s*$/i);
        if (m) {
            const name = m[1], def = m[2].trim(), colName = m[3];
            defaults.push({ name, def, col: colName });
            const col = colMap.get(colName.toLowerCase());
            if (col) { col.defaultVal = def; col.defaultName = name; }
        }
    }

    const blocks = text.split(/^\s*GO\s*$/im);
    for (let i = 0; i < blocks.length; i++) {
        const trimmed = blocks[i].trim();
        if (/\bCREATE\s+TRIGGER\b/i.test(trimmed)) {
            const tm = trimmed.match(/\bCREATE\s+TRIGGER\s+([^\s(]+)/i);
            triggers.push({ name: tm ? tm[1].replace(/^\[|\]$/g, "") : "Trigger", sql: trimmed });
        }
    }

    return { tableName, columns, keys, indexes, defaults, triggers };
}`;

const SQL_TYPE_HINT_SRC = String.raw`const SQL_TYPES = [
    "varchar()", "nvarchar()", "char()", "nchar()",
    "numeric()", "decimal()", "int", "bigint", "smallint", "tinyint", "bit",
    "smalldatetime", "datetime", "date", "datetime2()", "time()",
    "float", "real", "money", "smallmoney",
    "text", "ntext", "varbinary()", "binary()", "image", "uniqueidentifier", "xml"
];

function findSqlTypeHint(val) {
    const raw = String(val || "");
    if (!raw || !/^[A-Za-z][A-Za-z0-9]*$/.test(raw)) return null;
    const low = raw.toLowerCase();
    if (SQL_TYPES.includes(low)) return null;
    const hit = SQL_TYPES.find(t => t.startsWith(low));
    if (!hit) return null;
    return { full: hit, suffix: hit.slice(raw.length), insideParens: hit.endsWith("()") };
}`;

const parseTableScript = new Function("return " + PARSE_TABLE_SRC)();
const findSqlTypeHint = new Function(SQL_TYPE_HINT_SRC + "\nreturn findSqlTypeHint;")();

const css = String.raw`
.ofind{position:relative;display:inline-flex;align-items:center;height:28px;background:var(--input);border:1px solid var(--border2);border-radius:7px;padding:0 4px 0 8px;gap:3px;transition:border-color .15s,width .15s;width:230px;max-width:42%}
.ofind:focus-within{border-color:var(--accent);box-shadow:0 0 0 2px var(--sel);width:270px}
.ofind>i{font-style:normal;color:var(--dim);font-size:13px;line-height:1;flex-shrink:0}
.ofind input{flex:1;min-width:0;height:100%;border:0;background:transparent;color:var(--bright);font-size:12px;outline:0;padding:0 2px}
.ofind input::placeholder{color:var(--dim)}
.ofind-n{font:10.5px var(--mono);color:var(--muted);padding:0 4px;white-space:nowrap;flex-shrink:0}
.ofind-n.zero{color:var(--red)}
.ofind-btn{width:20px;height:20px;border:0;border-radius:4px;background:transparent;color:var(--muted);cursor:pointer;display:grid;place-items:center;font-size:11px;flex-shrink:0}
.ofind-btn:hover{background:var(--hover);color:var(--bright)}
.ofind-btn:disabled{opacity:.3;cursor:default;background:transparent}
.oview{margin:0!important;align-self:center!important;flex-shrink:0}
.oview button{height:22px!important;padding:0 8px!important;font-size:11.5px!important}
#code mark.hit{background:rgba(245,158,11,.28);color:inherit;border-radius:2px;padding:0}
#code mark.hit.cur{background:rgba(245,158,11,.78);color:#111;box-shadow:0 0 0 1px var(--amber)}
.tblsplit{flex:1;min-height:0;display:flex;gap:12px;overflow:hidden}
.tblview{flex:1 1 62%;min-width:300px;min-height:0;overflow:hidden;padding:10px 0 12px 14px;display:flex;flex-direction:column;gap:10px}
.tcard-scroll::-webkit-scrollbar,.log-hints::-webkit-scrollbar,.cf-list::-webkit-scrollbar,.fx-body::-webkit-scrollbar{width:6px;height:6px}
.tcard-scroll::-webkit-scrollbar-track,.log-hints::-webkit-scrollbar-track,.cf-list::-webkit-scrollbar-track,.fx-body::-webkit-scrollbar-track{background:transparent}
.tcard-scroll::-webkit-scrollbar-thumb,.log-hints::-webkit-scrollbar-thumb,.cf-list::-webkit-scrollbar-thumb,.fx-body::-webkit-scrollbar-thumb{background:rgba(255,255,255,.12);border-radius:9px}
.tcard-scroll::-webkit-scrollbar-thumb:hover,.log-hints::-webkit-scrollbar-thumb:hover,.cf-list::-webkit-scrollbar-thumb:hover,.fx-body::-webkit-scrollbar-thumb:hover{background:var(--dim)}
.tcard-scroll::-webkit-scrollbar-button,.log-hints::-webkit-scrollbar-button,.cf-list::-webkit-scrollbar-button,.fx-body::-webkit-scrollbar-button{display:none}
.tsum{display:flex;flex-wrap:wrap;align-items:center;gap:6px;flex-shrink:0}
.tchip{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border-radius:6px;background:var(--panel);border:1px solid var(--border);font-size:11.5px;color:var(--muted)}
.tchip b{font:600 11.5px var(--mono);color:var(--bright)}
.tchip.btn{cursor:pointer}.tchip.btn:hover{border-color:var(--accent);color:var(--bright)}
.tchip.pk{background:rgba(245,158,11,.1);border-color:rgba(245,158,11,.28);color:var(--amber)}
.tchip.pk b{color:var(--amber)}
.tchip.idx{background:var(--sel);border-color:rgba(59,130,246,.28);color:var(--soft)}
.tchip.idx b{color:var(--soft)}
.tchip.log-ok{background:rgba(16,185,129,.08);border-color:rgba(16,185,129,.25);color:var(--muted)}
.tchip.log-ok b{color:var(--text)}
.tchip.log-ok i,.tchip.log-warn i{width:6px;height:6px;border-radius:50%;flex-shrink:0}
.tchip.log-ok i{background:var(--green)}
.tchip.log-warn{background:rgba(245,158,11,.1);border-color:rgba(245,158,11,.3);color:var(--amber)}
.tchip.log-warn b{color:var(--amber)}
.tchip.log-warn i{background:var(--amber)}
.tchip.log-warn span{font-size:11px;opacity:.9}
.log-chip-wrap{position:relative;display:inline-flex;align-items:center}
.log-pop{display:none;position:absolute;left:0;top:100%;padding-top:6px;z-index:20;min-width:260px;max-width:380px}
.log-chip-wrap:hover .log-pop,.log-chip-wrap:focus-within .log-pop,.log-chip-wrap.syncing .log-pop{display:block}
.log-pop-card{background:var(--elev);border:1px solid rgba(245,158,11,.35);border-radius:8px;padding:9px 10px;box-shadow:0 10px 28px rgba(0,0,0,.55);display:flex;flex-direction:column;gap:7px;font-size:12px;color:var(--text)}
.log-pop-head{display:flex;align-items:center;gap:8px}
.log-link{border:0;background:none;padding:0;font:600 12px var(--mono);color:var(--amber);cursor:pointer;flex-shrink:0}
.log-link:hover{text-decoration:underline}
.log-detail{color:var(--muted);line-height:1.45;word-break:break-word}
.log-detail b{font:500 11.5px var(--mono);color:var(--bright)}
.log-sync{height:22px;padding:0 9px;border-radius:5px;border:1px solid rgba(245,158,11,.4);background:rgba(245,158,11,.12);color:var(--amber);font-size:11px;font-weight:600;cursor:pointer;flex-shrink:0}
.log-sync:hover{background:var(--amber);color:#111}
.log-sync:disabled{opacity:.45;cursor:default}
.tsec{display:flex;flex-direction:column;gap:6px;min-height:0}
.tsec-cols{flex:1 1 0;min-height:110px;overflow:hidden}
.tsec-idx{flex:0 1 auto;max-height:30%;min-height:0;overflow:hidden}
.tsec-trg{flex:0 1 auto;max-height:22%;min-height:0;overflow:hidden}
.tsec-h{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);padding:0 2px;flex-shrink:0}
.tsec-h span{font:600 10.5px var(--mono);padding:1px 6px;border-radius:9px;background:var(--panel);border:1px solid var(--border);color:var(--dim)}
.tadd{width:24px;height:24px;border-radius:6px;border:1px solid var(--border2);background:var(--elev);color:var(--bright);font:600 15px/1 var(--mono);cursor:pointer;display:inline-grid;place-items:center;padding:0;transition:border-color .12s,background .12s,color .12s}
.tadd:hover{border-color:var(--accent);background:var(--sel);color:var(--soft)}
.tadd.blocked{opacity:.45}
.tcard{background:var(--panel);border:1px solid var(--border);border-radius:8px;overflow:hidden}
.tcard.fit{width:100%}
.tcard-scroll{overflow:auto;min-height:0}
.tsec-cols>.tcard-scroll{flex:1 1 0}
.tsec-idx>.tcard-scroll,.tsec-trg>.tcard-scroll{flex:0 1 auto}
.ttbl{width:100%;border-collapse:collapse;font-size:12.5px}
.tcard.fit .ttbl{width:100%}
.ttbl th{position:sticky;top:0;z-index:1;background:var(--elev);color:var(--muted);font-weight:600;font-size:11px;text-align:left;padding:7px 14px;border-bottom:1px solid var(--border);white-space:nowrap;user-select:none}
.ttbl td{padding:5px 14px;border-top:1px solid var(--border);vertical-align:middle}
.ttbl tbody tr:first-child td{border-top:0}
.ttbl tbody tr:hover{background:var(--hover)}
.ttbl tbody tr.col-row,.ttbl tbody tr.idx-row{cursor:pointer}
.ttbl tbody tr.col-row.staged{background:rgba(245,158,11,.08)}
.ttbl tbody tr.idx-row.staged{background:var(--sel)}
.ttbl .c-ord{width:36px;padding-left:10px;padding-right:8px;text-align:right;font:11px var(--mono);color:var(--dim);user-select:none}
.ttbl .c-name{font:500 12.5px var(--mono);color:var(--bright);white-space:nowrap;padding-right:24px}
.c-name-wrap{display:inline-flex;align-items:center;gap:6px}
.c-copy{opacity:0;border:0;background:transparent;color:var(--dim);cursor:pointer;font-size:11px;padding:1px 4px;border-radius:4px;line-height:1}
.ttbl tbody tr:hover .c-copy{opacity:1}
.c-copy:hover{background:var(--elev);color:var(--bright)}
.ttbl .c-type{font:12px var(--mono);color:var(--soft);white-space:nowrap;padding-right:22px}
.ttbl .c-null{width:56px;text-align:center;white-space:nowrap}
.tnull{display:inline-grid;place-items:center;width:18px;height:18px;border-radius:5px;vertical-align:middle}
.tnull.yes{background:rgba(16,185,129,.14);color:var(--green)}
.tnull.yes svg{width:12px;height:12px}
.tnull.no{color:var(--dim);font-size:12px;opacity:.55}
.tbadge{display:inline-flex;align-items:center;height:17px;padding:0 5px;border-radius:4px;font:600 9.5px var(--mono);letter-spacing:.02em;vertical-align:middle}
.tbadge.pk{background:rgba(245,158,11,.16);color:var(--amber)}
.tbadge.fk{background:rgba(16,185,129,.15);color:var(--green)}
.tbadge.idx{background:var(--sel);color:var(--soft)}
.tbadge.id{background:rgba(168,85,247,.16);color:#c084fc;margin-left:6px}
.icols{display:flex;flex-wrap:wrap;gap:4px}
.icol{font:11.5px var(--mono);padding:1px 7px;border-radius:4px;background:var(--elev);border:1px solid var(--border);color:var(--bright)}
.iref{font:11.5px var(--mono);color:var(--muted);margin-left:4px}
.ttrig{margin:0;padding:10px 12px;font:12px/1.55 var(--mono);color:var(--text);overflow:auto;user-select:text;background:var(--editor)}
.tempty{padding:24px 16px;text-align:center;color:var(--muted);font-size:12.5px}
.tempty button{margin-left:6px;border:0;background:none;color:var(--soft);cursor:pointer;text-decoration:underline}

.cfpanel{flex:0 1 38%;min-width:310px;max-width:440px;min-height:0;margin:12px 12px 12px 0;border:1px solid var(--border);border-radius:9px;display:flex;flex-direction:column;background:var(--panel);overflow:hidden}
.cf-head{display:flex;align-items:center;gap:8px;height:40px;padding:0 12px;border-bottom:1px solid var(--border);flex-shrink:0}
.cf-title{font-size:12px;font-weight:600;color:var(--bright)}
.cf-pill{font:600 10.5px var(--mono);padding:2px 6px;border-radius:4px;background:var(--sel);color:var(--soft)}
.cf-pill.warn{background:rgba(245,158,11,.14);color:var(--amber)}
.cf-hbtn{height:24px;padding:0 8px;border-radius:5px;border:1px solid var(--border2);background:var(--elev);color:var(--muted);cursor:pointer;font-size:11.5px;display:inline-flex;align-items:center;gap:4px}
.cf-hbtn:hover{border-color:var(--accent);color:var(--bright)}
.cf-list{flex:1;min-height:0;overflow:auto;padding:10px 12px;display:flex;flex-direction:column;gap:6px}
.cf-cols{display:grid;grid-template-columns:18px 1fr 1fr 22px;gap:6px;padding:0 2px 2px;font-size:10.5px;font-weight:600;color:var(--dim);text-transform:uppercase;letter-spacing:.03em;user-select:none}
.cf-row{display:grid;grid-template-columns:18px 1fr 1fr 22px;gap:6px;align-items:center;padding:3px 2px;border-radius:6px;transition:background .15s}
.cf-row.flash{background:var(--sel)}
.cf-tag{width:18px;height:18px;border-radius:4px;display:grid;place-items:center;font:700 11px/1 var(--mono);user-select:none}
.cf-tag.add{background:rgba(16,185,129,.14);color:var(--green)}
.cf-tag.edit{background:rgba(245,158,11,.14);color:var(--amber)}
.cf-in{width:100%;height:28px;padding:0 8px;border-radius:6px;border:1px solid var(--border2);background:var(--input);color:var(--bright);font:12px var(--mono);outline:0;min-width:0}
.cf-in:focus{border-color:var(--accent)}
.cf-in::placeholder{color:var(--dim)}
.cf-in:disabled{opacity:.6;background:transparent;border-style:dashed;color:var(--muted);cursor:default}
.cf-type-wrap{position:relative;min-width:0}
.cf-type-wrap .cf-in{position:relative;z-index:1;background:transparent}
.cf-type-wrap::before{content:"";position:absolute;inset:0;border-radius:6px;background:var(--input);pointer-events:none}
.cf-ghost{position:absolute;inset:0;padding:0 8px;display:flex;align-items:center;font:12px var(--mono);border:1px solid transparent;pointer-events:none;white-space:pre;overflow:hidden;z-index:0}
.cf-ghost-pre{color:transparent}
.cf-ghost-hint{color:var(--dim)}
.cf-del{width:22px;height:22px;border:0;border-radius:4px;background:transparent;color:var(--dim);cursor:pointer;font-size:14px;line-height:1;display:grid;place-items:center}
.cf-del:hover{background:var(--hover);color:var(--red)}
.cf-empty{margin:auto;text-align:center;color:var(--dim);font-size:12px;line-height:1.6;padding:18px 12px;max-width:260px}
.cf-empty.warn{color:var(--amber)}
.cf-empty button{margin-top:8px;height:26px;padding:0 10px;border-radius:6px;border:1px solid var(--border2);background:var(--elev);color:var(--bright);font:11.5px var(--mono);cursor:pointer}
.cf-empty button:hover{border-color:var(--accent);color:var(--soft)}
.cf-foot{display:flex;align-items:center;gap:8px;padding:8px 12px;border-top:1px solid var(--border);flex-shrink:0}
.cf-note{font-size:11px;color:var(--muted)}
.fx-box{flex-shrink:0;border-top:1px solid var(--border2);background:var(--elev);display:flex;flex-direction:column;max-height:54%}
.fx-head{display:flex;align-items:center;gap:7px;height:36px;padding:0 10px 0 12px;border-bottom:1px solid var(--border);flex-shrink:0}
.fx-title{font-size:12px;font-weight:600;color:var(--bright)}
.fx-close{width:22px;height:22px;border:0;border-radius:5px;background:transparent;color:var(--muted);cursor:pointer;font-size:14px;line-height:1;display:grid;place-items:center}
.fx-close:hover{background:var(--hover);color:var(--bright)}
.fx-body{overflow:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
.fx-field{display:flex;flex-direction:column;gap:4px}
.fx-lbl{font-size:10.5px;font-weight:600;color:var(--dim);text-transform:uppercase;letter-spacing:.03em}
.fx-opts{display:flex;align-items:center;gap:14px;padding-top:2px}
.fx-chk{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;color:var(--text);cursor:pointer;user-select:none}
.fx-chk input{accent-color:var(--accent);cursor:pointer}
.fx-hint{font-size:11px;line-height:1.45;color:var(--muted);padding:6px 8px;border-radius:6px;background:rgba(255,255,255,.03);border:1px solid var(--border)}
.fx-foot{display:flex;align-items:center;gap:8px;padding:8px 12px;border-top:1px solid var(--border);flex-shrink:0}
@media(max-width:960px){.tblsplit{flex-direction:column;gap:8px}.tblview{padding:10px 12px 0}.cfpanel{flex:0 0 auto;max-width:none;min-width:0;max-height:46%;margin:0 12px 12px}}
`;

const head = String.raw`<div class="ofind hide" id="oFindBox"><i>⌕</i><input id="oFind" placeholder="Lọc cột, index… (Ctrl+F)" autocomplete="off" spellcheck="false"><span class="ofind-n hide" id="oFindN"></span><button type="button" class="ofind-btn hide" id="oPrev" title="Kết quả trước (Shift+Enter)">▲</button><button type="button" class="ofind-btn hide" id="oNext" title="Kết quả tiếp (Enter)">▼</button><button type="button" class="ofind-btn hide" id="oFindClr" title="Xóa tìm kiếm (Esc)">×</button></div>
<div class="tabs oview hide" id="oView"><button type="button" data-v="tbl" class="on">Cấu trúc</button><button type="button" data-v="sql">SQL</button></div>`;

const body = String.raw`<div class="tblsplit hide" id="tblSplit">
  <div class="tblview" id="tblView"></div>
  <aside class="cfpanel" id="cfPanel">
    <div class="cf-head">
      <span class="cf-title">Customize Field</span>
      <span class="cf-pill hide" id="cfTarget"></span>
      <span class="sp"></span>
      <button type="button" class="cf-hbtn hide" id="cfClear" title="Xóa danh sách">Xóa</button>
    </div>
    <div class="cf-list" id="cfList"></div>
    <div class="cf-foot hide" id="cfFoot">
      <span class="cf-note" id="cfNote"></span>
      <span class="sp"></span>
      <button type="button" class="btn primary" id="cfSave">Lưu</button>
    </div>
    <div class="fx-box hide" id="fxBox">
      <div class="fx-head">
        <span class="tbadge" id="fxBadge">IDX</span>
        <span class="fx-title" id="fxTitle">Fix Index</span>
        <span class="sp"></span>
        <button type="button" class="fx-close" id="fxClose" title="Đóng">×</button>
      </div>
      <div class="fx-body">
        <label class="fx-field">
          <span class="fx-lbl">Tên</span>
          <input class="cf-in" id="fxName" autocomplete="off" spellcheck="false">
        </label>
        <label class="fx-field">
          <span class="fx-lbl">Cột (cách nhau dấu phẩy)</span>
          <input class="cf-in" id="fxCols" placeholder="stt_rec, stt_rec0" autocomplete="off" spellcheck="false">
        </label>
        <div class="fx-opts" id="fxOpts">
          <label class="fx-chk"><input type="checkbox" id="fxUnique"> UNIQUE</label>
          <label class="fx-chk"><input type="checkbox" id="fxClustered"> CLUSTERED</label>
        </div>
        <div class="fx-hint" id="fxHint"></div>
      </div>
      <div class="fx-foot">
        <span class="cf-note" id="fxNote"></span>
        <span class="sp"></span>
        <button type="button" class="btn primary" id="fxSave">Lưu</button>
      </div>
    </div>
  </aside>
</div>
<pre id="code"></pre>
<div class="mask hide" id="cfMask"><div class="dlg"><h3 id="cfDlgTitle"></h3><p id="cfDlgMsg"></p><div class="acts2"><button type="button" class="btn ghost" id="cfDlgCancel">Hủy</button><button type="button" class="btn" id="cfDlgMain">Chỉ bảng chính</button><button type="button" class="btn primary" id="cfDlgAll">Áp dụng cả bảng log</button></div></div></div>`;

const script = String.raw`
${PARSE_TABLE_SRC}
${SQL_TYPE_HINT_SRC}
let objParsed=null,objView='tbl',findHits=0,findIdx=-1,findTimer;
let cfTarget=null,cfRows=[],cfRowSeq=0,cfBusy=false,cfSaveSeq=0,cfSyncSeq=0,cfSyncingLog='';
let fxItem=null,fxBusy=false,fxSaveSeq=0;
const isTableView=()=>!!objParsed&&objView==='tbl';
const isTableBlocked=()=>!!(cfTarget&&cfTarget.blocked);

function hi(text,q){
  const s=String(text||'');if(!q)return esc(s);
  const low=s.toLowerCase(),ql=q.toLowerCase();
  let out='',pos=0,i;
  while((i=low.indexOf(ql,pos))>=0){
    out+=esc(s.slice(pos,i))+'<mark>'+esc(s.slice(i,i+ql.length))+'</mark>';
    pos=i+ql.length;
  }
  return out+esc(s.slice(pos));
}

function paintFind(sql,q){
  if(!q){findHits=0;findIdx=-1;return paint(sql)}
  const low=sql.toLowerCase(),ql=q.toLowerCase(),ranges=[];
  let pos=0,i;
  while((i=low.indexOf(ql,pos))>=0){ranges.push([i,i+ql.length]);pos=i+ql.length}
  findHits=ranges.length;
  if(!findHits){findIdx=-1;return paint(sql)}
  if(findIdx<0||findIdx>=findHits)findIdx=0;
  let ri=0;
  const emit=(from,to,cls)=>{
    let out='',p=from;
    while(ri<ranges.length&&ranges[ri][1]<=p)ri++;
    while(p<to){
      const r=ranges[ri];
      if(!r||r[0]>=to){
        const chunk=esc(sql.slice(p,to));
        out+=cls?'<span class="'+cls+'">'+chunk+'</span>':chunk;
        break;
      }
      if(p<r[0]){
        const chunk=esc(sql.slice(p,r[0]));
        out+=cls?'<span class="'+cls+'">'+chunk+'</span>':chunk;
        p=r[0];
      }
      const end=Math.min(to,r[1]);
      const chunk=esc(sql.slice(p,end));
      const m='<mark class="hit'+(ri===findIdx?' cur':'')+'" data-m="'+ri+'">'+chunk+'</mark>';
      out+=cls?'<span class="'+cls+'">'+m+'</span>':m;
      p=end;
      if(p>=r[1])ri++;
    }
    return out;
  };
  const re=/(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^']|'')*')|([A-Za-z_@#$][\w@#$]*)/g;
  let out='',last=0,m;
  while((m=re.exec(sql))){
    const cls=m[1]?'c':m[2]?'s':SQL_WORDS.test(m[3])?'k':'';
    if(!cls)continue;
    if(m.index>last)out+=emit(last,m.index,'');
    out+=emit(m.index,re.lastIndex,cls);
    last=re.lastIndex;
  }
  if(last<sql.length)out+=emit(last,sql.length,'');
  return out;
}

function updateFindUi(countText,isZero){
  const q=$('oFind').value.trim(),codeMode=!isTableView();
  $('oFind').placeholder=codeMode?'Tìm nội dung… (Ctrl+F)':'Lọc cột, kiểu, index… (Ctrl+F)';
  $('oFindClr').classList.toggle('hide',!q);
  $('oPrev').classList.toggle('hide',!codeMode||!q);
  $('oNext').classList.toggle('hide',!codeMode||!q);
  $('oPrev').disabled=$('oNext').disabled=!findHits;
  $('oFindN').textContent=q?countText:'';
  $('oFindN').classList.toggle('hide',!q||!countText);
  $('oFindN').classList.toggle('zero',!!isZero);
}

function openTemplateTable(name){
  if(!name||!objects)return;
  const db=objSel?objSel[2]:'app';
  const found=objects.find(o=>o[1]==='U'&&o[0].toLowerCase()===name.toLowerCase()&&o[2]===db)
    ||objects.find(o=>o[1]==='U'&&o[0].toLowerCase()===name.toLowerCase());
  if(found)openObject(found);
  else toast('Không tìm thấy bảng '+name);
}

function warnBlockedTable(){
  const tpl=cfTarget&&cfTarget.templateTable;
  const msg='Không cho phép thêm/sửa đơn lẻ trên bảng tách theo kỳ ('+(objSel?objSel[0]:'')+').';
  if(tpl)toast(msg,'Mở '+tpl,()=>openTemplateTable(tpl));
  else toast(msg);
}

function renderTableView(){
  const p=objParsed,q=$('oFind').value.trim(),ql=q.toLowerCase();
  const matchCol=c=>!ql||c.name.toLowerCase().includes(ql)||c.type.toLowerCase().includes(ql)||(c.nullable?'null':'not null').includes(ql)||c.defaultVal.toLowerCase().includes(ql)||c.indexes.some(n=>n.toLowerCase().includes(ql))||(c.pk&&'pk primary'.includes(ql))||(c.fk&&c.fk.toLowerCase().includes(ql));
  const cols=p.columns.filter(matchCol);
  const allKeys=p.keys.concat(p.indexes);
  const matchKey=k=>!ql||k.name.toLowerCase().includes(ql)||k.kind.toLowerCase().includes(ql)||k.cols.some(c=>c.toLowerCase().includes(ql))||(k.refTable&&k.refTable.toLowerCase().includes(ql));
  const shownKeys=allKeys.filter(matchKey);
  const stagedSet=new Set(cfRows.filter(r=>r.mode==='edit').map(r=>r.name.toLowerCase()));

  let chips='<button type="button" class="tadd'+(isTableBlocked()?' blocked':'')+'" id="tAddCol" title="Thêm cột">+</button>';
  if(p.indexes.length)chips+='<button type="button" class="tchip btn idx" data-jump="idx" title="Cuộn tới danh sách Index"><b>'+p.indexes.length+'</b> index</button>';
  const fks=p.keys.filter(k=>k.kind==='FK');
  if(fks.length)chips+='<span class="tchip"><b>'+fks.length+'</b> khóa ngoại</span>';
  if(p.triggers.length)chips+='<button type="button" class="tchip btn" data-jump="trg"><b>'+p.triggers.length+'</b> trigger</button>';
  const logSync=cfTarget&&Array.isArray(cfTarget.logSync)?cfTarget.logSync:[];
  logSync.forEach(lt=>{
    const missN=lt.missing.length,diffN=lt.diff.length,ordDiff=!!lt.orderDiff;
    if(!missN&&!diffN&&!ordDiff){
      chips+='<button type="button" class="tchip btn log-ok" data-open-tbl="'+esc(lt.name)+'" title="Bảng log liên quan · Đã khớp cột và thứ tự · Click để mở"><i></i><b>'+esc(lt.name)+'</b></button>';
    }else{
      const parts=[];
      if(missN)parts.push('thiếu '+missN);
      if(diffN)parts.push('lệch '+diffN);
      if(ordDiff)parts.push('lệch vị trí');
      const segs=[];
      if(lt.missing.length){
        const shown=lt.missing.slice(0,8).map(c=>'<b>'+esc(c.name)+'</b>').join(', ');
        const more=lt.missing.length>8?' (+'+(lt.missing.length-8)+')':'';
        segs.push('Thiếu: '+shown+more);
      }
      if(lt.diff.length){
        const shown=lt.diff.slice(0,6).map(c=>'<b>'+esc(c.name)+'</b> ('+esc(c.mainType)+' ≠ '+esc(c.logType)+')').join(', ');
        const more=lt.diff.length>6?' (+'+(lt.diff.length-6)+')':'';
        segs.push('Lệch kiểu: '+shown+more);
      }
      if(lt.orderDiff){
        segs.push('Thứ tự cột không khớp bảng chính');
      }else if(lt.needsRebuild){
        segs.push('Cột thiếu nằm giữa bảng — sẽ dựng lại bảng trong transaction');
      }
      const busyThis=cfSyncingLog&&cfSyncingLog.toLowerCase()===lt.name.toLowerCase();
      const btnLabel=busyThis?'Đang đồng bộ…':(lt.needsRebuild?'Đồng bộ (sắp cột)':'Đồng bộ');
      chips+='<span class="log-chip-wrap'+(busyThis?' syncing':'')+'">'
        +'<button type="button" class="tchip btn log-warn" data-open-tbl="'+esc(lt.name)+'"><i></i><b>'+esc(lt.name)+'</b><span>'+esc(parts.join(' · '))+'</span></button>'
        +'<div class="log-pop"><div class="log-pop-card">'
          +'<div class="log-pop-head"><button type="button" class="log-link" data-open-tbl="'+esc(lt.name)+'" title="Mở bảng '+esc(lt.name)+'">'+esc(lt.name)+'</button><span class="sp"></span>'
          +'<button type="button" class="log-sync" data-sync-log="'+esc(lt.name)+'"'+(cfSyncingLog?' disabled':'')+'>'+btnLabel+'</button></div>'
          +'<div class="log-detail">'+segs.join('<br>')+'</div>'
        +'</div></div>'
        +'</span>';
    }
  });
  let h='<div class="tsum">'+chips+'</div>';

  if(!cols.length&&!shownKeys.length){
    h+='<div class="tcard"><div class="tempty">Không có cột hoặc index khớp "<b>'+esc(q)+'</b>"<button type="button" onclick="clearObjFind()">Xóa bộ lọc</button></div></div>';
  }else{
    if(cols.length){
      h+='<div class="tsec tsec-cols"><div class="tcard fit tcard-scroll"><table class="ttbl"><thead><tr><th class="c-ord">#</th><th>Tên cột</th><th>Kiểu dữ liệu</th><th class="c-null">Null</th></tr></thead><tbody>';
      h+=cols.map(c=>{
        const badges=(c.pk?'<span class="tbadge pk" title="Khóa chính">PK</span>':'')
          +(c.fk?'<span class="tbadge fk" title="Khóa ngoại → '+esc(c.fk)+'">FK</span>':'')
          +(c.indexes.length?'<span class="tbadge idx" title="Index: '+esc(c.indexes.join(', '))+'">IDX</span>':'');
        const nullIcon=c.nullable
          ?'<span class="tnull yes" title="Cho phép NULL"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg></span>'
          :'<span class="tnull no" title="NOT NULL">—</span>';
        const staged=stagedSet.has(c.name.toLowerCase())?' staged':'';
        return '<tr class="col-row'+staged+'" data-col-name="'+esc(c.name)+'" data-col-type="'+esc(c.type)+'"><td class="c-ord">'+c.order+'</td>'
          +'<td class="c-name"><span class="c-name-wrap"><span>'+hi(c.name,q)+'</span>'+badges+'<button type="button" class="c-copy" data-col="'+esc(c.name)+'" title="Copy tên cột">⧉</button></span></td>'
          +'<td class="c-type">'+hi(c.type,q)+(c.identity?'<span class="tbadge id" title="'+esc(c.identity)+'">ID</span>':'')+'</td>'
          +'<td class="c-null">'+nullIcon+'</td></tr>';
      }).join('');
      h+='</tbody></table></div></div>';
    }
    if(shownKeys.length){
      h+='<div class="tsec tsec-idx" id="tIdxSec"><div class="tsec-h">Khóa &amp; Index <span>'+(q?shownKeys.length+'/'+allKeys.length:allKeys.length)+'</span></div><div class="tcard fit tcard-scroll"><table class="ttbl"><thead><tr><th style="width:68px">Loại</th><th>Tên</th><th>Cột</th></tr></thead><tbody>';
      h+=shownKeys.map(k=>{
        const bCls=k.kind==='PK'?'pk':k.kind==='FK'?'fk':'idx';
        const ref=k.refTable?'<span class="iref">→ '+hi(k.refTable+'('+k.refCols.join(', ')+')',q)+'</span>':'';
        const editable=k.kind==='PK'||k.kind==='IDX';
        const isStaged=editable&&fxItem&&fxItem.kind===k.kind&&fxItem.oldName.toLowerCase()===k.name.toLowerCase();
        const isClust=/\bCLUSTERED\b/i.test(k.detail||'')&&!/\bNONCLUSTERED\b/i.test(k.detail||'');
        const attrs=editable
          ?' class="idx-row'+(isStaged?' staged':'')+'" data-idx-kind="'+esc(k.kind)+'" data-idx-name="'+esc(k.name)+'" data-idx-cols="'+esc(k.cols.join(', '))+'" data-idx-unique="'+(k.unique?'1':'0')+'" data-idx-clustered="'+(isClust?'1':'0')+'" title="Click đúp để sửa '+(k.kind==='PK'?'khóa chính':'index')+'"'
          :'';
        return '<tr'+attrs+'><td><span class="tbadge '+bCls+'">'+esc(k.kind)+'</span></td>'
          +'<td class="c-name">'+hi(k.name,q)+'</td>'
          +'<td><div class="icols">'+k.cols.map(c=>'<span class="icol">'+hi(c,q)+'</span>').join('')+ref+'</div></td></tr>';
      }).join('');
      h+='</tbody></table></div></div>';
    }
    if(p.triggers.length&&!q){
      h+='<div class="tsec tsec-trg" id="tTrgSec"><div class="tsec-h">Triggers <span>'+p.triggers.length+'</span></div><div class="tcard tcard-scroll">';
      h+=p.triggers.map(t=>'<pre class="ttrig">'+paint(t.sql)+'</pre>').join('');
      h+='</div></div>';
    }
  }
  $('tblView').innerHTML=h;
  updateFindUi(cols.length+'/'+p.columns.length,!cols.length&&!shownKeys.length);
}

function updateRowGhost(rowEl,val){
  const g=rowEl&&rowEl.querySelector('.cf-ghost');
  if(!g)return;
  const hint=findSqlTypeHint(val);
  g.innerHTML=hint?'<span class="cf-ghost-pre">'+esc(val)+'</span><span class="cf-ghost-hint">'+esc(hint.suffix)+'</span>':'';
}

function renderCustomizePanel(focusId,focusField){
  const pill=$('cfTarget');
  if(cfTarget&&cfTarget.blocked){
    pill.textContent='Bảng kỳ';
    pill.className='cf-pill warn';
    pill.title='Không cho phép thêm/sửa đơn lẻ trên bảng tách theo kỳ';
  }else if(cfTarget&&cfTarget.isPartition){
    pill.textContent=cfTarget.targetTable;
    pill.className='cf-pill';
    pill.title='Áp dụng cho '+cfTarget.targetTable+'000000 và '+cfTarget.periodsCount+' bảng tách';
  }else{
    pill.textContent='';
    pill.className='cf-pill hide';
  }

  $('cfClear').classList.toggle('hide',!cfRows.length||cfBusy);
  $('cfFoot').classList.toggle('hide',!cfRows.length);
  $('cfSave').disabled=cfBusy;
  $('cfSave').textContent=cfBusy?'Đang lưu…':'Lưu';

  const list=$('cfList');
  if(cfTarget&&cfTarget.blocked){
    const tpl=cfTarget.templateTable;
    list.innerHTML='<div class="cf-empty warn">Bảng tách theo kỳ không cho phép thêm/sửa đơn lẻ.'
      +(tpl?'<br><button type="button" id="cfOpenTpl">Mở '+esc(tpl)+'</button>':'')+'</div>';
    return;
  }

  if(!cfRows.length){
    list.innerHTML='<div class="cf-empty">Bấm <b>+</b> để thêm cột, click cột hoặc click đúp PK/Index để sửa.</div>';
    return;
  }

  const validCount=cfRows.filter(r=>r.name.trim()||r.type.trim()).length;
  $('cfNote').textContent=validCount?validCount+' trường':'';

  let h='<div class="cf-cols"><span></span><span>Name</span><span>Type</span><span></span></div>';
  h+=cfRows.map(r=>{
    const isEdit=r.mode==='edit';
    return '<div class="cf-row" data-rid="'+r.id+'">'
      +'<span class="cf-tag '+(isEdit?'edit':'add')+'" title="'+(isEdit?'Sửa cột':'Thêm cột')+'">'+(isEdit?'~':'+')+'</span>'
      +'<input class="cf-in cf-name" placeholder="name" value="'+esc(r.name)+'"'+(isEdit?' disabled':'')+' autocomplete="off" spellcheck="false">'
      +'<div class="cf-type-wrap"><div class="cf-ghost" aria-hidden="true"></div><input class="cf-in cf-type" placeholder="type" value="'+esc(r.type)+'" autocomplete="off" spellcheck="false"></div>'
      +'<button type="button" class="cf-del" title="Bỏ dòng">×</button>'
      +'</div>';
  }).join('');
  list.innerHTML=h;

  list.querySelectorAll('.cf-row').forEach(el=>{
    const inp=el.querySelector('.cf-type');
    if(inp)updateRowGhost(el,inp.value);
  });

  if(focusId){
    const rowEl=list.querySelector('.cf-row[data-rid="'+focusId+'"]');
    if(rowEl){
      const target=rowEl.querySelector(focusField==='type'?'.cf-type':'.cf-name');
      if(target){
        target.focus();
        if(focusField==='type')target.select();
      }
      rowEl.scrollIntoView({block:'nearest'});
    }
  }
}

function stageAddField(){
  if(!objParsed||cfBusy)return;
  if(isTableBlocked())return warnBlockedTable();
  const id=++cfRowSeq;
  cfRows.push({id,mode:'add',name:'',type:''});
  renderCustomizePanel(id,'name');
}

function stageEditField(name,type){
  if(!objParsed||cfBusy)return;
  if(isTableBlocked())return warnBlockedTable();
  const key=String(name||'').toLowerCase();
  const existing=cfRows.find(r=>r.name.toLowerCase()===key);
  if(existing){
    const rowEl=$('cfList').querySelector('.cf-row[data-rid="'+existing.id+'"]');
    if(rowEl){
      rowEl.classList.add('flash');
      setTimeout(()=>rowEl.classList.remove('flash'),450);
      const inp=rowEl.querySelector('.cf-type');
      if(inp){inp.focus();inp.select()}
      rowEl.scrollIntoView({block:'nearest'});
    }
    return;
  }
  const id=++cfRowSeq;
  cfRows.push({id,mode:'edit',name,type,origType:type});
  renderTableView();
  renderCustomizePanel(id,'type');
}

function removeCustomizeRow(id){
  if(cfBusy)return;
  const idx=cfRows.findIndex(r=>r.id===id);
  if(idx<0)return;
  const wasEdit=cfRows[idx].mode==='edit';
  cfRows.splice(idx,1);
  if(wasEdit)renderTableView();
  renderCustomizePanel();
}

function clearCustomizeRows(){
  if(cfBusy)return;
  const hadEdit=cfRows.some(r=>r.mode==='edit');
  cfRows=[];
  if(hadEdit)renderTableView();
  renderCustomizePanel();
}

function collectValidCustomizations(){
  const existingCols=new Set((objParsed?objParsed.columns:[]).map(c=>c.name.toLowerCase()));
  const seen=new Set();
  const out=[];
  for(let i=0;i<cfRows.length;i++){
    const r=cfRows[i];
    const name=r.name.trim(),type=r.type.trim();
    if(!name&&!type)continue;
    if(!name)return {error:'Có dòng chưa nhập tên cột.',focusId:r.id,focusField:'name'};
    if(!type)return {error:'Cột "'+name+'" chưa nhập kiểu dữ liệu.',focusId:r.id,focusField:'type'};
    if(!/^[A-Za-z_][A-Za-z0-9_$]*$/.test(name))return {error:'Tên cột "'+name+'" không hợp lệ.',focusId:r.id,focusField:'name'};
    if(name.length>33)return {error:'Tên cột "'+name+'" vượt quá 33 ký tự.',focusId:r.id,focusField:'name'};
    if(type.length>33)return {error:'Kiểu dữ liệu "'+type+'" vượt quá 33 ký tự.',focusId:r.id,focusField:'type'};
    const key=name.toLowerCase();
    if(seen.has(key))return {error:'Trùng tên cột "'+name+'" trong danh sách.',focusId:r.id,focusField:'name'};
    seen.add(key);
    if(r.mode==='add'&&existingCols.has(key))return {error:'Cột "'+name+'" đã tồn tại trong bảng.',focusId:r.id,focusField:'name'};
    if(r.mode==='edit'&&type.toLowerCase()===String(r.origType||'').trim().toLowerCase())continue;
    out.push({mode:r.mode,name,type});
  }
  return {fields:out};
}

function executeCustomizeSave(fields,includeLogTables){
  if(!objSel||cfBusy)return;
  cfBusy=true;
  $('state').textContent='Đang cập nhật cột…';
  renderCustomizePanel();
  post('customizeFields',{seq:++cfSaveSeq,table:objSel[0],db:objSel[2],fields,includeLogTables:!!includeLogTables});
}

function askLogTablesConfirm(logTables,fields){
  $('cfDlgTitle').textContent='Phát hiện bảng log';
  $('cfDlgMsg').innerHTML='Phát hiện bảng log: <b>'+logTables.map(esc).join(', ')+'</b>.<br>Sẽ áp dụng thêm/sửa các trường này ở bảng log luôn chứ?';
  $('cfMask').classList.remove('hide');
  const close=()=>$('cfMask').classList.add('hide');
  $('cfDlgCancel').onclick=close;
  $('cfDlgMain').onclick=()=>{close();executeCustomizeSave(fields,false)};
  $('cfDlgAll').onclick=()=>{close();executeCustomizeSave(fields,true)};
  $('cfDlgAll').focus();
}

function saveCustomizeFields(){
  if(cfBusy||!objSel||!objParsed)return;
  if(isTableBlocked())return warnBlockedTable();
  const res=collectValidCustomizations();
  if(res.error){
    toast(res.error);
    if(res.focusId)renderCustomizePanel(res.focusId,res.focusField);
    return;
  }
  if(!res.fields.length)return toast('Không có thay đổi để lưu');
  const logs=cfTarget&&Array.isArray(cfTarget.logTables)?cfTarget.logTables:[];
  if(logs.length)askLogTablesConfirm(logs,res.fields);
  else executeCustomizeSave(res.fields,false);
}

function syncLogNow(logTable){
  if(!objSel||!logTable||cfSyncingLog||cfBusy)return;
  cfSyncingLog=logTable;
  $('state').textContent='Đang đồng bộ '+logTable+'…';
  renderTableView();
  post('syncLogTable',{seq:++cfSyncSeq,mainTable:objSel[0],logTable,db:objSel[2]});
}

function onSyncLogTableDone(msg){
  if(msg.seq!==cfSyncSeq)return;
  cfSyncingLog='';
  $('state').textContent='';
  if(msg.error){
    renderTableView();
    return toast('Lỗi đồng bộ '+msg.error);
  }
  if(msg.fieldTarget!==undefined)cfTarget=msg.fieldTarget;
  renderTableView();
  if(msg.rebuilt){
    toast('Đã dựng lại '+msg.logTable+' đúng thứ tự cột (giữ nguyên dữ liệu)');
  }else{
    toast(msg.synced?'Đã đồng bộ '+msg.synced+' cột sang '+msg.logTable:msg.logTable+' đã khớp cột');
  }
}

function renderFixIndexPanel(focusCols){
  const box=$('fxBox');
  if(!fxItem){
    box.classList.add('hide');
    return;
  }
  box.classList.remove('hide');
  const isPk=fxItem.kind==='PK';
  const badge=$('fxBadge');
  badge.textContent=fxItem.kind;
  badge.className='tbadge '+(isPk?'pk':'idx');
  $('fxTitle').textContent=isPk?'Fix Primary Key':'Fix Index';
  $('fxName').value=fxItem.newName;
  $('fxName').disabled=fxBusy;
  $('fxCols').value=fxItem.colsText;
  $('fxCols').disabled=fxBusy;
  $('fxOpts').classList.toggle('hide',isPk);
  $('fxUnique').checked=!!fxItem.isUnique;
  $('fxUnique').disabled=fxBusy;
  $('fxClustered').checked=!!fxItem.isClustered;
  $('fxClustered').disabled=fxBusy;
  const scopeNote=cfTarget&&cfTarget.isPartition
    ?' Áp dụng cho '+cfTarget.targetTable+'000000 và '+cfTarget.periodsCount+' bảng tách.'
    :'';
  $('fxHint').textContent=isPk
    ?'Sẽ drop PK cũ, nhả NOT NULL cột rời PK, điền mặc định + ép NOT NULL cột PK mới rồi tạo lại PK trong Transaction.'+scopeNote
    :'Sẽ drop index cũ và tạo lại index mới theo danh sách cột trong Transaction.'+scopeNote;
  $('fxNote').textContent=isPk?'PK':'IDX';
  $('fxSave').disabled=fxBusy;
  $('fxSave').textContent=fxBusy?'Đang lưu…':'Lưu';
  $('fxClose').disabled=fxBusy;
  if(focusCols){
    $('fxCols').focus();
    $('fxCols').select();
  }
}

function stageEditIndex(kind,name,colsText,isUnique,isClustered){
  if(!objParsed||fxBusy)return;
  if(isTableBlocked())return warnBlockedTable();
  fxItem={
    kind:String(kind||'IDX').toUpperCase(),
    oldName:String(name||''),
    newName:String(name||''),
    colsText:String(colsText||''),
    isUnique:!!isUnique,
    isClustered:!!isClustered
  };
  renderTableView();
  renderFixIndexPanel(true);
}

function closeFixIndex(){
  if(fxBusy)return;
  fxItem=null;
  renderTableView();
  renderFixIndexPanel(false);
}

function saveFixIndex(){
  if(fxBusy||!fxItem||!objSel||!objParsed)return;
  if(isTableBlocked())return warnBlockedTable();
  const newName=$('fxName').value.trim();
  const cols=$('fxCols').value.split(',').map(s=>s.trim()).filter(Boolean);
  if(!newName){$('fxName').focus();return toast('Chưa nhập tên '+(fxItem.kind==='PK'?'PK':'index'))}
  if(!cols.length){$('fxCols').focus();return toast('Cần nhập ít nhất 1 cột')}
  const existingCols=new Set(objParsed.columns.map(c=>c.name.toLowerCase()));
  const missingCol=cols.find(c=>!existingCols.has(c.toLowerCase()));
  if(missingCol){$('fxCols').focus();return toast('Cột "'+missingCol+'" không có trong bảng')}
  fxItem.newName=newName;
  fxItem.colsText=cols.join(', ');
  fxItem.isUnique=$('fxUnique').checked;
  fxItem.isClustered=$('fxClustered').checked;
  fxBusy=true;
  $('state').textContent='Đang cập nhật '+(fxItem.kind==='PK'?'PK':'index')+'…';
  renderFixIndexPanel(false);
  post('customizeIndex',{
    seq:++fxSaveSeq,
    table:objSel[0],
    db:objSel[2],
    kind:fxItem.kind,
    oldName:fxItem.oldName,
    newName,
    cols,
    isUnique:fxItem.isUnique,
    isClustered:fxItem.kind==='PK'?undefined:fxItem.isClustered
  });
}

function onCustomizeIndexDone(msg){
  if(msg.seq!==fxSaveSeq)return;
  fxBusy=false;
  $('state').textContent='';
  if(msg.error){
    renderFixIndexPanel(false);
    return toast('Lỗi cập nhật '+(fxItem&&fxItem.kind==='PK'?'PK':'index')+': '+msg.error);
  }
  fxItem=null;
  if(msg.text){
    objText=msg.text;
    objParsed=parseTableScript(objText);
  }
  if(msg.fieldTarget!==undefined)cfTarget=msg.fieldTarget;
  renderSqlContent(false);
  toast('Đã cập nhật '+(msg.kind==='PK'?'PK ':'index ')+(msg.name||'')+(msg.appliedTables>1?' ('+msg.appliedTables+' bảng)':'')+(msg.copiedScript?' · Đã copy script':''));
}

function onCustomizeFieldsDone(msg){
  if(msg.seq!==cfSaveSeq)return;
  cfBusy=false;
  $('state').textContent='';
  if(msg.error){
    renderCustomizePanel();
    return toast('Lỗi cập nhật cột: '+msg.error);
  }
  cfRows=[];
  if(msg.text){
    objText=msg.text;
    objParsed=parseTableScript(objText);
  }
  if(msg.fieldTarget!==undefined)cfTarget=msg.fieldTarget;
  renderSqlContent(false);
  const targets=(msg.appliedTargets||[]).join(', ');
  toast('Đã cập nhật '+msg.count+' cột'+(targets?' ('+targets+')':''));
}

function focusHit(scroll){
  $('code').querySelectorAll('mark.hit.cur').forEach(el=>el.classList.remove('cur'));
  if(findIdx<0||!findHits)return;
  const els=$('code').querySelectorAll('mark.hit[data-m="'+findIdx+'"]');
  els.forEach(el=>el.classList.add('cur'));
  if(scroll&&els[0])els[0].scrollIntoView({block:'center',behavior:'instant'});
}

function findStep(dir){
  if(isTableView()||!findHits)return;
  findIdx=(findIdx+dir+findHits)%findHits;
  focusHit(true);
  updateFindUi((findIdx+1)+'/'+findHits,false);
}

function renderCodeView(resetScroll){
  const q=$('oFind').value.trim();
  $('code').innerHTML=paintFind(objText,q);
  if(q&&findHits){
    focusHit(true);
    updateFindUi((findIdx+1)+'/'+findHits,false);
  }else{
    if(resetScroll)$('code').scrollTop=0;
    updateFindUi(q?'0/0':'',!!q);
  }
}

function renderSqlContent(resetScroll){
  const hasText=!!objText;
  $('oFindBox').classList.toggle('hide',!hasText);
  $('oView').classList.toggle('hide',!objParsed);
  [...$('oView').children].forEach(b=>b.classList.toggle('on',b.dataset.v===objView));
  const showTbl=isTableView();
  $('tblSplit').classList.toggle('hide',!showTbl);
  $('code').classList.toggle('hide',showTbl);
  if(!hasText)return;
  if(showTbl){
    renderTableView();
    renderCustomizePanel();
    renderFixIndexPanel(false);
  }else renderCodeView(resetScroll);
}

function onSqlScriptLoading(){
  objParsed=null;cfTarget=null;cfRows=[];cfBusy=false;cfSyncingLog='';fxItem=null;fxBusy=false;findIdx=0;findHits=0;
  $('oFindBox').classList.add('hide');$('oView').classList.add('hide');
  $('tblSplit').classList.add('hide');$('code').classList.remove('hide');
  $('code').textContent='Đang tải…';
}

function onSqlScriptLoaded(text,error,fieldTarget){
  objText=error?'':(text||'');
  cfTarget=error?null:(fieldTarget||null);
  objParsed=!error&&objSel&&objSel[1]==='U'?parseTableScript(objText):null;
  objView=objParsed?'tbl':'sql';
  findIdx=0;findHits=0;
  if(error){
    $('oFindBox').classList.add('hide');$('oView').classList.add('hide');
    $('tblSplit').classList.add('hide');$('code').classList.remove('hide');
    $('code').innerHTML=esc(error);$('code').scrollTop=0;
  }else{
    renderSqlContent(true);
  }
  $('oCopy').disabled=$('oEdit').disabled=!!error;
}

function clearObjFind(){
  $('oFind').value='';findIdx=0;findHits=0;
  renderSqlContent(false);
  $('oFind').focus();
}

function focusObjFind(){
  if($('oFindBox').classList.contains('hide'))return;
  $('oFind').focus();$('oFind').select();
}

$('oView').onclick=e=>{
  const b=e.target.closest('button');if(!b||b.dataset.v===objView)return;
  objView=b.dataset.v;findIdx=0;renderSqlContent(false);
};
$('oFind').oninput=()=>{
  findIdx=0;
  clearTimeout(findTimer);
  const delay=!isTableView()&&objText.length>20000?80:0;
  if(delay)findTimer=setTimeout(()=>renderSqlContent(false),delay);
  else renderSqlContent(false);
};
$('oPrev').onclick=()=>findStep(-1);
$('oNext').onclick=()=>findStep(1);
$('oFindClr').onclick=clearObjFind;
$('tblView').onclick=e=>{
  if(e.target.closest('#tAddCol'))return stageAddField();
  const syncBtn=e.target.closest('[data-sync-log]');
  if(syncBtn)return syncLogNow(syncBtn.dataset.syncLog);
  const openTbl=e.target.closest('[data-open-tbl]');
  if(openTbl)return openTemplateTable(openTbl.dataset.openTbl);
  const cp=e.target.closest('.c-copy');
  if(cp){post('copyText',{text:cp.dataset.col});return toast('Đã copy '+cp.dataset.col)}
  const jp=e.target.closest('[data-jump]');
  if(jp){
    if(jp.dataset.jump==='idx'){const el=$('tIdxSec');if(el)el.scrollIntoView({behavior:'smooth',block:'start'})}
    else if(jp.dataset.jump==='trg'){const el=$('tTrgSec');if(el)el.scrollIntoView({behavior:'smooth',block:'start'})}
    else if(jp.dataset.jump==='pk'){$('oFind').value='pk';renderTableView()}
    return;
  }
  const tr=e.target.closest('tr.col-row');
  if(tr)stageEditField(tr.dataset.colName,tr.dataset.colType);
};
$('tblView').ondblclick=e=>{
  if(e.target.closest('.c-copy')||e.target.closest('#tAddCol'))return;
  const idxTr=e.target.closest('tr.idx-row');
  if(idxTr){
    stageEditIndex(
      idxTr.dataset.idxKind,
      idxTr.dataset.idxName,
      idxTr.dataset.idxCols,
      idxTr.dataset.idxUnique==='1',
      idxTr.dataset.idxClustered==='1'
    );
  }
};
$('fxClose').onclick=closeFixIndex;
$('fxSave').onclick=saveFixIndex;
$('fxBox').onkeydown=e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveFixIndex()}
  else if(e.key==='Enter'&&e.target.id==='fxCols'){e.preventDefault();saveFixIndex()}
  else if(e.key==='Escape'){e.preventDefault();closeFixIndex()}
};
$('cfClear').onclick=clearCustomizeRows;
$('cfSave').onclick=saveCustomizeFields;
$('cfList').onclick=e=>{
  if(e.target.closest('#cfOpenTpl'))return openTemplateTable(cfTarget&&cfTarget.templateTable);
  const del=e.target.closest('.cf-del');
  if(!del)return;
  const rowEl=del.closest('.cf-row');
  if(rowEl)removeCustomizeRow(+rowEl.dataset.rid);
};
$('cfList').oninput=e=>{
  const rowEl=e.target.closest('.cf-row');
  if(!rowEl)return;
  const r=cfRows.find(x=>x.id===+rowEl.dataset.rid);
  if(!r)return;
  if(e.target.classList.contains('cf-name'))r.name=e.target.value;
  else if(e.target.classList.contains('cf-type')){
    r.type=e.target.value;
    updateRowGhost(rowEl,r.type);
  }
  const validCount=cfRows.filter(x=>x.name.trim()||x.type.trim()).length;
  $('cfNote').textContent=validCount?validCount+' trường':'';
};
$('cfList').onkeydown=e=>{
  if(e.target.classList.contains('cf-type')&&(e.key==='Tab'||(e.key==='ArrowRight'&&e.target.selectionStart===e.target.value.length&&e.target.selectionEnd===e.target.value.length))){
    const hint=findSqlTypeHint(e.target.value);
    if(hint){
      e.preventDefault();
      const rowEl=e.target.closest('.cf-row');
      const r=rowEl&&cfRows.find(x=>x.id===+rowEl.dataset.rid);
      e.target.value=hint.full;
      if(r)r.type=hint.full;
      const pos=hint.insideParens?hint.full.length-1:hint.full.length;
      e.target.setSelectionRange(pos,pos);
      updateRowGhost(rowEl,hint.full);
      const validCount=cfRows.filter(x=>x.name.trim()||x.type.trim()).length;
      $('cfNote').textContent=validCount?validCount+' trường':'';
      return;
    }
  }
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){
    e.preventDefault();
    saveCustomizeFields();
  }
};
`;

module.exports = { parseTableScript, findSqlTypeHint, css, head, body, script };
