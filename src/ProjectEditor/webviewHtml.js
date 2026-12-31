// Giao diện màn sửa dự án (bản mockup: mockup/project-editor.mockup.html).
const css = String.raw`
:root{--shell:#111214;--panel:#16171A;--input:#202227;--elev:#22252B;--hover:rgba(255,255,255,.045);--sel:rgba(59,130,246,.14);--border:rgba(255,255,255,.07);--border2:rgba(255,255,255,.13);--text:#D1D5DB;--bright:#F9FAFB;--muted:#8B92A0;--dim:#5C6370;--accent:#3B82F6;--amber:#F59E0B;--mono:"JetBrains Mono","Cascadia Code",Consolas,monospace}
[data-theme=light]{--shell:#ECEEF2;--panel:#F6F7F9;--input:#fff;--elev:#F1F3F5;--hover:rgba(0,0,0,.04);--sel:rgba(37,99,235,.1);--border:rgba(0,0,0,.08);--border2:rgba(0,0,0,.15);--text:#374151;--bright:#111827;--muted:#6B7280;--dim:#9CA3AF;--accent:#2563EB;--amber:#D97706}
*{box-sizing:border-box;margin:0;padding:0}
body{height:100vh;overflow:hidden;background:var(--shell);color:var(--text);font:13px "Segoe UI",sans-serif;display:flex;gap:6px;padding:6px}
button,input,select,textarea{font:inherit;color:inherit}
::-webkit-scrollbar{width:7px}::-webkit-scrollbar-thumb{background:var(--border2);border-radius:9px}
.box{background:var(--panel);border:1px solid var(--border);border-radius:9px;display:flex;flex-direction:column;min-height:0}
.left{width:300px;flex-shrink:0}.right{flex:1;min-width:0}
.bar{display:flex;gap:6px;padding:8px;border-bottom:1px solid var(--border)}
input,select,textarea{width:100%;height:30px;padding:0 9px;border-radius:6px;border:1px solid var(--border2);background:var(--input);color:var(--bright);outline:0}
textarea{height:56px;padding:6px 9px;resize:vertical}
input:focus,select:focus,textarea:focus{border-color:var(--accent)}
input.mono{font:12.5px var(--mono)}
input[readonly]{color:var(--dim)}
.btn{height:30px;padding:0 12px;border-radius:6px;border:1px solid var(--border2);background:var(--elev);color:var(--bright);cursor:pointer;white-space:nowrap}
.btn:hover{border-color:var(--accent)}
.btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
.btn:disabled{opacity:.4;cursor:default}
.list{flex:1;overflow:auto;padding:4px}
.item{display:grid;grid-template-columns:96px 1fr;gap:8px;align-items:center;height:30px;padding:0 8px;border-radius:6px;cursor:pointer}
.item:hover{background:var(--hover)}.item.on{background:var(--sel);color:var(--bright)}
.item b{font:600 12px var(--mono)}.item span{color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px}
.item.off{opacity:.45}
.opt{display:flex;align-items:center;gap:7px;padding:8px 12px;border-top:1px solid var(--border);color:var(--muted);font-size:12px;cursor:pointer}
.opt input,.check input{width:auto;height:auto;accent-color:var(--accent)}
.head{display:flex;align-items:baseline;gap:10px;padding:12px 20px;border-bottom:1px solid var(--border)}
.head h1{font:600 15px var(--mono);color:var(--bright)}.head p{flex:1;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.check{display:flex;align-items:center;gap:7px;color:var(--muted);font-size:12px;cursor:pointer;white-space:nowrap}
.form{flex:1;overflow:auto;padding:4px 20px 20px}
section{display:grid;grid-template-columns:110px minmax(0,760px);gap:20px;padding:11px 0;border-bottom:1px solid var(--border)}
section:last-child{border:0}
h2{font-size:12px;font-weight:600;color:var(--bright);padding-top:6px}
.fields{display:grid;grid-template-columns:repeat(6,1fr);gap:8px 12px}
label.f{display:flex;flex-direction:column;gap:3px;grid-column:span 6;color:var(--muted);font-size:11.5px;min-width:0}
label.f.h{grid-column:span 3}label.f.t{grid-column:span 2}
.with{display:flex;gap:4px}
.ico{width:30px;flex-shrink:0;padding:0;display:grid;place-items:center;border-color:transparent;background:transparent;color:var(--muted)}
.ico:hover{background:var(--hover);color:var(--bright)}.ico svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round}
.changed input,.changed select,.changed textarea{border-color:var(--amber)}
.foot{display:flex;align-items:center;gap:8px;padding:10px 20px;border-top:1px solid var(--border)}
.foot .note{flex:1;color:var(--dim);font-size:12px}.foot .note.dirty{color:var(--amber)}
@media(max-width:720px){section{grid-template-columns:1fr;gap:8px}.left{width:220px}}
body{margin:0}
.item b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
label.f.four{grid-column:span 4}
[data-theme] .err{color:var(--red)}
.mask{position:fixed;inset:0;background:rgba(0,0,0,.5);display:none;place-items:center;z-index:5}.mask.on{display:grid}
.dlg{width:340px;padding:18px;background:var(--elev);border:1px solid var(--border2);border-radius:10px}
.dlg p{margin-bottom:16px;color:var(--bright)}.dlg div{display:flex;justify-content:flex-end;gap:8px}
.more{padding:6px 8px;color:var(--dim);font-size:11.5px}
:root{--red:#EF4444}
`;

const body = String.raw`
<div class="box left">
  <div class="bar"><input id="q" placeholder="Tìm mã, tên, đường dẫn  ( / )" autocomplete="off"><button class="btn" id="add" title="Thêm dự án">+</button></div>
  <div class="list" id="list"></div>
  <label class="opt"><input type="checkbox" id="all">Hiện cả dự án ngừng sử dụng</label>
</div>
<div class="box right">
  <div class="head"><h1 id="hCode"></h1><p id="hName"></p><label class="check"><input type="checkbox" data-k="status">Còn sử dụng</label><button class="btn" id="reload" title="Đọc lại config.db">⟳</button></div>
  <div class="form" id="form"></div>
  <div class="foot"><span class="note" id="note"></span><button class="btn" id="cancel">Hủy</button><button class="btn primary" id="save">Lưu (Ctrl+S)</button></div>
</div>
<div class="mask" id="mask"><div class="dlg"><p>Bỏ thay đổi chưa lưu?</p><div><button class="btn" id="keep">Sửa tiếp</button><button class="btn primary" id="drop">Bỏ thay đổi</button></div></div></div>
`;

const script = String.raw`
const api=acquireVsCodeApi();
const post=(type,data)=>api.postMessage(Object.assign({type},data));
const $=i=>document.getElementById(i);
const ICONS={folder:'M2 4.5h4l1.5 1.5H14v6.5H2z',copy:'M5.5 5.5h8v8h-8zM3 10.5V3h7.5',eye:'M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8zM8 6a2 2 0 1 0 0 4 2 2 0 1 0 0-4',eyeOff:'M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8zM2.5 13.5l11-11',open:'M9 3h4v4M13 3 7.5 8.5M12 10v3H3V4h3'};
// [khóa = cột dmda, nhãn, độ rộng, kiểu]
const GROUPS=[
  ['Thông tin',[['ma_da','Mã dự án','t','mono'],['ma_da_update','Mã dự án update ở nhà','t','mono'],['ma_td3','Phiên bản','t','mono'],['ten_da','Tên dự án'],['z1','User mặc định','t','mono'],['ma_td1','List All Data (1 - All)','t','mono'],['ma_td2','Loại menu (1-FB, 2-FBO, 3-Ca 2)','t','mono'],['stt','Số thứ tự','t','mono'],['ghi_chu','Ghi chú','four']]],
  ['Database',[['server','Server','h','mono'],['sysdatabase','Database Sys','h','mono'],['mode','Loại kết nối','t','mode'],['username','Tên đăng nhập','t','mono'],['pass_word','Mật khẩu (từ Web.config)','t','pass']]],
  ['Web',[['web_host01','Web host 1','h','url'],['web_host02','Web host 2','h','url']]],
  ['Đường dẫn',[['webprogram_dir','Đường dẫn web','','path'],['web_source','Source web','','path'],['mobile_dir','Đường dẫn mobile','','path'],['update_dir','Đường dẫn update','','path'],['fbprogram_dir','Đường dẫn winform','','path'],['fb_source','Source winform','','path']]]
];
const KEYS=GROUPS.flatMap(g=>g[1].map(f=>f[0])).filter(k=>k!=='pass_word').concat('status');
const BLANK=Object.assign(Object.fromEntries(KEYS.map(k=>[k,''])),{status:'1',mode:'1',ma_td1:'0',ma_td2:'2',z1:'ABC'});
const PAGE=200;
let rows=[],curId=null,original={},draft={},saving=false,pending=null,kept=api.getState();
const dirty=()=>KEYS.filter(k=>String(draft[k])!==String(original[k]));
const el=(tag,props,...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const icon=i=>'<svg viewBox="0 0 16 16"><path d="'+ICONS[i]+'"/></svg>';
const say=(text,cls)=>{$('note').textContent=text;$('note').className='note '+(cls||'')};
function drawList(){
  const q=$('q').value.trim().toLowerCase();
  const found=rows.filter(r=>($('all').checked||r[4]||r[0]===curId)&&(!q||(r[1]+' '+r[2]+' '+r[3]).toLowerCase().includes(q)));
  if(q)found.sort((a,b)=>(b[1].toLowerCase()===q)-(a[1].toLowerCase()===q)||b[1].toLowerCase().startsWith(q)-a[1].toLowerCase().startsWith(q));
  const items=found.slice(0,PAGE).map(r=>el('div',{className:'item'+(r[0]===curId?' on':'')+(r[4]?'':' off'),title:r[3],onclick:()=>leave(()=>load(r[0]))},el('b',{textContent:r[1]}),el('span',{textContent:r[2]})));
  if(found.length>PAGE)items.push(el('div',{className:'more',textContent:'Còn '+(found.length-PAGE)+' dự án, gõ để lọc'}));
  $('list').replaceChildren(...items);
}
// đổi dự án khi đang sửa dở thì hỏi (webview không dùng được confirm)
function leave(next){
  if(!dirty().length)return next();
  pending=next;$('mask').classList.add('on');$('keep').focus();
}
function load(id){curId=id;drawList();post('get',{id})}
function show(id,record,edited){
  curId=id;original=record;draft={...(edited||record)};
  document.querySelectorAll('[data-k]').forEach(c=>{
    const k=c.dataset.k;
    if(k==='pass_word'){hidePassword(c);return}
    if(c.tagName==='SELECT'&&![...c.options].some(o=>o.value===draft[k]))c.append(el('option',{value:draft[k],textContent:draft[k]||'(trống)'}));
    if(c.type==='checkbox')c.checked=draft[k]!=='0';else c.value=draft[k];
  });
  drawList();say('');paint();$('form').scrollTop=0;
}
function add(){leave(()=>{show(0,{...BLANK});document.querySelector('[data-k=ma_da]').focus()})}
function hidePassword(input){
  input.type='password';input.value=curId?'••••••':'';
  input.placeholder=curId?'':'Nhập trong FSDStudio';input.dataset.real='';
  const b=input.nextSibling;b.title='Hiện mật khẩu';b.innerHTML=icon('eye');b.disabled=!curId;
}
function paint(){
  const d=dirty();
  $('hCode').textContent=draft.ma_da||'Dự án mới';$('hName').textContent=draft.ten_da||'';
  document.querySelectorAll('.form [data-k]').forEach(c=>c.closest('label').classList.toggle('changed',d.includes(c.dataset.k)));
  if(d.length)say(d.length+' trường đã đổi, chưa lưu','dirty');else if($('note').classList.contains('dirty'))say('');
  api.setState(d.length?{id:curId,original,draft}:null);
  $('save').disabled=!d.length||saving;$('cancel').disabled=!d.length&&curId!==0;
}
function save(){
  const d=dirty();
  if(saving||!d.length)return;
  saving=true;paint();say('Đang lưu…');
  const keys=curId?d:KEYS;
  post('save',{id:curId,original,changes:Object.fromEntries(keys.map(k=>[k,draft[k]]))});
}
function control(k,type){
  if(type==='mode')return el('select',{},el('option',{value:'1',textContent:'SQL Server Authentication'}));
  if(type==='pass')return el('input',{type:'password',readOnly:true});
  return el('input',{className:type?'mono':'',spellcheck:false});
}
function button(i,title,onclick){return el('button',{type:'button',className:'btn ico',title,innerHTML:icon(i),onclick:e=>{e.preventDefault();onclick()}})}
$('form').replaceChildren(...GROUPS.map(([title,fields])=>el('section',{},el('h2',{textContent:title}),el('div',{className:'fields'},
  ...fields.map(([k,label,size,type])=>{
    const c=control(k,type);c.dataset.k=k;
    const tools=type==='path'?[button('folder','Mở thư mục',()=>post('openFolder',{text:c.value})),button('copy','Copy',()=>{post('copy',{text:c.value});say('Đã copy')})]
      :type==='url'?[button('open','Mở trên Chrome',()=>post('openWeb',{text:c.value}))]
      :type==='pass'?[button('eye','Hiện mật khẩu',()=>{
        if(c.type==='text')return hidePassword(c);
        post('password',{id:curId,dir:draft.webprogram_dir,username:draft.username});
      })]:[];
    return el('label',{className:'f '+(size||'')},label,tools.length?el('span',{className:'with'},c,...tools):c);
  })))));
window.addEventListener('message',({data:msg})=>{
  if(msg.type==='list'){
    rows=msg.rows;original=draft={};
    if(kept){
      const k=kept;kept=null;show(k.id,k.original,k.draft);
      if(msg.asked&&msg.select!==k.id)leave(()=>load(msg.select));
    }else if(msg.select)load(msg.select);else show(0,{...BLANK});
    return;
  }
  if(msg.type==='record'){if(msg.id===curId)show(msg.id,msg.record);return}
  if(msg.type==='saved'){saving=false;rows=msg.rows;show(msg.id,msg.record);say('Đã lưu');return}
  if(msg.type==='password'){
    if(msg.id!==curId)return;
    const c=document.querySelector('[data-k=pass_word]');c.type='text';c.value=msg.value;
    c.nextSibling.title='Ẩn mật khẩu';c.nextSibling.innerHTML=icon('eyeOff');return;
  }
  if(msg.type==='find'){
    const root=s=>s.toLowerCase().replace(/\\+$/,''),hit=rows.find(r=>root(r[3])===root(msg.root))||rows.find(r=>r[1].trim().toLowerCase()===msg.code.toLowerCase());
    if(hit&&hit[0]!==curId)leave(()=>load(hit[0]));return;
  }
  if(msg.type==='error'){saving=false;paint();say(msg.message,'err')}
});
document.addEventListener('input',e=>{
  const k=e.target.dataset.k;if(!k||k==='pass_word')return;
  draft[k]=e.target.type==='checkbox'?(e.target.checked?'1':'0'):e.target.value;paint();
});
document.addEventListener('keydown',e=>{
  if($('mask').classList.contains('on')){if(e.key==='Escape')$('mask').classList.remove('on');if(e.ctrlKey||e.metaKey)e.preventDefault();return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save()}
  else if(e.key==='/'&&!/INPUT|SELECT/.test(e.target.tagName)){e.preventDefault();$('q').focus()}
});
$('q').oninput=$('all').onchange=drawList;
$('add').onclick=add;
$('save').onclick=save;
$('cancel').onclick=()=>curId?show(curId,original):(original=draft={},rows[0]&&load(rows[0][0]));
$('reload').onclick=()=>leave(()=>post('reload',{id:curId}));
$('keep').onclick=()=>$('mask').classList.remove('on');
$('drop').onclick=()=>{$('mask').classList.remove('on');draft={...original};pending()};
if(document.body.classList.contains('vscode-light'))document.documentElement.dataset.theme='light';
post('ready');
`;

function getProjectEditorHtml(nonce) {
    return `<!DOCTYPE html>
<html lang="vi" data-theme="dark"><head><meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'">
<style>${css}html,body{padding:6px!important}</style></head><body>${body}<script nonce="${nonce}">${script}</script></body></html>`;
}

module.exports = { getProjectEditorHtml };
