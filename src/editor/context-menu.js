// Menu do botão direito.
import {app,doc,get,ui} from './core.js';
import {esc} from '../render.js';
import {letters} from '../services.js';
import {paintStatus} from './account.js';
import {askTrash} from './trash.js';
import {canInline,finishInline,startInline} from './inline-edit.js';
import {selectItem} from './selection.js';
import {duplicateItem,moveItem} from './shortcuts.js';
import {copyItem,pasteFromMenu} from './clipboard.js';
import {saveToBank} from './bank.js';
import {deleteOption} from './options.js';
import {openComments} from './comments.js';
import {itemLabel} from './reorder.js';
import {EMBED} from '../embed.js';

// Menu do botão direito
export const ctxMenu=document.createElement('div');
export function closeContextMenu(){ctxMenu.hidden=true;}
export function openContextMenu(itemId,x,y,optionIndex=null){
 const it=doc().items.find(i=>i.id===itemId);
 if(!it||EMBED)return;
 const items=doc().items,index=items.indexOf(it);
 const entry=(action,text,keys='',extra='')=>'<button type="button" role="menuitem" data-ctx="'+action+'" '+extra+'><span>'+text+'</span><kbd>'+keys+'</kbd></button>';
 let html='<p class="ctx-title">'+esc(itemLabel(itemId))+'</p>';
 if(canInline(it))html+=entry('edit','Editar texto','Enter');
 if(optionIndex!=null&&['multiple_choice','multiple_response'].includes(it.type))html+=entry('delete-option','Excluir alternativa '+letters(optionIndex),'',(it.options.length<=2?'disabled title="A questão precisa de pelo menos 2 alternativas"':'')+' data-option="'+optionIndex+'" class="danger"')+'<hr>';
 if(it.kind==='question')html+=entry('comment','Comentar')+entry('to-bank','Guardar no banco de questões');
 if(it.type!=='answer-card')html+=entry('copy','Copiar','Ctrl+C')+entry('cut','Recortar','Ctrl+X');
 html+=entry('paste','Colar depois desta','Ctrl+V');
 if(it.type!=='answer-card')html+=entry('duplicate','Duplicar','Ctrl+D');
 html+=entry('up','Subir','Alt+↑',index===0?'disabled':'')+entry('down','Descer','Alt+↓',index===items.length-1?'disabled':'');

 html+='<hr>'+entry('delete','Mover para a lixeira','Del','class="danger"');
 ctxMenu.innerHTML=html;
 ctxMenu.dataset.item=itemId;
 ctxMenu.hidden=false;
 const r=ctxMenu.getBoundingClientRect();
 ctxMenu.style.left=Math.min(x,innerWidth-r.width-8)+'px';
 ctxMenu.style.top=Math.min(y,innerHeight-r.height-8)+'px';
 ctxMenu.querySelector('button:not(:disabled)')?.focus();
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initContextMenu(){
 ctxMenu.className='ctx-menu';
 ctxMenu.hidden=true;
 ctxMenu.setAttribute('role','menu');
 document.body.append(ctxMenu);
 app.addEventListener('contextmenu',e=>{
  if(EMBED||ui.preview||e.target.closest('.inline-field'))return;// no texto: menu normal (corretor ortográfico)
  const node=e.target.closest('#pages [data-item], #nav [data-select]');
  if(!node)return;
  e.preventDefault();
  const itemId=node.dataset.item||node.dataset.select;
  if(ui.inline&&ui.inline.id!==itemId)finishInline();
  if(!ui.inline&&ui.selected!==itemId)selectItem(itemId);
  const opt=e.target.closest('#pages .answer-option');
  openContextMenu(itemId,e.clientX,e.clientY,opt?Number(opt.dataset.option):null);
 });
 ctxMenu.addEventListener('click',e=>{
  const btn=e.target.closest('[data-ctx]');
  if(!btn||btn.disabled)return;
  const itemId=ctxMenu.dataset.item,action=btn.dataset.ctx;
  closeContextMenu();
  if(action==='edit')startInline(itemId);
  if(action==='comment')openComments(itemId);
  if(action==='delete-option')deleteOption(itemId,Number(btn.dataset.option));
  if(action==='to-bank')saveToBank(itemId);
  if(action==='duplicate')duplicateItem(itemId);
  if(action==='copy'&&copyItem(itemId)){ui.notice=itemLabel(itemId)+' copiada.';paintStatus();}
  if(action==='cut'&&copyItem(itemId)){if(ui.inline?.id===itemId)finishInline({silent:true});askTrash(itemId,{silent:true});ui.notice='Recortada. Use Colar para colocar em outro lugar.';paintStatus();}
  if(action==='paste'){ui.selected=itemId;pasteFromMenu();}
  if(action==='up'||action==='down')moveItem(itemId,action==='up'?-1:1);
  if(action==='delete'){if(ui.inline?.id===itemId)finishInline({silent:true});askTrash(itemId);}

 });
 document.addEventListener('mousedown',e=>{if(!ctxMenu.hidden&&!ctxMenu.contains(e.target))closeContextMenu();},true);
 document.addEventListener('keydown',e=>{if(!ctxMenu.hidden&&e.key==='Escape'){e.preventDefault();closeContextMenu();}},true);
 window.addEventListener('blur',closeContextMenu);
 get('#canvas').addEventListener('scroll',closeContextMenu,{passive:true});
}
