// Edição direta na folha (duplo clique), com a navegação pelo teclado.
import {client,doc,get,pages,store,ui} from './core.js';
import {block} from '../models.js';
import {esc,hyphenateText} from '../render.js';
import {fromEditor,toEditor} from '../richtext.js';
import {splitMath} from '../mathtext.js';
import {paintOutline} from './outline.js';
import {render} from './sheet.js';
import {markBlock,selectItem,startHeaderEdit} from './selection.js';
import {pageScale} from './image-tools.js';
import {chipify,collapseSrc,expandChip,openVisual,setCaret,srcOf} from './math-inline.js';
import {closeFormula,formula,openFormula} from './formula-panel.js';
import {tableDialog} from './inspector.js';
import {sendPresence} from './presence.js';
import {paintRibbon} from './ribbon.js';
import {hideAnswerTip} from './answer-tip.js';

// ---- Edição direta na folha (duplo clique) ----
const inlineTypes=['text','callout','title','subtitle'];
export const canInline=it=>Boolean(it)&&(it.kind==='question'||inlineTypes.includes(it.type));
export const inlineItem=()=>ui.inline&&doc().items.find(i=>i.id===ui.inline.id);
const fieldValue=f=>f.dataset.edit==='table'?tableValue(f):fromEditor(f.innerHTML);
// Conteúdo da tabela: uma linha por linha, colunas separadas por |.
export const tableRows=content=>String(content||'').split('\n').filter(r=>r.trim()).map(r=>r.split('|').map(c=>c.trim()));
const tableValue=table=>[...table.rows].map(tr=>[...tr.cells].map(td=>fromEditor(td.innerHTML).replace(/\|/g,'/').replace(/\n/g,' ').trim()).join(' | ')).join('\n');
export const fieldKey=el=>[el.dataset.edit,el.dataset.optionId||'',el.dataset.block||'',el.dataset.index||''].join(':');
// Hifenização durante a edição: mesmas regras da folha impressa (hifens opcionais, que não são salvos).
function fieldHyphenates(it,f){
 if(it.kind==='question'){
  if(f.dataset.edit==='option'){
   const b=it.options?.find(o=>o.id===f.dataset.optionId)?.content.find(b=>b.id===f.dataset.block);
   return b?.hyphenate!==false;
  }
  return ['statement','subitem'].includes(f.dataset.edit)&&it.hyphenate!==false;
 }
 return f.textContent.includes('\u00ad')||(it.hyphenate!==false&&['text','callout'].includes(it.type));
}
function hyphenateField(f){
 const sel=getSelection();
 const walker=document.createTreeWalker(f,NodeFilter.SHOW_TEXT);
 const nodes=[];while(walker.nextNode())if(!walker.currentNode.parentElement.closest('.math-chip,.math-src'))nodes.push(walker.currentNode);
 // Converte a posição do cursor: conta só os caracteres que não são hífen opcional.
 const plainIndex=(text,offset)=>text.slice(0,offset).replace(/\u00ad/g,'').length;
 const toOffset=(text,plain)=>{let n=0,i=0;for(;i<text.length&&n<plain;i++)if(text[i]!=='\u00ad')n++;return i;};
 const marks=sel.rangeCount?[['anchor',sel.anchorNode,sel.anchorOffset],['focus',sel.focusNode,sel.focusOffset]]:[];
 const moved={};
 for(const node of nodes){
  const plain=node.data.replace(/\u00ad/g,''),next=hyphenateText(plain);
  if(next===node.data)continue;
  for(const [k,n,o] of marks)if(n===node)moved[k]=toOffset(next,plainIndex(node.data,o));
  node.data=next;
  for(const [k,n] of marks)if(n===node&&moved[k]!=null)moved[k]={node,offset:moved[k]};
 }
 if(moved.anchor||moved.focus){
  const [,an,ao]=marks[0],[,fn,fo]=marks[1];
  const A=moved.anchor||{node:an,offset:ao},F=moved.focus||{node:fn,offset:fo};
  try{sel.setBaseAndExtent(A.node,A.offset,F.node,F.offset);}catch{}
 }
}
let hyphenTimer=null;
// Onde está a equação: no enunciado ou, com optionId, dentro de uma alternativa.
const mathList=(it,optionId)=>optionId?it.options?.find(o=>o.id===optionId)?.content:it.statement;
function fieldText(it,el){
 const kind=el.dataset.edit;
 if(kind==='block')return it.content;
 if(kind==='statement')return it.statement?.find(b=>b.id===el.dataset.block)?.content;
 if(kind==='option')return it.options?.find(o=>o.id===el.dataset.optionId)?.content.find(b=>b.id===el.dataset.block)?.content;
 if(kind==='subitem')return it.subitems?.[Number(el.dataset.index)]?.content;
 if(kind==='table')return it.statement?.find(b=>b.id===el.dataset.block)?.content;
 // Equação abaixo do texto: vira um campo com a fórmula centralizada, navegável como o texto.
 if(kind==='mathblock'){const b=mathList(it,el.dataset.optionId)?.find(b=>b.id===el.dataset.block),c=b?.content??'',d=b?.inline?'$':'$$';return c?d+c.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+d:'';}
}
function setFieldText(it,key,value){
 const [kind,optionId,blockId,index]=key.split(':');
 if(kind==='block'){it.content=value;return;}
 if(kind==='statement'||kind==='table'){const b=it.statement.find(b=>b.id===blockId);if(b)b.content=value;return;}
 if(kind==='mathblock'){
  const list=mathList(it,optionId)||[],i=list.findIndex(b=>b.id===blockId),b=list[i];
  if(!b)return;
  if(b.type!=='math'){b.content=value;return;}
  const parts=splitMath(value.replace(/\u00ad/g,'')).filter(p=>p.tex!=null||p.text.trim());
  const un=t=>t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
  if(!parts.length){list.splice(i,1);if(!list.some(x=>x.type==='text')&&(optionId||!list.length))list.push(block('text',''));return;}
  if(parts.length===1&&parts[0].tex!=null){b.content=un(parts[0].tex);return;}
  // Escreveu texto ao lado da equação: o bloco vira texto (com a equação centralizada dentro).
  b.type='text';b.content=value;
  return;
 }
 if(kind==='option'){const b=it.options.find(o=>o.id===optionId)?.content.find(b=>b.id===blockId);if(b)b.content=value;return;}
 if(kind==='subitem'){const sub=it.subitems[Number(index)];if(sub)sub.content=value;}
}
export const inlineFields=()=>ui.inline?[...pages.querySelectorAll('[data-item="'+CSS.escape(ui.inline.id)+'"] .inline-field, [data-item="'+CSS.escape(ui.inline.id)+'"] table.inline-table')]:[];
function caretOffset(field){
 const sel=getSelection();
 if(!sel.rangeCount||!field.contains(sel.focusNode))return null;
 const r=document.createRange();
 r.selectNodeContents(field);
 r.setEnd(sel.focusNode,sel.focusOffset);
 return r.toString().length;
}
function placeCaret(field,offset){
 field.focus({preventScroll:true});
 const r=document.createRange();
 if(offset==null){r.selectNodeContents(field);r.collapse(false);}
 else{
  const walker=document.createTreeWalker(field,NodeFilter.SHOW_TEXT);
  let left=offset,done=false;
  while(walker.nextNode()){
   const n=walker.currentNode;
   if(left<=n.data.length){r.setStart(n,left);done=true;break;}
   left-=n.data.length;
  }
  if(!done){r.selectNodeContents(field);r.collapse(false);}else r.collapse(true);
 }
 const sel=getSelection();sel.removeAllRanges();sel.addRange(r);
}
export function currentFocus(){
 const active=document.activeElement;
 if(!active?.classList?.contains('inline-field'))return null;
 return {key:fieldKey(active),offset:caretOffset(active)};
}
// Grava o texto digitado (sem redesenhar a folha, para não perder o cursor).
export function commitInline(){
 clearTimeout(ui.inlineTimer);ui.inlineTimer=null;
 if(!ui.inline)return false;
 const changes=inlineFields().map(f=>[fieldKey(f),fieldValue(f),f]).filter(([,value,f])=>value!==f.dataset.original);
 if(!changes.length)return false;
 const itemId=ui.inline.id;
 store.change(s=>{
  const it=s.docs.find(d=>d.id===s.active)?.items.find(i=>i.id===itemId);
  if(!it)return;
  for(const [key,value] of changes)setFieldText(it,key,value);
  if(it.kind==='question')it.updatedAt=new Date().toISOString();
 });
 for(const [,value,f] of changes)f.dataset.original=value;
 get('[data-action="undo"]').disabled=!store.canUndo;
 get('[data-action="redo"]').disabled=!store.canRedo;
 paintOutline();
 return true;
}
const articlesOf=itemId=>[...pages.querySelectorAll('[data-item="'+CSS.escape(itemId)+'"]')];
// from: elemento clicado; anchor: onde a questão estava na hora do clique (ela pode mudar de lugar ao redesenhar).
export function startInline(itemId,{point=null,select=false,edge=null,from=null,anchor=null}={}){
 const it=doc().items.find(i=>i.id===itemId);
 if(ui.preview||!canInline(it))return;
 if(ui.inline&&ui.inline.id!==itemId)commitInline();
 const under=point&&(from||document.elementFromPoint(point.x,point.y));
 let hit=under?.closest?.('.statement:not(.statement-text)');
 if(hit&&it.statement?.[Number(hit.dataset.stmt)]?.type==='math')hit=null;
 const onMath=!!under?.closest?.('.katex');
 setTimeout(()=>sendPresence(true));
 const onSheet=articlesOf(itemId)[0];
 ui.inline={id:itemId,point,anchor,reveal:!onSheet,onMath,select,fresh:true,focus:undefined,edge,block:hit?Number(hit.dataset.stmt):null};
 ui.selected=itemId;
 hideAnswerTip();
 render();
 if(!point)onSheet?.scrollIntoView({block:'center',behavior:'smooth'});
}
export function finishInline({silent=false,defer=false}={}){
 if(!ui.inline)return;
 if(formula)closeFormula(true);
 commitInline();
 ui.inline=null;
 setTimeout(()=>sendPresence(true));
 getSelection()?.removeAllRanges();
 // defer: recompõe depois do clique terminar, para não trocar a folha no meio dele.
 if(defer)document.addEventListener('mouseup',()=>setTimeout(()=>{if(!ui.inline)render();}),{once:true});
 else if(!silent)render();
 if(client?.user)ui.sync?.schedule();
}
// Depois de compor as páginas: transforma os textos da questão em campos editáveis.
export function activateInline(){
 if(!ui.inline)return;
 const it=inlineItem();
 if(!it){ui.inline=null;paintRibbon();return;}
 const articles=[...pages.querySelectorAll('[data-item="'+CSS.escape(ui.inline.id)+'"]')];
 if(it.kind==='question')for(const st of articles.flatMap(a=>[...a.querySelectorAll('.statement[data-stmt]')])){
  const b=it.statement[Number(st.dataset.stmt)];
  if(b?.type!=='math'||b.inline)continue;
  st.classList.add('statement-mathfield');
  st.innerHTML='<div class="rich mathblock-field" data-edit="mathblock" data-block="'+esc(b.id)+'" data-placeholder="Equação"></div>';
 }
 // Equação solta dentro de uma alternativa: também vira campo.
 if(it.kind==='question')for(const ob of articles.flatMap(a=>[...a.querySelectorAll('.answer-option .option-block')])){
  const o=it.options?.[Number(ob.closest('.answer-option').dataset.option)],b=o?.content[Number(ob.dataset.optBlock)];
  if(b?.type!=='math')continue;
  ob.innerHTML='<div class="rich mathblock-field" data-edit="mathblock" data-option-id="'+esc(o.id)+'" data-block="'+esc(b.id)+'" data-placeholder="Equação"></div>';
 }
 if(ui.inline.block!=null&&it.statement?.[ui.inline.block]?.type==='math')ui.inline.block=null;
 const fields=articles.flatMap(a=>[...a.querySelectorAll('[data-edit]')]);
 for(const a of articles){
  a.draggable=false;a.classList.add('inline-editing');
  // O texto serve para selecionar palavras; o rótulo "Questão 1" arrasta a questão inteira.
  for(const h of a.querySelectorAll('.question-heading')){h.draggable=true;h.title='Segure e arraste para mudar a questão de lugar';}
  a.insertAdjacentHTML('beforeend','<button type="button" class="edit-close" contenteditable="false" tabindex="-1" title="Fechar edição (Esc)" aria-label="Fechar edição">×</button>');
 }
 // Tabelas do enunciado: cada célula vira um campo.
 if(it.kind==='question')for(const st of articles.flatMap(a=>[...a.querySelectorAll('.statement[data-stmt]')])){
  const b=it.statement[Number(st.dataset.stmt)],table=st.querySelector('table');
  if(b?.type!=='table'||!table)continue;
  table.classList.add('inline-table');
  table.dataset.edit='table';table.dataset.block=b.id;
  const rows=tableRows(b.content);
  [...table.rows].forEach((tr,r)=>[...tr.cells].forEach((td,c)=>{
   td.innerHTML=toEditor(rows[r]?.[c]??'');
   td.contentEditable='true';td.spellcheck=true;td.classList.add('inline-cell');
  }));
  table.dataset.original=tableValue(table);
 }
 for(const f of fields){
  const hy=fieldHyphenates(it,f);
  f.innerHTML=toEditor(fieldText(it,f)??'');
  chipify(f);
  if(hy){f.dataset.hyphenate='';f.lang='pt-BR';hyphenateField(f);}
  f.contentEditable='true';
  f.spellcheck=true;
  f.classList.add('inline-field');
  f.setAttribute('role','textbox');
  f.setAttribute('aria-label',f.dataset.placeholder||'Texto');
  f.dataset.original=fromEditor(f.innerHTML);
 }
 ui.inline.height=inlineHeight();
 const {onMath,select,focus,fresh,edge,anchor,reveal}=ui.inline;
 let {point}=ui.inline;
 ui.inline.point=null;ui.inline.select=false;ui.inline.focus=undefined;ui.inline.fresh=false;ui.inline.focusLock=false;ui.inline.edge=null;ui.inline.anchor=null;ui.inline.reveal=false;
 markBlock();
 // Questão recém-criada: só agora existe na folha. A tela vai até ela.
 if(reveal)articles[0]?.scrollIntoView({block:'center'});
 // Ao concluir a questão anterior, esta pode ter subido ou descido: o ponto do clique acompanha.
 const moved=point&&anchor&&articles[anchor.i]?.getBoundingClientRect();
 if(moved)point={x:point.x+moved.left-anchor.left,y:point.y+moved.top-anchor.top};
 // Veio pelas setas da questão anterior/seguinte: cursor no começo (↓) ou no fim (↑) do texto.
 if(edge&&fields.length){
  const f=edge==='start'?fields[0]:fields.at(-1);
  f.scrollIntoView({block:'nearest'});placeCaret(f,edge==='start'?0:null);paintRibbon();return;
 }
 if(focus){
  const f=fields.find(f=>fieldKey(f)===focus.key);
  if(f){placeCaret(f,focus.offset);return;}
 }
 // Depois de mexer na tabela pela faixa, o cursor volta para a célula.
 if(ui.pendingCell&&ui.inline.block!=null){
  const table=pages.querySelector('[data-item="'+CSS.escape(ui.inline.id)+'"] .statement[data-stmt="'+ui.inline.block+'"] table');
  const cell=table?.rows[ui.pendingCell.r]?.cells[ui.pendingCell.c];
  ui.pendingCell=null;
  if(cell){placeCaret(cell,null);paintRibbon();return;}
 }
 // Duplo clique numa equação (no texto ou abaixo dele): já abre o editor visual nela.
 // A folha pode ter mudado um pouco de lugar ao entrar em edição: vale a fórmula mais próxima do clique.
 if(fresh&&onMath){
  let chip=null,gap=40;
  for(const c of articles.flatMap(a=>[...a.querySelectorAll('.inline-field .math-chip')])){
   const r=c.getBoundingClientRect(),g=Math.hypot(Math.max(r.left-point.x,0,point.x-r.right),Math.max(r.top-point.y,0,point.y-r.bottom));
   if(g<gap){gap=g;chip=c;}
  }
  if(chip)setTimeout(()=>{if(ui.inline)openVisual(chip);});
 }
 // Depois de uma mudança feita pela faixa, o cursor não volta para o texto.
 if(!fresh||ui.inline.block!=null||!fields.length){paintRibbon();return;}
 if(point){
  const r=document.caretRangeFromPoint?.(point.x,point.y);
  const pos=!r&&document.caretPositionFromPoint?.(point.x,point.y);
  const node=r?.startContainer||pos?.offsetNode;
  const f=node&&fields.find(f=>f.contains(node));
  if(f){
   f.focus({preventScroll:true});
   const range=document.createRange();
   range.setStart(node,r?r.startOffset:pos.offset);range.collapse(true);
   const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
   return;
  }
 }
 const first=fields[0];
 placeCaret(first,null);
 if(select){getSelection().selectAllChildren(first);}
}
let relayoutTimer=null;
const inlineHeight=()=>ui.inline?[...pages.querySelectorAll('[data-item="'+CSS.escape(ui.inline.id)+'"]')].reduce((sum,a)=>sum+a.getBoundingClientRect().height,0):0;
// ↑/↓ no texto em edição: na primeira/última linha de um campo, passa para o campo de cima/baixo
// (enunciado, linhas de tabela, alternativas, subitens), mantendo a posição horizontal.
export function caretRect(){
 const sel=getSelection();
 if(!sel.rangeCount)return null;
 const r=sel.getRangeAt(0).cloneRange();r.collapse(sel.focusNode===r.endContainer&&sel.focusOffset===r.endOffset?false:true);
 let rect=[...r.getClientRects()].pop();
 if(!rect||!rect.height){
  // Linha vazia ou campo vazio: usa o elemento no ponto do cursor (sem mexer no texto).
  const n=sel.focusNode,el=n.nodeType===1?(n.childNodes[sel.focusOffset]||n.childNodes[sel.focusOffset-1]||n):n.parentElement;
  rect=(el.nodeType===1?el:el.parentElement).getBoundingClientRect();
 }
 return rect;
}
// Retângulo do cursor mesmo quando o navegador não dá um (fim de linha, antes de quebra): usa o caractere ao lado.
function caretBox(){
 const sel=getSelection();if(!sel.rangeCount)return null;
 const n=sel.focusNode,o=sel.focusOffset;
 const r=document.createRange();r.setStart(n,o);r.collapse(true);
 let b=[...r.getClientRects()].pop();
 if(b&&b.height)return b;
 if(n.nodeType===3){
  const t=n.data;
  for(const [a,z] of [[o-1,o],[o,o+1]]){
   if(a<0||z>t.length||t.slice(a,z)==='\n')continue;
   r.setStart(n,a);r.setEnd(n,z);b=r.getBoundingClientRect();
   if(b.height)return b;
  }
 }
 // Encostado numa fórmula ou outro elemento: a linha dele.
 const skip=(x,d)=>{while(x?.nodeType===3&&!x.data.replace(/\u00ad/g,''))x=d<0?x.previousSibling:x.nextSibling;return x;};
 let el=n.nodeType===3?(o===0?skip(n.previousSibling,-1):null)||(o===n.data.length?skip(n.nextSibling,1):null):n.childNodes[o-1]||n.childNodes[o];
 if(el?.nodeType===3){const t=el.data,rr=document.createRange();const a=el===skip(n.previousSibling,-1)?Math.max(0,t.length-1):0;rr.setStart(el,a);rr.setEnd(el,Math.min(t.length,a+1));const e=rr.getBoundingClientRect();if(e.height)return e;}
 if(el?.nodeType===1){const e=el.getBoundingClientRect();if(e.height)return e;}
 return null;
}
const editSurfaces=()=>inlineFields().flatMap(f=>f.tagName==='TABLE'?[...f.rows]:[f]);
function caretAt(el,x,y){
 const r=document.caretRangeFromPoint?.(x,y);
 if(r&&el.contains(r.startContainer)){
  const target=r.startContainer.nodeType===1?r.startContainer.closest?.('.inline-field,.inline-cell'):r.startContainer.parentElement.closest('.inline-field,.inline-cell');
  (target||el).focus({preventScroll:true});
  const sel=getSelection();sel.removeAllRanges();sel.addRange(r);
  return true;
 }
 const p=document.caretPositionFromPoint?.(x,y);
 if(p&&el.contains(p.offsetNode)){
  el.closest('.inline-field,.inline-cell')?.focus({preventScroll:true});
  getSelection().collapse(p.offsetNode,p.offset);return true;
 }
 return false;
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
// Clique em outra questão durante a edição: a edição passa para ela quando o botão do mouse é solto
// (se virar arraste, só conclui a atual).
let switching=null;
export function initInlineEdit(){
 document.addEventListener('mouseup',e=>{
  const s=switching;switching=null;
  if(!s)return;
  setTimeout(()=>{
   if(ui.inline)return;
   if(Math.hypot(e.clientX-s.x,e.clientY-s.y)>6)render();
   else startInline(s.id,s.opts);
  });
 },true);
 document.addEventListener('dragend',()=>{if(!switching)return;switching=null;if(!ui.inline)render();},true);
 // Copiar/recortar do texto em edição sem levar os hifens opcionais.
 for(const type of ['copy','cut'])pages.addEventListener(type,e=>{
  if(!e.target.closest?.('.inline-field[data-hyphenate]'))return;
  const sel=getSelection();if(sel.isCollapsed||!sel.rangeCount)return;
  const box=document.createElement('div');box.append(sel.getRangeAt(0).cloneContents());
  e.clipboardData.setData('text/plain',sel.toString().replace(/\u00ad/g,''));
  e.clipboardData.setData('text/html',box.innerHTML.replace(/\u00ad|&shy;/g,''));
  e.preventDefault();
  if(type==='cut')document.execCommand('delete');
 });
 pages.addEventListener('input',e=>{
  const f=e.target.closest?.('.inline-field[data-hyphenate]');
  if(!f||e.isComposing)return;
  clearTimeout(hyphenTimer);
  hyphenTimer=setTimeout(()=>{if(f.isConnected&&!f.closest('.composing'))hyphenateField(f);},250);
 });
 pages.addEventListener('input',e=>{
  if(!e.target.closest?.('.inline-field,.inline-cell'))return;
  clearTimeout(ui.inlineTimer);
  ui.inlineTimer=setTimeout(commitInline,500);
  // Páginas ao vivo: se a questão mudou de altura, recompõe depois de uma pausa (o cursor fica onde estava).
  clearTimeout(relayoutTimer);
  relayoutTimer=setTimeout(()=>{
   if(!ui.inline||e.isComposing)return;
   if(Math.abs(inlineHeight()-(ui.inline.height||0))>2)render();
  },900);
 });
 pages.addEventListener('focusin',e=>{
  if(ui.inline&&e.target.classList?.contains('inline-field')&&(ui.inline.block!=null||ui.inline.optImage)){ui.inline.block=null;ui.inline.optImage=null;markBlock();paintRibbon();}
  const cell=e.target.closest?.('.inline-cell');
  if(ui.inline&&cell){
   ui.lastCell={r:cell.parentElement.rowIndex,c:cell.cellIndex};
   const st=cell.closest('.statement');
   if(ui.inline.block!==Number(st.dataset.stmt)){ui.inline.block=Number(st.dataset.stmt);markBlock();paintRibbon();}
  }
 });
 pages.addEventListener('keydown',e=>{
  if(!ui.inline||(e.key!=='ArrowUp'&&e.key!=='ArrowDown')||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing)return;
  const field=e.target.closest?.('.inline-field,.inline-cell');
  if(!field)return;
  const sel=getSelection();if(!sel.isCollapsed)return;
  const caret=caretRect();if(!caret)return;
  const cs=getComputedStyle(field),fr=field.getBoundingClientRect(),k=pageScale(field);
  const line=(parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.3)*k;
  const up=e.key==='ArrowUp';
  // Saindo de uma equação centralizada aberta: vai para a linha de cima/de baixo do mesmo texto.
  const open=srcOf(sel.focusNode);
  if(open?.classList.contains('display')){
   let sib=up?open.previousSibling:open.nextSibling;
   while(sib?.nodeType===3&&!sib.data)sib=up?sib.previousSibling:sib.nextSibling;
   if(sib){
    e.preventDefault();
    const chip=collapseSrc(open)||null;
    let n=chip?(up?chip.previousSibling:chip.nextSibling):null;
    while(n?.nodeType===3&&!n.data&&(up?n.previousSibling:n.nextSibling))n=up?n.previousSibling:n.nextSibling;
    if(!up&&n?.nodeType===3&&n.data==='\n'&&n.nextSibling?.nodeType===3)n=n.nextSibling,n.data.startsWith('\n')||(n._skip=true);
    if(n?.nodeType===3){
     const at=up?(n.data.endsWith('\n')?n.data.length-1:n.data.length):(!n._skip&&n.data.startsWith('\n')?1:0);
     setCaret(n,at);
     // O navegador ajusta a seleção depois de redesenhar a linha: confirma a posição no quadro seguinte.
     requestAnimationFrame(()=>{if(n.isConnected)setCaret(n,Math.min(at,n.data.length));});
    }
    else if(chip){const m=document.createTextNode('');chip[up?'before':'after'](m);setCaret(m,0);}
    return;
   }
  }
  // Equação centralizada logo acima/abaixo, dentro do mesmo texto: o cursor entra nela (mostra o LaTeX).
  if(!open){
   const box=caretBox()||caret;
   let best=null,gap=Infinity;
   for(const c of field.querySelectorAll('.math-chip.display:not([data-preview])')){
    const r=c.getBoundingClientRect(),d=up?box.top-r.bottom:r.top-box.bottom;
    if(d>-2&&d<gap){gap=d;best=c;}
   }
   if(best&&gap<line*1.1){e.preventDefault();expandChip(best,up?'end':'start');return;}
  }
  const edge=up?caret.top-(fr.top+parseFloat(cs.paddingTop)*k)<line*.7:(fr.bottom-parseFloat(cs.paddingBottom)*k)-caret.bottom<line*.7;
  if(!edge)return;
  const list=editSurfaces(),here=field.classList.contains('inline-cell')?field.parentElement:field;
  const next=list[list.indexOf(here)+(up?-1:1)];
  // Equação abaixo do texto: o cursor entra direto no LaTeX dela.
  if(next?.dataset?.edit==='mathblock'){
   e.preventDefault();
   next.scrollIntoView({block:'nearest'});
   const chip=next.querySelector('.math-chip');
   if(chip)expandChip(chip,up?'end':'start');else placeCaret(next,0);
   return;
  }
  if(!next){
   // Fim do texto desta questão: continua editando a questão (ou bloco de texto) vizinha.
   const items=doc().items,i=items.findIndex(x=>x.id===ui.inline.id);
   let k=i+(up?-1:1);
   while(items[k]&&!canInline(items[k]))k+=up?-1:1;
   if(!items[k])return;
   e.preventDefault();
   startInline(items[k].id,{edge:up?'end':'start'});
   return;
  }
  e.preventDefault();
  let el=next;
  const x=caret.left+1;
  if(next.tagName==='TR'){
   const cells=[...next.cells];
   el=cells.find(c=>{const r=c.getBoundingClientRect();return x>=r.left&&x<=r.right;})||cells.reduce((a,c)=>Math.abs(c.getBoundingClientRect().left-x)<Math.abs(a.getBoundingClientRect().left-x)?c:a,cells[0]);
  }
  el.scrollIntoView({block:'nearest'});
  const r=el.getBoundingClientRect(),ecs=getComputedStyle(el);
  const tx=Math.max(r.left+1,Math.min(r.right-2,x));
  const ty=up?r.bottom-parseFloat(ecs.paddingBottom)*k-Math.min(line/2,r.height/2):r.top+parseFloat(ecs.paddingTop)*k+Math.min(line/2,r.height/2);
  if(!caretAt(el,tx,ty))placeCaret(el,up?null:0);
 });
 // Clique numa imagem, tabela ou fórmula da questão em edição: seleciona o bloco.
 pages.addEventListener('click',e=>{
  if(!ui.inline||e.target.closest('.inline-field,.inline-cell,.img-handle,.crop-stage'))return;
  const ob=e.target.closest('.option-block');
  if(ob&&ob.closest('[data-item]')?.dataset.item===ui.inline.id&&!e.target.closest('.letter,.opt-delete')){
   ui.inline.block=null;ui.inline.optImage={o:Number(ob.closest('.answer-option').dataset.option),b:Number(ob.dataset.optBlock)};
   document.activeElement?.blur?.();
   markBlock();paintRibbon();return;
  }
  const st=e.target.closest('.statement:not(.statement-text)');
  if(!st||st.closest('[data-item]')?.dataset.item!==ui.inline.id)return;
  ui.inline.block=Number(st.dataset.stmt);ui.inline.optImage=null;
  document.activeElement?.blur?.();
  markBlock();paintRibbon();
  // Equação abaixo do texto: um clique seleciona; dois cliques abrem o editor.
  if(e.detail===2&&inlineItem()?.statement[ui.inline.block]?.type==='math')openFormula({mode:'block',edit:ui.inline.block});
  if(e.detail===2&&inlineItem()?.statement[ui.inline.block]?.type==='table')tableDialog(ui.inline.block);
 });
 pages.addEventListener('focusout',e=>{
  if(e.target.classList?.contains('inline-field')||e.target.classList?.contains('inline-cell'))commitInline();
 });
 pages.addEventListener('keydown',e=>{
  const cell=e.target.closest?.('.inline-cell');
  if(cell&&e.key==='Enter'&&!e.shiftKey){
   e.preventDefault();e.stopPropagation();
   const below=cell.closest('table').rows[cell.parentElement.rowIndex+1]?.cells[cell.cellIndex];
   if(below)placeCaret(below,null);
   return;
  }
  if(cell&&e.key==='Escape'){e.preventDefault();finishInline();return;}
  const field=e.target.closest?.('.inline-field');
  if(!field||!ui.inline)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finishInline();return;}
  if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey){
   // Enter numa alternativa cria a próxima; em título e subtítulo, conclui.
   if(field.dataset.edit==='option'){
    // O número de alternativas é fixo (painel): Enter só passa para a próxima.
    e.preventDefault();e.stopPropagation();
    const all=inlineFields().filter(f=>f.dataset.edit==='option'),next=all[all.indexOf(field)+1];
    if(next)placeCaret(next,null);
    return;
   }
   if(['H2','H3'].includes(field.tagName)){e.preventDefault();e.stopPropagation();finishInline();}
  }
 });
 // Clique fora da questão em edição conclui; dois cliques numa questão ou texto (folha ou lista) começam a edição.
 // Usa o mousedown porque a folha pode ser redesenhada entre os dois cliques.
 document.addEventListener('mousedown',e=>{
  switching=null;
  if(e.target.closest?.('.edit-close')){
   e.preventDefault();ui.lastDown={};
   if(e.button===0)finishInline({defer:true});
   return;
  }
  // Barra de rolagem da folha: rolar não encerra a edição.
  if(e.target.id==='canvas'){const r=e.target.getBoundingClientRect();if(e.clientX>=r.left+e.target.clientLeft+e.target.clientWidth||e.clientY>=r.top+e.target.clientTop+e.target.clientHeight)return;}
  // Cabeçalho: dois cliques editam o texto do campo direto na folha.
  const headerField=!ui.preview&&e.button===0&&e.target.closest?.('#pages [data-document-field]');
  if(headerField){
   if(e.target.closest('[data-header-text][contenteditable]'))return;
   if(ui.inline)finishInline({defer:true});
   const key='header:'+headerField.dataset.documentField,now=Date.now();
   if(ui.lastDown.id===key&&now-ui.lastDown.time<450){ui.lastDown={};e.preventDefault();startHeaderEdit(headerField,{x:e.clientX,y:e.clientY});return;}
   ui.lastDown={id:key,time:now};
   return;
  }
  const node=e.target.closest?.('#pages [data-item], #nav [data-select]');
  const picked=node?.dataset.item||node?.dataset.select||null;
  // Já editando e clicou em outra questão: continua a edição nela, no ponto clicado.
  if(ui.inline&&picked&&picked!==ui.inline.id&&!ui.preview&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!node.closest('dialog')&&canInline(doc().items.find(i=>i.id===picked))){
   const art=e.target.closest('#pages [data-item]'),r=art?.getBoundingClientRect();
   switching={id:picked,x:e.clientX,y:e.clientY,opts:art?{point:{x:e.clientX,y:e.clientY},from:e.target,anchor:{i:articlesOf(picked).indexOf(art),left:r.left,top:r.top}}:{}};
   finishInline({silent:true});
   ui.lastDown={};
   return;
  }
  // Espaço vazio da folha: sai da edição e tira a seleção.
  if(!picked&&!ui.preview&&e.button===0&&ui.selected&&e.target.closest?.('#canvas')&&!e.target.closest('button,a,input,select,textarea,[data-action],#ribbon,dialog,.fmt-more,#formula-panel,.math-peek')){
   finishInline({defer:true});selectItem(null);
   ui.lastDown={};
   return;
  }
  if(ui.inline&&picked!==ui.inline.id&&!e.target.closest('#ribbon,dialog,.fmt-more,#formula-panel,.math-peek'))finishInline({defer:true});
  if(!picked||ui.preview||e.button!==0||(ui.inline&&ui.inline.id===picked)){ui.lastDown={};return;}
  const now=Date.now();
  if(ui.lastDown.id===picked&&now-ui.lastDown.time<450&&canInline(doc().items.find(i=>i.id===picked))){
   ui.lastDown={};
   e.preventDefault();
   startInline(picked,{point:node.closest('#pages')?{x:e.clientX,y:e.clientY}:null});
   return;
  }
  ui.lastDown={id:picked,time:now};
 },true);
}
