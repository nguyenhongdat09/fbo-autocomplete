// Chế độ "Tự do" của tab Query: viết SQL bất kỳ, gợi ý bảng/cột/proc, snippet, format.
// Chạy chung scope với script của queryTab (qCm, objects, ident, post, toast…).

const css = String.raw`
.qview.free .qcombo,.qview.free .qper,.qview.free .qgen,.qview:not(.free) .qonly{display:none}
.qview.free #qDb{cursor:pointer;user-select:none;padding:4px 12px}
.qrun{width:38px;height:32px;padding:0;justify-content:center;font-size:13px}
.CodeMirror-linenumber{color:var(--dim);padding:0 8px 0 10px}.CodeMirror-gutters{background:var(--editor,#1e1f22);border-right:1px solid var(--border)}
.CodeMirror-activeline-background{background:rgba(127,127,127,.09)}
.CodeMirror-focused .CodeMirror-matchingbracket{color:var(--bright)!important;background:rgba(79,141,247,.35)}
.CodeMirror-dialog{background:var(--elev);color:var(--bright);border-color:var(--border2);padding:6px 12px;z-index:15}
.CodeMirror-dialog input{font:12.5px var(--mono);color:var(--bright);width:22em}
.CodeMirror-dialog button{background:var(--input);color:var(--bright);border:1px solid var(--border2);border-radius:5px;margin-left:6px}
.cm-searching{background:rgba(234,179,8,.3)}
.CodeMirror-hints{max-height:260px}
`;

const script = String.raw`
let qFree=false,qFreeDb='app',qFreeDoc=null,qFormDoc=null,qSaveTimer=0,qHintTimer=0,qFmtSeq=0,qFmt=null,qObjIndex=null,qObjSource=null;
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
function freeSave(now){
  clearTimeout(qSaveTimer);
  const save=()=>{if(qFreeDoc)post('freeSave',{text:qFreeDoc.getValue(),db:qFreeDb})};
  if(now)save();else qSaveTimer=setTimeout(save,800);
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
const freeKeys={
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
    if(!qFreeDoc){qFreeDoc=CodeMirror.Doc('','text/x-mssql');qFreeDb=qInfo.db||'app';post('freeLoad')}
    qFormDoc=qCm.swapDoc(qFreeDoc);
    if(!objects)loadObjects();
  }else{freeSave(true);qCm.swapDoc(qFormDoc)}
  qCm.operation(()=>{
    const options={lineNumbers:on,lineWrapping:!on,indentUnit:4,indentWithTabs:false,matchBrackets:on,autoCloseBrackets:on,styleActiveLine:on,extraKeys:on?freeKeys:{'Ctrl-Space':columnHint}};
    Object.keys(options).forEach(k=>qCm.setOption(k,options[k]));
  });
  $('qRun').disabled=false;
  drawQuery();qCm.refresh();qCm.focus();
}
function drawFree(){
  $('qDb').classList.remove('hide');$('qDb').textContent=qFreeDb==='sys'?'SYS':'APP';
  $('qDb').title='Bấm để đổi App / Sys';$('qNote').textContent='';$('qRun').disabled=false;
}
function onFreeText(msg){
  if(!msg.text||!qFreeDoc||qFreeDoc.lineCount()>1||qFreeDoc.getLine(0))return;
  qFreeDoc.setValue(msg.text);qFreeDoc.clearHistory();
  qFreeDb=msg.db==='sys'?'sys':'app';
  if(qFree){drawFree();qCm.setCursor(qCm.lineCount(),0)}
}
$('qFree').onchange=e=>setFree(e.target.checked);
$('qDb').onclick=()=>{if(!qFree)return;qFreeDb=qFreeDb==='app'?'sys':'app';qObjSource=null;drawFree();freeSave();qCm.focus()};
$('qFormat').onclick=()=>{freeFormat();qCm.focus()};
`;

module.exports = { css, script };
