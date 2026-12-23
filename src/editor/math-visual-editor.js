// Editor visual de equações (como o do Word): cursor, teclado e caixas. O modelo fica em ../mathvisual.js.
import {ui} from './core.js';
import {esc,mathHtml} from '../render.js';
import {clearPlaceholders,firstEmpty,indexRows,parse as mvParse,slots as mvSlots,structure as mvStructure,termBefore,toHtml as mvHtml,toLatex as mvLatex} from '../mathvisual.js';
import {closeFormula,formula,updateFormulaPreview} from './formula-panel.js';

// ---- Editor visual de equações (como o do Word): caixas para preencher, sem precisar de LaTeX ----
// Digite normalmente; ^ abre a potência, _ o índice, / transforma o que vem antes em fração,
// \nome + espaço vira símbolo ou estrutura. Setas e Tab andam entre as caixas. Tudo vira LaTeX.
export function mvMount(el,tex){
 ui.mv={el,root:mvParse(tex),undo:[]};
 ui.mv.caret={row:ui.mv.root,i:ui.mv.root.length};
 mvPaint(false);
}
// LaTeX digitado no campo da janela: as caixas acompanham.
export function mvLoad(tex){
 if(!ui.mv)return;
 mvSnap();
 ui.mv.root=mvParse(tex);
 ui.mv.caret={row:ui.mv.root,i:ui.mv.root.length};
 mvPaint(false);
}
export function mvPaint(sync=true){
 if(!ui.mv)return;
 const ids=new Map(),rows=[];
 const rid=r=>{if(!ids.has(r)){ids.set(r,rows.length);rows.push(r);}return ids.get(r);};
 ui.mv.el.innerHTML=mvHtml(ui.mv.root,{caret:ui.mv.caret,rid,raw:t=>{try{return mathHtml(t,false);}catch{return esc(t);}}});
 ui.mv.el.classList.toggle('empty',!ui.mv.root.length);
 ui.mv.rows=rows;
 if(sync&&formula){formula.panel.querySelector('.fx-tex').value=mvLatex(ui.mv.root);updateFormulaPreview();}
}
function mvSnap(){ui.mv.undo.push(mvLatex(ui.mv.root));if(ui.mv.undo.length>200)ui.mv.undo.shift();}
function mvInsert(nodes){
 mvSnap();
 const {row,i}=ui.mv.caret;
 row.splice(i,0,...nodes);
 const empty=firstEmpty(nodes);
 ui.mv.caret=empty?{row:empty,i:0}:{row,i:i+nodes.length};
 mvPaint();
}
export function mvInsertCode(code){
 if(!ui.mv)return;
 ui.mv.el.focus();
 if(code==='x^{2}')return mvInsert([mvStructure('sup')]);
 if(code==='x_{i}')return mvInsert([mvStructure('sub')]);
 if(code==='x_{i}^{2}')return mvInsert([mvStructure('sub'),mvStructure('sup')]);
 if(code.startsWith('\\text{')){
  const t=prompt('Texto dentro da fórmula:',code.slice(6,-1).trim());
  if(t!=null&&t.trim())mvInsert([{t:'text',v:(code.startsWith('\\text{ ')?' ':'')+t.trim()}]);
  return;
 }
 mvInsert(clearPlaceholders(mvParse(code)));
}
export function mvCaret(where){
 if(!ui.mv)return;
 const empty=where==='empty'&&firstEmpty(ui.mv.root);
 ui.mv.caret=empty?{row:empty,i:0}:{row:ui.mv.root,i:where==='start'?0:ui.mv.root.length};
 mvPaint(false);
}
// Seta na ponta da equação: conclui e volta para o texto, antes ou depois dela.
function mvLeave(dir){
 if(!formula?.chipKey)return false;
 mvCommand();closeFormula(true,dir<0?'before':'after');
 return true;
}
// Movimento do cursor entre as caixas.
function mvLeft(){
 const {row,i}=ui.mv.caret;
 if(i>0){
  const n=row[i-1],sl=mvSlots(n);
  if(sl.length){const r=n[sl.at(-1)];ui.mv.caret={row:r,i:r.length};}else ui.mv.caret={row,i:i-1};
  return;
 }
 const info=indexRows(ui.mv.root).get(row);if(!info)return;
 const sl=mvSlots(info.node),k=sl.indexOf(info.slot);
 if(k>0){const r=info.node[sl[k-1]];ui.mv.caret={row:r,i:r.length};}
 else ui.mv.caret={row:info.parent,i:info.at};
}
function mvRight(){
 const {row,i}=ui.mv.caret;
 if(i<row.length){
  const n=row[i],sl=mvSlots(n);
  if(sl.length)ui.mv.caret={row:n[sl[0]],i:0};else ui.mv.caret={row,i:i+1};
  return;
 }
 mvExit(1);
}
// Sai da caixa atual: para a próxima caixa da mesma estrutura ou para depois dela.
function mvExit(dir){
 const {row}=ui.mv.caret,info=indexRows(ui.mv.root).get(row);
 if(!info){ui.mv.caret={row,i:dir>0?row.length:0};return;}
 const sl=mvSlots(info.node),k=sl.indexOf(info.slot),j=k+dir;
 if(j>=0&&j<sl.length){const r=info.node[sl[j]];ui.mv.caret={row:r,i:dir>0?0:r.length};}
 else ui.mv.caret={row:info.parent,i:info.at+(dir>0?1:0)};
}
function mvVertical(up){
 const info=indexRows(ui.mv.root).get(ui.mv.caret.row);if(!info)return false;
 const n=info.node,pairs={frac:['a','b'],op:['hi','lo'],sqrt:['n','a']}[n.t];
 if(pairs){
  const [top,bottom]=pairs,to=up?top:bottom;
  if(info.slot!==to&&n[to]){ui.mv.caret={row:n[to],i:Math.min(ui.mv.caret.i,n[to].length)};return true;}
 }
 if((n.t==='sup'&&!up)||(n.t==='sub'&&up)){ui.mv.caret={row:info.parent,i:info.at+1};return true;}
 return false;
}
function mvBackspace(){
 const {row,i}=ui.mv.caret;
 if(i>0){
  const n=row[i-1],sl=mvSlots(n);
  if(sl.length&&sl.some(s=>n[s].length)){const r=n[sl.at(-1)];ui.mv.caret={row:r,i:r.length};mvPaint(false);return;}
  mvSnap();row.splice(i-1,1);ui.mv.caret={row,i:i-1};mvPaint();return;
 }
 const info=indexRows(ui.mv.root).get(row);if(!info)return;
 const n=info.node;
 if(mvSlots(n).every(s=>!n[s].length)){mvSnap();info.parent.splice(info.at,1);ui.mv.caret={row:info.parent,i:info.at};mvPaint();return;}
 ui.mv.caret={row:info.parent,i:info.at};mvPaint(false);
}
function mvDelete(){
 const {row,i}=ui.mv.caret;
 if(i>=row.length)return;
 const n=row[i],sl=mvSlots(n);
 if(sl.length&&sl.some(s=>n[s].length)){ui.mv.caret={row:n[sl[0]],i:0};mvPaint(false);return;}
 mvSnap();row.splice(i,1);mvPaint();
}
// "\nome" digitado logo antes do cursor: vira estrutura ou símbolo.
function mvCommand(){
 const {row,i}=ui.mv.caret;
 let j=i;
 while(j>0&&row[j-1].t==='c'&&/[a-zA-Z]/.test(row[j-1].v))j--;
 if(j===i||j===0||row[j-1].t!=='c'||row[j-1].v!=='\\')return false;
 const name=row.slice(j,i).map(n=>n.v).join('');
 const st=mvStructure(name);
 const nodes=st?[st]:[{t:'cmd',v:'\\'+name}];
 mvSnap();
 row.splice(j-1,i-j+1,...nodes);
 const empty=firstEmpty(nodes);
 ui.mv.caret=empty?{row:empty,i:0}:{row,i:j-1+nodes.length};
 mvPaint();
 return true;
}
function mvType(ch){
 const {row,i}=ui.mv.caret;
 if(ch===' '){mvCommand();return;}
 if(!/[a-zA-Z]/.test(ch))mvCommand();
 if(ch==='^'||ch==='_'){mvInsert([mvStructure(ch==='^'?'sup':'sub')]);return;}
 if(ch==='/'){
  const c=ui.mv.caret;
  mvSnap();
  const j=termBefore(c.row,c.i),num=c.row.splice(j,c.i-j),f={t:'frac',a:num,b:[]};
  c.row.splice(j,0,f);
  ui.mv.caret={row:num.length?f.b:f.a,i:0};
  mvPaint();return;
 }
 mvInsert([{t:'c',v:ch==='*'?'·':ch}]);
}
export function mvKey(e){
 if(!ui.mv)return;
 const k=e.key;
 if(e.ctrlKey||e.metaKey){
  if(k.toLowerCase()==='z'){e.preventDefault();const prev=ui.mv.undo.pop();if(prev!=null){ui.mv.root=mvParse(prev);ui.mv.caret={row:ui.mv.root,i:ui.mv.root.length};mvPaint();}}
  return;
 }
 const moves={ArrowLeft:mvLeft,ArrowRight:mvRight,Home:()=>{ui.mv.caret.i=0;},End:()=>{ui.mv.caret.i=ui.mv.caret.row.length;},Tab:()=>mvExit(e.shiftKey?-1:1)};
 const {row,i}=ui.mv.caret;
 if(row===ui.mv.root&&(k==='ArrowLeft'&&i===0||k==='ArrowRight'&&i===row.length)&&formula?.chipKey){e.preventDefault();mvLeave(k==='ArrowLeft'?-1:1);return;}
 if(moves[k]){e.preventDefault();moves[k]();mvPaint(false);return;}
 if(k==='ArrowUp'||k==='ArrowDown'){e.preventDefault();if(mvVertical(k==='ArrowUp'))mvPaint(false);else mvLeave(k==='ArrowUp'?-1:1);return;}
 if(k==='Backspace'){e.preventDefault();mvBackspace();return;}
 if(k==='Delete'){e.preventDefault();mvDelete();return;}
 if(k==='Enter'){e.preventDefault();mvCommand();closeFormula(true,'after');return;}
 if(k.length===1&&!e.altKey){e.preventDefault();mvType(k);}
}
export function mvClick(e){
 ui.mv.el.focus();
 const t=e.target.closest('[data-r]');
 if(!t||!ui.mv.el.contains(t)){
  // Clique na borda do quadro: começo ou fim, conforme o lado mais próximo.
  const r=ui.mv.el.getBoundingClientRect();
  ui.mv.caret={row:ui.mv.root,i:e.clientX<r.left+r.width/2?0:ui.mv.root.length};mvPaint(false);return;
 }
 const row=ui.mv.rows[Number(t.dataset.r)];
 if(!row)return;
 if(t.dataset.i==null){
  // Clique na linha (fora de um símbolo): o cursor vai para o ponto mais próximo na horizontal.
  const kids=[...t.querySelectorAll(':scope > [data-i]')];
  let i=row.length;
  for(const k of kids){const r=k.getBoundingClientRect();if(e.clientX<r.left+r.width/2){i=Number(k.dataset.i);break;}}
  ui.mv.caret={row,i};
 }
 else if(t.classList.contains('mv-ph'))ui.mv.caret={row,i:0};
 else{
  const i=Number(t.dataset.i),r=t.getBoundingClientRect();
  // Dois cliques num texto da fórmula: muda o texto.
  if(e.detail===2&&Date.now()-formula.opened>700&&row[i]?.t==='text'){const v=prompt('Texto dentro da fórmula:',row[i].v.trim());if(v!=null){mvSnap();row[i].v=(row[i].v.startsWith(' ')?' ':'')+v.trim();mvPaint();}return;}
  ui.mv.caret={row,i:e.clientX>r.left+r.width/2?i+1:i};
 }
 mvPaint(false);
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initMathVisualEditor(){
 document.addEventListener('paste',e=>{
  if(!ui.mv||!e.target.closest?.('.mv-editor'))return;
  e.preventDefault();
  const t=e.clipboardData.getData('text/plain').trim().replace(/^\$+|\$+$/g,'');
  if(t)mvInsert(mvParse(t));
 });
}
