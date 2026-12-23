// Arrastar questões para reordenar e trocar imagens do cabeçalho.
import {app,doc,get,store,ui} from './core.js';
import {questionCount,questionNumber} from '../util.js';
import {blockTypes} from '../models.js';
import {esc} from '../render.js';
import {icon} from '../icons.js';
import {readImage} from '../image-import.js';
import {paintStatus} from './account.js';
import {move,render} from './sheet.js';
import {commitInline} from './inline-edit.js';
import {moveGroupTo,picked} from './multi-select.js';

const dragTarget=e=>e.target.closest('[data-item],[data-select]');
const targetId=node=>node?.dataset.item||node?.dataset.select;
const imageTarget=e=>ui.preview?null:e.target.closest('[data-header-image]');
const imageImports=new Map();
export async function replaceHeaderImage(file,documentId){
 const request=readImage(file);
 imageImports.set(documentId,request);
 try{
  const asset=await request;
  if(imageImports.get(documentId)!==request||!store.data.docs.some(d=>d.id===documentId))return;
  store.change(state=>{
   const d=state.docs.find(d=>d.id===documentId);
   state.assets.push(asset);
   d.headerImageId=asset.id;
  });
  render({preserveInspector:true});
 }catch(error){
  if(imageImports.get(documentId)!==request)return;
  ui.pageStatus=error.message;
  paintStatus();
 }finally{
  if(imageImports.get(documentId)===request)imageImports.delete(documentId);
 }
}
// ---- Arrastar para reordenar ----
let dropMark=null,justMoved=null,justMovedTimer=0,scrollTimer=0,scrollSpeed=0;
export const itemLabel=itemId=>{
 const items=doc().items,i=items.findIndex(q=>q.id===itemId);
 if(i<0)return '';
 const q=items[i];
 return q.kind==='question'?'Questão '+questionNumber(items.slice(0,i+1).filter(x=>x.kind==='question').length,questionCount(items)):(blockTypes[q.type]||q.type);
};
const nodesOf=itemId=>app.querySelectorAll('[data-item="'+CSS.escape(itemId)+'"],[data-select="'+CSS.escape(itemId)+'"]');
function clearDropMark(){
 if(dropMark)for(const n of nodesOf(dropMark.id))n.classList.remove('drop-before','drop-after');
 dropMark=null;
}
function setDropMark(node,e){
 const overId=targetId(node);
 if(!overId||overId===ui.dragged){clearDropMark();return null;}
 const box=node.getBoundingClientRect();
 const after=e.clientY>box.top+box.height/2;
 if(dropMark?.id!==overId||dropMark.after!==after){
  clearDropMark();
  dropMark={id:overId,after};
  // Uma questão dividida entre páginas aparece em mais de um bloco: marca só o pedaço certo.
  node.classList.add(after?'drop-after':'drop-before');
  for(const n of nodesOf(overId))if(n.classList.contains('outline'))n.classList.add(after?'drop-after':'drop-before');
 }
 return dropMark;
}
function autoScroll(e){
 const canvas=get('#canvas'),box=canvas.getBoundingClientRect(),edge=70;
 scrollSpeed=e.clientY<box.top+edge?-Math.ceil((box.top+edge-e.clientY)/4):e.clientY>box.bottom-edge?Math.ceil((e.clientY-box.bottom+edge)/4):0;
 if(scrollSpeed&&!scrollTimer){
  const step=()=>{if(!scrollSpeed||!ui.dragged){scrollTimer=0;return;}canvas.scrollTop+=scrollSpeed;scrollTimer=requestAnimationFrame(step);};
  scrollTimer=requestAnimationFrame(step);
 }
}
function endDrag(){
 clearDropMark();
 for(const n of app.querySelectorAll('.is-dragging'))n.classList.remove('is-dragging');
 app.classList.remove('dragging-item');
 ui.dragged=null;scrollSpeed=0;
}
export function flashMoved(){
 if(!justMoved)return;
 for(const n of nodesOf(justMoved))n.classList.add('just-moved');
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initReorder(){
 app.addEventListener('dragstart',e=>{
  if(ui.preview)return;
  const node=dragTarget(e);
  ui.dragged=targetId(node);
  if(!ui.dragged)return;
  if(ui.inline)commitInline();
  e.dataTransfer.setData('text/plain',ui.dragged);
  e.dataTransfer.effectAllowed='move';
  const chip=document.createElement('div');
  chip.className='drag-chip';
  chip.innerHTML=icon('grip')+'<span>'+esc(picked.size>1&&picked.has(ui.dragged)?picked.size+' itens':itemLabel(ui.dragged))+'</span>';
  document.body.append(chip);
  e.dataTransfer.setDragImage(chip,14,chip.offsetHeight/2);
  setTimeout(()=>chip.remove(),0);
  // Espera o navegador capturar a imagem antes de esmaecer o original.
  requestAnimationFrame(()=>{
   if(!ui.dragged)return;
   app.classList.add('dragging-item');
   for(const n of nodesOf(ui.dragged))n.classList.add('is-dragging');
  });
 });
 app.addEventListener('dragover',e=>{
  const target=imageTarget(e);
  if(target&&e.dataTransfer.types.includes('Files')){
   e.preventDefault();
   e.dataTransfer.dropEffect='copy';
   target.classList.add('image-drop-active');
   return;
  }
  if(!ui.dragged)return;
  if(e.target.closest('#canvas'))autoScroll(e);else scrollSpeed=0;
  const node=dragTarget(e);
  if(node&&setDropMark(node,e)){e.preventDefault();e.dataTransfer.dropEffect='move';}
  else if(node&&targetId(node)===ui.dragged){clearDropMark();e.preventDefault();e.dataTransfer.dropEffect='move';}
  // Entre dois blocos, mantém a última posição indicada.
  else if(dropMark&&e.target.closest('#pages,#nav')){e.preventDefault();e.dataTransfer.dropEffect='move';}
 });
 app.addEventListener('dragleave',e=>{
  const target=imageTarget(e);
  if(target&&!target.contains(e.relatedTarget))target.classList.remove('image-drop-active');
 });
 app.addEventListener('dragend',endDrag);
 app.addEventListener('drop',e=>{
  const target=imageTarget(e);
  if(target&&e.dataTransfer.files.length){
   e.preventDefault();
   target.classList.remove('image-drop-active');
   replaceHeaderImage(e.dataTransfer.files[0],doc().id);
   return;
  }
  if(!ui.dragged)return;
  e.preventDefault();
  const mark=dropMark,moving=ui.dragged;
  endDrag();
  if(!mark)return;
  // Arrastar um dos itens marcados leva o grupo inteiro.
  if(picked.size>1&&picked.has(moving)){moveGroupTo(mark.id,mark.after);return;}
  const index=id=>doc().items.findIndex(q=>q.id===id);
  const from=index(moving);
  let to=index(mark.id)+(mark.after?1:0);
  if(from<to)to--;
  if(from===to)return;
  justMoved=moving;
  clearTimeout(justMovedTimer);
  justMovedTimer=setTimeout(()=>{justMoved=null;},1600);
  move(from,to);
  flashMoved();
 });
}
