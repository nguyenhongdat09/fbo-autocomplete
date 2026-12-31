// Chế độ "Tự do" của tab Query: viết SQL bất kỳ, gợi ý bảng/cột/proc, snippet, format.
// Chạy chung scope với script của queryTab (qCm, objects, ident, post, toast…).

const css = String.raw`
.qview.free .qcombo,.qview.free .qper,.qview.free .qgen,.qview:not(.free) .qonly{display:none}
.qview.free #qDb{display:none}
.qdbs{display:flex;height:28px;border:1px solid var(--border2);border-radius:6px;overflow:hidden}
.qdbs button{min-width:44px;border:0;background:transparent;color:var(--muted);font-size:12px;cursor:pointer}
.qdbs button+button{border-left:1px solid var(--border2)}
.qdbs button.on{background:var(--sel);color:var(--bright);font-weight:600}
.qtools{display:flex;gap:2px}
.qtool{display:grid;place-items:center;width:30px;height:28px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--muted);cursor:pointer}
.qtool svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round}
.qtool:hover{background:var(--hover);color:var(--bright)}.qtool.on{background:var(--sel);color:var(--soft)}
.q-link{text-decoration:underline;color:var(--accent)!important;cursor:pointer}
.CodeMirror-linenumber{color:var(--dim);padding:0 8px 0 10px;cursor:pointer}.CodeMirror-gutters{background:var(--editor,#1e1f22);border-right:1px solid var(--border)}
.CodeMirror-activeline-background{background:rgba(127,127,127,.09)}
.CodeMirror-focused .CodeMirror-matchingbracket{color:var(--bright)!important;background:rgba(79,141,247,.35)}
.CodeMirror-dialog{background:var(--elev);color:var(--bright);border-color:var(--border2);padding:6px 12px;z-index:15}
.CodeMirror-dialog input{font:12.5px var(--mono);color:var(--bright);width:22em}
.CodeMirror-dialog button{background:var(--input);color:var(--bright);border:1px solid var(--border2);border-radius:5px;margin-left:6px}
.cm-searching{background:rgba(234,179,8,.3)}
.CodeMirror-hints{max-height:260px}
`;

const script = String.raw`
let qFree=false,qFreeDb='app',qFreeDoc=null,qFormDoc=null,qHintTimer=0,qFmtSeq=0,qFmt=null,qObjIndex=null,qObjSource=null,qLink=null,qWrap=!!settings.wrap;
const qAsking=new Set();
const Q_LINK_KINDS={P:'proc',FN:'function',V:'view',TR:'trigger'};
const qCols={};
const Q_WORDS=('SELECT FROM WHERE AND OR NOT IN EXISTS LIKE BETWEEN IS NULL AS ON INNER LEFT RIGHT FULL OUTER CROSS APPLY JOIN GROUP ORDER BY HAVING DISTINCT TOP UNION ALL INSERT INTO VALUES UPDATE SET DELETE TRUNCATE TABLE CREATE ALTER DROP PROCEDURE FUNCTION VIEW INDEX TRIGGER DECLARE BEGIN END IF ELSE WHILE CASE WHEN THEN EXEC RETURN PRINT TRAN COMMIT ROLLBACK TRY CATCH RAISERROR WITH OVER PARTITION ASC DESC NOLOCK OUTPUT INT BIT NUMERIC DECIMAL CHAR VARCHAR NCHAR NVARCHAR DATETIME SMALLDATETIME').split(' ');
const Q_FUNCS=('COUNT SUM MIN MAX AVG ISNULL COALESCE NULLIF CAST CONVERT LEN DATALENGTH LEFT RIGHT SUBSTRING CHARINDEX PATINDEX REPLACE STUFF LTRIM RTRIM UPPER LOWER REPLICATE REVERSE ROUND FLOOR CEILING ABS GETDATE DATEADD DATEDIFF DATEPART DATENAME YEAR MONTH DAY ROW_NUMBER RANK DENSE_RANK OBJECT_ID OBJECT_NAME SCOPE_IDENTITY NEWID').split(' ');
// ^ là vị trí con trỏ sau khi chèn
const Q_SNIPPETS={
  ssf:'SELECT * FROM ^',st:'SELECT TOP 100 * FROM ^',sc:'SELECT COUNT(*) FROM ^',sw:'SELECT *\\nFROM ^\\nWHERE 1 = 1',
  ij:'INNER JOIN ^ AS b ON ',lj:'LEFT JOIN ^ AS b ON ',gb:'GROUP BY ^',ob:'ORDER BY ^',
  upd:'UPDATE ^\\nSET \\nWHERE ',ins:'INSERT INTO ^ ()\\nVALUES ()',del:'DELETE FROM ^\\nWHERE ',
  ife:'IF EXISTS (SELECT 1 FROM ^)\\nBEGIN\\n    \\nEND',bt:'BEGIN TRAN\\n    ^\\nROLLBACK TRAN',
  cte:';WITH c AS (\\n    SELECT ^\\n)\\nSELECT * FROM c',rn:'ROW_NUMBER() OVER (PARTITION BY ^ ORDER BY )'
};
const Q_NOT_ALIAS=/^(where|on|inner|left|right|full|cross|outer|join|group|order|having|union|set|with|values|select|as|and|or|begin|end|go|from|when|then|else|for|option|pivot|unpivot)$/i;
const qBare=s=>s.replace(/[\[\]]/g,'').replace(/^.*\./,'');

function qIndex(){
  if(!objects){return new Map()}
  if(qObjSource===objects)return qObjIndex;
  qObjSource=objects;qObjIndex=new Map();
  objects.forEach(o=>{const k=o[0].toLowerCase(),old=qObjIndex.get(k);if(!old||o[2]===qFreeDb)qObjIndex.set(k,o)});
  return qObjIndex;
}
// vùng quanh con trỏ (tối đa 150 dòng mỗi phía, dừng ở GO) để văn bản dài không làm chậm
function qAround(line){
  const doc=qCm.getDoc(),go=/^\s*go\s*$/i;
  let a=line,b=line;
  while(a>0&&line-a<150&&!go.test(doc.getLine(a-1)))a--;
  while(b<doc.lastLine()&&b-line<150&&!go.test(doc.getLine(b+1)))b++;
  return doc.getRange({line:a,ch:0},{line:b,ch:doc.getLine(b).length});
}
function qRefs(text){
  const re=/\b(?:from|join|update|into|apply)\s+((?:\[?\w+\]?\.){0,2}\[?[#@]?[\w$]+\]?)(?=(\s+(?:as\s+)?([A-Za-z_]\w*))?)/gi,refs=[];
  let m;
  while((m=re.exec(text)))refs.push({table:qBare(m[1]),alias:m[3]&&!Q_NOT_ALIAS.test(m[3])?m[3]:''});
  return refs;
}
// cột lấy một lần rồi nhớ; chưa có thì hỏi và mở lại gợi ý khi nhận được
function qColumns(table){
  const o=qIndex().get(table.toLowerCase());
  if(!o||(o[1]!=='U'&&o[1]!=='V'))return [];
  const key=o[2]+'.'+o[0].toLowerCase();
  if(!qCols[key]){qCols[key]={list:[],wait:true};post('columns',{key,db:o[2],table:o[0]})}
  return qCols[key].list;
}
function onColumns(msg){
  qCols[msg.key]={list:msg.columns||[]};
  if(qFree&&qCm.hasFocus())freeHint(false);
}
function qItem(text,label,tag,cursor){
  const item={text,render:el=>{el.textContent=label;const t=document.createElement('em');t.textContent=tag;el.appendChild(t)}};
  if(cursor>=0)item.hint=(cm,data,c)=>{
    const from=data.from,head=text.slice(0,cursor).split('\\n');
    cm.replaceRange(text,from,data.to,'complete');
    cm.setCursor({line:from.line+head.length-1,ch:(head.length>1?0:from.ch)+head[head.length-1].length});
  };
  return item;
}
function freeSuggest(editor,manual){
  const c=editor.getCursor(),line=editor.getLine(c.line),left=line.slice(0,c.ch);
  if(!manual&&/comment|string/.test(editor.getTokenTypeAt(c)||''))return null;
  const word=left.match(/[@#]*[\w$]*$/)[0],low=word.toLowerCase(),before=left.slice(0,c.ch-word.length);
  const qualifier=before.match(/(\[?[#@]?[\w$]+\]?)\.$/);
  const head=before.trim()?before:(c.line?editor.getLine(c.line-1)+' ':'')+before;
  const wantTable=/\b(from|join|update|into|table|apply)\s+$/i.test(head),wantProc=/\b(exec|execute)\s+$/i.test(head);
  if(!manual&&!word&&!qualifier&&!wantTable&&!wantProc)return null;
  if(/^\d/.test(word))return null;
  const out=[],seen=new Set();
  let exact=false;
  // hạng 0: bắt đầu bằng từ đang gõ, hạng 1: chỉ chứa
  const add=(name,tag,group,text,cursor)=>{
    const n=name.toLowerCase(),at=n.indexOf(low);
    if(at<0||seen.has(n))return;
    if(n===low&&group!=='s'){exact=true;return}
    seen.add(n);out.push({rank:(at?1000:0)+(group==='s'&&n===low?-1:0),order:out.length,item:qItem(text===undefined?ident(name):text,name,tag,cursor)});
  };
  const objectsOf=(kinds,limit)=>{
    if(!objects)return;
    let n=0;
    for(const o of objects){
      if(!kinds.includes(o[1])||PARTITION.test(o[0])||!o[0].toLowerCase().includes(low))continue;
      add(o[0],KIND[o[1]][1]+(o[2]==='sys'?' · Sys':''),'o',o[2]===qFreeDb?ident(o[0]):(o[2]==='sys'?'/*Sys*/ ':'/*App*/ ')+ident(o[0]));
      if(++n>=limit)break;
    }
  };
  const around=qAround(c.line);
  if(qualifier){
    const q=qBare(qualifier[1]).toLowerCase(),ref=qRefs(around).find(r=>r.alias.toLowerCase()===q);
    if(q==='dbo')objectsOf(['U','V','P','FN'],300);
    else qColumns(ref?ref.table:q).forEach(x=>add(x[0],x[1],'c'));
  }else if(wantTable)objectsOf(['U','V','FN'],300);
  else if(wantProc)objectsOf(['P'],300);
  else if(/^[@#]/.test(word)){
    (around.match(word[0]==='@'?/@@?\w+/g:/##?\w+/g)||[]).forEach(v=>add(v,word[0]==='@'?'biến':'bảng tạm','v',v));
  }else{
    const snip=Q_SNIPPETS[low];
    if(snip)add(low,'snippet','s',snip.replace('^',''),snip.indexOf('^'));
    const refs=qRefs(around);
    refs.forEach(r=>{if(r.alias)add(r.alias,r.table,'a')});
    refs.forEach(r=>qColumns(r.table).forEach(x=>add(x[0],x[1]+' · '+r.table,'c')));
    Q_WORDS.forEach(k=>add(k,'','k',k));
    Q_FUNCS.forEach(f=>add(f,'hàm','f',f+'()',f.length+1));
    if(word.length>1)objectsOf(['U','V','P','FN'],200);
  }
  // gõ đủ một từ thì đóng gợi ý để Enter xuống dòng
  if(exact&&!manual&&!Q_SNIPPETS[low])return null;
  out.sort((a,b)=>a.rank-b.rank||a.order-b.order);
  return {list:out.slice(0,60).map(x=>x.item),from:CodeMirror.Pos(c.line,c.ch-word.length),to:c};
}
function freeHint(manual){
  qCm.showHint({completeSingle:false,hint:editor=>freeSuggest(editor,manual)||{list:[],from:editor.getCursor(),to:editor.getCursor()}});
}
function freeInput(change){
  if(change.origin!=='+input'||!/[\w$@#. ]$/.test(change.text.join('')))return;
  clearTimeout(qHintTimer);
  qHintTimer=setTimeout(()=>{if(qFree&&!qCm.state.completionActive)freeHint(false)},90);
}
function freeFormat(){
  const sel=qCm.somethingSelected(),text=sel?qCm.getSelection():qCm.getValue();
  if(!text.trim())return;
  qFmt={seq:++qFmtSeq,doc:qCm.getDoc(),gen:qCm.changeGeneration(),from:sel?qCm.getCursor('from'):null,to:sel?qCm.getCursor('to'):null};
  post('formatSql',{seq:qFmt.seq,text});
}
function onFormatted(msg){
  if(!qFmt||msg.seq!==qFmt.seq)return;
  if(msg.error)return toast('Không format được: '+msg.error);
  if(qCm.getDoc()!==qFmt.doc||!qCm.isClean(qFmt.gen))return;
  if(qFmt.from)return qCm.replaceRange(msg.text,qFmt.from,qFmt.to);
  const at=qCm.getCursor(),top=qCm.getScrollInfo().top;
  qCm.operation(()=>{qCm.replaceRange(msg.text,{line:0,ch:0},{line:qCm.lastLine(),ch:qCm.getLine(qCm.lastLine()).length});qCm.setCursor(at)});
  qCm.scrollTo(null,top);
}
function freeCase(){
  const s=qCm.getSelections();
  const up=s.some(x=>x!==x.toUpperCase());
  qCm.replaceSelections(s.map(x=>up?x.toUpperCase():x.toLowerCase()),'around');
}
function drawWrap(){$('qWrap').classList.toggle('on',qWrap);$('qWrap').setAttribute('aria-pressed',qWrap)}
function toggleWrap(){
  qWrap=!qWrap;qCm.setOption('lineWrapping',qWrap);drawWrap();
  post('setting',{key:'wrap',value:qWrap});
}
const freeKeys={
  'Alt-Z':toggleWrap,
  'Ctrl-Space':()=>freeHint(true),'Ctrl-/':cm=>cm.toggleComment({lineComment:'--'}),
  'Ctrl-F':'findPersistent','Ctrl-H':'replace','Ctrl-G':'jumpToLine','Shift-Alt-F':freeFormat,'Shift-Ctrl-U':freeCase,
  Tab:cm=>cm.somethingSelected()?cm.indentSelection('add'):cm.replaceSelection(' '.repeat(cm.getOption('indentUnit')-cm.getCursor().ch%cm.getOption('indentUnit')),'end'),
  'Shift-Tab':cm=>cm.indentSelection('subtract')
};
function setFree(on){
  initQuery();
  if(on===qFree)return;
  qFree=on;$('qFree').checked=on;
  qCm.closeHint();
  document.querySelector('.qview').classList.toggle('free',on);
  if(on){
    if(!qFreeDoc){qFreeDoc=CodeMirror.Doc('','text/x-mssql');qFreeDb=qInfo.db||'app'}
    qFormDoc=qCm.swapDoc(qFreeDoc);
  }else qCm.swapDoc(qFormDoc);
  qCm.operation(()=>{
    const options={lineNumbers:on,lineWrapping:on?qWrap:true,indentUnit:4,indentWithTabs:false,matchBrackets:on,autoCloseBrackets:on,styleActiveLine:on,extraKeys:on?freeKeys:{'Ctrl-Space':columnHint}};
    Object.keys(options).forEach(k=>qCm.setOption(k,options[k]));
  });
  $('qRun').disabled=false;
  drawQuery();qCm.refresh();qCm.focus();
}
function drawFree(){
  [...$('qDbs').children].forEach(b=>b.classList.toggle('on',b.dataset.db===qFreeDb));
  $('qNote').textContent='';$('qRun').disabled=false;
}
function setFreeDb(db){qFreeDb=db==='sys'?'sys':'app';qObjSource=null;if(qFree)drawFree()}
// đưa script của object lên đầu editor tự do, code đang có đẩy xuống sau GO
function qPrepend(text,db){
  setMode('query');setFree(true);
  if(db!==qFreeDb&&qCm.getValue().trim())toast('Đã chuyển sang database '+(db==='sys'?'Sys':'App'));
  setFreeDb(db);
  let block=text.replace(/\r\n?/g,'\n').replace(/\s+$/,'');
  if(!/\nGO$/i.test(block))block+='\nGO';
  const empty=qCm.lineCount()===1&&!qCm.getLine(0).trim();
  qCm.replaceRange(block+(empty?'\n':'\n\n'),{line:0,ch:0},empty?{line:0,ch:qCm.getLine(0).length}:undefined);
  qCm.setCursor(0,0);qCm.scrollTo(0,0);qCm.focus();
}
function askScript(name,db,kind){
  const key=db+'.'+name;
  if(qAsking.has(key))return;
  qAsking.add(key);$('state').textContent='Đang lấy '+name+'…';
  post('queryScript',{name,db,kind});
}
function onQueryScript(msg){
  qAsking.delete(msg.db+'.'+msg.name);$('state').textContent='';
  if(msg.error)return toast('Không lấy được '+msg.name+': '+msg.error);
  qPrepend(msg.text,msg.db);
}
// Ctrl+rê chuột gạch chân tên proc / function / view / trigger, Ctrl+Click đưa script lên đầu
function objectAt(e){
  const pos=qCm.coordsChar({left:e.clientX,top:e.clientY},'window'),line=qCm.getLine(pos.line);
  const re=/[\w$#@]+/g;
  let m;
  while((m=re.exec(line))){
    if(pos.ch<m.index||pos.ch>m.index+m[0].length)continue;
    const o=qIndex().get(m[0].toLowerCase());
    return o&&Q_LINK_KINDS[o[1]]?{o,from:{line:pos.line,ch:m.index},to:{line:pos.line,ch:m.index+m[0].length}}:null;
  }
  return null;
}
function clearLink(){if(qLink){qLink.clear();qLink=null}}
function initLinks(){
  if(!objects)loadObjects();
  const box=qCm.getWrapperElement();
  box.addEventListener('mousemove',e=>{
    const hit=e.ctrlKey||e.metaKey?objectAt(e):null;
    clearLink();
    if(hit)qLink=qCm.markText(hit.from,hit.to,{className:'q-link',title:'Ctrl+Click: đưa '+Q_LINK_KINDS[hit.o[1]]+' '+hit.o[0]+' lên đầu'});
  });
  box.addEventListener('mouseleave',clearLink);
  document.addEventListener('keyup',e=>{if(e.key==='Control'||e.key==='Meta')clearLink()});
  qCm.on('mousedown',(cm,e)=>{
    const hit=e.button===0&&(e.ctrlKey||e.metaKey)?objectAt(e):null;
    if(!hit)return;
    e.preventDefault();clearLink();
    askScript(hit.o[0],hit.o[2],hit.o[1]);
  });
}
// click hoặc kéo trên cột số dòng để tô trọn các dòng tương ứng
function selectLines(cm,from_line,to_line){
  const last=cm.lastLine(),a=Math.max(0,Math.min(last,from_line)),b=Math.max(0,Math.min(last,to_line));
  const end=line=>line<last?{line:line+1,ch:0}:{line,ch:cm.getLine(line).length};
  const anchor=b>=a?{line:a,ch:0}:end(a),head=b>=a?end(b):{line:b,ch:0};
  cm.setSelection(anchor,head,{scroll:true});
}
function initGutterSelect(){
  qCm.on('gutterClick',(cm,line,gutter,e)=>{
    if(e.type!=='mousedown'||e.button!==0||gutter!=='CodeMirror-linenumbers')return;
    cm.focus();
    const cur_anchor=cm.getCursor('anchor'),cur_head=cm.getCursor('head');
    const anchor_line=e.shiftKey?(cur_anchor.ch===0&&cur_anchor.line>cur_head.line?cur_anchor.line-1:cur_anchor.line):line;
    selectLines(cm,anchor_line,line);
    const on_move=ev=>{
      if(!(ev.buttons&1))return on_up();
      selectLines(cm,anchor_line,cm.lineAtHeight(ev.clientY,'window'));
    };
    const on_up=()=>{
      window.removeEventListener('mousemove',on_move);
      window.removeEventListener('mouseup',on_up);
      window.removeEventListener('blur',on_up);
    };
    window.addEventListener('mousemove',on_move);
    window.addEventListener('mouseup',on_up);
    window.addEventListener('blur',on_up);
  });
}
$('qFree').onchange=e=>setFree(e.target.checked);
$('qDbs').onclick=e=>{const b=e.target.closest('button');if(!b)return;setFreeDb(b.dataset.db);qCm.focus()};
$('qFormat').onclick=()=>{freeFormat();qCm.focus()};
drawWrap();
$('qWrap').onclick=()=>{toggleWrap();qCm.focus()};
$('qClear').onclick=()=>{qCm.setValue('');qCm.focus()};
`;

module.exports = { css, script };
