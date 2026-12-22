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
 */
async function pasteWithReport(groupRoot, files) {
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
    const needConfirm = items.some(i => i.exists);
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
.top{position:sticky;top:0;display:flex;align-items:center;gap:8px;padding:10px 16px;background:var(--vscode-editor-background);border-bottom:1px solid var(--vscode-panel-border)}
.top .sp{flex:1}
button{font:inherit;border:0;border-radius:4px;padding:5px 14px;cursor:pointer;background:var(--vscode-button-background);color:var(--vscode-button-foreground)}
button.ghost{background:var(--vscode-button-secondaryBackground);color:var(--vscode-button-secondaryForeground)}
button:disabled{opacity:.5;cursor:default}
label.all{display:flex;align-items:center;gap:6px;cursor:pointer}
.row{display:flex;align-items:center;gap:10px;padding:4px 16px;white-space:nowrap}
.row:hover{background:var(--vscode-list-hoverBackground)}
.row input{margin:0}
.name{font-family:var(--vscode-editor-font-family);cursor:pointer;overflow:hidden;text-overflow:ellipsis}
.tag{font-size:11px;padding:1px 7px;border-radius:9px;border:1px solid currentColor}
.new{color:var(--vscode-gitDecoration-addedResourceForeground)}
.over{color:var(--vscode-gitDecoration-modifiedResourceForeground)}
.del,.error{color:var(--vscode-errorForeground)}
.skip{opacity:.55}
.msg{color:var(--vscode-errorForeground);font-size:12px}
</style></head><body>
<div class="top" id="top"></div><div id="list"></div>
<script>
const vs=acquireVsCodeApi(),$=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tag=(c,t)=>'<span class="tag '+c+'">'+t+'</span>';
const STATE={new:'Đã chép',over:'Đã đè',skip:'Bỏ qua',error:'Lỗi'};
const boxes=()=>[...document.querySelectorAll('.pick')];
const name=(x,i)=>'<span class="name" data-i="'+i+'" title="'+esc(x.dest)+'">'+esc(x.rel)+'</span>';
function count(){
  const b=boxes(),n=b.filter(c=>c.checked).length,ex=b.filter(c=>c.dataset.ex);
  $('go').textContent='Chép '+n+' file';$('go').disabled=!n;
  const on=ex.filter(c=>c.checked).length;
  $('all').checked=on===ex.length;$('all').indeterminate=on>0&&on<ex.length;
}
window.addEventListener('message',({data:m})=>{
  if(m.type==='confirm'){
    const ex=m.items.filter(x=>x.exists).length;
    $('top').innerHTML='<label class="all"><input type="checkbox" id="all"> Đè tất cả '+ex+' file đã có</label><span class="sp"></span>'
      +'<button class="ghost" id="no">Hủy</button><button id="go"></button>';
    // file đã có lên đầu cho dễ chọn
    $('list').innerHTML=m.items.map((x,i)=>({x,i})).sort((a,b)=>b.x.exists-a.x.exists).map(({x,i})=>
      '<label class="row"><input type="checkbox" class="pick" data-n="'+i+'"'+(x.exists?' data-ex="1"':'')+(x.selected?' checked':'')+'>'
      +name(x,i)+(x.exists?tag('over','Đã có'):tag('new','Mới'))+(x.hasF?tag('del','xóa .f'):'')+'</label>').join('');
    $('all').onchange=()=>{boxes().forEach(c=>{if(c.dataset.ex)c.checked=$('all').checked});count()};
    $('list').onchange=count;
    $('no').onclick=()=>vs.postMessage({type:'cancel'});
    $('go').onclick=()=>{$('go').disabled=true;vs.postMessage({type:'copy',picked:boxes().filter(c=>c.checked).map(c=>+c.dataset.n)})};
    count();
    return;
  }
  const n=s=>m.items.filter(x=>x.state===s).length,removed=m.items.filter(x=>x.removed).length;
  $('top').innerHTML=Object.keys(STATE).filter(n).map(s=>'<span class="'+s+'">'+STATE[s]+' '+n(s)+'</span>').join('')
    +(removed?'<span class="del">Đã xóa '+removed+' file .f</span>':'')
    +'<span class="sp"></span><button class="ghost" id="no">Đóng</button>';
  $('list').onchange=null;
  $('list').innerHTML=m.items.map((x,i)=>'<div class="row'+(x.state==='skip'?' skip':'')+'">'+tag(x.state,STATE[x.state])+name(x,i)
    +(x.removed?tag('del','đã xóa .f'):'')+(x.error?'<span class="msg">'+esc(x.error)+'</span>':'')+'</div>').join('');
  $('no').onclick=()=>vs.postMessage({type:'cancel'});
});
// bấm tên file để mở, không đổi trạng thái tick
document.addEventListener('click',e=>{const t=e.target.closest('.name');if(t){e.preventDefault();vs.postMessage({type:'open',index:+t.dataset.i})}});
vs.postMessage({type:'ready'});
</script></body></html>`;
}

module.exports = { pasteWithReport };
