// Alternativas na folha: excluir, marcar a correta e arrastar pela letra.
import {doc,pages,ui} from './core.js';
import {letters} from '../services.js';
import {mutate} from './sheet.js';
import {paintStatus} from './account.js';
import {plain} from './trash.js';
import {finishInline} from './inline-edit.js';
import {mutateItem} from './selection.js';
import {imgDrag} from './block-drag.js';

// ---- Excluir uma alternativa específica (× no fim da alternativa ou botão direito) ----
export function deleteOption(itemId,index){
 const q=doc().items.find(i=>i.id===itemId);
 if(!q||!['multiple_choice','multiple_response'].includes(q.type))return;
 const o=q.options[index];
 if(!o)return;
 if(q.options.length<=2){ui.notice='A questão precisa de pelo menos 2 alternativas.';paintStatus();return;}
 const filled=(o.content||[]).some(b=>b.type!=='text'||plain(b.content));
 if(filled&&!confirm('Excluir a alternativa '+letters(index)+'?\n\n“'+plain(o.content.map(b=>b.content).join(' ')).slice(0,100)+'”\n\nDá para desfazer com Ctrl+Z.'))return;
 const edit=x=>{
  x.options=x.options.filter(y=>y.id!==o.id);
  x.answer.correctOptionIds=x.answer.correctOptionIds.filter(y=>y!==o.id);
  x.updatedAt=new Date().toISOString();
 };
 if(ui.inline?.id===itemId)mutateItem(edit);
 else{if(ui.inline)finishInline({silent:true});ui.selected=itemId;mutate(d=>{const x=d.items.find(i=>i.id===itemId);if(x)edit(x);});}
 ui.notice='Alternativa '+letters(index)+' excluída. Ctrl+Z desfaz.';paintStatus();
}
// Coloca o × no fim das alternativas da questão selecionada ou em edição.
export function paintOptionDelete(){
 for(const el of pages.querySelectorAll('.opt-delete'))el.remove();
 const target=ui.inline?.id||ui.selected;
 if(ui.preview||!target)return;
 const q=doc().items.find(i=>i.id===target);
 if(!q||!['multiple_choice','multiple_response'].includes(q.type)||q.options.length<2)return;
 for(const opt of pages.querySelectorAll('[data-item="'+CSS.escape(target)+'"] .answer-option')){
  const i=Number(opt.dataset.option);
  const letterEl=opt.querySelector('.letter');
  if(letterEl){letterEl.title=q.answer.correctOptionIds.includes(q.options[i]?.id)?'Correta no gabarito. Clique para desmarcar; arraste para mudar a ordem':'Clique para marcar como correta no gabarito; arraste para mudar a ordem';letterEl.classList.add('opt-grip');}
  if(ui.inline?.id!==target){opt.classList.add('opt-movable');opt.title='Arraste para mudar a ordem';}
  if(q.options.length>2)opt.insertAdjacentHTML('beforeend','<button type="button" class="opt-delete" data-delete-option="'+i+'" contenteditable="false" tabindex="-1" title="Excluir a alternativa '+letters(i)+'" aria-label="Excluir a alternativa '+letters(i)+'">×</button>');
 }
}
// ---- Clique na letra da alternativa: marca (ou desmarca) a resposta correta ----
const objectiveType=q=>q&&['multiple_choice','multiple_response','true_false'].includes(q.type);
function toggleCorrect(itemId,index){
 const q=doc().items.find(i=>i.id===itemId);
 const o=q?.options?.[index];
 if(!objectiveType(q)||!o)return;
 const multi=q.type==='multiple_response',was=q.answer.correctOptionIds.includes(o.id);
 const edit=x=>{
  const ids=x.answer.correctOptionIds;
  x.answer.correctOptionIds=multi?(was?ids.filter(y=>y!==o.id):[...ids,o.id]):(was?[]:[o.id]);
  x.updatedAt=new Date().toISOString();
 };
 if(ui.inline?.id===itemId)mutateItem(edit,null);
 else mutate(d=>{const x=d.items.find(i=>i.id===itemId);if(x)edit(x);});
 const now=doc().items.find(i=>i.id===itemId);
 const right=now.options.flatMap((y,i)=>now.answer.correctOptionIds.includes(y.id)?[letters(i)]:[]);
 ui.notice=(right.length?'Gabarito: '+right.join(', ')+'.':'Questão sem resposta correta marcada.')+' Ctrl+Z desfaz.';paintStatus();
}
// ---- Arrastar alternativas pela letra para mudar a ordem ----
let optDrag=null;
const canReorder=q=>q&&['multiple_choice','multiple_response'].includes(q.type)&&q.options.length>1;
function moveGhost(e){
 const d=optDrag;
 d.ghost.style.left=(e.clientX-d.dx)+'px';
 d.ghost.style.top=(e.clientY-d.dy)+'px';
}
function endOptDrag(apply){
 const d=optDrag;
 if(!d)return;
 optDrag=null;
 d.ghost.remove();
 d.opt.classList.remove('opt-dragging');
 document.body.classList.remove('opt-drag-active');
 for(const o of pages.querySelectorAll('.drop-before,.drop-after'))o.classList.remove('drop-before','drop-after');
 if(!apply||!d.moved||d.to==null||d.to===d.from)return;
 const edit=q=>{const [o]=q.options.splice(d.from,1);q.options.splice(d.to,0,o);q.updatedAt=new Date().toISOString();};
 if(ui.inline?.id===d.itemId)mutateItem(edit,null);
 else mutate(x=>{const q=x.items.find(i=>i.id===d.itemId);if(q)edit(q);});
 const q=doc().items.find(i=>i.id===d.itemId);
 const right=q.options.flatMap((o,i)=>q.answer.correctOptionIds.includes(o.id)?[letters(i)]:[]);
 ui.notice='Alternativa '+letters(d.from)+' movida para '+letters(d.to)+'.'+(right.length?' Gabarito agora: '+right.join(', ')+'.':'')+' Ctrl+Z desfaz.';paintStatus();
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initOptions(){
 pages.addEventListener('mousedown',e=>{
  const btn=e.target.closest('.opt-delete');
  if(!btn)return;
  e.preventDefault();e.stopPropagation();
 },true);
 pages.addEventListener('click',e=>{
  const btn=e.target.closest('.opt-delete');
  if(!btn)return;
  e.preventDefault();e.stopPropagation();
  deleteOption(btn.closest('[data-item]').dataset.item,Number(btn.dataset.deleteOption));
 },true);
 pages.addEventListener('click',e=>{
  if(ui.preview)return;
  const letter=e.target.closest('.answer-option .letter');
  if(!letter)return;
  const art=letter.closest('[data-item]'),target=ui.inline?.id||ui.selected;
  if(!art||art.dataset.item!==target)return;// primeiro clique só seleciona a questão
  if(!objectiveType(doc().items.find(i=>i.id===target)))return;
  e.preventDefault();e.stopPropagation();
  toggleCorrect(target,Number(letter.closest('.answer-option').dataset.option));
 },true);
 pages.addEventListener('pointerdown',e=>{
  if(ui.preview||e.button!==0||e.target.closest('.opt-delete,.inline-field,.asset-picture'))return;
  const opt=e.target.closest('.answer-option');
  if(!opt)return;
  const letter=e.target.closest('.letter');
  const art=opt.closest('[data-item]'),target=ui.inline?.id||ui.selected;
  if(!art||art.dataset.item!==target)return;
  // Em edição, o texto serve para selecionar palavras: o arraste fica só na letra.
  if(ui.inline?.id===target&&!letter)return;
  const q=doc().items.find(i=>i.id===target);
  if(!canReorder(q))return;
  // Pela letra o arraste começa na hora; pelo texto, só depois de mover o mouse (clique e duplo clique continuam normais).
  if(letter){e.preventDefault();e.stopPropagation();}
  const r=opt.getBoundingClientRect();
  const ghost=opt.cloneNode(true);
  ghost.querySelector('.opt-delete')?.remove();
  ghost.className='answer-option opt-ghost';
  ghost.style.width=r.width+'px';
  document.body.append(ghost);
  optDrag={itemId:target,from:Number(opt.dataset.option),to:null,opt,ghost,dx:e.clientX-r.left,dy:e.clientY-r.top,pointer:e.pointerId,moved:false,x0:e.clientX,y0:e.clientY,captor:letter||opt};
  if(letter)try{letter.setPointerCapture(e.pointerId);}catch{}
  moveGhost(e);
 },true);
 pages.addEventListener('pointermove',e=>{
  const d=optDrag;
  if(!d||e.pointerId!==d.pointer)return;
  if(!d.moved&&Math.hypot(e.clientX-d.x0,e.clientY-d.y0)<4)return;
  if(!d.moved){
   d.moved=true;
   try{d.captor.setPointerCapture(d.pointer);}catch{}
   getSelection()?.removeAllRanges();
   d.opt.classList.add('opt-dragging');d.ghost.classList.add('on');document.body.classList.add('opt-drag-active');
  }
  moveGhost(e);
  // alternativa mais próxima do ponteiro (funciona também com alternativas em colunas)
  const opts=[...pages.querySelectorAll('[data-item="'+CSS.escape(d.itemId)+'"] .answer-option')];
  let best=null,dist=Infinity;
  for(const o of opts){
   const r=o.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
   const k=Math.hypot((e.clientX-cx)/2,e.clientY-cy);
   if(k<dist){dist=k;best=o;}
  }
  for(const o of opts)o.classList.remove('drop-before','drop-after');
  if(!best){d.to=null;return;}
  const r=best.getBoundingClientRect(),i=Number(best.dataset.option);
  const after=e.clientY>r.top+r.height/2;
  best.classList.add(after?'drop-after':'drop-before');
  let to=after?i+1:i;
  if(to>d.from)to--;// posição final depois de tirar a alternativa do lugar
  d.to=to;
 });
 pages.addEventListener('pointerup',e=>{
  if(!optDrag||e.pointerId!==optDrag.pointer)return;
  const moved=optDrag.moved;
  endOptDrag(true);
  if(moved){
   ui.lastDown={};
   // o clique que vem logo depois de soltar não seleciona nem abre nada
   const eat=ev=>{ev.stopPropagation();ev.preventDefault();};
   window.addEventListener('click',eat,{capture:true,once:true});
   setTimeout(()=>window.removeEventListener('click',eat,{capture:true}),300);
  }
 });
 pages.addEventListener('pointercancel',()=>endOptDrag(false));
 document.addEventListener('keydown',e=>{if(optDrag&&e.key==='Escape'){e.preventDefault();endOptDrag(false);}},true);
 pages.addEventListener('dragstart',e=>{if(optDrag||imgDrag||e.target.closest?.('.asset-picture,.statement:not(.statement-text),.option-block,.math-chip'))e.preventDefault();},true);
}
