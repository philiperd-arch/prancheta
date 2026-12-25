// Campos com formatação visível (negrito aparece em negrito).
import {app,ui} from './core.js';
import {esc} from '../render.js';
import {cleanPaste,toEditor} from '../richtext.js';
import {looksLikeQuestions} from '../paste.js';
import {finishInline} from './inline-edit.js';
import {showPaste} from './paste-dialog.js';
import {EMBED} from '../embed.js';

// ---- Campos com formatação visível (negrito aparece em negrito) ----
export const richField=(name,value,{single=false,label:aria='',placeholder=''}={})=>'<div class="rich-field'+(single?' single':'')+'" contenteditable="true" role="textbox" aria-multiline="'+(!single)+'" aria-label="'+esc(aria)+'" data-name="'+esc(name)+'" data-placeholder="'+esc(placeholder)+'" spellcheck="true">'+toEditor(value)+'</div>';
export const isRich=el=>el?.classList?.contains('rich-field')||el?.classList?.contains('inline-field')||el?.classList?.contains('inline-cell');
// Estado dos botões B, I, U, x₂ e x² conforme o texto selecionado.
export const commandOf={b:'bold',i:'italic',u:'underline',sub:'subscript',sup:'superscript'};

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initRichField(){
 try{document.execCommand('styleWithCSS',false,false);}catch{}
 app.addEventListener('keydown',e=>{
  if(!isRich(e.target)||e.key!=='Enter'||e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  if(!e.target.classList.contains('single'))document.execCommand('insertLineBreak');
 });
 app.addEventListener('paste',e=>{
  if(!isRich(e.target.closest?.('.rich-field,.inline-field,.inline-cell')))return;
  const data=e.clipboardData;
  if([...(data?.files||[])].some(f=>f.type.startsWith('image/')))return; // imagens: tratadas pelo colar de imagens
  e.preventDefault();
  const field=e.target.closest('.rich-field,.inline-field,.inline-cell');
  if(field?.classList.contains('inline-field')&&field.dataset.edit==='statement'&&!data.getData('text/html').includes('<img')){
   const plainText=data.getData('text/plain');
   if(EMBED){if(looksLikeQuestions(plainText)&&ui.pasted?.(data.getData('text/html'),plainText))return;}
   else if(looksLikeQuestions(plainText)&&confirm('O texto colado parece ter questões com alternativas.\n\nSeparar automaticamente em questões, alternativas e gabarito?')){
    e.preventDefault();
    finishInline({silent:true});
    showPaste(plainText);
    return;
   }
  }
  document.execCommand('insertHTML',false,cleanPaste(data.getData('text/html'),data.getData('text/plain'),field.classList.contains('single')));
 });
 document.addEventListener('selectionchange',()=>{
  const active=document.activeElement;
  for(const bar of app.querySelectorAll('.fmt-bar'))for(const [fmt,command] of Object.entries(commandOf)){
   const btn=bar.querySelector('[data-fmt="'+fmt+'"]');
   let on=false;
   if(isRich(active)){try{on=document.queryCommandState(command);}catch{}}
   btn?.classList.toggle('active',on);
   btn?.setAttribute('aria-pressed',on);
  }
 });
}
