/** Giao diện Webview FBO Mail — thiết kế tối giản, full-bleed, không viền thừa. */
function getMailPanelHtml(settings = {}) {
    return String.raw`<!DOCTYPE html>
<html lang="vi" data-theme="dark"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>FBO Mail</title>
<style>
:root{
  --bg:#131417;--bg-bar:#16171B;--bg-list:#15161A;--bg-head:#181A1F;--bg-att:#15171C;
  --paper:#1B1D23;--paper-text:#D6DAE3;--paper-muted:#8E96A8;--paper-link:#60A5FA;
  --paper-quote-bg:rgba(255,255,255,.03);--paper-quote-border:rgba(255,255,255,.14);
  --surface:rgba(255,255,255,.045);--surface-hover:rgba(255,255,255,.08);
  --elev:#1E2026;--hover:rgba(255,255,255,.04);--sel:rgba(59,130,246,.11);
  --hairline:rgba(255,255,255,.065);--hairline-soft:rgba(255,255,255,.04);
  --text:#C9CDD6;--bright:#F3F4F6;--muted:#868D9C;--dim:#5C6372;
  --accent:#3B82F6;--accent2:#2563EB;--soft:#60A5FA;
  --green:#10B981;--amber:#F59E0B;--red:#EF4444;
  --ring:0 0 0 2px rgba(59,130,246,.28);
  --mono:"JetBrains Mono","Cascadia Code",Consolas,monospace;
  --font:"Inter","Segoe UI",system-ui,-apple-system,sans-serif
}
[data-theme=light]{
  --bg:#FAF9F5;--bg-bar:#F4F3EE;--bg-list:#F2F1EC;--bg-head:#FAF9F5;--bg-att:#F5F4EF;
  --paper:#FAF9F5;--paper-text:#1F2937;--paper-muted:#64748B;--paper-link:#2563EB;
  --paper-quote-bg:rgba(15,23,42,.035);--paper-quote-border:rgba(15,23,42,.15);
  --surface:rgba(15,23,42,.045);--surface-hover:rgba(15,23,42,.08);
  --elev:#FFFFFF;--hover:rgba(15,23,42,.035);--sel:rgba(37,99,235,.08);
  --hairline:rgba(15,23,42,.08);--hairline-soft:rgba(15,23,42,.05);
  --text:#334155;--bright:#0F172A;--muted:#64748B;--dim:#94A3B8;
  --accent:#2563EB;--accent2:#1D4ED8;--soft:#2563EB;
  --green:#059669;--amber:#D97706;--red:#DC2626;
  --ring:0 0 0 2px rgba(37,99,235,.2)
}
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;overflow:hidden;background:var(--bg);color:var(--text);font:13px/1.45 var(--font);-webkit-font-smoothing:antialiased}
button,input,select,textarea{font:inherit;color:inherit}
svg{flex-shrink:0}
::-webkit-scrollbar{width:6px;height:6px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:rgba(128,136,152,.22);border-radius:9px}
::-webkit-scrollbar-thumb:hover{background:rgba(128,136,152,.4)}

.app{display:flex;flex-direction:column;height:100vh}

/* Top bar — flat, full-bleed, underline tabs */
.top{height:44px;flex-shrink:0;display:flex;align-items:center;gap:16px;padding:0 16px;background:var(--bg-bar);border-bottom:1px solid var(--hairline)}
.acc{display:inline-flex;align-items:center;gap:7px;font:500 12.5px var(--font);color:var(--bright);white-space:nowrap;letter-spacing:-.01em}
.acc svg{color:var(--muted)}
.acc.warn{color:var(--amber)}
.acc.warn svg{color:var(--amber)}
.vdiv{width:1px;height:16px;background:var(--hairline);flex-shrink:0}
.sp{flex:1}
.tabs{display:inline-flex;align-items:stretch;height:100%;gap:4px}
.tabs button{position:relative;border:0;background:transparent;color:var(--muted);padding:0 10px;cursor:pointer;font-size:12.5px;font-weight:500;white-space:nowrap;transition:color .14s;display:inline-flex;align-items:center}
.tabs button:hover{color:var(--bright)}
.tabs button.on{color:var(--bright)}
.tabs button.on::after{content:"";position:absolute;left:8px;right:8px;bottom:0;height:2px;background:var(--accent);border-radius:2px 2px 0 0}

/* Buttons — clean borderless / tonal */
.btn{height:28px;padding:0 11px;border-radius:6px;border:0;background:var(--surface);color:var(--bright);cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;font-size:12px;font-weight:500;transition:background .14s,color .14s,transform .08s}
.btn:hover{background:var(--surface-hover)}
.btn:active:not(:disabled){transform:translateY(.5px)}
.btn.primary{background:var(--accent);color:#fff}
.btn.primary:hover{background:var(--accent2)}
.btn.amber{background:rgba(245,158,11,.15);color:var(--amber)}
.btn.amber:hover{background:rgba(245,158,11,.24)}
.btn.ghost{background:transparent;color:var(--muted)}
.btn.ghost:hover{background:var(--surface);color:var(--bright)}
.btn.icon{width:28px;padding:0;justify-content:center}
.btn:disabled{opacity:.38;cursor:default}
.top-acts{display:inline-flex;align-items:center;gap:4px}
kbd{font:10px var(--mono);opacity:.75;padding:1px 4px;border-radius:3px;background:rgba(255,255,255,.14)}

/* Main split — edge-to-edge */
.work{flex:1;display:flex;min-height:0}
.left{width:324px;min-width:250px;display:flex;flex-direction:column;overflow:hidden;background:var(--bg-list);border-right:1px solid var(--hairline)}
.search{padding:10px 12px;position:relative;display:flex;align-items:center;border-bottom:1px solid var(--hairline-soft)}
.search svg{position:absolute;left:22px;color:var(--dim);pointer-events:none}
.search input.in{padding-left:30px}
input.in,select.in{width:100%;height:30px;padding:0 10px;border-radius:6px;border:0;background:var(--surface);color:var(--bright);outline:none;font-size:12.5px;transition:background .14s,box-shadow .14s}
input.in::placeholder{color:var(--dim)}
.in:focus{background:var(--surface-hover);box-shadow:var(--ring)}

/* Mail list — flat rows, no card borders */
.mlist{flex:1;overflow:auto}
.mitem{position:relative;padding:11px 16px;cursor:pointer;display:flex;flex-direction:column;gap:3px;transition:background .1s}
.mitem::after{content:"";position:absolute;left:16px;right:16px;bottom:0;height:1px;background:var(--hairline-soft)}
.mitem:last-child::after,.mitem.on::after{opacity:0}
.mitem:hover{background:var(--hover)}
.mitem.on{background:var(--sel);box-shadow:inset 2px 0 0 var(--accent)}
.mitem .r1{display:flex;align-items:center;gap:8px}
.mitem .from{font-size:12px;font-weight:500;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
.mitem.on .from{color:var(--soft)}
.mitem .dt{font:11px var(--mono);font-variant-numeric:tabular-nums;color:var(--dim);flex-shrink:0}
.mitem .subj{font-size:13px;font-weight:600;color:var(--bright);letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mitem .attline{display:flex;align-items:center;gap:5px;font-size:11.5px;color:var(--muted);margin-top:2px;min-width:0}
.mitem .attline span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mitem .attline.arc{color:var(--amber)}
.mfoot{padding:7px 16px;border-top:1px solid var(--hairline);display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--dim)}

/* Reader — full-bleed editorial layout */
.right{flex:1;display:flex;flex-direction:column;min-width:0;overflow:hidden;background:var(--bg)}
.rhead{padding:18px 28px 15px;border-bottom:1px solid var(--hairline);background:var(--bg-head);display:flex;flex-direction:column;gap:8px}
.rtop{display:flex;align-items:flex-start;gap:16px}
.rsubj{font-size:18px;font-weight:600;letter-spacing:-.02em;color:var(--bright);line-height:1.3;flex:1;word-break:break-word}
.rmeta{display:flex;align-items:baseline;justify-content:space-between;gap:12px;font-size:12.5px;color:var(--muted);flex-wrap:wrap}
.rmeta .rsender{display:inline-flex;align-items:baseline;gap:6px;min-width:0;flex-wrap:wrap}
.rmeta .rfrom{color:var(--bright);font-weight:500;font-size:13px}
.rmeta .remail{color:var(--muted);font-weight:400;font-size:12px}
.rmeta .rsub{font:11.5px var(--mono);font-variant-numeric:tabular-nums;color:var(--dim);flex-shrink:0}
.racts{display:flex;gap:6px;flex-wrap:wrap;flex-shrink:0}

/* Attachment strip — borderless tonal chips */
.atts{padding:10px 28px;border-bottom:1px solid var(--hairline);display:flex;flex-wrap:wrap;gap:8px;background:var(--bg-att)}
.att{display:inline-flex;align-items:center;gap:8px;padding:5px 6px 5px 8px;border-radius:6px;background:var(--surface);max-width:100%}
.att .ext{font:700 9.5px var(--mono);letter-spacing:.04em;padding:2px 6px;border-radius:4px;background:rgba(96,165,250,.14);color:var(--soft);flex-shrink:0}
.att .ext.arc{color:var(--amber);background:rgba(245,158,11,.15)}
.att .ext.pdf{color:#f87171;background:rgba(239,68,68,.14)}
.att .ext.xls{color:#34d399;background:rgba(16,185,129,.14)}
.att .aname{font:500 12.5px var(--font);color:var(--bright);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:420px}
.att .asize{font:11px var(--mono);color:var(--dim);flex-shrink:0;margin-right:2px}
.att .abtn{height:24px;padding:0 9px;font-size:11.5px;border-radius:5px}

/* Full-bleed reading canvas — soothing matte surface, zero outer gap */
.rbody{flex:1;min-height:0;overflow:auto;padding:0;margin:0;background:var(--paper);display:flex;flex-direction:column}
.paper{flex:1;min-height:100%;width:100%;background:var(--paper);color:var(--paper-text);display:flex;flex-direction:column}
.paper iframe{display:block;width:100%;flex:1;min-height:100%;border:0;background:var(--paper)}
.paper .rtext{padding:20px 28px;flex:1;white-space:pre-wrap;word-break:break-word;font:13.5px/1.7 var(--font);color:var(--paper-text)}
.paper .quote{margin-top:16px;padding:12px 16px;border-left:2px solid var(--paper-quote-border);background:var(--paper-quote-bg);color:var(--paper-muted);font-size:12.5px}

.empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:var(--dim);padding:24px;text-align:center}
.hide{display:none!important}

/* Modals */
@keyframes modalIn{from{opacity:0;transform:translateY(6px) scale(.985)}to{opacity:1;transform:none}}
.mask{position:fixed;inset:0;background:rgba(0,0,0,.55);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;z-index:9}
.dlg{width:640px;max-width:94vw;background:var(--elev);border-radius:10px;padding:18px 20px;box-shadow:0 24px 64px rgba(0,0,0,.55),0 0 0 1px var(--hairline);animation:modalIn .14s ease-out}
.dlg .mhead{display:flex;align-items:center;gap:8px;margin-bottom:14px}
.dlg h3{font-size:15px;font-weight:600;color:var(--bright);margin:0;letter-spacing:-.01em}
.dlg .mgrid{display:flex;flex-direction:column;gap:8px}
.dlg .mrow{display:flex;align-items:center;gap:8px;min-width:0}
.dlg .mrow>span{width:68px;flex:0 0 68px;font-size:12px;color:var(--muted)}
.dlg .mrow input,.dlg .mrow select{flex:1;width:0;min-width:0;height:30px;background:var(--surface);color:var(--bright);border:0;border-radius:6px;padding:0 10px;font:12.5px var(--font);outline:0;transition:background .14s,box-shadow .14s}
.dlg .mrow input:focus,.dlg .mrow select:focus,.dlg textarea:focus{background:var(--surface-hover);box-shadow:var(--ring)}
.dlg .m2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.dlg .m3{display:grid;grid-template-columns:1fr 122px 108px;gap:8px;align-items:center}
.dlg .mchk{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);cursor:pointer;user-select:none}
.dlg .mchk input{width:auto;height:auto;margin:0}
.dlg .msep{border-top:1px solid var(--hairline);margin:6px 0 2px;padding-top:10px;font-size:11.5px;font-weight:600;color:var(--muted);display:flex;align-items:center;justify-content:space-between}
.rbox{border-radius:6px;background:var(--surface);max-height:114px;overflow:auto;padding:4px}
.rrow{display:flex;align-items:center;gap:7px;height:28px;padding:0 8px;border-radius:5px;font-size:12px}
.rrow:hover{background:var(--hover)}
.rrow input[type=checkbox]{margin:0;cursor:pointer;flex:0 0 auto}
.rrow .rname{font-weight:500;color:var(--bright);white-space:nowrap}
.rrow .rsum{flex:1;color:var(--dim);font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rrow .ract{border:0;background:transparent;color:var(--muted);cursor:pointer;width:22px;height:22px;border-radius:4px;display:grid;place-items:center}
.rrow .ract:hover{background:var(--surface-hover);color:var(--bright)}
.rrow .ract.del:hover{color:var(--red)}
.redit{border-radius:6px;background:var(--surface);padding:9px;display:flex;flex-direction:column;gap:7px;box-shadow:inset 2px 0 0 var(--accent)}
.redit .acts3{display:flex;align-items:center;gap:8px;justify-content:flex-end}
.dlg textarea{width:100%;height:195px;resize:vertical;background:var(--surface);color:var(--bright);border:0;border-radius:6px;padding:10px 12px;font:12.5px/1.6 var(--mono);outline:0;margin-top:4px;transition:background .14s,box-shadow .14s}
.dlg .mstat{min-height:18px;margin-top:6px;font-size:12px;color:var(--muted)}
.dlg .mstat.err{color:#f48771}.dlg .mstat.ok{color:#89d185}
.dlg .acts2{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:12px}

/* Toast & spinner */
.toast{position:fixed;right:18px;bottom:18px;background:var(--elev);border-radius:8px;padding:9px 14px;display:none;align-items:center;gap:10px;box-shadow:0 12px 32px rgba(0,0,0,.45),0 0 0 1px var(--hairline);z-index:20;font-size:12.5px}
.toast.show{display:flex;animation:modalIn .14s ease-out}
@keyframes fboSpin{to{transform:rotate(360deg)}}
.spin{display:inline-block;width:12px;height:12px;border:2px solid currentColor;border-top-color:transparent;border-radius:50%;animation:fboSpin .7s linear infinite;vertical-align:-2px;flex-shrink:0}
.statebar{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--soft)}
</style></head><body>
<div class="app">
  <div class="top">
    <span class="acc" id="accPill"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3.5" width="12" height="9" rx="1.5"/><path d="m2.5 4.5 5.5 4 5.5-4"/></svg><span id="accText">FBO Mail</span></span>
    <span class="vdiv"></span>
    <div class="tabs" id="filterTabs">
      <button type="button" data-f="all" class="on">Tất cả</button>
      <button type="button" data-f="att">Có đính kèm</button>
    </div>
    <span class="sp"></span>
    <span id="state" class="statebar"></span>
    <div class="top-acts">
      <button type="button" class="btn primary" id="bCompose"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M11.5 2.5 13.5 4.5 5.5 12.5 2.5 13.5 3.5 10.5z"/></svg>Soạn mail</button>
      <button type="button" class="btn ghost" id="bOpenDir" title="Mở thư mục tải về"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h3l1.5 1.5h4.5A1.5 1.5 0 0 1 14 6v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5z"/></svg>Downloads</button>
      <button type="button" class="btn ghost" id="bRefresh" title="Tải lại hộp thư"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 8a5.5 5.5 0 1 1-1.4-3.7"/><path d="M13.5 2.5v2.5H11"/></svg>Refresh</button>
      <button type="button" class="btn ghost" id="bCfg" title="Cấu hình SMTP / IMAP / Bộ lọc"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="2.2"/><path d="M8 2v1.3M8 12.7V14M2 8h1.3M12.7 8H14M3.8 3.8l.9.9M11.3 11.3l.9.9M12.2 3.8l-.9.9M4.7 11.3l-.9.9"/></svg>Cấu hình</button>
      <button type="button" class="btn ghost icon" id="bTheme" title="Đổi giao diện sáng / tối"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="3"/><path d="M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M12.4 3.6l-1 1M4.6 11.4l-1 1"/></svg></button>
    </div>
  </div>
  <div class="work">
    <div class="left">
      <div class="search"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14"/></svg><input class="in" id="q" placeholder="Tìm tiêu đề, người gửi, file đính kèm…"></div>
      <div class="mlist" id="mlist"></div>
      <div class="mfoot"><span id="mcount">0 thư</span><button type="button" class="btn ghost" id="bMore" style="height:23px;font-size:11.5px;padding:0 8px">Tải thêm</button></div>
    </div>
    <div class="right" id="reader">
      <div class="empty" id="emptyState">
        <svg width="36" height="36" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" style="opacity:.35"><rect x="2" y="3.5" width="12" height="9" rx="1.5"/><path d="m2.5 4.5 5.5 4 5.5-4"/></svg>
        <div id="emptyMsg">Chọn một mail bên trái để xem nội dung và tải file đính kèm</div>
      </div>
      <div id="mailView" class="hide" style="display:flex;flex-direction:column;flex:1;min-height:0">
        <div class="rhead">
          <div class="rtop">
            <div class="rsubj" id="vSubj"></div>
            <div class="racts">
              <button type="button" class="btn" id="vReply"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 4.5 3 8l3.5 3.5"/><path d="M3 8h6.5a3.5 3.5 0 0 1 3.5 3.5V12"/></svg>Trả lời</button>
              <button type="button" class="btn amber hide" id="vExtractAll"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.5v7.5M5 7l3 3 3-3M3 13h10"/></svg>Tải &amp; giải nén</button>
              <button type="button" class="btn primary hide" id="vDownAll"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.5v7.5M5 7l3 3 3-3M3 13h10"/></svg>Tải tất cả</button>
            </div>
          </div>
          <div class="rmeta" id="vMeta"></div>
        </div>
        <div class="atts hide" id="vAtts"></div>
        <div class="rbody"><div class="paper" id="vPaper"></div></div>
      </div>
    </div>
  </div>
</div>

<div class="mask hide" id="composeMask"><div class="dlg">
  <div class="mhead"><h3 id="cTitle">Soạn mail</h3><span class="sp"></span><button type="button" class="btn ghost icon" id="cClose">✕</button></div>
  <div class="mgrid">
    <div class="mrow"><span>To</span><input id="cTo" placeholder="khoand@fast.com.vn" autocomplete="off"></div>
    <div class="m2">
      <div class="mrow"><span>Cc</span><input id="cCc" placeholder="Tùy chọn" autocomplete="off"></div>
      <div class="mrow"><span>Bcc</span><input id="cBcc" placeholder="Tùy chọn" autocomplete="off"></div>
    </div>
    <div class="mrow"><span>Subject</span><input id="cSubj" autocomplete="off"></div>
  </div>
  <textarea id="cBody" spellcheck="false"></textarea>
  <div class="mstat" id="cStat"></div>
  <div class="acts2"><button type="button" class="btn" id="cCancel">Đóng</button><button type="button" class="btn primary" id="cSend">Gửi mail <kbd>Ctrl+↵</kbd></button></div>
</div></div>

<div class="mask hide" id="cfgMask"><div class="dlg">
  <div class="mhead"><h3>Cấu hình FBO Mail</h3><span class="sp"></span><button type="button" class="btn ghost icon" id="cfgClose">✕</button></div>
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
      <div class="mrow"><span style="width:46px;flex:0 0 46px">Chu kỳ</span><input id="mcWatchSec" type="number" min="15" max="3600" placeholder="45"></div>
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
    <div class="mrow"><span>Thư mục</span><input id="mcDownDir" placeholder="Downloads" autocomplete="off"><button type="button" class="btn ghost" id="mcPickDir" title="Chọn thư mục tải về" style="height:29px;padding:0 8px">…</button></div>
  </div>
  <div class="mstat" id="mcStat"></div>
  <div class="acts2"><button type="button" class="btn ghost" id="mcTest">Test kết nối</button><span class="sp"></span><button type="button" class="btn" id="mcCancel">Đóng</button><button type="button" class="btn primary" id="mcSave">Lưu cấu hình</button></div>
</div></div>

<div class="toast" id="toast"><span id="tmsg"></span></div>

<script>
const api=acquireVsCodeApi();
const settings=${JSON.stringify(settings).replace(/</g,"\\u003c")};
const post=(type,data)=>api.postMessage(Object.assign({type},data));
const $=id=>document.getElementById(id);
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CLIP_SVG='<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 7.5 7.8 13.2a3.5 3.5 0 0 1-5-5l6-6a2.3 2.3 0 0 1 3.3 3.3l-5.8 5.8a1.1 1.1 0 0 1-1.6-1.6l5-5"/></svg>';
function extBadge(name,isArc){
  const ext=(String(name||'').split('.').pop()||'').toUpperCase().slice(0,4)||'FILE';
  const cls=isArc?' arc':ext==='PDF'?' pdf':/^XLS|CSV/.test(ext)?' xls':'';
  return '<span class="ext'+cls+'">'+esc(ext)+'</span>';
}

let messages=[],curUid=0,cfg=null,filterMode='all',limit=25,busy=false,dlBusy=false,dlBtn=null,dlBtnHtml='',timer,editRules=[],editRuleIdx=-1;
function setBusyState(text){
  $('state').innerHTML=text?'<span class="spin"></span><span>'+esc(text)+'</span>':'';
}
function setDlButtonsDisabled(on){
  $('vExtractAll').disabled=on;$('vDownAll').disabled=on;
  $('vAtts').querySelectorAll('button').forEach(b=>b.disabled=on);
}

function applyTheme(t){
  document.documentElement.setAttribute('data-theme',t==='light'?'light':'dark');
}
applyTheme(settings.theme||'dark');
$('bTheme').onclick=()=>{
  const next=document.documentElement.getAttribute('data-theme')==='light'?'dark':'light';
  applyTheme(next);post('saveTheme',{theme:next});
  if(curUid)renderReader();
};

function toast(m){
  $('tmsg').textContent=m;$('toast').classList.add('show');
  clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('show'),4000);
}
function fmtSize(b){
  const n=Number(b)||0;
  if(n<1024)return n+' B';
  if(n<1048576)return (n/1024).toFixed(1)+' KB';
  return (n/1048576).toFixed(2)+' MB';
}
function fmtDate(iso){
  if(!iso)return '';
  const d=new Date(iso);if(Number.isNaN(d.getTime()))return '';
  const p=v=>String(v).padStart(2,'0');
  return p(d.getDate())+'/'+p(d.getMonth()+1)+' '+p(d.getHours())+':'+p(d.getMinutes());
}
function matchesRule(m,r){
  if(!r)return true;
  if(r.hasAttachment&&!(m.attachments&&m.attachments.length))return false;
  if(r.from){
    const ss=r.from.split(/[,;\n]+/).map(s=>s.trim().toLowerCase()).filter(Boolean);
    const fh=((m.fromName||'')+' '+(m.fromEmail||'')).toLowerCase();
    if(ss.length&&!ss.some(s=>fh.includes(s)))return false;
  }
  if(r.keyword){
    const ks=r.keyword.split(/[,;\n]+/).map(s=>s.trim().toLowerCase()).filter(Boolean);
    const hay=((m.subject||'')+'\n'+(m.fromName||'')+'\n'+(m.fromEmail||'')).toLowerCase();
    if(ks.length&&!ks.some(k=>hay.includes(k)))return false;
  }
  return true;
}
function renderFilterTabs(){
  const rules=(cfg&&cfg.watchRules)||[];
  const tabs=[{id:'all',label:'Tất cả'},{id:'att',label:'Có đính kèm'}].concat(
    rules.map(r=>({id:'rule:'+r.id,label:r.name||'Bộ lọc'}))
  );
  if(!tabs.some(t=>t.id===filterMode))filterMode='all';
  $('filterTabs').innerHTML=tabs.map(t=>'<button type="button" data-f="'+esc(t.id)+'" class="'+(t.id===filterMode?'on':'')+'">'+esc(t.label)+'</button>').join('');
}
function visibleMessages(){
  const q=$('q').value.trim().toLowerCase();
  const activeRule=filterMode.startsWith('rule:')?((cfg&&cfg.watchRules)||[]).find(r=>'rule:'+r.id===filterMode):null;
  return messages.filter(m=>{
    if(filterMode==='att'&&!(m.attachments&&m.attachments.length))return false;
    if(activeRule&&!matchesRule(m,activeRule))return false;
    if(!q)return true;
    const atts=(m.attachments||[]).map(a=>a.filename).join(' ');
    return (m.subject+' '+m.fromName+' '+m.fromEmail+' '+atts).toLowerCase().includes(q);
  });
}
function renderList(){
  const list=visibleMessages();
  $('mcount').textContent=list.length+' / '+messages.length+' thư';
  if(!list.length){
    $('mlist').innerHTML='<div class="empty" style="padding:28px 12px;font-size:12px">'+(busy?'Đang tải hộp thư…':'Không có thư phù hợp')+'</div>';
    return;
  }
  $('mlist').innerHTML=list.map(m=>{
    const atts=m.attachments||[];
    const hasArc=atts.some(a=>a.isArchive);
    const attText=atts.length?(atts[0].filename+(atts.length>1?' (+'+(atts.length-1)+')':'')):'';
    return '<div class="mitem'+(m.uid===curUid?' on':'')+'" data-u="'+m.uid+'">'
      +'<div class="r1"><span class="from">'+esc(m.fromName||m.fromEmail||'(Không rõ)')+'</span><span class="dt">'+esc(fmtDate(m.date))+'</span></div>'
      +'<div class="subj" title="'+esc(m.subject)+'">'+esc(m.subject)+'</div>'
      +(attText?'<div class="attline'+(hasArc?' arc':'')+'" title="'+esc(atts.map(a=>a.filename).join(', '))+'">'+CLIP_SVG+'<span>'+esc(attText)+'</span></div>':'')
      +'</div>';
  }).join('');
}
function formatPlainBody(text){
  const s=String(text||'').replace(/^[\s\u00A0]+/,'')||'(Nội dung trống)';
  const idx=s.search(/\n(?=From:\s.+?\nSent:\s)/i);
  if(idx>0){
    return '<div class="rtext">'+esc(s.slice(0,idx).trim())+'<div class="quote">'+esc(s.slice(idx).trim())+'</div></div>';
  }
  return '<div class="rtext">'+esc(s)+'</div>';
}
function parseRgb(str){
  const m=String(str||'').match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if(!m)return null;
  return {r:+m[1],g:+m[2],b:+m[3],a:m[4]===undefined?1:+m[4]};
}
function relLum(c){return (0.299*c.r+0.587*c.g+0.114*c.b)/255}
function trimLeadingBlanks(root){
  if(!root)return;
  const keepTag=t=>/^(IMG|SVG|HR|TABLE|IFRAME|VIDEO|CANVAS)$/.test(t);
  const isEmptyEl=el=>!el.querySelector('img,svg,hr,table,iframe')&&!(el.textContent||'').replace(/[\s\u00A0\u200B\uFEFF]+/g,'');
  let guard=0;
  while(root.firstChild&&guard++<80){
    const n=root.firstChild;
    if(n.nodeType===3){
      if(!(n.nodeValue||'').replace(/[\s\u00A0\u200B\uFEFF]+/g,'')){n.remove();continue}
      break;
    }
    if(n.nodeType===1){
      if(n.tagName==='BR'){n.remove();continue}
      if(!keepTag(n.tagName)&&isEmptyEl(n)){n.remove();continue}
      if(/^(DIV|SECTION|ARTICLE|BLOCKQUOTE|SPAN|P)$/.test(n.tagName)){
        trimLeadingBlanks(n);
        if(isEmptyEl(n)){n.remove();continue}
      }
      n.style.marginTop='0';
      if(n.tagName==='DIV'||n.tagName==='P')n.style.paddingTop='0';
      break;
    }
    n.remove();
  }
}
function adaptDarkHtml(doc){
  const win=doc.defaultView;if(!win)return;
  for(const el of doc.body.querySelectorAll('*')){
    if(el.tagName==='IMG'||el.tagName==='SVG')continue;
    const cs=win.getComputedStyle(el);
    const bg=parseRgb(cs.backgroundColor);
    if(bg&&bg.a>0.5){
      const lum=relLum(bg);
      const sat=Math.max(bg.r,bg.g,bg.b)-Math.min(bg.r,bg.g,bg.b);
      if(lum>0.96&&sat<18){
        // Nền trắng thuần -> trong suốt để ăn nền dark
        el.style.setProperty('background-color','transparent','important');
      }else if(lum>0.76){
        // Nền xám/kem nhạt (vd header bảng, dòng tổng, box highlight) -> giữ khối bằng nền tối nổi nhẹ
        const tint=sat>25?('rgba('+bg.r+','+bg.g+','+bg.b+',.16)'):'rgba(255,255,255,.07)';
        el.style.setProperty('background-color',tint,'important');
      }
    }
    const fg=parseRgb(cs.color);
    if(fg&&fg.a>0.2){
      const lum=relLum(fg);
      const sat=Math.max(fg.r,fg.g,fg.b)-Math.min(fg.r,fg.g,fg.b);
      if(sat<40&&lum<0.5){
        // Chữ đen / xám đậm -> sáng dịu dễ đọc trên nền tối
        el.style.setProperty('color','#D6DAE3','important');
      }else if(sat>=40&&lum<0.52){
        // Giữ nguyên sắc thái màu nhấn của mail (đỏ, xanh dương, xanh lá, cam) nhưng làm sáng để nổi trên nền tối
        const isRed=fg.r>fg.g+40&&fg.r>fg.b+40;
        const isBlue=fg.b>fg.r+30&&fg.b>=fg.g;
        const isGreen=fg.g>fg.r+25&&fg.g>fg.b+15;
        const mapped=isRed?'#F87171':isBlue?'#60A5FA':isGreen?'#34D399':'#FBBF24';
        el.style.setProperty('color',mapped,'important');
      }
    }
    if(el.tagName==='TABLE'||el.tagName==='TD'||el.tagName==='TH'||el.tagName==='HR'){
      for(const side of ['Top','Right','Bottom','Left']){
        const bw=parseFloat(cs['border'+side+'Width']);
        if(!bw)continue;
        const bc=parseRgb(cs['border'+side+'Color']);
        if(bc&&bc.a>0.2){
          const lum=relLum(bc);
          const sat=Math.max(bc.r,bc.g,bc.b)-Math.min(bc.r,bc.g,bc.b);
          if(sat<35&&(lum<0.35||lum>0.68)){
            el.style.setProperty('border-'+side.toLowerCase()+'-color','rgba(255,255,255,.15)','important');
          }
        }
      }
    }
  }
}
function renderReader(){
  const m=messages.find(x=>x.uid===curUid);
  $('emptyState').classList.toggle('hide',!!m);
  $('mailView').classList.toggle('hide',!m);
  if(!m)return;
  $('vSubj').textContent=m.subject;
  const sender=m.fromName||m.fromEmail||'(Không rõ)';
  const dt=m.date?new Date(m.date).toLocaleString('vi-VN'):'';
  $('vMeta').innerHTML='<div class="rsender">'
    +'<span class="rfrom">'+esc(sender)+'</span>'
    +(m.fromEmail&&m.fromEmail!==sender?'<span class="remail">&lt;'+esc(m.fromEmail)+'&gt;</span>':'')
    +'</div>'
    +(dt?'<span class="rsub">'+esc(dt)+'</span>':'');
  const atts=m.attachments||[];
  const hasArc=atts.some(a=>a.isArchive);
  $('vExtractAll').classList.toggle('hide',!(hasArc&&atts.length>1));
  $('vDownAll').classList.toggle('hide',!(atts.length>1));
  $('vAtts').classList.toggle('hide',!atts.length);
  $('vAtts').innerHTML=atts.map(a=>'<div class="att">'+extBadge(a.filename,a.isArchive)
    +'<span class="aname" title="'+esc(a.filename)+'">'+esc(a.filename)+'</span>'
    +'<span class="asize">'+fmtSize(a.size)+'</span>'
    +'<button type="button" class="btn ghost abtn" data-act="down" data-idx="'+a.index+'">Tải</button>'
    +(a.isArchive?'<button type="button" class="btn amber abtn" data-act="ext" data-idx="'+a.index+'">Tải &amp; giải nén</button>':'')
    +'</div>').join('');
  const paper=$('vPaper');
  if(m.html){
    const isDark=document.documentElement.getAttribute('data-theme')!=='light';
    const bg=isDark?'#1B1D23':'#FAF9F5';
    const fg=isDark?'#D6DAE3':'#1F2937';
    const lnk=isDark?'#60A5FA':'#2563EB';
    const qBg=isDark?'rgba(255,255,255,.03)':'rgba(15,23,42,.035)';
    const qBd=isDark?'rgba(255,255,255,.14)':'rgba(15,23,42,.15)';
    const qFg=isDark?'#8E96A8':'#475569';
    const doc='<!DOCTYPE html><html><head><meta charset="UTF-8"><base target="_blank"><style>'
      +'html,body{min-height:100%;margin:0;padding:0;background:'+bg+'!important;color:'+fg+'}'
      +'body{padding:20px 28px;box-sizing:border-box;font:13.5px/1.68 "Inter","Segoe UI",Arial,sans-serif;word-break:break-word}'
      +'p:first-child,div:first-child{margin-top:0}'
      +'img{max-width:100%;height:auto}table{max-width:100%;border-collapse:collapse}a{color:'+lnk+'}'
      +'blockquote{margin:12px 0;padding:8px 14px;border-left:2px solid '+qBd+';color:'+qFg+';background:'+qBg+'}'
      +'</style></head><body>'+m.html+'</body></html>';
    const fr=document.createElement('iframe');
    fr.setAttribute('sandbox','allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    fr.srcdoc=doc;
    fr.onload=()=>{
      try{
        const d=fr.contentDocument;
        if(d&&d.body){
          trimLeadingBlanks(d.body);
          if(isDark)adaptDarkHtml(d);
          const h=d.documentElement?d.documentElement.scrollHeight:0;
          if(h>fr.clientHeight)fr.style.height=(h+16)+'px';
        }
      }catch{}
    };
    paper.innerHTML='';paper.appendChild(fr);
  }else{
    paper.innerHTML=formatPlainBody(m.text);
  }
}
function selectMail(uid){curUid=uid;renderList();renderReader()}

function updateAccPill(){
  const p=$('accPill'),t=$('accText');
  if(cfg&&cfg.user&&cfg.hasPassword){t.textContent=cfg.user;p.className='acc'}
  else{t.textContent='Chưa cấu hình mail';p.className='acc warn'}
}
function ruleSummary(r){
  const parts=[];
  if(r.keyword)parts.push(r.keyword);
  if(r.from)parts.push('từ '+r.from);
  if(r.hasAttachment)parts.push('đính kèm');
  return parts.length?parts.join(' · '):'Tất cả mail mới';
}
function renderRuleList(){
  if(!editRules.length){
    $('mcRuleList').innerHTML='<div style="padding:8px;font-size:11.5px;color:var(--dim);text-align:center">Chưa có bộ lọc nào — bấm "+ Thêm bộ lọc"</div>';
    return;
  }
  $('mcRuleList').innerHTML=editRules.map((r,i)=>'<div class="rrow" data-i="'+i+'">'
    +'<input type="checkbox" data-act="tog"'+(r.enabled?' checked':'')+' title="Bật / tắt bộ lọc này">'
    +'<span class="rname">'+esc(r.name)+'</span>'
    +'<span class="rsum" title="'+esc(ruleSummary(r))+'">'+esc(ruleSummary(r))+'</span>'
    +'<button type="button" class="ract" data-act="edit" title="Sửa">✎</button>'
    +'<button type="button" class="ract del" data-act="del" title="Xóa">×</button>'
    +'</div>').join('');
}
function openRuleEditor(idx){
  editRuleIdx=idx;
  const r=idx>=0?editRules[idx]:{name:'',from:'',keyword:'',hasAttachment:false};
  $('mrName').value=r.name||'';$('mrFrom').value=r.from||'';$('mrKw').value=r.keyword||'';$('mrAtt').checked=!!r.hasAttachment;
  $('mcRuleEdit').classList.remove('hide');$('mrName').focus();
}
function commitRuleEditor(){
  const name=$('mrName').value.trim()||('Bộ lọc '+(editRules.length+1));
  const next={
    id:editRuleIdx>=0&&editRules[editRuleIdx]?editRules[editRuleIdx].id:'r_'+Date.now().toString(36),
    name,from:$('mrFrom').value.trim(),keyword:$('mrKw').value.trim(),hasAttachment:$('mrAtt').checked,
    enabled:editRuleIdx>=0&&editRules[editRuleIdx]?editRules[editRuleIdx].enabled:true
  };
  if(editRuleIdx>=0)editRules[editRuleIdx]=next;else editRules.push(next);
  editRuleIdx=-1;$('mcRuleEdit').classList.add('hide');renderRuleList();
}
function openCfg(){
  const c=cfg||{};
  $('mcUser').value=c.user||'';$('mcFromName').value=c.fromName||'';
  $('mcPass').value='';$('mcPass').placeholder=c.hasPassword?'Đã lưu mật khẩu (để trống nếu không đổi)':'Nhập mật khẩu mail (lưu mã hóa VS Code)';
  $('mcDefTo').value=c.defaultTo||'';$('mcDefCc').value=c.defaultCc||'';$('mcDefBcc').value=c.defaultBcc||'';
  $('mcHost').value=c.host||'mail.fast.com.vn';$('mcPort').value=c.port||465;$('mcSecure').checked=c.secure!==false;
  $('mcImapHost').value=c.imapHost||c.host||'mail.fast.com.vn';$('mcImapPort').value=c.imapPort||993;$('mcSaveSent').checked=c.saveToSent!==false;
  $('mcWatchOn').checked=c.watchEnabled!==false;$('mcWatchSec').value=c.watchIntervalSec||45;
  editRules=(c.watchRules||[]).map(r=>Object.assign({},r));editRuleIdx=-1;
  $('mcRuleEdit').classList.add('hide');renderRuleList();
  $('mcDownDir').value=c.downloadDir||'';
  $('mcStat').textContent='';$('mcStat').className='mstat';
  $('cfgMask').classList.remove('hide');$('mcUser').focus();
}
function readCfgForm(){
  if(!$('mcRuleEdit').classList.contains('hide'))commitRuleEditor();
  return {
    user:$('mcUser').value.trim(),fromName:$('mcFromName').value.trim(),password:$('mcPass').value,
    defaultTo:$('mcDefTo').value.trim(),defaultCc:$('mcDefCc').value.trim(),defaultBcc:$('mcDefBcc').value.trim(),
    host:$('mcHost').value.trim()||'mail.fast.com.vn',port:Number($('mcPort').value)||465,secure:$('mcSecure').checked,
    imapHost:$('mcImapHost').value.trim()||$('mcHost').value.trim()||'mail.fast.com.vn',imapPort:Number($('mcImapPort').value)||993,saveToSent:$('mcSaveSent').checked,
    watchEnabled:$('mcWatchOn').checked,watchIntervalSec:Number($('mcWatchSec').value)||45,
    watchRules:editRules,
    downloadDir:$('mcDownDir').value.trim()
  };
}
function openCompose(preset){
  if(!cfg||!cfg.user||!cfg.hasPassword){openCfg();return}
  $('cTitle').textContent=preset&&preset.title||'Soạn mail mới';
  $('cTo').value=(preset&&preset.to)||'';
  $('cCc').value=(preset&&preset.cc)||'';
  $('cBcc').value=(preset&&preset.bcc)||'';
  $('cSubj').value=(preset&&preset.subject)||'';
  $('cBody').value=(preset&&preset.body)||'';
  $('cStat').textContent='';$('cStat').className='mstat';
  $('cSend').disabled=false;
  $('composeMask').classList.remove('hide');
  ($('cTo').value?$('cBody'):$('cTo')).focus();
}
function sendCompose(){
  const to=$('cTo').value.trim(),cc=$('cCc').value.trim(),bcc=$('cBcc').value.trim(),subject=$('cSubj').value.trim(),text=$('cBody').value;
  if(!to){$('cStat').textContent='Vui lòng nhập người nhận (To).';$('cStat').className='mstat err';return}
  if(!subject){$('cStat').textContent='Vui lòng nhập tiêu đề (Subject).';$('cStat').className='mstat err';return}
  $('cSend').disabled=true;$('cStat').textContent='Đang gửi mail…';$('cStat').className='mstat';
  post('sendMail',{mail:{to,cc,bcc,subject,text}});
}

$('filterTabs').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  filterMode=b.dataset.f;
  [...$('filterTabs').children].forEach(x=>x.classList.toggle('on',x===b));
  renderList();
};
$('q').oninput=renderList;
$('mlist').onclick=e=>{
  const row=e.target.closest('.mitem');if(!row)return;
  selectMail(Number(row.dataset.u));
};
function startDownload(uid,attachmentIndex,extract,btn){
  if(dlBusy)return;
  dlBusy=true;dlBtn=btn||null;dlBtnHtml=dlBtn?dlBtn.innerHTML:'';
  setBusyState(extract?'Đang tải & giải nén…':'Đang tải file…');
  setDlButtonsDisabled(true);
  if(dlBtn)dlBtn.innerHTML='<span class="spin"></span> '+(extract?'Đang giải nén…':'Đang tải…');
  post('download',{uid,attachmentIndex,extract});
}
$('vAtts').onclick=e=>{
  const b=e.target.closest('button[data-act]');if(!b||!curUid)return;
  startDownload(curUid,Number(b.dataset.idx),b.dataset.act==='ext',b);
};
$('vExtractAll').onclick=function(){if(curUid)startDownload(curUid,-1,true,this)};
$('vDownAll').onclick=function(){if(curUid)startDownload(curUid,-1,false,this)};
$('vReply').onclick=()=>{
  const m=messages.find(x=>x.uid===curUid);if(!m)return;
  const subj=/^re:/i.test(m.subject)?m.subject:'RE: '+m.subject;
  openCompose({title:'Trả lời mail',to:m.fromEmail||'',subject:subj,body:'\n\n--- Mail gốc ---\n'+(m.text||'')});
};
$('bCompose').onclick=()=>openCompose({});
$('bOpenDir').onclick=()=>post('openDownloadDir');
$('bRefresh').onclick=()=>{busy=true;$('bRefresh').disabled=true;setBusyState('Đang tải hộp thư…');post('load',{limit})};
$('bMore').onclick=()=>{limit+=20;busy=true;$('bMore').disabled=true;setBusyState('Đang tải thêm…');post('load',{limit})};
$('bCfg').onclick=openCfg;
$('cClose').onclick=$('cCancel').onclick=()=>$('composeMask').classList.add('hide');
$('cSend').onclick=sendCompose;
$('cfgClose').onclick=$('mcCancel').onclick=()=>$('cfgMask').classList.add('hide');
$('mcPort').onchange=()=>{const p=Number($('mcPort').value);if(p===465)$('mcSecure').checked=true;else if(p===587)$('mcSecure').checked=false};
$('mcAddRule').onclick=()=>openRuleEditor(-1);
$('mrCancel').onclick=()=>{editRuleIdx=-1;$('mcRuleEdit').classList.add('hide')};
$('mrOk').onclick=commitRuleEditor;
$('mcRuleList').onclick=e=>{
  const row=e.target.closest('.rrow');if(!row)return;
  const i=Number(row.dataset.i),act=e.target.dataset.act;
  if(act==='tog'){editRules[i].enabled=e.target.checked}
  else if(act==='edit'){openRuleEditor(i)}
  else if(act==='del'){editRules.splice(i,1);if(editRuleIdx===i){editRuleIdx=-1;$('mcRuleEdit').classList.add('hide')}renderRuleList()}
};
$('mcPickDir').onclick=()=>post('pickDir');
$('mcSave').onclick=()=>{$('mcSave').disabled=true;$('mcStat').textContent='Đang lưu…';$('mcStat').className='mstat';post('saveConfig',{config:readCfgForm()})};
$('mcTest').onclick=()=>{$('mcTest').disabled=true;$('mcStat').textContent='Đang kiểm tra kết nối…';$('mcStat').className='mstat';post('testConfig',{config:readCfgForm()})};

document.addEventListener('keydown',e=>{
  if(!$('composeMask').classList.contains('hide')){
    if(e.key==='Escape')$('composeMask').classList.add('hide');
    else if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();sendCompose()}
    return;
  }
  if(!$('cfgMask').classList.contains('hide')){
    if(e.key==='Escape')$('cfgMask').classList.add('hide');
    return;
  }
});

window.addEventListener('message',({data:msg})=>{
  if(msg.type==='init'){
    cfg=msg.config;updateAccPill();renderFilterTabs();
    if(!cfg||!cfg.user||!cfg.hasPassword){
      $('emptyMsg').textContent='Chưa cấu hình tài khoản mail — bấm Cấu hình để thiết lập.';
      renderList();openCfg();
    }else{
      busy=true;setBusyState('Đang tải hộp thư…');renderList();
      post('load',{limit,focusUid:msg.focusUid||0});
    }
    return;
  }
  if(msg.type==='messages'){
    busy=false;$('bRefresh').disabled=false;$('bMore').disabled=false;setBusyState('');
    if(msg.error){toast('Lỗi tải hộp thư: '+msg.error);return}
    messages=msg.messages||[];
    if(msg.focusUid&&messages.some(x=>x.uid===msg.focusUid))curUid=msg.focusUid;
    else if(msg.selectLatest&&messages[0])curUid=messages[0].uid;
    else if(!messages.some(x=>x.uid===curUid))curUid=messages[0]?messages[0].uid:0;
    renderList();renderReader();
    return;
  }
  if(msg.type==='refresh'){
    if(busy)return;
    busy=true;$('bRefresh').disabled=true;setBusyState('Đang tải hộp thư…');
    post('load',{limit,selectLatest:!!msg.selectLatest});
    return;
  }
  if(msg.type==='incoming'){
    const list=msg.messages||[];
    if(!list.length)return;
    const seen=new Set(list.map(x=>x.uid));
    messages=list.concat(messages.filter(x=>!seen.has(x.uid)));
    renderList();
    return;
  }
  if(msg.type==='focusMail'){
    if(msg.message){
      const idx=messages.findIndex(x=>x.uid===msg.message.uid);
      if(idx>=0)messages[idx]=msg.message;else messages.unshift(msg.message);
      selectMail(msg.message.uid);
    }
    return;
  }
  if(msg.type==='dirPicked'){if(msg.dir)$('mcDownDir').value=msg.dir;return}
  if(msg.type==='configSaved'){
    $('mcSave').disabled=false;
    if(!msg.ok){$('mcStat').textContent=msg.error||'Lưu thất bại';$('mcStat').className='mstat err';return}
    cfg=msg.config;updateAccPill();renderFilterTabs();$('cfgMask').classList.add('hide');
    toast('Đã lưu cấu hình mail');
    busy=true;setBusyState('Đang tải hộp thư…');post('load',{limit});
    return;
  }
  if(msg.type==='testResult'){
    $('mcTest').disabled=false;
    if(msg.ok){$('mcStat').textContent='Kết nối thành công!'+(msg.sentFolder?' (Sent: '+msg.sentFolder+')':'');$('mcStat').className='mstat ok'}
    else{$('mcStat').textContent=msg.error||'Kết nối thất bại';$('mcStat').className='mstat err'}
    return;
  }
  if(msg.type==='sendResult'){
    $('cSend').disabled=false;
    if(!msg.ok){$('cStat').textContent=msg.error||'Gửi mail thất bại';$('cStat').className='mstat err';return}
    $('composeMask').classList.add('hide');
    toast('Đã gửi mail tới '+msg.to+(msg.savedToSent?' · đã lưu Sent':''));
    return;
  }
  if(msg.type==='downloadDone'){
    dlBusy=false;setBusyState('');
    if(dlBtn&&dlBtn.isConnected)dlBtn.innerHTML=dlBtnHtml;
    dlBtn=null;dlBtnHtml='';
    setDlButtonsDisabled(false);
    if(!msg.ok)toast('Lỗi tải file: '+(msg.error||''));
    else toast(msg.message||'Đã tải file');
    return;
  }
});

post('ready');
</script></body></html>`;
}

module.exports = { getMailPanelHtml };
