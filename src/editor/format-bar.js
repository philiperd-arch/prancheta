// Barra de formatação dos campos de texto.
import {app,get} from './core.js';
import {commandOf,isRich} from './rich-field.js';
import {openFormula} from './formula-panel.js';

// ---- Barra de formatação ----
let lastTextField=null;
const isTextField=el=>el?.matches?.('#properties textarea, #properties input[type="text"], #properties .rich-field, #pages .inline-field');
function wrapSelection(field,open,close){
 const s=field.selectionStart,e=field.selectionEnd,v=field.value,sel=v.slice(s,e);
 if(sel.length>=open.length+close.length&&sel.startsWith(open)&&sel.endsWith(close)){
  field.setRangeText(sel.slice(open.length,sel.length-close.length),s,e,'select');
 }else if(v.slice(s-open.length,s)===open&&v.slice(e,e+close.length)===close){
  field.setRangeText(sel,s-open.length,e+close.length,'select');
 }else{
  field.setRangeText(open+sel+close,s,e,'end');
  field.setSelectionRange(s+open.length,s+open.length+sel.length);
 }
 field.dispatchEvent(new Event('input',{bubbles:true}));
}
function insertAtCursor(field,text){
 field.setRangeText(text,field.selectionStart,field.selectionEnd,'end');
 field.dispatchEvent(new Event('input',{bubbles:true}));
}
const formats={b:['<b>','</b>'],i:['<i>','</i>'],u:['<u>','</u>'],sub:['<sub>','</sub>'],sup:['<sup>','</sup>'],math:['$','$']};
function targetField(){
 if(document.activeElement?.classList?.contains('inline-field')||document.activeElement?.classList?.contains('inline-cell'))return document.activeElement;
 if(lastTextField&&document.contains(lastTextField)&&isTextField(lastTextField))return lastTextField;
 return get('#properties .rich-field[data-name^="statement"]')||get('#properties .rich-field')||get('#properties textarea[name^="statement"]')||get('#properties textarea');
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initFormatBar(){
 app.addEventListener('focusin',e=>{if(isTextField(e.target))lastTextField=e.target;});
 app.addEventListener('mousedown',e=>{
  if(e.target.closest('.fmt-bar')||e.target.closest('#ribbon button, #ribbon summary'))e.preventDefault();
  for(const d of app.querySelectorAll('.fmt-more[open]'))if(!d.contains(e.target))d.open=false;
 });
 app.addEventListener('click',e=>{
  const btn=e.target.closest('.fmt-bar [data-fmt], .fmt-bar [data-insert]');
  if(!btn)return;
  const field=targetField();
  if(!field)return;
  field.focus();
  if(isRich(field)){
   const fmt=btn.dataset.fmt;
   if(btn.dataset.insert)document.execCommand('insertText',false,btn.dataset.insert);
   else if(fmt==='clear')document.execCommand('removeFormat');
   else if(fmt==='math'&&field.classList.contains('inline-field')){openFormula({mode:'inline',field});return;}
   else if(fmt==='math'){const sel=String(getSelection());document.execCommand('insertText',false,'$'+sel+'$');if(!sel){const s=getSelection();s.modify?.('move','backward','character');}}
   else document.execCommand(commandOf[fmt]);
   document.dispatchEvent(new Event('selectionchange'));
   return;
  }
  if(btn.dataset.insert)insertAtCursor(field,btn.dataset.insert);
  else if(formats[btn.dataset.fmt])wrapSelection(field,...formats[btn.dataset.fmt]);
 });
 app.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey||!isTextField(e.target)||isRich(e.target))return; // nos campos formatados o navegador já aplica
  const key={b:'b',i:'i',u:'u'}[e.key.toLowerCase()];
  if(!key)return;
  e.preventDefault();
  wrapSelection(e.target,...formats[key]);
 });
}
