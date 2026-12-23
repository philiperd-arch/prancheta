// Arrastar figuras, equações e tabelas dentro da questão.
import {doc,pages,ui} from './core.js';
import {block} from '../models.js';
import {esc} from '../render.js';
import {letters} from '../services.js';
import {mutate} from './sheet.js';
import {paintStatus} from './account.js';
import {commitInline} from './inline-edit.js';
import {mutateItem} from './selection.js';
import {fieldOf,formula} from './formula-panel.js';

// ---- Arrastar figuras, equações e tabelas dentro da questão ----
// Blocos (imagem, equação, tabela): mudam de posição no enunciado; imagem e equação também vão para uma alternativa.
// Equação no meio do texto (chip): muda de lugar no texto, onde o mouse soltar.
export let imgDrag=null;
const blockKindOf=(q,from)=>{const b=from.stmt!=null?q.statement[from.stmt]:q.options?.[from.o]?.content?.[from.b];return b?.type;};
function dropLine(rect){
 let line=document.querySelector('.blk-drop-line');
 if(!rect){line?.remove();return;}
 if(!line){line=document.createElement('div');line.className='blk-drop-line';document.body.append(line);}
 Object.assign(line.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:(rect.height||2)+'px'});
}
function blockDropTarget(x,y){
 const d=imgDrag,el=document.elementFromPoint(x,y);
 if(d.kind==='chip'){
  const r=document.caretRangeFromPoint?.(x,y);
  const field=r&&fieldOf(r.startContainer);
  if(!field||field.closest('[data-item]')?.dataset.item!==d.itemId||r.startContainer.parentElement?.closest?.('.math-chip'))return null;
  const rect=[...r.getClientRects()][0]||r.startContainer.parentElement.getBoundingClientRect();
  return {range:r,line:{left:rect.left-1,top:rect.top,width:2,height:rect.height||16}};
 }
 const art=el?.closest?.('[data-item]');
 if(!art||art.dataset.item!==d.itemId)return null;
 const opt=el.closest('.answer-option');
 if(opt&&d.kind!=='table'){
  const o=Number(opt.dataset.option);
  if(d.from.o===o)return null;
  return {o,el:opt,label:'Mover para a alternativa '+letters(o)};
 }
 // Posição no enunciado: antes do primeiro bloco cuja metade está abaixo do mouse.
 const sts=[...pages.querySelectorAll('[data-item="'+CSS.escape(d.itemId)+'"] .statement[data-stmt]')];
 if(!sts.length)return null;
 let index=null,ref=null,before=true;
 for(const st of sts){const r=st.getBoundingClientRect();if(y<r.top+r.height/2){index=Number(st.dataset.stmt);ref=st;break;}}
 if(index==null){ref=sts[sts.length-1];index=Number(ref.dataset.stmt)+1;before=false;}
 if(d.from.stmt!=null&&(index===d.from.stmt||index===d.from.stmt+1))return null;
 const r=ref.getBoundingClientRect();
 return {stmt:index,line:{left:r.left,top:(before?r.top:r.bottom)-2,width:r.width,height:3},label:'Mover para cá'};
}
function endImgDrag(apply){
 const d=imgDrag;imgDrag=null;
 if(!d)return;
 d.ghost?.remove();dropLine(null);
 d.el.classList.remove('img-dragging');
 document.body.classList.remove('img-drag-active');
 for(const el of pages.querySelectorAll('.img-drop-target'))el.classList.remove('img-drop-target');
 if(!d.started)return;
 // O clique que vem depois do arraste não deve selecionar nada.
 const eat=ev=>{ev.stopPropagation();ev.preventDefault();};
 window.addEventListener('click',eat,{capture:true,once:true});
 setTimeout(()=>window.removeEventListener('click',eat,true),300);
 if(!apply||!d.to)return;
 if(d.kind==='chip'){
  d.to.range.insertNode(d.chip);
  const after=document.createRange();after.setStartAfter(d.chip);after.collapse(true);
  fieldOf(d.chip)?.focus({preventScroll:true});
  const sel=getSelection();sel.removeAllRanges();sel.addRange(after);
  commitInline();
  ui.notice='Equação movida. Ctrl+Z desfaz.';paintStatus();
  return;
 }
 const to=d.to,from=d.from;
 const edit=q=>{
  const list=from.stmt!=null?q.statement:q.options[from.o]?.content;
  const index=from.stmt!=null?from.stmt:from.b;
  const [b]=list?.splice(index,1)||[];
  if(!b)return;
  if(to.o!=null){
   if(b.type==='image'&&from.stmt!=null){b.alignment='left';b.widthPercent=Math.min(Number(b.widthPercent)||60,40);}
   q.options[to.o].content.push(b);
  }else{
   if(b.type==='image'&&from.o!=null)b.alignment='center';
   let at=to.stmt;
   if(from.stmt!=null&&from.stmt<at)at--;
   q.statement.splice(Math.min(at,q.statement.length),0,b);
  }
  if(!q.statement.length)q.statement.push(block('text',''));
  if(from.o!=null&&!q.options[from.o].content.some(x=>x.type==='text'))q.options[from.o].content.unshift(block('text',''));
  q.updatedAt=new Date().toISOString();
 };
 if(ui.inline?.id===d.itemId){ui.inline.block=null;ui.inline.optImage=null;mutateItem(edit,null);}
 else mutate(dd=>{const q=dd.items.find(i=>i.id===d.itemId);if(q)edit(q);});
 const name={image:'Figura',math:'Equação',table:'Tabela'}[d.kind];
 ui.notice=(to.o!=null?name+' movida para a alternativa '+letters(to.o):name+' movida')+'. Ctrl+Z desfaz.';
 paintStatus();
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initBlockDrag(){
 pages.addEventListener('pointerdown',e=>{
  if(ui.preview||ui.cropMode||formula||e.button!==0||e.target.closest('.img-handle,.crop-stage'))return;
  const target=ui.inline?.id||ui.selected;
  const art=e.target.closest('[data-item]');
  if(!art||art.dataset.item!==target)return;
  const q=doc().items.find(i=>i.id===target);
  if(q?.kind!=='question')return;
  // Equação no meio do texto (só com a questão em edição).
  const chip=ui.inline&&e.target.closest('.inline-field .math-chip:not([data-preview])');
  if(chip){
   // Sem preventDefault: o duplo clique continua chegando para abrir a edição.
   imgDrag={itemId:target,kind:'chip',chip,el:chip,x0:e.clientX,y0:e.clientY,started:false,to:null};
   return;
  }
  const grip=e.target.closest('.blk-grip');
  const ob=e.target.closest('.option-block');
  const st=e.target.closest('.statement[data-stmt]:not(.statement-text)');
  let from=null,el=null;
  if(ob){from={o:Number(ob.closest('.answer-option').dataset.option),b:Number(ob.dataset.optBlock)};el=ob;}
  else if(st){from={stmt:Number(st.dataset.stmt)};el=st;}
  if(!from)return;
  const kind=blockKindOf(q,from);
  if(!['image','math','table'].includes(kind))return;
  // Tabela em edição: as células são para digitar; arrasta-se pela alça.
  if(kind==='table'&&ui.inline&&!grip)return;
  imgDrag={itemId:target,kind,from,el,x0:e.clientX,y0:e.clientY,started:false,to:null};
 },true);
 window.addEventListener('pointermove',e=>{
  const d=imgDrag;
  if(!d)return;
  if(!d.started){
   if(Math.hypot(e.clientX-d.x0,e.clientY-d.y0)<6)return;
   d.started=true;
   // Sem o preventDefault no início, o navegador pode ter começado a selecionar texto: limpa.
   if(d.kind!=='chip')getSelection()?.removeAllRanges();
   document.body.classList.add('img-drag-active');
   d.el.classList.add('img-dragging');
   const ghost=document.createElement('div');
   ghost.className='img-ghost';
   const img=d.el.querySelector('img');
   const name={image:'Figura',math:'Equação',table:'Tabela',chip:'Equação'}[d.kind];
   ghost.innerHTML=(img?'<img src="'+esc(img.src)+'" alt="">':'<b class="ghost-kind">'+name+'</b>')+'<span>Arraste até o novo lugar</span>';
   document.body.append(ghost);d.ghost=ghost;
  }
  d.ghost.style.transform='translate('+(e.clientX+12)+'px,'+(e.clientY+12)+'px)';
  for(const el of pages.querySelectorAll('.img-drop-target'))el.classList.remove('img-drop-target');
  d.to=blockDropTarget(e.clientX,e.clientY);
  dropLine(d.to?.line||null);
  if(d.to?.el)d.to.el.classList.add('img-drop-target');
  d.ghost.querySelector('span').textContent=d.to?(d.to.label||'Soltar aqui'):'Arraste até o novo lugar';
 });
 window.addEventListener('pointerup',()=>{if(imgDrag)endImgDrag(true);});
 window.addEventListener('pointercancel',()=>{if(imgDrag)endImgDrag(false);});
 document.addEventListener('keydown',e=>{if(imgDrag&&e.key==='Escape'){e.preventDefault();e.stopPropagation();endImgDrag(false);}},true);
}
