// Seleção de várias questões (lista da esquerda e modo tabela) e ações em grupo.
import {button,doc,ui} from './core.js';
import {freshItem} from '../models.js';
import {esc} from '../render.js';
import {evenPoints} from '../services.js';
import {mutate} from './sheet.js';
import {paintStatus} from './account.js';
import {paintOutline} from './outline.js';
import {paintTable} from './table-view.js';
import {finishInline} from './inline-edit.js';
import {categoriesOf} from './categories.js';
import {trashItems} from './trash.js';

export const picked=new Set();
let lastPick=null;
export const canPick=it=>Boolean(it)&&!['answer-card','cover'].includes(it.type);
// Marcadas que ainda existem, na ordem da prova.
export const pickedItems=()=>doc().items.filter(i=>picked.has(i.id));
export function prunePicks(){const ids=new Set(doc().items.map(i=>i.id));for(const x of [...picked])if(!ids.has(x))picked.delete(x);}
const repaint=()=>{paintOutline();paintTable();};
export function clearPicks(){if(!picked.size)return false;picked.clear();repaint();return true;}
// order: ids na ordem em que aparecem na lista (para marcar um intervalo com Shift).
export function pick(itemId,{range=false,order=null}={}){
 if(!canPick(doc().items.find(i=>i.id===itemId)))return;
 const from=order?.indexOf(lastPick)??-1,to=order?.indexOf(itemId)??-1;
 if(range&&from>=0&&to>=0)for(const x of order.slice(Math.min(from,to),Math.max(from,to)+1)){if(canPick(doc().items.find(i=>i.id===x)))picked.add(x);}
 else if(!picked.delete(itemId))picked.add(itemId);
 lastPick=itemId;repaint();
}
export function pickAll(ids){
 if(ids.every(x=>picked.has(x)))for(const x of ids)picked.delete(x);else for(const x of ids)picked.add(x);
 repaint();
}
const plural=n=>n===1?'1 item':n+' itens';
// Leva o grupo para antes ou depois de um item que não faz parte dele.
export function moveGroupTo(overId,after){
 if(picked.has(overId))return;
 mutate(d=>{
  const group=d.items.filter(i=>picked.has(i.id)),rest=d.items.filter(i=>!picked.has(i.id));
  rest.splice(rest.findIndex(i=>i.id===overId)+(after?1:0),0,...group);d.items=rest;
 });
}
export function moveGroup(step){
 const items=doc().items,at=items.flatMap((x,i)=>picked.has(x.id)?[i]:[]);
 if(!at.length)return;
 const free=to=>items.slice(0,to).filter(x=>!picked.has(x.id)).length,rest=items.length-at.length;
 const pos=step<0?Math.max(0,free(at[0])-1):Math.min(rest,free(at.at(-1))+1);
 mutate(d=>{const group=d.items.filter(i=>picked.has(i.id)),others=d.items.filter(i=>!picked.has(i.id));others.splice(pos,0,...group);d.items=others;});
}
export function removeGroup(){
 const list=pickedItems();
 if(!list.length||!confirm('Mover '+plural(list.length)+' para a lixeira?\n\nVocê pode restaurar depois em Lixeira.'))return;
 if(ui.inline)finishInline({silent:true});
 trashItems(list.map(i=>i.id));picked.clear();repaint();
 ui.notice=plural(list.length)+(list.length===1?' enviado':' enviados')+' para a lixeira.';paintStatus();
}
function duplicateGroup(){
 const copies=pickedItems().map(freshItem),last=pickedItems().at(-1);
 mutate(d=>{d.items.splice(d.items.findIndex(i=>i.id===last.id)+1,0,...copies);});
 picked.clear();for(const c of copies)picked.add(c.id);
 repaint();ui.notice='Cópias criadas logo depois do grupo.';paintStatus();
}
const edit=change=>{mutate(d=>{for(const q of d.items)if(q.kind==='question'&&picked.has(q.id)){change(q);q.updatedAt=new Date().toISOString();}});};
// Barra das ações em grupo. withPoints: também muda a pontuação (modo tabela).
export function pickBar({withPoints=false}={}){
 if(!picked.size)return '';
 const cats=categoriesOf(doc()),n=picked.size;
 return '<div class="pick-bar" role="toolbar" aria-label="Ações nos itens marcados"><b>'+n+(n===1?' marcada':' marcadas')+'</b><span class="pick-tools">'+
  button('pick-up','arrowUp','','title="Subir o grupo" aria-label="Subir o grupo"')+button('pick-down','arrowDown','','title="Descer o grupo" aria-label="Descer o grupo"')+
  button('pick-copy','copy','','title="Duplicar o grupo" aria-label="Duplicar o grupo"')+button('pick-delete','trash','','class="danger" title="Mover para a lixeira" aria-label="Mover para a lixeira"')+
  button('pick-clear','close','','title="Desmarcar tudo (Esc)" aria-label="Desmarcar tudo"')+'</span>'+
  (cats.length?'<select data-pick-category aria-label="Disciplina das marcadas"><option value="" selected disabled>Mudar disciplina…</option>'+cats.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+'<option value="-">Sem categoria</option></select>':'')+
  (withPoints&&!evenPoints(doc())?'<label class="pick-points">Pontos de cada uma <input type="number" min="0" step="0.1" data-pick-points></label>':'')+'</div>';
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initMultiSelect(){
 const app=document.querySelector('#app');
 app.addEventListener('click',e=>{
  const action=e.target.closest('[data-action^="pick-"]')?.dataset.action;
  if(action==='pick-up')moveGroup(-1);
  if(action==='pick-down')moveGroup(1);
  if(action==='pick-copy')duplicateGroup();
  if(action==='pick-delete')removeGroup();
  if(action==='pick-clear')clearPicks();
 });
 app.addEventListener('change',e=>{
  if(e.target.matches('[data-pick-category]')){const v=e.target.value;edit(q=>{if(v==='-')delete q.categoryId;else q.categoryId=v;});}
  if(e.target.matches('[data-pick-points]')&&e.target.value!==''){const v=Math.max(0,Number(e.target.value)||0);setTimeout(()=>edit(q=>{if(!q.subitems?.length)q.points=v;}));}
 });
 document.addEventListener('keydown',e=>{
  if(!picked.size||ui.inline||ui.preview||document.querySelector('dialog[open]')||e.target.closest?.('input:not([type=checkbox]),textarea,select,[contenteditable="true"]'))return;
  const inList=e.target===document.body||e.target.closest?.('#nav,#table-view');
  if(e.key==='Escape'&&clearPicks()){e.preventDefault();e.stopImmediatePropagation();}
  else if(e.key==='Delete'&&inList){e.preventDefault();e.stopImmediatePropagation();removeGroup();}
  else if(e.altKey&&['ArrowUp','ArrowDown'].includes(e.key)&&inList){e.preventDefault();e.stopImmediatePropagation();moveGroup(e.key==='ArrowUp'?-1:1);}
 },true);
}
