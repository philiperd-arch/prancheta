// Atalhos de teclado, duplicar e mover.
import {dialog,doc,get,pages,store,ui} from './core.js';
import {id} from '../models.js';
import {move,mutate,render} from './sheet.js';
import {paintStatus} from './account.js';
import {askTrash} from './trash.js';
import {canInline,commitInline,currentFocus,finishInline,startInline} from './inline-edit.js';
import {selectItem} from './selection.js';
import {removeOptionImage} from './image-tools.js';
import {ctxMenu} from './context-menu.js';
import {showFind} from './check-find.js';
import {itemLabel} from './reorder.js';

// ---- Atalhos de teclado, duplicar e menu do botão direito ----
export function cloneWithNewIds(source){
 const copy=structuredClone(source);
 copy.id=id();
 const optionMap=new Map();
 for(const b of copy.statement||[])b.id=id();
 for(const o of copy.options||[]){const n=id();optionMap.set(o.id,n);o.id=n;for(const b of o.content||[])b.id=id();}
 if(copy.answer?.correctOptionIds)copy.answer.correctOptionIds=copy.answer.correctOptionIds.map(x=>optionMap.get(x)||x);
 delete copy.comments;
 if(copy.kind==='question')copy.createdAt=copy.updatedAt=new Date().toISOString();
 return copy;
}
export function duplicateItem(itemId){
 const source=doc().items.find(i=>i.id===itemId);
 if(!source||source.type==='answer-card')return;
 if(ui.inline)finishInline({silent:true});
 const copy=cloneWithNewIds(source);
 ui.selected=copy.id;
 mutate(d=>{const i=d.items.findIndex(x=>x.id===itemId);d.items.splice(i+1,0,copy);});
 ui.notice=itemLabel(copy.id)+' criada como cópia.';paintStatus();
}
export function moveItem(itemId,step){
 const i=doc().items.findIndex(x=>x.id===itemId);
 if(i<0)return;
 if(ui.inline){commitInline();ui.inline.focus=currentFocus();}
 move(i,i+step);
}
// Campos onde se digita texto: ali Ctrl+Z desfaz a digitação. Em listas e caixas de marcar, Ctrl+Z desfaz a alteração na prova.
const typingText=el=>Boolean(el?.closest?.('textarea,[contenteditable="true"],input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit])'));
export const typingIn=el=>Boolean(el?.closest?.('input,textarea,select,[contenteditable="true"]'));

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initShortcuts(){
 document.addEventListener('keydown',e=>{
  const mod=e.ctrlKey||e.metaKey,key=e.key.toLowerCase();
  if(dialog.open&&!(mod&&key==='s'))return;
  if(e.key==='Escape'&&ui.inline&&ctxMenu.hidden&&!e.target.closest?.('#ribbon input,#ribbon select')){e.preventDefault();finishInline();return;}
  if(mod&&(key==='f'||key==='h')&&!ui.preview){e.preventDefault();showFind();return;}
  if(mod&&key==='s'){e.preventDefault();if(ui.inline)commitInline();store.persist().catch(()=>{});ui.notice='Salvo.';paintStatus();return;}
  if(mod&&(key==='z'||key==='y')&&!typingText(e.target)){
   e.preventDefault();
   const redo=key==='y'||e.shiftKey;
   if(redo?store.canRedo:store.canUndo){
    const keep=ui.selected,focusName=e.target.closest?.('#properties')&&e.target.name;
    redo?store.redo():store.undo();
    ui.selected=doc().items.some(i=>i.id===keep)?keep:null;// mantém a questão selecionada
    render();
    if(focusName)get('#properties [name="'+focusName+'"]')?.focus();
    ui.notice=redo?'Refeito.':'Desfeito.';paintStatus();
   }
   return;
  }
  const target=ui.inline?.id||ui.selected;
  if(!target||ui.preview)return;
  if(ui.inline?.optImage&&!ui.cropMode&&(e.key==='Delete'||e.key==='Backspace')&&!typingIn(e.target)){e.preventDefault();removeOptionImage();return;}
  if(e.altKey&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();moveItem(target,e.key==='ArrowUp'?-1:1);return;}
  if(mod&&key==='d'){e.preventDefault();duplicateItem(target);return;}
  if(typingIn(e.target))return;
  // ↑/↓ com uma questão selecionada (sem editar): vai para a anterior/seguinte.
  if(!ui.inline&&!mod&&!e.altKey&&!e.shiftKey&&(e.key==='ArrowUp'||e.key==='ArrowDown')&&(e.target===document.body||e.target.closest?.('#pages'))){
   const items=doc().items,i=items.findIndex(x=>x.id===target),next=items[i+(e.key==='ArrowUp'?-1:1)];
   if(next){e.preventDefault();selectItem(next.id);pages.querySelector('[data-item="'+CSS.escape(next.id)+'"]')?.scrollIntoView({block:'nearest',behavior:'smooth'});}
   return;
  }
  // Delete e Enter só quando o foco está na folha, na lista ou em lugar nenhum (não em botões).
  if(!(e.target===document.body||e.target.closest?.('#pages,#nav')))return;
  if(e.key==='Delete'){e.preventDefault();askTrash(target);return;}
  if(e.key==='Enter'&&canInline(doc().items.find(i=>i.id===target))){e.preventDefault();startInline(target);}
 });
}
