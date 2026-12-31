const vscode = require("vscode");
const fs = require("fs");
const path = require("path");

// dán .xml thì bỏ bản .f cùng tên, nếu không hệ thống vẫn chạy bản .f cũ
function compiledOf(dest) {
    if (!/\.xml$/i.test(dest)) return "";
    const f = dest.replace(/\.xml$/i, ".f");
    return fs.existsSync(f) ? f : "";
}

function copyOne(item) {
    if (!item.selected) return { ...item, state: "skip" };
    const existed = fs.existsSync(item.dest);
    try {
        fs.mkdirSync(path.dirname(item.dest), { recursive: true });
        fs.copyFileSync(item.src, item.dest);
    } catch (err) {
        return { ...item, state: "error", error: err instanceof Error ? err.message : String(err) };
    }
    const result = { ...item, state: existed ? "over" : "new", removed: false };
    const compiled = compiledOf(item.dest);
    if (compiled) {
        try {
            fs.unlinkSync(compiled);
            result.removed = true;
        } catch (err) {
            result.error = "Không xóa được .f: " + (err instanceof Error ? err.message : String(err));
        }
    }
    return result;
}

const summary = results => {
    const paths = results.filter(r => r.state === "new" || r.state === "over").map(r => r.dest);
    return { count: paths.length, paths, openedUris: paths.map(p => vscode.Uri.file(p)) };
};

const open = file => vscode.window.showTextDocument(vscode.Uri.file(file), { preview: false });

/**
 * Chép nhiều file vào group, hỏi đè và báo kết quả trên một màn duy nhất.
 * @param {string} groupRoot
 * @param {{src: string, dest: string}[]} files
 * @param {{quick?: boolean}} [options] quick: không hỏi, giữ nguyên file đã có, chỉ báo kết quả
 */
async function pasteWithReport(groupRoot, files, options = {}) {
    const items = files.map(f => {
        const exists = fs.existsSync(f.dest);
        return {
            ...f,
            rel: path.relative(groupRoot, f.dest),
            exists,
            hasF: !!compiledOf(f.dest),
            selected: !exists // file đã có thì phải tự tick mới đè
        };
    });
    if (!items.length) return summary([]);
    // một file mới, không có gì cần báo thì mở luôn
    if (items.length === 1 && !items[0].exists && !items[0].hasF) {
        const result = copyOne(items[0]);
        if (result.state === "error") vscode.window.showErrorMessage(`Lỗi khi chép ${result.rel}: ${result.error}`);
        else await open(result.dest);
        return summary([result]);
    }

    const panel = vscode.window.createWebviewPanel("fboPasteReport", `Chép source · ${path.basename(groupRoot)}`,
        vscode.ViewColumn.Active, { enableScripts: true, retainContextWhenHidden: true });
    const needConfirm = !options.quick && items.some(i => i.exists);
    let results = needConfirm ? null : items.map(copyOne);

    return new Promise(resolve => {
        let settled = false;
        const settle = () => {
            if (settled) return;
            settled = true;
            resolve(summary(results || []));
        };
        const show = () => panel.webview.postMessage(results
            ? { type: "result", items: results }
            : { type: "confirm", items });
        panel.onDidDispose(settle);
        panel.webview.onDidReceiveMessage(async msg => {
            if (msg.type === "ready") {
                show();
                if (results) settle();
            } else if (msg.type === "copy" && !results) {
                const picked = new Set(msg.picked);
                results = items.map((item, n) => copyOne({ ...item, selected: picked.has(n) }));
                show();
                settle();
            } else if (msg.type === "cancel") {
                panel.dispose();
            } else if (msg.type === "open" && items[msg.index]) {
                await open(items[msg.index].dest);
            }
        });
        panel.webview.html = getHtml();
    });
}

function getHtml() {
    return String.raw`<!DOCTYPE html>
<html><head><meta charset="UTF-8"><style>
body{font:13px var(--vscode-font-family);color:var(--vscode-foreground);padding:0;margin:0}
.wrap{max-width:860px}
.top{position:sticky;top:0;z-index:1;background:var(--vscode-editor-background);border-bottom:1px solid var(--vscode-panel-border,#333)}
.top .wrap{display:flex;align-items:center;gap:8px;padding:10px 16px}
.sum{flex:1}
button{font:inherit;border:0;border-radius:2px;padding:4px 14px;cursor:pointer;background:var(--vscode-button-background);color:var(--vscode-button-foreground)}
button.ghost{background:var(--vscode-button-secondaryBackground);color:var(--vscode-button-secondaryForeground)}
button:disabled{opacity:.5;cursor:default}
.head,.row{display:flex;align-items:center;gap:8px;padding:0 16px;height:22px;white-space:nowrap}
.head{margin-top:12px;font-weight:600;height:26px}
label{cursor:pointer}
.row:hover{background:var(--vscode-list-hoverBackground)}
input{margin:0;width:13px;height:13px;flex:none}
.name{cursor:pointer}
.name:hover{text-decoration:underline}
.dir{flex:1;overflow:hidden;text-overflow:ellipsis;font-size:12px;color:var(--vscode-descriptionForeground,#888)}
.note{font-size:12px;color:var(--vscode-descriptionForeground,#888)}
.state{flex:none;width:80px;text-align:right;font-size:12px;color:var(--vscode-descriptionForeground,#888)}
.over{color:var(--vscode-gitDecoration-modifiedResourceForeground,#e2c08d)}
.new{color:var(--vscode-gitDecoration-untrackedResourceForeground,#73c991)}
.error{color:var(--vscode-errorForeground,#f85149)}
</style></head><body>
<div class="top"><div class="wrap" id="top"></div></div><div class="wrap" id="list"></div>
<script>
const vs=acquireVsCodeApi(),$=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const boxes=()=>[...document.querySelectorAll('.pick')];
// thư mục hiển thị bỏ phần App_Data\Controllers cho gọn
const split=rel=>{const i=Math.max(rel.lastIndexOf('\\'),rel.lastIndexOf('/'));
  return [rel.slice(0,i+1).replace(/^App_Data[\\/](Controllers[\\/])?/i,'').replace(/[\\/]$/,''),rel.slice(i+1)]};
const line=(x,i,cls)=>{const [dir,file]=split(x.rel);
  return '<span class="name '+cls+'" data-i="'+i+'" title="'+esc(x.dest)+'">'+esc(file)+'</span><span class="dir">'+esc(dir)+'</span>'};
const section=(title,list,row,box)=>list.length
  ?'<label class="head">'+(box||'')+'<span>'+title+' ('+list.length+')</span></label>'+list.map(row).join(''):'';
const pickRow=({x,i})=>'<label class="row"><input type="checkbox" class="pick" data-n="'+i+'"'+(x.exists?' data-ex="1"':'')+(x.selected?' checked':'')+'>'
  +line(x,i,x.exists?'over':'')+(x.hasF?'<span class="note">xóa .f</span>':'')+'<span class="state"></span></label>';
// cột bên phải đổi theo ô tick để thấy file nào sẽ bị đè
function refresh(){
  const b=boxes(),ex=b.filter(c=>c.dataset.ex),on=ex.filter(c=>c.checked).length,n=b.filter(c=>c.checked).length;
  b.forEach(c=>{
    const state=c.parentElement.querySelector('.state'),old=!!c.dataset.ex;
    state.className='state'+(c.checked?(old?' over':' new'):'');
    state.textContent=c.checked?(old?'Ghi đè':'Thêm mới'):(old?'Giữ nguyên':'Không chép');
  });
  $('go').textContent='Chép '+n+' file';$('go').disabled=!n;
  const all=$('all');
  if(all){all.checked=on===ex.length;all.indeterminate=on>0&&on<ex.length}
}
function confirmView(items){
  const all=items.map((x,i)=>({x,i})),old=all.filter(e=>e.x.exists),fresh=all.filter(e=>!e.x.exists);
  $('top').innerHTML='<span class="sum">'+old.length+' file đã có trong dự án, '+fresh.length+' file mới</span>'
    +'<button class="ghost" id="no">Hủy</button><button id="go"></button>';
  $('list').innerHTML=section('Đã có trong dự án',old,pickRow,'<input type="checkbox" id="all" title="Đè tất cả">')
    +section('Chưa có',fresh,pickRow);
  if($('all'))$('all').onchange=()=>{boxes().forEach(c=>{if(c.dataset.ex)c.checked=$('all').checked});refresh()};
  $('list').onchange=refresh;
  $('no').onclick=()=>vs.postMessage({type:'cancel'});
  $('go').onclick=()=>{$('go').disabled=true;vs.postMessage({type:'copy',picked:boxes().filter(c=>c.checked).map(c=>+c.dataset.n)})};
  refresh();
}
function resultView(items){
  const all=items.map((x,i)=>({x,i})),removed=items.filter(x=>x.removed).length;
  // file chép được nhưng không xóa được .f cũng đưa vào nhóm lỗi
  const bad=all.filter(e=>e.x.error),of=s=>all.filter(e=>e.x.state===s&&!e.x.error);
  const row=cls=>({x,i})=>'<div class="row">'+line(x,i,cls)+(x.error?'<span class="error">'+esc(x.error)+'</span>':'')
    +(x.removed?'<span class="note">đã xóa .f</span>':'')+'</div>';
  const sum=[[bad,'lỗi'],[of('over'),'đã đè'],[of('new'),'thêm mới'],[of('skip'),'giữ nguyên']]
    .filter(([l])=>l.length).map(([l,t])=>l.length+' '+t).concat(removed?'xóa '+removed+' file .f':[]).join(', ');
  $('top').innerHTML='<span class="sum">'+sum+'</span><button class="ghost" id="no">Đóng</button>';
  $('list').onchange=null;
  $('list').innerHTML=section('Lỗi',bad,row('error'))+section('Đã ghi đè',of('over'),row('over'))
    +section('Thêm mới',of('new'),row('new'))+section('Giữ nguyên',of('skip'),row(''));
  $('no').onclick=()=>vs.postMessage({type:'cancel'});
}
window.addEventListener('message',({data:m})=>m.type==='confirm'?confirmView(m.items):resultView(m.items));
// bấm tên file để mở, không đổi trạng thái tick
document.addEventListener('click',e=>{const t=e.target.closest('.name');if(t){e.preventDefault();vs.postMessage({type:'open',index:+t.dataset.i})}});
vs.postMessage({type:'ready'});
</script></body></html>`;
}

module.exports = { pasteWithReport };
