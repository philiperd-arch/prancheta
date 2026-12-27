// Lixeira.
import {ZONE} from '../clock.js';
import {button,dialog,doc,store,ui} from './core.js';
import {blockTypes,clone,format,id,score,types} from '../models.js';
import {esc,itemElement} from '../render.js';
import {icon} from '../icons.js';
import {correct} from '../services.js';
import {mutate,render,show} from './sheet.js';
import {paintStatus} from './account.js';
import {categoriesOf} from './categories.js';
import {itemLabel} from './reorder.js';

export const plain=html=>String(html??'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
export function trashTitle(entry){
 const it=entry.item;
 if(it.kind!=='question')return (blockTypes[it.type]||it.type)+(plain(it.content)?': '+plain(it.content):'');
 const text=plain(it.statement.filter(b=>b.type==='text').map(b=>b.content).join(' '));
 return text||types[it.type]||'Questão';
}
// Tira os itens da avaliação e guarda na lixeira (um só passo do Desfazer).
export function trashItems(ids){
 const names=new Map(ids.map(x=>[x,itemLabel(x)]));
 if(ids.includes(ui.selected))ui.selected=null;
 mutate((d,s)=>{
  s.trash??=[];
  for(const itemId of ids){
   const index=d.items.findIndex(q=>q.id===itemId);
   if(index<0)continue;
   const [removed]=d.items.splice(index,1);
   s.trash.unshift({id:id(),item:removed,label:names.get(itemId),docId:d.id,docTitle:d.title,index,deletedAt:new Date().toISOString()});
  }
 });
}
export function askTrash(itemId,{silent=false}={}){
 const target=doc().items.find(q=>q.id===itemId);
 if(!target)return;
 const name=itemLabel(itemId);
 if(!silent&&!confirm('Mover '+(target.kind==='question'?'a '+name:'o bloco “'+name+'”')+' para a lixeira?\n\nVocê pode restaurar depois em Lixeira, no painel da esquerda.'))return;
 trashItems([itemId]);
 ui.notice=(target.kind==='question'?name+' enviada':'Bloco “'+name+'” enviado')+' para a lixeira.';paintStatus();
}
export function restoreTrash(entryId){
 const entry=(store.data.trash||[]).find(t=>t.id===entryId);
 if(!entry)return;
 const origin=store.data.docs.find(d=>d.id===entry.docId);
 const restored=clone(entry.item);
 ui.selected=restored.id;ui.preview=false;
 mutate((_,s)=>{
  const target=s.docs.find(d=>d.id===entry.docId)||s.docs.find(d=>d.id===s.active);
  if(target.items.some(q=>q.id===restored.id))restored.id=id();
  target.items.splice(Math.min(entry.index,target.items.length),0,restored);
  s.trash=s.trash.filter(t=>t.id!==entryId);
  s.active=target.id;
 });
 ui.selected=restored.id;render();
 ui.notice=(entry.item.kind==='question'?'Questão restaurada':'Bloco restaurado')+(origin?' em “'+origin.title+'”.':' na avaliação aberta, porque a original não existe mais.');paintStatus();
 dialog.close();
}
export const openTrash=new Set();
// Mostra a questão como na folha, com a resposta e a resolução logo abaixo.
function fillTrashPreview(box,entry){
 const d=store.data.docs.find(d=>d.id===entry.docId)||doc();
 const t={...(store.data.templates.find(t=>t.id===d.templateId)||store.data.templates.find(t=>t.kind!=='model')),categories:categoriesOf(d)};
 for(const [k,v] of Object.entries({primary:t.primary,secondary:t.secondary,'sheet-font':t.font,'sheet-size':t.size+'pt','sheet-gap':t.gap+'mm'}))box.style.setProperty('--'+k,v);
 const number=Number(/\d+/.exec(entry.label||'')?.[0])||1;
 let el;
 try{el=itemElement(entry.item,store.data,t,number,null);}
 catch(error){box.textContent='Não foi possível mostrar este item: '+error.message;return;}
 el.removeAttribute('data-item');el.removeAttribute('draggable');
 box.append(el);
 const q=entry.item;
 if(q.kind!=='question')return;
 const notes=[];
 if(q.options?.length)notes.push('<p><b>Resposta correta:</b> '+esc(correct(q))+'</p>');
 if(q.answer?.explanation)notes.push('<p><b>Resolução:</b> '+esc(q.answer.explanation)+'</p>');
 for(const c of q.answer?.criteria||[])notes.push('<p>• '+esc(c.description)+' ('+format(Math.round(c.points*100),1)+' pts)</p>');
 if(notes.length)box.insertAdjacentHTML('beforeend','<div class="trash-answer">'+notes.join('')+'</div>');
}
export function showTrash(){
 for(const entryId of [...openTrash])if(!(store.data.trash||[]).some(t=>t.id===entryId))openTrash.delete(entryId);
 show('Lixeira',trashView());
 for(const box of dialog.querySelectorAll('[data-trash-preview]')){
  const entry=store.data.trash.find(t=>t.id===box.dataset.trashPreview);
  if(entry)fillTrashPreview(box,entry);
 }
}
function trashView(){
 const list=store.data.trash||[];
 if(!list.length)return '<div class="trash-empty">'+icon('trash')+'<p>A lixeira está vazia.</p><p class="hint">Questões e blocos excluídos ficam aqui até você restaurá-los ou excluí-los definitivamente.</p></div>';
 const when=iso=>new Date(iso).toLocaleString('pt-BR',{timeZone:ZONE,dateStyle:'short',timeStyle:'short'});
 return '<div class="trash-list">'+list.map(entry=>{
  const it=entry.item,exists=store.data.docs.some(d=>d.id===entry.docId);
  const meta=[it.kind==='question'?(types[it.type]||'Questão')+' · '+format(score(it),1)+' pts':blockTypes[it.type]||it.type,'de “'+(exists?store.data.docs.find(d=>d.id===entry.docId).title:entry.docTitle)+'”'+(exists?'':' (excluída)'),when(entry.deletedAt)];
  return '<div class="trash-entry'+(openTrash.has(entry.id)?' open':'')+'"><button type="button" class="trash-text" data-action="toggle-trash" data-id="'+esc(entry.id)+'" aria-expanded="'+openTrash.has(entry.id)+'" title="'+(openTrash.has(entry.id)?'Ocultar':'Ver')+' a questão inteira"><b>'+icon('chevron')+esc(entry.label||'Item')+'</b><span class="trash-snippet">'+esc(it.kind==='question'?trashTitle(entry):plain(it.content)||'(sem texto)')+'</span><small>'+meta.map(esc).join(' · ')+'</small></button>'+
   '<div class="trash-actions">'+button('restore-trash','undo','Restaurar','class="primary" data-id="'+esc(entry.id)+'"')+button('purge-trash','close','','class="trash-purge" data-id="'+esc(entry.id)+'" aria-label="Excluir definitivamente" title="Excluir definitivamente"')+'</div>'+(openTrash.has(entry.id)?'<div class="trash-preview" data-trash-preview="'+esc(entry.id)+'"></div>':'')+'</div>';
 }).join('')+'</div><div class="trash-footer"><span class="hint">'+list.length+' '+(list.length===1?'item':'itens')+' na lixeira</span>'+button('empty-trash','trash','Esvaziar lixeira','class="danger"')+'</div>';
}
