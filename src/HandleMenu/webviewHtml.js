const queryTab = require("./queryTab");
const sqlView = require("./sqlView");

/** Giao diện Handle Menu (theo mockup/handle-menu.mockup.html). */
/**
 * @param {{css: string[], js: string[]}} assets đường dẫn webview của CodeMirror
 * @param {Record<string, any>} [settings] thiết lập đã lưu của người dùng
 */
function getHandleMenuHtml(assets, settings = {}) {
    return String.raw`<!DOCTYPE html>
<html lang="vi" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Handle Menu</title>
${assets.css.map(href => `<link rel="stylesheet" href="${href}">`).join("")}
<style>
:root{--shell:#111214;--panel:#16171A;--editor:#1C1D21;--input:#202227;--elev:#22252B;--hover:rgba(255,255,255,.045);--sel:rgba(59,130,246,.14);--border:rgba(255,255,255,.07);--border2:rgba(255,255,255,.13);--text:#D1D5DB;--bright:#F9FAFB;--muted:#8B92A0;--dim:#5C6370;--accent:#3B82F6;--soft:#60A5FA;--green:#10B981;--amber:#F59E0B;--red:#EF4444;--mono:"JetBrains Mono","Cascadia Code",Consolas,monospace}
[data-theme=light]{--shell:#ECEEF2;--panel:#F6F7F9;--editor:#fff;--input:#fff;--elev:#F1F3F5;--hover:rgba(0,0,0,.04);--sel:rgba(37,99,235,.1);--border:rgba(0,0,0,.08);--border2:rgba(0,0,0,.15);--text:#374151;--bright:#111827;--muted:#6B7280;--dim:#9CA3AF;--accent:#2563EB;--soft:#2563EB;--green:#059669;--amber:#D97706;--red:#DC2626}
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;padding:0!important;overflow:hidden;background:var(--shell);color:var(--text);font:13px "Inter","Segoe UI",sans-serif}
button,input,select{font:inherit;color:inherit}
::-webkit-scrollbar{width:7px}::-webkit-scrollbar-thumb{background:var(--border2);border-radius:9px}
.app{display:flex;flex-direction:column;height:100vh;padding:6px;gap:6px}
.box{background:var(--panel);border:1px solid var(--border);border-radius:9px}
.top{height:40px;flex-shrink:0;display:flex;align-items:center;gap:8px;padding:0 10px}
.pill{font:600 12px var(--mono);color:var(--soft);background:var(--sel);border:1px solid rgba(59,130,246,.3);border-radius:6px;padding:4px 10px}
.sp{flex:1}
.btn{height:28px;padding:0 11px;border-radius:6px;border:1px solid var(--border2);background:var(--elev);color:var(--bright);cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.btn:hover{border-color:var(--accent)}
.btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
.btn.ghost{background:transparent;border-color:transparent;color:var(--muted)}.btn.ghost:hover{background:var(--hover);color:var(--bright)}
.tools{display:inline-flex;align-items:center;gap:2px;padding:2px;background:var(--panel);border:1px solid var(--border);border-radius:8px;flex-shrink:0}
.tool{width:28px;height:26px;display:grid;place-items:center;border:0;border-radius:6px;background:transparent;color:var(--muted);cursor:pointer}
.tool svg{width:16px;height:16px}
.tool:hover{background:var(--hover);color:var(--bright)}
.tool.danger:hover{color:var(--red)}
.tool:disabled{opacity:.35;cursor:default;background:transparent}
.tools i{width:1px;height:16px;margin:0 3px;background:var(--border2)}
.btn.danger:hover{border-color:var(--red);color:var(--red)}
.btn:disabled{opacity:.4;cursor:default}
kbd{font:10px var(--mono);opacity:.65}
.work{flex:1;display:flex;gap:6px;min-height:0}
.left{width:400px;min-width:400px;display:flex;flex-direction:column;overflow:hidden}
.search{padding:8px;border-bottom:1px solid var(--border)}
input.in,select.in{width:100%;height:30px;padding:0 9px;border-radius:6px;border:1px solid var(--border2);background:var(--input);color:var(--bright);outline:none}
.in:focus{border-color:var(--accent)}
.tree{flex:1;overflow:auto;padding:4px}
.node{display:flex;align-items:center;gap:6px;height:27px;border-radius:6px;cursor:pointer;padding:0 6px 0 4px;user-select:none;border:1px solid transparent}
.node:hover{background:var(--hover)}.node.on{background:var(--sel);border-color:rgba(59,130,246,.3);color:var(--bright)}
.guides{display:flex;align-self:stretch;margin:-1px -6px -1px 0}
.guides i{position:relative;width:15px}.guides i::after{content:"";position:absolute;left:7px;top:0;bottom:0;border-left:1px solid var(--border2)}
.chev{width:14px;text-align:center;color:var(--dim);flex-shrink:0}
.lbl{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.node.custom .lbl{color:var(--soft)}.node.off .lbl{opacity:.4;text-decoration:line-through}
.node.group .lbl{font-weight:600}
.line{flex:1;border-top:1px dashed var(--border2)}
.id{font:10.5px var(--mono);color:var(--dim)}
.acts{display:none;gap:2px}.node:hover .acts{display:flex}.node:hover .id{display:none}
.act{width:21px;height:21px;border-radius:4px;border:0;background:var(--elev);color:var(--muted);cursor:pointer}.act:hover{background:var(--accent);color:#fff}.act.c{font:600 11px var(--mono)}
mark{background:rgba(245,158,11,.3);color:inherit;border-radius:2px}
.right{flex:1;display:flex;flex-direction:column;min-width:0;background:var(--editor);overflow:hidden}
.head{display:flex;align-items:center;gap:8px;padding:10px 16px;border-bottom:1px solid var(--border);min-height:49px}
.crumb{color:var(--dim);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.crumb b{color:var(--bright);font-weight:600}
.badge{font:600 10px var(--mono);padding:2px 7px;border-radius:4px;background:rgba(16,185,129,.14);color:var(--green)}
.badge.edit{background:rgba(245,158,11,.14);color:var(--amber)}
.form{flex:1;overflow:auto;padding:18px 16px}
.wrap{max-width:620px;display:flex;flex-direction:column;gap:13px}
label.f{display:flex;flex-direction:column;gap:5px;font-size:11.5px;color:var(--muted);min-width:0}
.row{display:grid;gap:10px}.r2{grid-template-columns:1fr 1fr}.r21{grid-template-columns:2fr 1fr}.r3{grid-template-columns:1fr 1fr 1fr}
.mono{font-family:var(--mono)!important;font-size:12px!important}
.icons{display:flex;flex-wrap:wrap;gap:4px;max-height:150px;overflow:auto}.ic img{width:18px;height:18px;vertical-align:middle}
.ic{width:32px;height:32px;border-radius:6px;border:1px solid var(--border2);background:var(--input);cursor:pointer;font-size:15px}.ic.on{border-color:var(--accent);background:var(--sel)}
.more{align-self:flex-start;background:none;border:0;color:var(--muted);cursor:pointer;font-size:12px}.more:hover{color:var(--bright)}
#adv{display:flex;flex-direction:column;gap:13px;padding-top:13px;border-top:1px solid var(--border)}
#advRow:not(:has(label:not(.hide))){display:none}
.withbtn{position:relative;display:block}.withbtn input.in{padding-right:58px}
#bTr{position:absolute;right:3px;top:3px;height:24px;padding:0 8px;border:0;border-radius:4px;background:var(--elev);color:var(--muted);font:11px var(--mono);cursor:pointer}
#bTr:hover{background:var(--accent);color:#fff}#bTr:disabled{opacity:.5;cursor:default}
input.in.ro{color:var(--muted);background:transparent;border-style:dashed;cursor:default}input.in.ro:focus{border-color:var(--border2)}
.mask{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:9}
.dlg{width:400px;max-width:92vw;background:var(--elev);border:1px solid var(--border2);border-radius:10px;padding:16px;box-shadow:0 18px 50px rgba(0,0,0,.6)}
.dlg h3{font-size:14px;color:var(--bright);margin-bottom:8px}.dlg p{font-size:12.5px;line-height:1.55;color:var(--text)}
.dlg .acts2{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}
.btn.red{background:var(--red);border-color:var(--red);color:#fff}
.body{flex:1;display:flex;min-height:0}
.body .form{flex:0 1 660px;min-width:380px}
.files{flex:1;min-width:260px;display:flex;flex-direction:column;border-right:1px solid var(--border)}
.tabbar{display:flex;flex-wrap:wrap;align-items:center;padding:10px 10px 6px;gap:6px}
.tabbar .tabs{flex-wrap:nowrap;margin:0}
.tabs button{white-space:nowrap}
.tabs{display:flex;flex-wrap:wrap;gap:2px;margin:10px 10px 6px;padding:2px;background:var(--panel);border:1px solid var(--border);border-radius:7px;align-self:flex-start}
.tabs button{border:0;background:transparent;color:var(--muted);height:24px;padding:0 10px;border-radius:5px;cursor:pointer;font-size:12px}
.tabs button.on{background:var(--elev);color:var(--bright);box-shadow:inset 0 0 0 1px var(--border2)}
.tabs button i{font-style:normal;color:var(--dim);font-size:10.5px;margin-left:5px}
.flist{flex:1;overflow:auto;padding:0 6px 8px}
.fitem{display:flex;align-items:center;gap:8px;height:27px;padding:0 8px;border-radius:6px;cursor:pointer;white-space:nowrap}
.fitem{user-select:none}
.fitem:hover{background:var(--hover)}
.fitem.sel{background:var(--sel)}
.fdir{display:flex;align-items:center;gap:6px;height:25px;padding:0 8px;border-radius:6px;cursor:pointer;white-space:nowrap;color:var(--muted);font-size:12px;user-select:none}
.fdir:hover{background:var(--hover);color:var(--bright)}
.fdir i{font-style:normal;width:10px;font-size:10px;color:var(--dim)}
.fdir span{overflow:hidden;text-overflow:ellipsis}
.flist .guides{margin-right:-8px}
.tabacts{display:inline-flex;align-items:center;gap:2px;margin-left:auto;padding:2px;background:var(--panel);border:1px solid var(--border);border-radius:7px}
.opensel{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 7px;border:0;border-radius:5px;background:transparent;color:var(--muted);cursor:pointer;font-size:11.5px;transition:background .15s,color .15s,box-shadow .15s}
.opensel:hover{background:var(--hover);color:var(--bright)}
.opensel:disabled{opacity:.35;cursor:default;background:transparent;color:var(--muted)}
.opensel.glow{color:var(--amber);background:rgba(245,158,11,.16);box-shadow:inset 0 0 0 1px rgba(245,158,11,.45),0 0 8px rgba(245,158,11,.3)}
.opensel.glow:hover{color:#fbbf24;background:rgba(245,158,11,.25)}
.opensel span:empty{display:none}
.tabbar .tabs button{padding:0 7px}.tabbar .tabs button i{margin-left:4px}
.opensel svg{width:14px;height:14px}
.fitem b{font:600 9.5px var(--mono);width:30px;flex-shrink:0;text-align:center;padding:2px 0;border-radius:3px;background:var(--elev);color:var(--muted)}
.fitem b.xml{color:var(--amber)}.fitem b.f{color:var(--soft)}
.fitem span{font:12px var(--mono);color:var(--bright);overflow:hidden;text-overflow:ellipsis}
.fitem em{margin-left:auto;font-style:normal;font-size:10.5px;color:var(--dim);overflow:hidden;text-overflow:ellipsis}
@media(max-width:1000px){.body{flex-direction:column;overflow:auto}.body .form{flex:none;min-width:0;overflow:visible}.files{flex:none;min-height:220px;border-right:0;border-bottom:1px solid var(--border)}}
.foot{display:flex;align-items:center;gap:8px;padding:10px 16px;border-top:1px solid var(--border)}
.note{font-size:11px;color:var(--dim)}
.hide{display:none!important}
.toast{position:fixed;right:18px;bottom:64px;background:var(--elev);border:1px solid var(--border2);border-radius:8px;padding:8px 10px 8px 14px;display:none;align-items:center;gap:10px;box-shadow:0 12px 30px rgba(0,0,0,.4)}
.toast.show{display:flex}
.node.mark .id::before{content:'✓';margin-right:8px;font-weight:700;color:var(--accent)}
.picked{display:flex;align-items:center;justify-content:space-between;padding:6px 12px;font-size:12px;color:var(--muted);border-bottom:1px solid var(--border)}
.picked button{border:0;background:transparent;color:var(--muted);cursor:pointer}
.tool{position:relative}.tool sup{position:absolute;top:-3px;right:-2px;font-size:9.5px;color:var(--accent)}
.dlg.mail{width:640px;max-width:94vw}
.dlg.mail .mhead{display:flex;align-items:center;gap:8px;margin-bottom:10px}
.dlg.mail .mhead h3{margin:0}
.dlg.mail .mfrom{font-size:11.5px;color:var(--muted);padding:2px 8px;border-radius:10px;background:var(--panel);border:1px solid var(--border)}
.dlg.mail .mfrom.warn{color:#f5b971;border-color:rgba(245,185,113,.35)}
.dlg.mail .mgrid{display:flex;flex-direction:column;gap:7px}
.dlg.mail .mrow{display:flex;align-items:center;gap:8px;min-width:0}
.dlg.mail .mrow>span{width:62px;flex:0 0 62px;font-size:12px;color:var(--muted)}
.dlg.mail .mrow input,.dlg.mail .mrow select{flex:1;width:0;min-width:0;height:28px;background:var(--panel);color:var(--bright);border:1px solid var(--border2);border-radius:5px;padding:0 9px;font:12.5px var(--font);outline:0}
.dlg.mail .mrow input:focus,.dlg.mail .mrow select:focus,.dlg.mail textarea:focus{border-color:var(--accent)}
.dlg.mail .msep{border-top:1px solid var(--border);margin:4px 0 2px;padding-top:8px;font-size:11.5px;font-weight:600;color:var(--muted);display:flex;align-items:center;justify-content:space-between}
.dlg.mail .rbox{border:1px solid var(--border);border-radius:6px;background:var(--panel);max-height:114px;overflow:auto;padding:3px}
.dlg.mail .rrow{display:flex;align-items:center;gap:7px;height:27px;padding:0 6px;border-radius:5px;font-size:12px}
.dlg.mail .rrow:hover{background:var(--hover)}
.dlg.mail .rrow input[type=checkbox]{margin:0;cursor:pointer;flex:0 0 auto;width:auto;height:auto}
.dlg.mail .rrow .rname{font-weight:500;color:var(--bright);white-space:nowrap}
.dlg.mail .rrow .rsum{flex:1;color:var(--dim);font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dlg.mail .rrow .ract{border:0;background:transparent;color:var(--muted);cursor:pointer;width:22px;height:22px;border-radius:4px;display:grid;place-items:center}
.dlg.mail .rrow .ract:hover{background:var(--elev);color:var(--bright)}
.dlg.mail .rrow .ract.del:hover{color:var(--red)}
.dlg.mail .redit{border:1px solid rgba(59,130,246,.35);border-radius:6px;background:var(--panel);padding:8px;display:flex;flex-direction:column;gap:6px}
.dlg.mail .redit .acts3{display:flex;align-items:center;gap:8px;justify-content:flex-end}
.dlg.mail .m2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.dlg.mail .m3{display:grid;grid-template-columns:1fr 122px 108px;gap:8px;align-items:center}
.dlg.mail .mchk{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);cursor:pointer;user-select:none}
.dlg.mail .mchk input{width:auto;height:auto;margin:0}
.dlg.mail textarea{width:100%;height:190px;resize:vertical;background:var(--panel);color:var(--bright);border:1px solid var(--border2);border-radius:6px;padding:10px;font:12.5px/1.6 var(--mono);outline:0;margin-top:2px}
.dlg.mail .mstat{min-height:18px;margin-top:6px;font-size:12px;color:var(--muted)}
.dlg.mail .mstat.err{color:#f48771}
.dlg.mail .mstat.ok{color:#89d185}
.dlg.mail .acts2{align-items:center;margin-top:10px}
.tabs.modes{margin:0 0 0 4px;align-self:center}.modes button{min-width:56px}
.switch{display:inline-flex;align-items:center;gap:7px;margin-left:10px;color:var(--muted);font-size:12px;cursor:pointer;user-select:none}
.switch input{position:absolute;opacity:0;width:0;height:0}
.switch i{position:relative;width:28px;height:16px;border-radius:9px;background:var(--border2);transition:background .15s}
.switch i::after{content:"";position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;background:#fff;transition:left .15s}
.switch input:checked+i{background:var(--accent)}.switch input:checked+i::after{left:14px}
.switch input:focus-visible+i{outline:2px solid var(--accent);outline-offset:2px}
.work:not(.sql) .sqlpane,.work:not(.sql) .sqlview{display:none}
.work.sql .left>:not(.sqlpane),.work.sql .right>:not(.sqlview){display:none!important}
.sqlpane,.sqlview{flex:1;min-height:0;display:flex;flex-direction:column}
.chips{display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid var(--border)}
#kinds{flex:1;margin:0}#kinds button{flex:1;justify-content:center;padding-left:0;padding-right:0}
.objs{flex:1;overflow:auto;padding:4px 6px}
.obj{display:flex;align-items:center;gap:8px;height:26px;padding:0 8px;border-radius:6px;cursor:pointer;white-space:nowrap}
.obj:hover{background:var(--hover)}.obj.on{background:var(--sel)}
.obj b{font:600 9.5px var(--mono);width:22px;flex-shrink:0;color:var(--dim)}
.obj span{font:12px var(--mono);color:var(--bright);overflow:hidden;text-overflow:ellipsis}
.obj em{margin-left:auto;font-style:normal;font-size:10.5px;color:var(--dim)}
.obj-run{margin-left:auto;width:22px;height:22px;display:grid;place-items:center;border:0;border-radius:4px;background:transparent;color:var(--green);cursor:pointer;flex-shrink:0;opacity:0;transition:opacity .12s,background .12s}
.obj:hover .obj-run,.obj.on .obj-run{opacity:.75}
.obj-run:hover{opacity:1!important;background:var(--elev)}
.obj-run svg{width:13px;height:13px}
.obj em+.obj-run{margin-left:4px}
#code{flex:1;margin:0;overflow:auto;padding:12px 16px;font:12.5px/1.55 var(--mono);color:var(--text);tab-size:4;user-select:text}
#code .k{color:var(--accent)}#code .s{color:var(--amber)}#code .c{color:var(--dim);font-style:italic}
.ftable{margin-left:auto;flex-shrink:0;max-width:55%;overflow:hidden;text-overflow:ellipsis;height:20px;padding:0 7px;border-radius:4px;border:1px solid var(--border2);background:transparent;color:var(--muted);font:11px var(--mono);cursor:pointer}
.ftable:hover{border-color:var(--accent);color:var(--soft);background:var(--sel)}
${queryTab.css}${sqlView.css}@media(max-width:820px){.left{width:280px;min-width:280px}}
</style></head><body>
<div class="app">
  <div class="top box">
    <span class="pill" id="proj"></span><div class="tabs modes" id="modes"><button type="button" class="on" data-m="menu">Menu</button><button type="button" data-m="sql">SQL</button><button type="button" data-m="query">Query</button></div><label class="switch hide" id="partBox" title="Hiện cả bảng tách theo kỳ ($202601…)"><input type="checkbox" id="parts"><i></i>Bảng tách</label><span class="sp"></span>
    <span class="note" id="state">Đang tải…</span><button class="btn ghost" onclick="refresh()">⟳ Refresh</button>
    <button class="btn ghost" onclick="document.documentElement.dataset.theme=document.documentElement.dataset.theme=='dark'?'light':'dark';post('setting',{key:'theme',value:document.documentElement.dataset.theme})">☼</button>
  </div>
  <div class="work">
    <div class="left box">
      <div class="sqlpane">
        <div class="search"><input class="in" id="sq" placeholder="Tìm proc, bảng, view…  ( / )" autocomplete="off" spellcheck="false"></div>
        <div class="chips"><div class="tabs" id="kinds"></div></div>
        <div class="objs" id="objs"></div>
      </div>
      <div class="search"><input class="in" id="q" placeholder="Tìm tên, mã menu, controller, link… (nhiều: a | b)  ( / )" oninput="tree()" autocomplete="off"></div>
      <div class="picked hide" id="picked"></div>
      <div class="tree" id="tree"></div>
    </div>
    <div class="right box">
      ${queryTab.right}
      <div class="sqlview" id="sqlView">
        <div class="head"><span class="crumb" id="oTitle"></span><span class="sp"></span>
          ${sqlView.head}
          <button type="button" class="btn ghost" id="oCopy" disabled>Copy</button><button type="button" class="btn" id="oEdit" disabled title="Đưa lên đầu tab Query để sửa">Edit</button></div>
        ${sqlView.body}
      </div>
      <div id="formBox" class="hide" style="display:flex;flex-direction:column;flex:1;min-height:0">
      <div class="head"><span id="badge" class="badge hide"></span><span class="crumb" id="crumb"></span><span class="sp"></span>
        <div class="tools"><button type="button" class="tool" id="bPaths" onclick="copyPaths()" title="Copy đường dẫn mọi file (.aspx, Dir … Khác)" aria-label="Copy đường dẫn"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6.500 4h7M6.500 8h7M6.500 12h7"/><path d="M2.500 4h.010M2.500 8h.010M2.500 12h.010"/></svg></button><button type="button" class="tool" id="bAll" onclick="openAll()" title="Mở tất cả file (Dir, Grid, Filter, Report, Upload, .aspx)" aria-label="Mở tất cả file"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 4.5V3a1 1 0 0 1 1-1H10l3.5 3.5V11a1 1 0 0 1-1 1h-2"/><path d="M2.5 6a1 1 0 0 1 1-1H7l3.5 3.5V13a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1z"/></svg></button><button type="button" class="tool" id="bMail" onclick="sourceMail()" title="Mail xin source (Ctrl+click trên cây để chọn nhiều menu)" aria-label="Mail xin source"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3.5" width="12" height="9" rx="1"/><path d="m2.5 4.5 5.5 4 5.5-4"/></svg><sup id="mailN"></sup></button><i></i><button type="button" class="tool danger" id="bDel" onclick="del()" title="Xóa menu" aria-label="Xóa menu"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4M6.6 6.5v4.5M9.4 6.5v4.5"/></svg></button></div></div>
      <div class="body">
        <div class="files" id="files"><div class="tabbar"><div class="tabs" id="tabs"></div><div class="tabacts"><button type="button" class="opensel hide" id="bSrc" onclick="searchSource()" title="Tìm source XML" aria-label="Tìm source XML"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="7" r="4.5"/><path d="M10.4 10.4 14 14"/><path d="M6 5.5 4.6 7 6 8.5M8 5.5 9.4 7 8 8.5"/></svg><span id="srcN"></span></button><button type="button" class="opensel" id="bOpenSel" disabled onclick="openPicked()" title="Mở các file đang chọn"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2.5h4.500V7"/><path d="M13.500 2.500 7.500 8.500"/><path d="M11.500 9.500v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3"/></svg><span id="selN"></span></button></div></div><div class="flist" id="flist"></div></div>
        <div class="form" onkeydown="if(event.key=='Enter')save()"><div class="wrap" oninput="dirty()">
        <div class="row r2">
          <label class="f">Tên menu<input class="in" id="bar" onblur="translate()"></label>
          <label class="f" data-k="V D R G">Tiếng Anh · tự dịch<span class="withbtn"><input class="in" id="bar2" oninput="this.dataset.manual=1"><button type="button" id="bTr" title="Dịch Tên menu sang tiếng Anh" onclick="translateNow()">Vi→En</button></span></label>
        </div>
        <div class="row r2" data-k="V D R">
          <label class="f">Link<input class="in mono" id="link" oninput="syncController()"></label>
          <label class="f">Controller<input class="in mono" id="sysid" onblur="autoLink()"></label>
        </div>
        <div class="row r3" id="topRow"></div>
        <button type="button" class="more" id="bMore" onclick="adv=!adv;show()"></button>
        <div id="adv">
          <div class="row r3" data-k="V D R" id="advRow">
            <label class="f" id="fCode">Mã chứng từ<input class="in mono" id="syscode"></label>
            <label class="f" id="fType">Type<input class="in mono" id="type" maxlength="1" placeholder="V · D · trống"></label>
            <label class="f" id="parBox">Parameter<input class="in mono" id="parameter"></label>
          </div>
          <label class="f" data-k="V D R G">Icon<div class="icons" id="icons"></div></label>
          <div class="row r3">
            <label class="f" id="fId">Mã menu<input class="in mono" id="id"></label>
            <label class="f">menu_id<input class="in mono ro" id="menu_id" readonly tabindex="-1" placeholder="Cấp khi lưu"></label>
          </div>
        </div>
      </div></div>
      </div>
      <div class="foot">
        <span class="sp"></span><span class="note" id="note"></span>
        <button class="btn ghost" id="bCancel" onclick="select(isNew?back:cur)">Hủy <kbd>Esc</kbd></button>
        <button class="btn primary" id="bSave" onclick="save()">Lưu <kbd>Ctrl+S</kbd></button>
      </div>
      </div>
    </div>
  </div>
</div>
<div class="mask hide" id="mailMask"><div class="dlg mail">
  <div class="mhead"><h3>Mail xin source</h3><span class="mfrom" id="mailFromBadge"></span><span class="sp"></span><button type="button" class="btn ghost" id="mailCfgBtn" title="Cấu hình tài khoản SMTP/IMAP">⚙ Cấu hình</button></div>
  <div id="mailComposePane">
    <div class="mgrid">
      <div class="mrow"><span>To</span><input id="mailTo" placeholder="khoand@fast.com.vn" autocomplete="off"></div>
      <div class="m2">
        <div class="mrow"><span>Cc</span><input id="mailCc" placeholder="Tùy chọn, cách nhau dấu phẩy" autocomplete="off"></div>
        <div class="mrow"><span>Bcc</span><input id="mailBcc" placeholder="Tùy chọn, cách nhau dấu phẩy" autocomplete="off"></div>
      </div>
      <div class="mrow"><span>Subject</span><input id="mailSubj" autocomplete="off"></div>
    </div>
    <textarea id="mailText" spellcheck="false"></textarea>
    <div class="mstat" id="mailStat"></div>
    <div class="acts2"><button type="button" class="btn ghost" id="mailCopy">Copy</button><span class="sp"></span><button type="button" class="btn" id="mailNo">Đóng</button><button type="button" class="btn primary" id="mailSend">Gửi mail <kbd>Ctrl+↵</kbd></button></div>
  </div>
  <div id="mailCfgPane" class="hide">
    <div class="mgrid">
      <div class="m2">
        <div class="mrow"><span>Email</span><input id="mcUser" placeholder="datnh@fast.com.vn" autocomplete="off"></div>
        <div class="mrow"><span>Tên</span><input id="mcFromName" placeholder="Tên hiển thị (tùy chọn)" autocomplete="off"></div>
      </div>
      <div class="mrow"><span>Mật khẩu</span><input id="mcPass" type="password" placeholder="Nhập mật khẩu mail (lưu mã hóa VS Code)" autocomplete="new-password"></div>
      <div class="mrow"><span>To mặc định</span><input id="mcDefTo" placeholder="khoand@fast.com.vn" autocomplete="off"></div>
      <div class="m2">
        <div class="mrow"><span>Cc mặc định</span><input id="mcDefCc" placeholder="Tùy chọn" autocomplete="off"></div>
        <div class="mrow"><span>Bcc mặc định</span><input id="mcDefBcc" placeholder="thanhnm@fast.com.vn, ..." autocomplete="off"></div>
      </div>
      <div class="m3">
        <div class="mrow"><span>SMTP</span><input id="mcHost" placeholder="mail.fast.com.vn" autocomplete="off"></div>
        <div class="mrow"><span style="width:32px;flex:0 0 32px">Port</span><input id="mcPort" type="number" placeholder="465"></div>
        <label class="mchk"><input type="checkbox" id="mcSecure">SSL</label>
      </div>
      <div class="m3">
        <div class="mrow"><span>IMAP</span><input id="mcImapHost" placeholder="mail.fast.com.vn" autocomplete="off"></div>
        <div class="mrow"><span style="width:32px;flex:0 0 32px">Port</span><input id="mcImapPort" type="number" placeholder="993"></div>
        <label class="mchk"><input type="checkbox" id="mcSaveSent">Lưu vào Sent</label>
      </div>
      <div class="msep"><span>Thông báo nhận mail &amp; Bộ lọc</span><button type="button" class="btn ghost" id="mcAddRule" style="height:22px;padding:0 7px;font-size:11.5px">+ Thêm bộ lọc</button></div>
      <div class="m3">
        <label class="mchk"><input type="checkbox" id="mcWatchOn">Bật thông báo mail mới</label>
        <div class="mrow"><span style="width:46px;flex:0 0 46px">Chu kỳ</span><input id="mcWatchSec" type="number" min="15" max="3600" placeholder="45" title="Giây"></div>
        <span style="font-size:11.5px;color:var(--muted)">giây</span>
      </div>
      <div class="rbox" id="mcRuleList"></div>
      <div class="redit hide" id="mcRuleEdit">
        <div class="m2">
          <div class="mrow"><span style="width:44px;flex:0 0 44px">Tên</span><input id="mrName" placeholder="vd: Xin source" autocomplete="off"></div>
          <div class="mrow"><span style="width:44px;flex:0 0 44px">Từ</span><input id="mrFrom" placeholder="khoand@fast.com.vn (tùy chọn)" autocomplete="off"></div>
        </div>
        <div class="mrow"><span style="width:44px;flex:0 0 44px">Tiêu đề</span><input id="mrKw" placeholder="Từ khóa cách nhau dấu phẩy (để trống = tất cả)" autocomplete="off"></div>
        <div class="acts3">
          <label class="mchk" style="margin-right:auto"><input type="checkbox" id="mrAtt">Chỉ mail có file đính kèm</label>
          <button type="button" class="btn ghost" id="mrCancel" style="height:24px;padding:0 8px;font-size:11.5px">Hủy</button>
          <button type="button" class="btn primary" id="mrOk" style="height:24px;padding:0 10px;font-size:11.5px">Xong</button>
        </div>
      </div>
      <div class="mrow"><span>Thư mục</span><input id="mcDownDir" placeholder="Downloads" autocomplete="off"><button type="button" class="btn ghost" id="mcPickDir" title="Chọn thư mục tải về" style="height:28px;padding:0 8px">…</button></div>
    </div>
    <div class="mstat" id="mcStat"></div>
    <div class="acts2"><button type="button" class="btn ghost" id="mcTest">Test kết nối</button><span class="sp"></span><button type="button" class="btn" id="mcBack">Quay lại</button><button type="button" class="btn primary" id="mcSave">Lưu cấu hình</button></div>
  </div>
</div></div>
<div class="mask hide" id="mask"><div class="dlg"><h3 id="dTitle"></h3><p id="dMsg"></p><div class="acts2"><button class="btn" id="dNo">Hủy</button><button class="btn red" id="dYes"></button></div></div></div>
<div class="toast" id="toast"><span id="tmsg"></span><button class="btn" id="tact"></button></div>
${assets.js.map(src => `<script src="${src}"></script>`).join("")}
<script>
const api=acquireVsCodeApi();
const settings=${JSON.stringify(settings).replace(/</g,"\\u003c")};
const post=(type,data)=>api.postMessage(Object.assign({type},data));
let items=[],byParent=new Map(),cur=null,back=null,isNew=false,isDirty=false,adv=false,busy=false,kind='R',open=new Set();
let fileList=[],fileSeq=0,fileKey='',fileTab='Dir',fileBusy=false,fileTimer;
const TABS=['Dir','Filter','Grid','Report','Upload','Khác'];
let shownStatus='1'; // giữ nguyên trạng thái ẩn/hiện của menu đang sửa
let srcBar='',curP='',sourceId='',autoId='',ic={icon:'',icon_url:'',icon_nav:''},images=null,icons=[],seq=0,timer;
const $=i=>document.getElementById(i);
const FIELDS=['id','menu_id','bar','bar2','link','sysid','syscode','parameter'];
const CUS=/\s*\(C\)\s*$/i;
const withC=(s,on)=>!s?s:s.replace(CUS,'')+(on?' (C)':'');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const kids=id=>byParent.get(id)||[];
const byId=id=>items.find(x=>x.id===id);
const isCustom=x=>CUS.test(x.bar)||x.menu_id.startsWith('88.');
const iconKey=x=>x.icon||x.icon_url||x.icon_nav;
const imageKey=x=>(x.icon_url?x.icon_url.split('/').pop():x.icon.replace(/^b64/,'')+'.png').toLowerCase();

function setItems(list){
  items=list;
  const ids=new Set(list.map(x=>x.id));
  byParent=new Map();
  list.forEach(x=>{if(!ids.has(x.p))x.p='';if(!byParent.has(x.p))byParent.set(x.p,[]);byParent.get(x.p).push(x)});
  list.forEach(x=>{x.kind=x.bar==='-'?'S':(kids(x.id).length||(!x.sysid&&(x.link===''||x.link==='.')))?'G':x.type==='V'||x.type==='D'?x.type:'R'});
  const map=new Map();
  list.forEach(x=>{const k=iconKey(x);if(k&&(!map.has(k)||(!map.get(k).icon_url&&x.icon_url)))map.set(k,{icon:x.icon,icon_url:x.icon_url,icon_nav:x.icon_nav})});
  icons=[...map.values()].sort((a,b)=>iconKey(a).localeCompare(iconKey(b)));
}
function tree(){
  // nhiều từ khóa cách nhau bằng |, khớp một từ là hiện
  const terms=$('q').value.toLowerCase().split('|').map(t=>t.trim()).filter(Boolean),q=terms.length>0;
  const hit=x=>[x.bar,x.id,x.menu_id,x.sysid,x.link,x.syscode].some(v=>{const s=v.toLowerCase();return terms.some(t=>s.includes(t))});
  const seen=new Set();
  const vis=x=>!q||hit(x)||kids(x.id).some(vis);
  let h='';
  const walk=(p,d)=>kids(p).filter(vis).forEach(x=>{
    if(seen.has(x.id))return;seen.add(x.id);
    const g=x.kind==='G',o=q||open.has(x.id);
    let name=esc(x.bar);const t=terms.find(t=>x.bar.toLowerCase().includes(t)),i=t?x.bar.toLowerCase().indexOf(t):-1;
    if(i>=0)name=esc(x.bar.slice(0,i))+'<mark>'+esc(x.bar.substr(i,t.length))+'</mark>'+esc(x.bar.slice(i+t.length));
    h+='<div class="node'+(cur&&x.id===cur.id&&!isNew?' on':'')+(g?' group':'')+(isCustom(x)?' custom':'')+(x.status==='0'?' off':'')+(marked.has(x.id)?' mark':'')+'" data-id="'+esc(x.id)+'">'
      +(d?'<span class="guides">'+'<i></i>'.repeat(d)+'</span>':'')
      +'<span class="chev">'+(g?(o?'▾':'▸'):'')+'</span>'+(x.kind==='S'?'<span class="line"></span>':'<span class="lbl">'+name+'</span>')
      +'<span class="id">'+esc(x.id)+'</span><span class="acts">'+(g?'<button class="act" data-a="child" title="Thêm menu con">↳</button>':'')
      +(x.kind==='S'?'':'<button class="act c" data-a="c" title="Thêm / bỏ (C)">C</button>')
      +'<button class="act" data-a="dup" title="Nhân bản (Insert)">⧉</button>'
      +(x.kind==='S'?'':'<button class="act" data-a="re" title="Cấp lại menu_id">⟳</button>')+'</span></div>';
    if(g&&o)walk(x.id,d+1);
  });
  walk('',0);
  $('tree').innerHTML=h||'<div class="note" style="padding:10px">'+(items.length?'Không có menu khớp':'')+'</div>';
}
// có thay đổi chưa lưu thì hỏi trước khi rời form
function guard(fn){if(!isDirty)return fn();ask('Bỏ thay đổi?','Menu đang sửa chưa được lưu.','Bỏ',()=>{isDirty=false;fn()})}
let lastId='',lastAt=0;
const marked=new Set(); // menu đánh dấu bằng Ctrl+click để xin source một lần
function showPicked(){
  const n=marked.size;
  $('picked').classList.toggle('hide',!n);
  $('picked').innerHTML=n?'<span>Đã chọn '+n+' menu</span><button type="button" onclick="clearPicked()">Bỏ chọn</button>':'';
  $('mailN').textContent=n||'';
  $('bMail').disabled=!n&&(isNew||!hasPage(cur));
}
function clearPicked(){marked.clear();tree();showPicked()}
let mailCfg=null,mailBusy=false,mailView='compose',mailRules=[],mailRuleIdx=-1;
function mailRuleSummary(r){
  const p=[];if(r.keyword)p.push(r.keyword);if(r.from)p.push('từ '+r.from);if(r.hasAttachment)p.push('📎 đính kèm');
  return p.length?p.join(' · '):'Tất cả mail mới';
}
function renderMailRuleList(){
  if(!mailRules.length){
    $('mcRuleList').innerHTML='<div style="padding:8px;font-size:11.5px;color:var(--dim);text-align:center">Chưa có bộ lọc nào — bấm "+ Thêm bộ lọc"</div>';
    return;
  }
  $('mcRuleList').innerHTML=mailRules.map((r,i)=>'<div class="rrow" data-i="'+i+'">'
    +'<input type="checkbox" data-act="tog"'+(r.enabled?' checked':'')+' title="Bật / tắt bộ lọc này">'
    +'<span class="rname">'+esc(r.name)+'</span>'
    +'<span class="rsum" title="'+esc(mailRuleSummary(r))+'">'+esc(mailRuleSummary(r))+'</span>'
    +'<button type="button" class="ract" data-act="edit" title="Sửa">✎</button>'
    +'<button type="button" class="ract del" data-act="del" title="Xóa">×</button>'
    +'</div>').join('');
}
function openMailRuleEditor(idx){
  mailRuleIdx=idx;
  const r=idx>=0?mailRules[idx]:{name:'',from:'',keyword:'',hasAttachment:false};
  $('mrName').value=r.name||'';$('mrFrom').value=r.from||'';$('mrKw').value=r.keyword||'';$('mrAtt').checked=!!r.hasAttachment;
  $('mcRuleEdit').classList.remove('hide');$('mrName').focus();
}
function commitMailRuleEditor(){
  const name=$('mrName').value.trim()||('Bộ lọc '+(mailRules.length+1));
  const next={
    id:mailRuleIdx>=0&&mailRules[mailRuleIdx]?mailRules[mailRuleIdx].id:'r_'+Date.now().toString(36),
    name,from:$('mrFrom').value.trim(),keyword:$('mrKw').value.trim(),hasAttachment:$('mrAtt').checked,
    enabled:mailRuleIdx>=0&&mailRules[mailRuleIdx]?mailRules[mailRuleIdx].enabled:true
  };
  if(mailRuleIdx>=0)mailRules[mailRuleIdx]=next;else mailRules.push(next);
  mailRuleIdx=-1;$('mcRuleEdit').classList.add('hide');renderMailRuleList();
}
function setMailStat(el,text,cls){el.textContent=text||'';el.className='mstat'+(cls?' '+cls:'')}
function showMailBadge(){
  const b=$('mailFromBadge');
  if(mailCfg&&mailCfg.user&&mailCfg.hasPassword){b.textContent=mailCfg.user;b.className='mfrom'}
  else{b.textContent='Chưa cấu hình mail';b.className='mfrom warn'}
}
function setMailView(v){
  mailView=v;
  $('mailComposePane').classList.toggle('hide',v!=='compose');
  $('mailCfgPane').classList.toggle('hide',v!=='cfg');
  $('mailCfgBtn').textContent=v==='cfg'?'← Soạn mail':'⚙ Cấu hình';
  setMailStat($('mailStat'),'');setMailStat($('mcStat'),'');
  if(v==='cfg'){
    const c=mailCfg||{};
    $('mcUser').value=c.user||'';$('mcFromName').value=c.fromName||'';
    $('mcPass').value='';$('mcPass').placeholder=c.hasPassword?'Đã lưu mật khẩu (để trống nếu không đổi)':'Nhập mật khẩu mail (lưu mã hóa VS Code)';
    $('mcDefTo').value=c.defaultTo||'';$('mcDefCc').value=c.defaultCc||'';$('mcDefBcc').value=c.defaultBcc||'';
    $('mcHost').value=c.host||'mail.fast.com.vn';$('mcPort').value=c.port||465;$('mcSecure').checked=c.secure!==false;
    $('mcImapHost').value=c.imapHost||c.host||'mail.fast.com.vn';$('mcImapPort').value=c.imapPort||993;$('mcSaveSent').checked=c.saveToSent!==false;
    $('mcWatchOn').checked=c.watchEnabled!==false;
    $('mcWatchSec').value=c.watchIntervalSec||45;
    mailRules=(c.watchRules||[]).map(r=>Object.assign({},r));mailRuleIdx=-1;
    $('mcRuleEdit').classList.add('hide');renderMailRuleList();
    $('mcDownDir').value=c.downloadDir||'';
    $('mcUser').focus();
  }else{$('mailText').focus()}
}
function readMailCfgForm(){
  if(!$('mcRuleEdit').classList.contains('hide'))commitMailRuleEditor();
  return {
    user:$('mcUser').value.trim(),fromName:$('mcFromName').value.trim(),password:$('mcPass').value,
    defaultTo:$('mcDefTo').value.trim(),defaultCc:$('mcDefCc').value.trim(),defaultBcc:$('mcDefBcc').value.trim(),
    host:$('mcHost').value.trim()||'mail.fast.com.vn',port:Number($('mcPort').value)||465,secure:$('mcSecure').checked,
    imapHost:$('mcImapHost').value.trim()||$('mcHost').value.trim()||'mail.fast.com.vn',imapPort:Number($('mcImapPort').value)||993,saveToSent:$('mcSaveSent').checked,
    watchEnabled:$('mcWatchOn').checked,watchIntervalSec:Number($('mcWatchSec').value)||45,
    watchRules:mailRules,
    downloadDir:$('mcDownDir').value.trim()
  };
}
function setMailBusy(on,label){
  mailBusy=on;
  $('mailSend').disabled=on;$('mcSave').disabled=on;$('mcTest').disabled=on;
  $('mailSend').innerHTML=on?(label||'Đang gửi…'):'Gửi mail <kbd>Ctrl+↵</kbd>';
}
function sendMailNow(){
  if(mailBusy)return;
  if(!mailCfg||!mailCfg.user||!mailCfg.hasPassword){
    setMailView('cfg');setMailStat($('mcStat'),'Nhập Email và Mật khẩu rồi bấm Lưu cấu hình trước khi gửi.','err');return;
  }
  const to=$('mailTo').value.trim(),cc=$('mailCc').value.trim(),bcc=$('mailBcc').value.trim(),subject=$('mailSubj').value.trim(),text=$('mailText').value;
  if(!to){setMailStat($('mailStat'),'Vui lòng nhập người nhận (To).','err');$('mailTo').focus();return}
  if(!subject){setMailStat($('mailStat'),'Vui lòng nhập tiêu đề (Subject).','err');$('mailSubj').focus();return}
  setMailBusy(true,'Đang gửi…');setMailStat($('mailStat'),'Đang kết nối mail server…');
  post('mailSend',{mail:{to,cc,bcc,subject,text}});
}
function sourceMail(){const ids=marked.size?[...marked]:[cur.id];post('mail',{ids})}
$('mailNo').onclick=()=>{if(!mailBusy)$('mailMask').classList.add('hide')};
$('mailCfgBtn').onclick=()=>{if(!mailBusy)setMailView(mailView==='cfg'?'compose':'cfg')};
$('mcBack').onclick=()=>{if(!mailBusy)setMailView('compose')};
$('mailSend').onclick=sendMailNow;
$('mailCopy').onclick=()=>{
  const full='Title: '+$('mailSubj').value.trim()+'\r\n\r\n'+$('mailText').value;
  post('copyText',{text:full});$('mailMask').classList.add('hide');clearPicked();toast('Đã copy nội dung mail');
};
$('mcPort').onchange=()=>{const p=Number($('mcPort').value);if(p===465)$('mcSecure').checked=true;else if(p===587)$('mcSecure').checked=false};
$('mcAddRule').onclick=()=>openMailRuleEditor(-1);
$('mrCancel').onclick=()=>{mailRuleIdx=-1;$('mcRuleEdit').classList.add('hide')};
$('mrOk').onclick=commitMailRuleEditor;
$('mcRuleList').onclick=e=>{
  const row=e.target.closest('.rrow');if(!row)return;
  const i=Number(row.dataset.i),act=e.target.dataset.act;
  if(act==='tog'){mailRules[i].enabled=e.target.checked}
  else if(act==='edit'){openMailRuleEditor(i)}
  else if(act==='del'){mailRules.splice(i,1);if(mailRuleIdx===i){mailRuleIdx=-1;$('mcRuleEdit').classList.add('hide')}renderMailRuleList()}
};
$('mcPickDir').onclick=()=>post('mailPickDir');
$('mcSave').onclick=()=>{
  if(mailBusy)return;
  setMailBusy(true);setMailStat($('mcStat'),'Đang lưu cấu hình…');
  post('mailSaveConfig',{config:readMailCfgForm()});
};
$('mcTest').onclick=()=>{
  if(mailBusy)return;
  setMailBusy(true);setMailStat($('mcStat'),'Đang kiểm tra kết nối SMTP/IMAP…');
  post('mailTestConfig',{config:readMailCfgForm()});
};
$('tree').onclick=e=>{
  const n=e.target.closest('.node');if(!n||busy)return;
  const x=byId(n.dataset.id),a=e.target.dataset.a;
  if((e.ctrlKey||e.metaKey)&&!a){
    if(!hasPage(x))return toast('Menu này không có trang .aspx');
    if(!marked.delete(x.id))marked.add(x.id);
    tree();return showPicked();
  }
  if(a==='c')return customize(x);
  if(a==='re')return reissue(x);
  if(a)return prepare(x,a);
  // tự đếm double click vì cây được vẽ lại sau lần bấm đầu
  const now=Date.now(),twice=x.id===lastId&&now-lastAt<400;
  lastId=twice?'':x.id;lastAt=now;
  if(twice&&hasPage(x))return openWeb(x);
  if(x.kind==='G'){if(open.has(x.id)&&cur===x)open.delete(x.id);else open.add(x.id);if(cur===x&&!isNew)return tree()}
  if(cur===x&&!isNew)return;
  guard(()=>select(x));
};
// đọc lại DB trước khi nhân bản để mã gợi ý không trùng menu vừa được tạo ở nơi khác
function prepare(x,mode){guard(()=>{isDirty=false;send('prepare',{id:x.id,mode})})}
const hasPage=x=>!!x&&!!x.link&&x.link!=='.';
function openWeb(x){if(hasPage(x))post('openWeb',{id:x.id})}
function select(x){cur=x;isNew=false;if(x)srcBar=x.bar;fill(x)}
function fill(x){
  $('formBox').classList.toggle('hide',!x);
  if(!x){isDirty=false;return tree()}
  FIELDS.forEach(f=>$(f).value=x[f]||'');
  $('type').value=x.type;$('parBox').classList.toggle('hide',!x.parameter);
  $('bar2').dataset.manual=x.bar2?'1':'';shownStatus=x.status==='0'?'0':'1';kind=x.kind;curP=x.p;
  ic={icon:x.icon,icon_url:x.icon_url,icon_nav:x.icon_nav};
  isDirty=false;show();tree();askFiles(false);
}
// chờ một nhịp để bấm lướt qua nhiều menu không quét file liên tục
function askFiles(force){
  const menu={sysid:$('sysid').value.trim(),link:$('link').value.trim(),type:$('type').value.trim(),syscode:$('syscode').value.trim()};
  const key=[menu.sysid,menu.link,menu.type].join('|').toLowerCase();
  if(key===fileKey&&!force)return;
  fileKey=key;fileList=[];picked.clear();fileBusy=!!(menu.sysid||(menu.link&&menu.link!=='.'));const n=++fileSeq;
  clearTimeout(fileTimer);
  if(fileBusy)fileTimer=setTimeout(()=>post('files',{seq:n,menu}),200);
  renderFiles();
}
const closedDirs=new Set(); // thư mục đang thu gọn ở tab Khác
const guides=d=>d?'<span class="guides">'+'<i></i>'.repeat(d)+'</span>':'';
function fileRow({f,i},depth){
  const ext=f.name.split('.').pop().toLowerCase();
  return '<div class="fitem'+(picked.has(f.rel)?' sel':'')+'" data-i="'+i+'" title="'+esc(f.rel)+'">'+guides(depth)+'<b class="'+esc(ext)+'">'+esc(ext.slice(0,4).toUpperCase())+'</b><span>'+esc(f.name)+'</span>'+(f.table?'<button type="button" class="ftable" title="Query bảng '+esc(f.table)+'">'+esc(f.table)+'</button>':'')+'</div>';
}
// thư mục chỉ có đúng một thư mục con thì gộp tên thành một dòng, vd Grid\Config
function folderRows(list){
  const root={dirs:new Map(),files:[]};
  list.forEach(x=>{
    let node=root;
    x.f.dir.split('\\').filter(Boolean).forEach(part=>{
      if(!node.dirs.has(part))node.dirs.set(part,{dirs:new Map(),files:[]});
      node=node.dirs.get(part);
    });
    node.files.push(x);
  });
  const walk=(node,parent,depth)=>[...node.dirs.keys()].sort((a,b)=>a.localeCompare(b)).map(name=>{
    let child=node.dirs.get(name),label=name;
    while(child.dirs.size===1&&!child.files.length){const [n,c]=[...child.dirs][0];label+='\\'+n;child=c}
    const key=parent+label,closed=closedDirs.has(key);
    return '<div class="fdir" data-d="'+esc(key)+'">'+guides(depth)+'<i>'+(closed?'▸':'▾')+'</i><span>'+esc(label)+'</span></div>'
      +(closed?'':walk(child,key+'\\',depth+1)+child.files.sort((a,b)=>a.f.name.localeCompare(b.f.name)).map(x=>fileRow(x,depth+1)).join(''));
  }).join('');
  return walk(root,'',0)+root.files.map(x=>fileRow(x,0)).join('');
}
function renderFiles(){
  const count=t=>fileList.filter(f=>f.tab===t).length;
  // chỉ hiện tab có file; tab đang chọn chưa có thì tạm xem tab đầu tiên
  const tabs=TABS.filter(count),shown=count(fileTab)?fileTab:tabs[0];
  $('tabs').classList.toggle('hide',!tabs.length);
  $('tabs').innerHTML=tabs.map(t=>'<button type="button" data-t="'+t+'" class="'+(t===shown?'on':'')+'" title="Bấm đúp để copy đường dẫn các file trong '+t+'">'+t+'<i>'+count(t)+'</i></button>').join('');
  const list=fileList.map((f,i)=>({f,i})).filter(x=>x.f.tab===shown);
  const h=shown==='Khác'?folderRows(list):list.map(x=>fileRow(x,0)).join('');
  $('bAll').disabled=!sourceFiles().length;
  const hasAnyF=fileList.some(f=>/\.f$/i.test(f.name));
  const missingXml=fileList.filter(f=>(f.tab==='Dir'||f.tab==='Grid'||f.tab==='Filter')&&/\.f$/i.test(f.name));
  $('bSrc').classList.toggle('hide',!hasAnyF);
  $('bSrc').classList.toggle('glow',missingXml.length>0);
  $('srcN').textContent=missingXml.length||'';
  $('bSrc').title=missingXml.length?'Có '+missingXml.length+' file .f trong Dir/Grid/Filter — bấm để tìm source XML':'Tìm source XML';
  showSel();
  $('bPaths').disabled=fileBusy||!fileList.length; // đợi tìm xong để không copy thiếu
  const note=fileBusy?'Đang tìm file…':(h?'':'Không có file');
  $('flist').innerHTML=h+(note?'<div class="note" style="padding:8px">'+note+'</div>':'');
}
const sourceFiles=()=>fileList.filter(f=>f.tab!=='Khác'||/\.aspx$/i.test(f.name));
function openAll(){const rels=sourceFiles().map(f=>f.rel);if(rels.length)post('openFiles',{rels})}
// .aspx đứng đầu, rồi theo thứ tự tab
function copyPaths(){
  const order=f=>/\.aspx$/i.test(f.name)?-1:TABS.indexOf(f.tab);
  const rels=fileList.slice().sort((a,b)=>order(a)-order(b)||a.rel.localeCompare(b.rel)).map(f=>f.rel);
  post('copyPaths',{rels});toast('Đã copy '+rels.length+' đường dẫn');
}
function searchSource(){post('searchSource',{controller:$('sysid').value.trim()})}
let lastTab='',lastTabAt=0;
$('tabs').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const tab=b.dataset.t,now=Date.now(),twice=tab===lastTab&&now-lastTabAt<400;
  lastTab=twice?'':tab;lastTabAt=now;
  if(fileTab!==tab){fileTab=tab;renderFiles()}
  if(twice){
    const rels=fileList.filter(f=>f.tab===tab).map(f=>f.rel).sort((a,b)=>a.localeCompare(b));
    if(rels.length){post('copyPaths',{rels});toast('Đã copy '+rels.length+' đường dẫn ('+tab+')')}
  }
};
// bấm 1 lần để chọn / bỏ chọn, bấm đúp để mở; danh sách vẽ lại nên tự đếm bấm đúp
const picked=new Set();
let lastFile='',lastFileAt=0;
function showSel(){$('bOpenSel').disabled=!picked.size;$('selN').textContent=picked.size||''}
function openPicked(){
  post('openFiles',{rels:fileList.filter(f=>picked.has(f.rel)).map(f=>f.rel)});
  picked.clear();renderFiles();
}
$('flist').onclick=e=>{
  const d=e.target.closest('.fdir');
  if(d){if(!closedDirs.delete(d.dataset.d))closedDirs.add(d.dataset.d);return renderFiles()}
  const n=e.target.closest('.fitem');if(!n)return;
  if(e.target.closest('.ftable'))return openQuery(fileList[+n.dataset.i].table);
  const rel=fileList[+n.dataset.i].rel,now=Date.now(),twice=rel===lastFile&&now-lastFileAt<400;
  lastFile=twice?'':rel;lastFileAt=now;
  // lần bấm thứ hai của bấm đúp đảo lại để lựa chọn giữ như cũ
  if(!picked.delete(rel))picked.add(rel);
  n.classList.toggle('sel',picked.has(rel));showSel();
  if(twice)post('openFile',{rel});
};
['link','sysid','type'].forEach(id=>$(id).addEventListener('change',()=>askFiles(false)));
function path(p){const r=[],seen=new Set();while(p&&!seen.has(p)){seen.add(p);const x=byId(p);if(!x)break;r.unshift(x.bar);p=x.p}return r}
function place(ty){
  const focus=document.activeElement,top=$('topRow'),low=$('advRow'),code=$('fCode'),type=$('fType');
  if(ty==='V'||ty==='D'){if(type.parentNode!==top)top.append(type)}else if(type.parentNode!==low)low.insertBefore(type,$('parBox'));
  if(ty==='V'){if(code.parentNode!==top)top.insertBefore(code,type)}else if(code.parentNode!==low)low.prepend(code);
  // đang thêm mới: Mã menu nằm trên form để sửa trước khi lưu
  const id=$('fId'),home=$('menu_id').closest('.row');
  if(isNew){if(top.firstElementChild!==id)top.prepend(id)}else if(id.parentNode!==home)home.prepend(id);
  top.classList.toggle('hide',!top.children.length);
  if(focus&&focus!==document.activeElement)focus.focus();
}
function show(){
  const ty=$('type').value.trim().toUpperCase();
  kind=$('bar').value.trim()==='-'?'S':kind==='G'?'G':ty==='V'||ty==='D'?ty:'R';
  document.querySelectorAll('[data-k]').forEach(e=>e.classList.toggle('hide',!e.dataset.k.includes(kind)));
  place(ty);
  $('adv').classList.toggle('hide',!adv);
  $('bMore').textContent=adv?'▾ Thu gọn':'▸ Xem thêm  ·  '+$('id').value+($('menu_id').value?'  ·  '+$('menu_id').value:'');
  if(adv)showIcons();
  $('crumb').innerHTML=path(curP).map(esc).concat('<b>'+esc(kind==='S'?'Đường kẻ':$('bar').value||'Menu mới')+'</b>').join(' › ');
  const b=$('badge');b.textContent=isNew?'MỚI':'CHƯA LƯU';b.className='badge'+(isNew?'':' edit')+(isNew||isDirty?'':' hide');
  $('bDel').classList.toggle('hide',isNew);showPicked();
  $('bCancel').classList.toggle('hide',!isNew&&!isDirty);$('bSave').disabled=busy||(!isNew&&!isDirty);
}
function showIcons(){
  if(images===null){images={};post('icons')}
  const now=iconKey(ic);
  $('icons').innerHTML='<button type="button" class="ic'+(now?'':' on')+'" data-i="-1" title="Không icon">∅</button>'
    +icons.map((x,i)=>{const src=images[imageKey(x)];return '<button type="button" class="ic'+(iconKey(x)===now?' on':'')+'" data-i="'+i+'" title="'+esc(iconKey(x))+'">'+(src?'<img src="'+src+'">':esc(iconKey(x).replace(/^b64|^bi-/,'').slice(0,2)))+'</button>'}).join('');
}
$('icons').onclick=e=>{const b=e.target.closest('.ic');if(!b)return;const x=icons[+b.dataset.i];ic=x?Object.assign({},x):{icon:'',icon_url:'',icon_nav:''};dirty()};
function dirty(){isDirty=true;show()}
function nextId(after,p){
  const used=new Set(items.map(i=>i.id.toUpperCase()));
  const pre=p?after.slice(0,6):'',tail=p?'':'.00.00';
  let code=(p?after.slice(6):after.slice(0,2)).toUpperCase();
  while((code=nextCode(code))){const id=pre+code+tail;if(!used.has(id))return id}
  return '';
}
// thứ tự mã: 01..99 rồi 9A..9Z, A0..ZZ
function nextCode(code){
  if(code<'99'&&/^\d\d$/.test(code))return String(Number(code)+1).padStart(2,'0');
  const next=(parseInt(code,36)||0)+1;
  return next<36*36?next.toString(36).toUpperCase().padStart(2,'0'):'';
}
function create(src,mode){
  back=cur;const child=mode==='child';
  const p=child?src.id:src.p,list=kids(src.id);
  const last=child&&list.length?list[list.length-1].id:src.id;
  const from=child?list.find(i=>i.kind!=='S'&&i.kind!=='G')||src:src;
  const blank=child&&{bar:'',bar2:'',link:'',sysid:'',syscode:'',parameter:'',kind:from.kind==='G'?'R':from.kind,type:from===src?'':from.type,status:'1'};
  const x=Object.assign({},child?blank:src,{p,id:nextId(last,p),menu_id:'',icon:'',icon_url:'',icon_nav:'',status:'1'});
  sourceId=from.id;cur=src;isNew=true;if(p)open.add(p);
  fill(x);isDirty=true;autoId=x.id;$('bar2').dataset.manual='';srcBar=x.bar;show();
  $('bar').focus();$('bar').select();
}
const autoEn=()=>!$('bar2').dataset.manual&&$('bar').value.trim()!==srcBar&&$('bar').value.trim()!=='-';
function translate(){const text=$('bar').value.trim();if(text&&autoEn())post('translate',{text,seq:++seq})}
// thêm mới danh mục hoặc Type trống: Controller đi theo Link, bỏ đuôi .aspx
function syncController(){
  const ty=$('type').value.trim().toUpperCase();
  if(isNew&&(ty===''||ty==='D'))$('sysid').value=$('link').value.trim().replace(/\.aspx$/i,'');
}
// bấm nút thì dịch lại và ghi đè tiếng Anh đang có
function translateNow(){
  const text=$('bar').value.trim();if(!text){$('bar').focus();return toast('Nhập tên menu')}
  $('bTr').disabled=true;post('translate',{text,seq:++seq,force:true});
}
function autoLink(){const s=$('sysid').value.trim();if(s&&!$('link').value){$('link').value=s.toLowerCase()+'.aspx';dirty()}}
function send(type,data){if(busy)return;busy=true;$('state').textContent='Đang xử lý…';$('bSave').disabled=true;post(type,data)}
function save(){
  if(busy||!cur||$('formBox').classList.contains('hide')||(!isNew&&!isDirty))return;
  const data={p:curP,type:$('type').value.trim().toUpperCase(),status:shownStatus};
  FIELDS.forEach(f=>data[f]=$(f).value.trim());
  Object.assign(data,ic);
  if(!data.bar){$('bar').focus();return toast('Nhập tên menu')}
  send('save',{isNew,data,oldId:isNew?'':cur.id,sourceId,autoId:isNew&&data.id===autoId,translate:autoEn()});
}
function customize(x){
  if(busy)return;
  if(x===cur&&(isNew||isDirty)){const on=!CUS.test($('bar').value);['bar','bar2'].forEach(f=>$(f).value=withC($(f).value,on));return dirty()}
  send('customize',{id:x.id});
}
function reissue(x){
  if(busy)return;
  const shared=items.filter(i=>i!==x&&i.menu_id===x.menu_id&&i.kind!=='S');
  guard(()=>ask('Cấp lại menu_id?','<b>'+esc(x.bar)+'</b> đang dùng <b>'+esc(x.menu_id||'(trống)')+'</b> và sẽ nhận mã mới.<br>'
    +(shared.length?'Mã này còn '+shared.length+' menu khác dùng ('+shared.slice(0,5).map(i=>esc(i.bar)).join(', ')+(shared.length>5?'…':'')+') nên <b>giữ lại</b> dòng command cũ.':'Dòng command cũ sẽ bị <b>xóa</b>.')
    +'<br>Người dùng phải được phân quyền lại cho menu này.','Cấp lại',()=>send('reissue',{id:x.id})));
}
function del(){
  if(busy||!cur)return;
  if(kids(cur.id).length)return toast('Nhóm còn menu con, không xóa được');
  const x=cur;
  ask('Xóa menu?','<b>'+esc(x.kind==='S'?'Đường kẻ':x.bar)+'</b> · '+esc(x.id)+'<br>Menu sẽ bị xóa khỏi wcommand, không hoàn tác được.','Xóa',()=>send('delete',{id:x.id}));
}
function refresh(){
  if(mode==='sql')return loadObjects();
  guard(()=>{isDirty=false;fileKey='';send('refresh')})
}
function ask(title,msg,yes,fn){
  $('dTitle').textContent=title;$('dMsg').innerHTML=msg;$('dYes').textContent=yes;$('mask').classList.remove('hide');
  const close=()=>$('mask').classList.add('hide');
  $('dNo').onclick=close;$('dYes').onclick=()=>{close();fn()};$('dNo').focus();
}
function toast(m,act,fn){
  $('tmsg').textContent=m;const b=$('tact');b.textContent=act||'';b.classList.toggle('hide',!act);
  b.onclick=()=>{$('toast').classList.remove('show');if(fn)fn()};
  $('toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('show'),4000);
}
window.addEventListener('message',({data:msg})=>{
  if(msg.type==='files'){
    if(msg.seq!==fileSeq)return;
    fileList=msg.files;fileBusy=!!msg.partial;renderFiles();
    if(msg.error)toast('Không đọc được file: '+msg.error);
    return;
  }
  if(msg.type==='mail'){
    mailCfg=msg.config||mailCfg;
    showMailBadge();
    $('mailTo').value=(mailCfg&&mailCfg.defaultTo)||'';
    $('mailCc').value=(mailCfg&&mailCfg.defaultCc)||'';
    $('mailBcc').value=(mailCfg&&mailCfg.defaultBcc)||'';
    $('mailSubj').value=msg.subject||'';
    $('mailText').value=msg.body||msg.text||'';
    setMailBusy(false);setMailView('compose');
    $('mailMask').classList.remove('hide');
    ($('mailTo').value?$('mailText'):$('mailTo')).focus();
    return;
  }
  if(msg.type==='mailConfigSaved'){
    setMailBusy(false);
    if(!msg.ok)return setMailStat($('mcStat'),msg.error||'Lưu cấu hình thất bại','err');
    mailCfg=msg.config;showMailBadge();
    if(!$('mailTo').value&&mailCfg.defaultTo)$('mailTo').value=mailCfg.defaultTo;
    if(!$('mailCc').value&&mailCfg.defaultCc)$('mailCc').value=mailCfg.defaultCc;
    if(!$('mailBcc').value&&mailCfg.defaultBcc)$('mailBcc').value=mailCfg.defaultBcc;
    setMailView('compose');setMailStat($('mailStat'),'Đã lưu cấu hình mail.','ok');
    return;
  }
  if(msg.type==='mailDirPicked'){
    if(msg.dir)$('mcDownDir').value=msg.dir;
    return;
  }
  if(msg.type==='mailTestResult'){
    setMailBusy(false);
    if(msg.ok)setMailStat($('mcStat'),'Kết nối thành công!'+(msg.sentFolder?' (Sent: '+msg.sentFolder+')':''),'ok');
    else setMailStat($('mcStat'),msg.error||'Kết nối thất bại','err');
    return;
  }
  if(msg.type==='mailSendResult'){
    setMailBusy(false);
    if(!msg.ok)return setMailStat($('mailStat'),msg.error||'Gửi mail thất bại','err');
    $('mailMask').classList.add('hide');clearPicked();
    toast('Đã gửi mail tới '+msg.to+(msg.sentWarning?' (chưa lưu được vào Sent: '+msg.sentWarning+')':msg.savedToSent?' · đã lưu Sent':''));
    return;
  }
  if(msg.type==='tableInfo')return onTableInfo(msg);
  if(msg.type==='tables')return onTables(msg);
  if(msg.type==='columns')return onColumns(msg);
  if(msg.type==='queryScript')return onQueryScript(msg);
  if(msg.type==='queryTab'){setMode('query');return setFree(true)}
  if(msg.type==='formatted')return onFormatted(msg);
  if(msg.type==='queryDone'){queryDone();if(msg.error)toast(msg.error);return}
  if(msg.type==='objects'){
    objects=msg.error?null:msg.items;filterObjects();
    if(msg.error)toast('Không đọc được danh sách: '+msg.error);
    return;
  }
  if(msg.type==='script'){
    if(msg.seq!==objSeq)return;
    onSqlScriptLoaded(msg.text,msg.error,msg.fieldTarget);
    return;
  }
  if(msg.type==='customizeFieldsDone')return onCustomizeFieldsDone(msg);
  if(msg.type==='customizeIndexDone')return onCustomizeIndexDone(msg);
  if(msg.type==='syncLogTableDone')return onSyncLogTableDone(msg);
  if(msg.type==='icons'){images=msg.images;if(cur&&adv)showIcons();return}
  if(msg.type==='translated'){
    $('bTr').disabled=false;
    if(msg.seq!==seq)return;
    if(!msg.text)return toast('Không dịch được, kiểm tra mạng rồi bấm lại');
    if(msg.force||!$('bar2').dataset.manual){
      $('bar2').value=withC(msg.text,CUS.test($('bar').value));
      if(msg.force)$('bar2').dataset.manual='1';
      dirty();
    }
    return;
  }
  if(msg.type==='sync'){
    if(busy)return;
    setItems(msg.items);
    if(!cur)return tree();
    const fresh=byId(cur.id);
    if(!isNew&&!isDirty)return select(fresh||items[0]||null);
    if(fresh&&!isNew)cur=fresh;
    return tree();
  }
  busy=false;$('state').textContent='';
  if(msg.type==='error'){if(cur)show();return toast(msg.message)}
  if(msg.type!=='data')return;
  if(msg.project)$('proj').textContent='⬡ '+msg.project;
  const keep=msg.select||(cur&&cur.id);
  setItems(msg.items);isDirty=false;
  const x=byId(keep)||(msg.select===undefined?null:items[0])||items[0]||null;
  if(x){let p=x.p;const seen=new Set();while(p&&!seen.has(p)){seen.add(p);open.add(p);p=(byId(p)||{}).p}}
  select(x);
  const row=document.querySelector('.node.on');if(row)row.scrollIntoView({block:'nearest'});
  if(msg.prepare){const src=byId(msg.prepare.id);if(src)create(src,msg.prepare.mode);else toast('Menu này không còn, đã tải lại danh sách');return}
  if(msg.saved)toast((msg.moved?msg.moved+' đã có người dùng · ':'')+'Đã lưu '+msg.saved,'⧉ Copy script Update',()=>post('copy',{id:msg.saved}));
  else if(msg.customized)toast((CUS.test((byId(msg.customized)||{}).bar||'')?'Đã thêm (C) · ':'Đã bỏ (C) · ')+msg.customized,'Hoàn tác',()=>send('customize',{id:msg.customized}));
  else if(msg.note)toast(msg.note);
});
document.addEventListener('keydown',e=>{
  if(mode==='sql')return sqlKeys(e);
  if(mode==='query')return queryKeys(e);
  if(!$('mailMask').classList.contains('hide')){
    if(e.key==='Escape'&&!mailBusy){if(mailView==='cfg')setMailView('compose');else $('mailMask').classList.add('hide')}
    else if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&mailView==='compose'){e.preventDefault();sendMailNow()}
    return;
  }
  if(e.key==='Escape'&&marked.size&&!isDirty&&!isNew)return clearPicked();
  if(!$('mask').classList.contains('hide')){if(e.key==='Escape')$('mask').classList.add('hide');if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s')e.preventDefault();return}
  const typing=/INPUT|SELECT/.test(e.target.tagName);
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save()}
  else if(e.key==='Escape'){if($('q').value&&e.target.id==='q'){$('q').value='';tree()}else if(isNew||isDirty)select(isNew?back:cur)}
  else if(e.key==='/'&&!typing){e.preventDefault();$('q').focus()}
  else if(e.key==='Insert'&&!isNew&&cur){e.preventDefault();prepare(cur,'dup')}
});
// tab SQL: danh sách object bên trái, nội dung chỉ đọc bên phải
const KIND={U:['TB','Table'],P:['P','Proc'],FN:['FN','Func'],V:['V','View'],TR:['TR','Trg']};
const PAGE=200;
let mode='menu',objects=null,shownObjs=[],objKind='',objSel=null,objText='',objSeq=0,objLimit=PAGE;
const objKey=o=>o[2]+'.'+o[0];
const PARTITION=/\$[1-9](\d{3}|\d{5})$/;
function setMode(m){
  mode=m;
  document.querySelector('.work').classList.toggle('sql',m==='sql');
  document.querySelector('.work').classList.toggle('query',m==='query');
  if(m==='query')showQuery();
  [...$('modes').children].forEach(b=>b.classList.toggle('on',b.dataset.m===m));
  $('partBox').classList.toggle('hide',m!=='sql');
  if(m==='sql'){if(!objects)loadObjects();$('sq').focus()}
}
function loadObjects(){$('objs').innerHTML='<div class="note" style="padding:8px">Đang tải danh sách…</div>';post('objects')}
function drawKinds(){
  $('kinds').innerHTML=[''].concat(Object.keys(KIND)).map(k=>'<button type="button" data-o="'+k+'" class="'+(k===objKind?'on':'')+'">'+(k?KIND[k][1]:'All')+'</button>').join('');
}
// khớp đúng tên trước, rồi tới tên bắt đầu bằng từ khóa; còn lại giữ thứ tự mới sửa
function filterObjects(){
  const q=$('sq').value.trim().toLowerCase(),terms=q.split(/\s+/).filter(Boolean);
  const rank=o=>{const n=o[0].toLowerCase();return n===q?0:n.startsWith(terms[0]||'')?1:2};
  // bảng tách theo kỳ ($202601, $2026) chỉ hiện khi bật công tắc; $000000 là bảng cấu trúc
  const base=(objects||[]).filter(o=>$('parts').checked||o[1]!=='U'||!PARTITION.test(o[0]));
  shownObjs=base.filter(o=>(!objKind||o[1]===objKind)&&terms.every(t=>o[0].toLowerCase().includes(t)));
  if(q)shownObjs.sort((a,b)=>rank(a)-rank(b));
  objLimit=PAGE;drawObjects();$('objs').scrollTop=0;
}
function drawObjects(){
  const on=objSel&&objKey(objSel);
  $('objs').innerHTML=shownObjs.slice(0,objLimit).map((o,i)=>'<div class="obj'+(objKey(o)===on?' on':'')+'" data-i="'+i+'" title="'+esc(o[0])+'"><b>'+KIND[o[1]][0]+'</b><span>'+esc(o[0])+'</span>'+(o[2]==='sys'?'<em>Sys</em>':'')+(o[1]==='U'?'<button type="button" class="obj-run" title="Chạy SELECT * ở tab Query"><svg viewBox="0 0 16 16"><path d="M4.5 2.8v10.4L13 8z" fill="currentColor"/></svg></button>':'')+'</div>').join('')
    ||'<div class="note" style="padding:8px">Không tìm thấy</div>';
}
function openObject(o){
  objSel=o;objText='';drawObjects();
  $('oTitle').innerHTML='<b>'+esc(o[0])+'</b> · '+(o[2]==='sys'?'Sys':'App');
  $('oCopy').disabled=$('oEdit').disabled=true;onSqlScriptLoading();
  post('script',{seq:++objSeq,name:o[0],db:o[2],kind:o[1]});
}
const SQL_WORDS=/^(add|all|alter|and|any|apply|as|asc|begin|between|bigint|bit|break|by|case|cast|catch|char|close|clustered|coalesce|column|commit|constraint|continue|convert|count|create|cross|cursor|date|datetime|deallocate|decimal|declare|default|delete|desc|distinct|drop|else|end|exec|execute|exists|fetch|float|for|from|full|function|go|group|having|identity|if|in|index|inner|insert|int|into|is|isnull|join|key|left|like|max|min|next|nocheck|nocount|nolock|not|null|numeric|nvarchar|object|of|off|on|open|or|order|outer|output|over|partition|primary|proc|procedure|raiserror|return|returns|right|rollback|select|set|smalldatetime|smallint|sum|table|then|throw|tinyint|top|tran|transaction|trigger|try|union|unique|update|use|values|varchar|view|when|where|while|with)$/i;
function paint(sql){
  const re=/(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^']|'')*')|([A-Za-z_@#$][\w@#$]*)/g;
  let out='',last=0,m;
  while((m=re.exec(sql))){
    const cls=m[1]?'c':m[2]?'s':SQL_WORDS.test(m[3])?'k':'';
    if(!cls)continue;
    out+=esc(sql.slice(last,m.index))+'<span class="'+cls+'">'+esc(m[0])+'</span>';last=re.lastIndex;
  }
  return out+esc(sql.slice(last));
}
$('modes').onclick=e=>{const b=e.target.closest('button');if(b)setMode(b.dataset.m)};
$('kinds').onclick=e=>{const b=e.target.closest('button');if(!b)return;objKind=b.dataset.o;drawKinds();filterObjects()};
$('sq').oninput=filterObjects;
$('parts').checked=!!settings.partitions;
$('parts').onchange=()=>{post('setting',{key:'partitions',value:$('parts').checked});filterObjects()};
let lastObj='',lastObjAt=0;
$('objs').onclick=e=>{
  const n=e.target.closest('.obj');if(!n)return;
  const o=shownObjs[+n.dataset.i];
  if(e.target.closest('.obj-run'))return openQuery(o[0],o[2],true);
  const now=Date.now(),twice=objKey(o)===lastObj&&now-lastObjAt<400;
  lastObj=twice?'':objKey(o);lastObjAt=now;
  if(twice)askScript(o[0],o[2],o[1]);else openObject(o);
};
$('objs').onscroll=()=>{const b=$('objs');if(objLimit<shownObjs.length&&b.scrollTop+b.clientHeight>b.scrollHeight-200){objLimit+=PAGE;drawObjects()}};
$('oCopy').onclick=()=>{post('copyText',{text:objText});toast('Đã copy')};
$('oEdit').onclick=()=>askScript(objSel[0],objSel[2],objSel[1]);
drawKinds();
${sqlView.script}
${queryTab.script}function sqlKeys(e){
  if(!$('cfMask').classList.contains('hide')){
    if(e.key==='Escape'){$('cfMask').classList.add('hide');return}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s')e.preventDefault();
    return;
  }
  if(e.target&&e.target.closest&&e.target.closest('#cfPanel')){
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveCustomizeFields()}
    return;
  }
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){e.preventDefault();return focusObjFind()}
  if(e.key==='F3'&&$('oFind').value.trim()&&!isTableView()){e.preventDefault();return findStep(e.shiftKey?-1:1)}
  if(e.target.id==='oFind'){
    if(e.key==='Enter'){e.preventDefault();if(!isTableView())findStep(e.shiftKey?-1:1)}
    else if(e.key==='Escape'){e.preventDefault();if($('oFind').value)clearObjFind();else $('oFind').blur()}
    return;
  }
  if(e.key==='/'&&e.target.id!=='sq'){e.preventDefault();$('sq').focus()}
  else if(e.key==='Escape'&&$('sq').value){$('sq').value='';filterObjects()}
  else if((e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='Enter')&&shownObjs.length){
    e.preventDefault();
    let i=shownObjs.indexOf(objSel);
    i=e.key==='Enter'?Math.max(i,0):Math.min(Math.max(i+(e.key==='ArrowDown'?1:-1),0),Math.min(objLimit,shownObjs.length)-1);
    openObject(shownObjs[i]);
    const row=$('objs').querySelector('.obj.on');if(row)row.scrollIntoView({block:'nearest'});
  }
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s')e.preventDefault();
}
// chưa chọn lần nào thì theo giao diện của VS Code
document.documentElement.dataset.theme=settings.theme||(document.body.classList.contains('vscode-light')?'light':'dark');
post('ready');
</script></body></html>`;
}

module.exports = { getHandleMenuHtml };
