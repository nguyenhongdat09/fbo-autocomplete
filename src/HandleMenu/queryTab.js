// Tab Query của màn Handle Menu: CSS, khung HTML và script chạy trong webview.
const free = require("./queryFree");

const CODEMIRROR = {
    css: ["codemirror.css", "show-hint.css", "dialog.css"],
    js: ["codemirror.js", "sql.js", "show-hint.js", "dialog.js", "searchcursor.js", "search.js", "jump-to-line.js",
        "comment.js", "matchbrackets.js", "closebrackets.js", "active-line.js"]
};

const css = String.raw`
.work:not(.query) .qview{display:none}
.work.query>.left,.work.query .right>:not(.qview){display:none!important}
.qview{flex:1;min-height:0;display:flex;flex-direction:column}
.qbar{display:flex;align-items:center;gap:8px;min-height:45px;padding:6px 12px 6px 10px;border-bottom:1px solid var(--border)}
.qrun{display:grid;place-items:center;width:30px;height:28px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--green);cursor:pointer}
.qrun svg{width:16px;height:16px}.qrun:hover{background:var(--hover)}.qrun:disabled{color:var(--dim);opacity:.5;cursor:default}
.qsep{width:1px;height:18px;background:var(--border2);margin-right:2px}
.qcombo{position:relative;width:340px;max-width:50%}
.qcombo input{width:100%;height:30px;padding:0 12px 0 32px;background:var(--input);border:1px solid var(--border2);border-radius:8px;font:600 13px var(--mono);color:var(--bright);outline:0}
.qcombo input:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--sel)}
.qcombo>i{position:absolute;left:11px;top:5px;font-style:normal;color:var(--dim)}
.qdrop{position:absolute;z-index:8;top:35px;left:0;right:0;max-height:300px;overflow:auto;padding:4px;background:var(--elev);border:1px solid var(--border2);border-radius:9px;box-shadow:0 18px 40px rgba(0,0,0,.45);display:none}
.qdrop.on{display:block}
.qopt{display:flex;align-items:center;gap:10px;height:28px;padding:0 10px;border-radius:6px;cursor:pointer;font:12.5px var(--mono);color:var(--bright);white-space:nowrap}
.qopt.sel{background:var(--sel)}.qopt mark{background:none;color:var(--accent);font-weight:700}
.qopt em{margin-left:auto;font:normal 11px var(--vscode-font-family,sans-serif);color:var(--dim)}
.qper{display:flex;align-items:center;gap:6px;color:var(--dim)}
.qper input{width:88px;height:30px;text-align:center;background:var(--input);border:1px solid var(--border2);border-radius:7px;font:12.5px var(--mono);color:var(--bright);outline:0}
.qper input:focus{border-color:var(--accent)}
.qedit{flex:1;min-height:0;position:relative}
.qedit>.CodeMirror,.qgenbody>.CodeMirror{position:absolute;inset:0;height:auto}
.CodeMirror{background:transparent;color:var(--bright);font:13px/1.75 var(--mono)}
.CodeMirror-lines{padding:10px 0}.CodeMirror pre.CodeMirror-line,.CodeMirror pre.CodeMirror-line-like{padding:0 16px}
.CodeMirror-cursor{border-left-color:var(--bright)}
.CodeMirror-selected,.CodeMirror-focused .CodeMirror-selected{background:rgba(79,141,247,.3)}
/* cùng bộ màu với tab SQL: từ khóa, chuỗi, ghi chú; còn lại là màu chữ */
.cm-s-default .cm-keyword,.cm-s-default .cm-type,.cm-s-default .cm-builtin,.cm-s-default .cm-atom{color:var(--accent)}
.cm-s-default .cm-string{color:var(--amber)}
.cm-s-default .cm-comment{color:var(--dim);font-style:italic}
.cm-s-default .cm-number,.cm-s-default .cm-variable-2,.cm-s-default .cm-bracket{color:var(--text)}
.cm-s-default .cm-operator,.cm-s-default .cm-punctuation{color:var(--muted)}
.CodeMirror-hints{background:var(--elev);border:1px solid var(--border2);border-radius:8px;padding:4px;min-width:230px;box-shadow:0 14px 34px rgba(0,0,0,.45);font:12.5px var(--mono);z-index:20}
li.CodeMirror-hint{color:var(--bright);padding:4px 10px;border-radius:5px}
li.CodeMirror-hint em{float:right;margin-left:22px;font-style:normal;font-size:11px;color:var(--dim)}
li.CodeMirror-hint-active{background:var(--sel);color:var(--bright)}
.qgen{display:none;flex-direction:column;border-top:1px solid var(--border)}.qgen.on{display:flex}
.qgen header{display:flex;align-items:center;gap:8px;padding:4px 12px;cursor:pointer;color:var(--muted);font-size:12px;user-select:none}
.qgenbody{height:230px;max-height:35vh;position:relative;border-top:1px solid var(--border);opacity:.85}
.qgen.shut .qgenbody{display:none}
.qfoot{display:flex;flex-wrap:wrap;gap:16px;padding:6px 16px;border-top:1px solid var(--border);font-size:11px;color:var(--dim)}
.qkeys{margin-left:auto;cursor:help;text-decoration:underline dotted}
.qfoot kbd{font:10.5px var(--mono);color:var(--muted);border:1px solid var(--border2);border-radius:4px;padding:0 5px;margin-right:5px}
`;

const right = String.raw`<div class="qview">
  <div class="qbar">
    <button type="button" class="qrun" id="qRun" title="Chạy (F5)" aria-label="Chạy"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.8v10.4L13 8z" fill="currentColor"/></svg></button>
    <i class="qsep"></i>
    <div class="qcombo"><i>⌕</i><input id="qTable" spellcheck="false" autocomplete="off" placeholder="Tìm bảng, view…"><div class="qdrop" id="qDrop"></div></div>
    <span class="badge hide" id="qDb"></span>
    <div class="qdbs qonly" id="qDbs" title="Database chạy câu lệnh"><button type="button" data-db="app">App</button><button type="button" data-db="sys">Sys</button></div>
    <span class="qper hide" id="qPer"><input id="qFrom" maxlength="7" placeholder="mm/yyyy">→<input id="qTo" maxlength="7" placeholder="mm/yyyy"></span>
    <i class="qsep qonly"></i>
    <div class="qtools qonly">
      <button type="button" class="qtool" id="qFormat" title="Format SQL (Shift+Alt+F)" aria-label="Format SQL"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 2.5 7.8 6.2 11.5 7.5 7.8 8.8 6.5 12.5 5.2 8.8 1.5 7.5 5.2 6.2zM12.2 9.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7zM12.5 1.5l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z"/></svg></button>
      <button type="button" class="qtool" id="qWrap" title="Tự xuống dòng (Alt+Z)" aria-label="Tự xuống dòng" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3.5h12M2 8h9.5a2.25 2.25 0 0 1 0 4.500H8M9.800 10.700 8 12.500l1.800 1.800M2 12.500h3.500"/></svg></button>
      <button type="button" class="qtool" id="qClear" title="Xóa nội dung (Ctrl+Z để hoàn tác)" aria-label="Xóa nội dung"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.500 2.500 14 7l-6.500 6.500H5L2 10.500zM5.500 6.500 10 11M7.500 13.500H14"/></svg></button>
    </div>
    <span class="note" id="qNote"></span><span class="sp"></span>
    <label class="switch" title="Viết query tự do"><input type="checkbox" id="qFree"><i></i>Tự do</label>
  </div>
  <div class="qedit" id="qEdit"></div>
  <div class="qgen" id="qGen"><header id="qGenHead"><span id="qArrow">▾</span>SQL sẽ chạy <span class="note">tự sinh từ câu ở trên</span><span class="sp"></span><button type="button" class="btn ghost" id="qCopy">Copy</button></header><div class="qgenbody" id="qGenBody"></div></div>
  <div class="qfoot"><span><kbd>F5</kbd>chạy, bôi đen thì chạy phần bôi đen</span><span><kbd>Ctrl Space</kbd>gợi ý</span><span class="qonly qkeys" title="Tab: nhận gợi ý&#10;Ctrl /: comment&#10;Ctrl F: tìm&#10;Ctrl H: thay thế&#10;Ctrl G: tới dòng&#10;Alt Z: tự xuống dòng&#10;Shift Alt F: format&#10;Ctrl Shift U: HOA/thường&#10;Snippet: ssf st sc sw ij lj gb ob upd ins del ife bt cte rn">Phím tắt khác</span></div>
</div>`;

// dùng $, esc, post, toast, setMode của script chính
const script = String.raw`
let qTables=null,qRecent=[],qList=[],qAt=0,qInfo={name:'',db:'',columns:[],keys:[],periods:[],seq:0};
let qCm=null,qGenCm=null,qLoading=false,qAutoRun=false;
const qSaved={};
const mmyyyy=p=>p.slice(4)+'/'+p.slice(0,4);
const toPeriod=s=>{const m=s.trim().match(/^(\d{1,2})\/(\d{4})$/);return m&&+m[1]>=1&&+m[1]<=12?m[2]+m[1].padStart(2,'0'):''};
const ident=n=>/^[A-Za-z_][A-Za-z0-9_$]*$/.test(n)&&!SQL_WORDS.test(n)?n:'['+n.replace(/]/g,']]')+']';
const qKey=()=>qInfo.db+'.'+qInfo.name;
const template=()=>'SELECT *\nFROM '+qInfo.name+'\nWHERE '+(qInfo.keys.length?qInfo.keys.map(c=>ident(c)+' = '+ident(c)).join(' AND '):'1 = 1');

function initQuery(){
  if(qCm)return;
  // mode mssql không coi kiểu ngày là kiểu dữ liệu nên bị lệch màu với INT, VARCHAR…
  Object.assign(CodeMirror.mimeModes['text/x-mssql'].builtin,{date:true,datetime:true,datetime2:true,smalldatetime:true,datetimeoffset:true,time:true});
  'end procedure function case when then else if while return returns output try catch tran transaction commit rollback'
    .split(' ').forEach(w=>CodeMirror.mimeModes['text/x-mssql'].keywords[w]=true);
  qCm=CodeMirror($('qEdit'),{mode:'text/x-mssql',lineWrapping:true});
  qGenCm=CodeMirror($('qGenBody'),{mode:'text/x-mssql',lineWrapping:true,readOnly:true});
  qCm.setOption('extraKeys',{'Ctrl-Space':columnHint});
  initLinks();
  initGutterSelect();
  qCm.on('inputRead',(e,change)=>{if(qFree)freeInput(change);else if(/[A-Za-z_]$/.test(change.text.join('')))columnHint()});
  // chế độ tự do không đọc lại cả văn bản sau mỗi phím
  qCm.on('changes',()=>{if(!qFree)drawQuery()});
  setFree(true);
}
function columnHint(){
  qCm.showHint({completeSingle:false,hint:editor=>{
    const c=editor.getCursor(),word=editor.getLine(c.line).slice(0,c.ch).match(/[A-Za-z0-9_]*$/)[0].toLowerCase();
    const list=qInfo.columns.filter(x=>x[0].toLowerCase().includes(word)&&x[0].toLowerCase()!==word)
      .sort((a,b)=>b[0].toLowerCase().startsWith(word)-a[0].toLowerCase().startsWith(word))
      .map(x=>({text:ident(x[0]),render:el=>{el.textContent=x[0];const t=document.createElement('em');t.textContent=x[1];el.appendChild(t)}}));
    return {list,from:CodeMirror.Pos(c.line,c.ch-word.length),to:c};
  }});
}
function showQuery(){
  initQuery();
  if(!qTables)post('tables');
  setTimeout(()=>{qCm.refresh();qGenCm.refresh()},0);
}
function openQuery(name,db,autoRun){
  setMode('query');
  setFree(false);
  $('qTable').value=name;
  qAutoRun=!!autoRun;
  if(name===qInfo.name&&(!db||db===qInfo.db)&&qInfo.columns.length){
    if(qAutoRun){qAutoRun=false;runQuery()}
    return;
  }
  if(qInfo.columns.length)qSaved[qKey()]=qCm.getValue();
  qInfo={name,db:db||'',columns:[],keys:[],periods:[],seq:qInfo.seq+1};
  qLoading=true;qCm.setValue('');
  post('tableInfo',{table:name,db,seq:qInfo.seq});
}
function onTableInfo(msg){
  if(msg.seq!==qInfo.seq)return;
  // bảng về trễ sau khi đã bật tự do thì tắt tự do để điền vào đúng editor
  setFree(false);
  qLoading=false;
  if(msg.error){qAutoRun=false;drawQuery();return toast(msg.error)}
  Object.assign(qInfo,{db:msg.db,columns:msg.columns,keys:msg.keys,periods:msg.periods});
  qRecent=msg.recent;
  const p=qInfo.periods;
  $('qFrom').value=p.length?mmyyyy(p[0]):'';$('qTo').value=p.length?mmyyyy(p[p.length-1]):'';
  qCm.setValue(qSaved[qKey()]||template());
  qCm.setCursor(qCm.lineCount(),0);qCm.focus();
  if(qAutoRun){qAutoRun=false;drawQuery();runQuery()}
}
// bảng tách: người dùng viết như bảng thường, chỗ tên bảng thay bằng UNION ALL các kỳ trong chuỗi dynamic
function buildSql(text){
  if(!qInfo.periods.length)return {sql:text,dynamic:false};
  const name=qInfo.name.replace(/\$/g,'\\$');
  const pattern=new RegExp('(?:\\bdbo\\.)?(?:\\[|\\b)'+name+'\\]?(?![\\w$])(\\s+(?:as\\s+)?(?!(?:where|order|group|having|join|inner|left|right|full|cross|outer|union|with|on)\\b)[a-z_]\\w*)?','gi');
  const body=text.replace(/'/g,"''");
  if(body.search(pattern)<0)return {sql:text,dynamic:false};
  const from=toPeriod($('qFrom').value),to=toPeriod($('qTo').value);
  if(!from||!to)return {why:'Kỳ nhập theo dạng mm/yyyy.'};
  if(!qInfo.periods.some(p=>p>=from&&p<=to))return {why:'Không có bảng tách trong khoảng kỳ đã chọn.'};
  const prefix=qInfo.name.slice(0,-6),like=prefix.replace(/_/g,'[_]')+'[1-9][0-9][0-9][0-9][0-9][0-9]';
  return {dynamic:true,sql:[
    "DECLARE @q nvarchar(max) = N''",'',
    "SELECT @q = @q + N' UNION ALL SELECT * FROM ' + name",'FROM sys.tables',
    "WHERE name LIKE '"+like+"'",
    "    AND name BETWEEN '"+prefix+from+"' AND '"+prefix+to+"'",'',
    "SET @q = N'",
    body.replace(pattern,(m,alias)=>"(' + STUFF(@q, 1, 11, N'') + N')"+(alias||' AS a'))+"'",'',
    'EXEC sp_executesql @q'].join('\n')};
}
function drawQuery(){
  if(qFree)return drawFree();
  const split=qInfo.periods.length>0;
  $('qPer').classList.toggle('hide',!split);
  $('qDb').classList.toggle('hide',!qInfo.db);
  $('qDb').textContent=qInfo.db==='sys'?'SYS':'APP';
  const r=buildSql(qCm.getValue());
  $('qGen').classList.toggle('on',split);
  if(split){qGenCm.setValue(r.dynamic?r.sql:r.why?'-- '+r.why:r.sql);qGenCm.refresh()}
  const from=toPeriod($('qFrom').value),to=toPeriod($('qTo').value);
  $('qNote').textContent=qLoading?'Đang đọc bảng…':r.why||(split?qInfo.periods.filter(p=>p>=from&&p<=to).length+' bảng':'');
  $('qRun').disabled=!qInfo.db||!qCm.getValue().trim()||!!r.why;
}
function runQuery(){
  if($('qRun').disabled||$('qRun').dataset.busy)return;
  const text=qCm.somethingSelected()?qCm.getSelection():qCm.getValue();
  if(!text.trim())return;
  const r=qFree?{sql:text}:buildSql(text);
  if(!r.sql)return toast(r.why);
  $('qRun').dataset.busy='1';$('state').textContent='Đang chạy…';
  post('runQuery',{db:qFree?qFreeDb:qInfo.db,sql:r.sql});
}
function queryDone(){delete $('qRun').dataset.busy;$('state').textContent=''}
function queryKeys(e){
  // chặn lan lên window để VS Code không nhận F5 (Start Debugging)
  if(e.key==='F5'){e.preventDefault();e.stopPropagation();runQuery()}
  else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s')e.preventDefault();
}
// ô chọn bảng: bảng vừa dùng lên đầu, rồi tên bắt đầu bằng từ khóa
function onTables(msg){
  if(msg.error)return toast('Không đọc được danh sách bảng: '+msg.error);
  qTables=msg.items;qRecent=msg.recent;
  if(document.activeElement===$('qTable'))openDrop(true);
}
function openDrop(all){
  const q=all?'':$('qTable').value.trim().toLowerCase();
  const recent=t=>{const i=qRecent.indexOf(t[1]+'.'+t[0]);return i<0?99:i};
  const rank=t=>t[0].toLowerCase()===q?0:t[0].toLowerCase().startsWith(q)?1:2;
  qList=(qTables||[]).filter(t=>t[0].toLowerCase().includes(q)).sort((a,b)=>(q?rank(a)-rank(b):0)||recent(a)-recent(b)).slice(0,100);
  qAt=0;drawDrop();$('qDrop').classList.add('on');
}
function drawDrop(){
  const q=$('qTable').value.trim().toLowerCase();
  $('qDrop').innerHTML=qList.map((t,i)=>{
    const at=q?t[0].toLowerCase().indexOf(q):-1;
    const name=at<0?esc(t[0]):esc(t[0].slice(0,at))+'<mark>'+esc(t[0].substr(at,q.length))+'</mark>'+esc(t[0].slice(at+q.length));
    const tag=[qRecent.includes(t[1]+'.'+t[0])?'gần đây':'',t[2]?'View':'',t[1]==='sys'?'Sys':''].filter(Boolean).join(' · ');
    return '<div class="qopt'+(i===qAt?' sel':'')+'" data-i="'+i+'"><span>'+name+'</span><em>'+tag+'</em></div>';
  }).join('')||'<div class="qopt">'+(qTables?'Không có bảng khớp':'Đang tải…')+'</div>';
  const sel=$('qDrop').querySelector('.sel');if(sel)sel.scrollIntoView({block:'nearest'});
}
function takeTable(i){
  const t=qList[i],typed=$('qTable').value.trim();
  $('qDrop').classList.remove('on');$('qTable').blur();
  if(t)openQuery(t[0],t[1]);else if(typed)openQuery(typed);
}
$('qTable').onfocus=()=>{$('qTable').select();openDrop(true)};
$('qTable').oninput=()=>openDrop();
$('qTable').onblur=()=>{$('qDrop').classList.remove('on');$('qTable').value=qInfo.name};
$('qTable').onkeydown=e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();qAt=Math.max(0,Math.min(qList.length-1,qAt+(e.key==='ArrowDown'?1:-1)));drawDrop()}
  else if((e.key==='Enter'&&!e.ctrlKey)||(e.key==='Tab'&&!e.shiftKey&&$('qDrop').classList.contains('on'))){e.preventDefault();takeTable(qAt)}
  else if(e.key==='Escape')$('qTable').blur();
};
$('qDrop').onmousedown=e=>{e.preventDefault();const o=e.target.closest('.qopt');if(o&&o.dataset.i)takeTable(+o.dataset.i)};
$('qFrom').oninput=$('qTo').oninput=()=>{if(qCm)drawQuery()};
$('qRun').onclick=runQuery;
$('qGenHead').onclick=e=>{
  if(e.target.id==='qCopy'){post('copyText',{text:qGenCm.getValue()});return toast('Đã copy')}
  $('qArrow').textContent=$('qGen').classList.toggle('shut')?'▸':'▾';qGenCm.refresh();
};
`;

module.exports = { CODEMIRROR, css: css + free.css, right, script: script + free.script };
