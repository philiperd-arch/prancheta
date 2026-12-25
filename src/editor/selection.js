// Seleção do cabeçalho e das questões, e alterações no item atual.
import {get,item,nobody,pages,ui} from './core.js';
import {mutate} from './sheet.js';
import {paintStatus} from './account.js';
import {paintOutline} from './outline.js';
import {inspector} from './inspector.js';
import {commitInline,currentFocus,finishInline,inlineItem} from './inline-edit.js';
import {imageKey,paintImageSize,startCropView} from './image-tools.js';
import {paintOptionDelete} from './options.js';
import {paintRibbon} from './ribbon.js';
import {markTableRow} from './table-view.js';

// Cabeçalho selecionado (destacado) e editado na folha, como as questões.
export let headerSelected=false;
export function paintHeaderSelection(){
 const on=headerSelected&&!ui.selected&&!ui.preview;
 for(const el of pages.querySelectorAll('.paper-header'))el.classList.toggle('selected',on);
}
export function selectHeader(){
 if(ui.inline)finishInline({silent:true});
 ui.selected=null;headerSelected=true;ui.propTab='doc';
 paintOutline();inspector();paintRibbon();paintStatus();
 for(const el of pages.querySelectorAll('.sheet-item.selected'))el.classList.remove('selected');
 paintHeaderSelection();
 paintOptionDelete();
}
export function startHeaderEdit(fieldEl,point){
 const name=fieldEl.dataset.documentField;
 const el=fieldEl.querySelector('[data-header-text]');
 if(!headerSelected||ui.selected||ui.propTab!=='doc')selectHeader();
 if(!el){
  // Data, imagem e campos sem texto: vai para o campo no painel.
  const input=get('#properties')?.elements.namedItem(name);
  if(input){const group=input.closest('details');if(group)group.open=true;input.focus();if(input.type==='date')input.showPicker?.();}
  return;
 }
 const original=el.textContent;
 el.contentEditable='plaintext-only';
 if(el.contentEditable!=='plaintext-only')el.contentEditable='true';
 el.spellcheck=name!=='target';
 el.classList.add('header-editing');
 el.focus();
 const r=document.caretRangeFromPoint?.(point.x,point.y);
 const sel=getSelection();
 if(r&&el.contains(r.startContainer)){sel.removeAllRanges();sel.addRange(r);}
 else sel.selectAllChildren(el);
 let done=false;
 const finish=save=>{
  if(done)return;done=true;
  el.removeEventListener('keydown',keys);el.removeEventListener('blur',blur);
  el.removeAttribute('contenteditable');el.classList.remove('header-editing');
  const text=el.textContent.replace(/\s+/g,' ').trim();
  if(!save||text===original.trim()){el.textContent=original;return;}
  mutate(d=>{
   if(name==='target'){const n=Number(text.replace(/[^\d,.-]/g,'').replace(',','.'));if(Number.isFinite(n))d.target=n;}
   else d[name]=name==='title'&&!text?'Nova avaliação':text;
  });
  headerSelected=true;
 };
 const keys=e=>{
  if(e.key==='Enter'){e.preventDefault();finish(true);}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish(false);}
 };
 const blur=()=>finish(true);
 el.addEventListener('keydown',keys);
 el.addEventListener('blur',blur);
}
// Seleção rápida: só destaca, sem recompor as páginas.
export function selectItem(itemId){
 itemId=itemId||nobody();
 if(itemId)headerSelected=false;
 ui.selected=itemId;ui.propTab=itemId?'item':'doc';
 paintOutline();
 inspector();
 paintRibbon();
 paintStatus();
 for(const el of pages.querySelectorAll('.sheet-item.selected'))el.classList.remove('selected');
 if(itemId)for(const el of pages.querySelectorAll('[data-item="'+CSS.escape(itemId)+'"]'))el.classList.add('selected');
 paintHeaderSelection();
 paintOptionDelete();
 markTableRow();
}
export function focusedOptionId(){
 const f=document.activeElement;
 return f?.classList?.contains('inline-field')&&f.dataset.edit==='option'?f.dataset.optionId:null;
}
// Altera o item atual (em edição ou selecionado) e redesenha, mantendo o cursor onde estava.
export function mutateItem(edit,focus){
 const target=ui.inline?.id||ui.selected;
 if(!target)return;
 // Foco pedido explicitamente (ex.: bloco recém-inserido) não é trocado pelo cursor antigo durante a paginação.
 if(ui.inline){commitInline();ui.inline.focus=focus===undefined?currentFocus():focus;ui.inline.focusLock=Boolean(focus);}
 mutate((d,s)=>{const it=d.items.find(i=>i.id===target);if(it)edit(it,s);});
}
// Bloco do enunciado em que se está trabalhando (texto com o cursor, ou imagem/tabela/fórmula clicada).
export function currentStatementIndex(){
 const it=inlineItem()||item();
 if(it?.kind!=='question')return null;
 const f=document.activeElement;
 if(f?.classList?.contains('inline-field')&&f.dataset.edit==='statement'){
  const i=it.statement.findIndex(b=>b.id===f.dataset.block);
  if(i>=0)return i;
 }
 return ui.inline?.block!=null&&ui.inline.block<it.statement.length?ui.inline.block:null;
}
export function markBlock(){
 for(const el of pages.querySelectorAll('.statement.block-current,.option-block.block-current'))el.classList.remove('block-current');
 for(const el of pages.querySelectorAll('.img-handle,.crop-stage,.blk-grip'))el.remove();
 // Alça para arrastar figuras, equações e tabelas do enunciado (a tabela só se move por ela).
 if(ui.inline)for(const st of pages.querySelectorAll('[data-item="'+CSS.escape(ui.inline.id)+'"] .statement[data-stmt]:not(.statement-text)'))st.insertAdjacentHTML('afterbegin','<span class="blk-grip" title="Arraste para mover" aria-hidden="true">⠿</span>');
 for(const el of pages.querySelectorAll('.asset-picture.cropping')){el.classList.remove('cropping');const f=el.querySelector('.crop');if(f)f.style.visibility='';}
 if(ui.cropMode&&(ui.inline?.id!==ui.cropMode.id||imageKey()!==ui.cropMode.key))ui.cropMode=null;
 if(ui.inline?.block==null&&!ui.inline?.optImage)return;
 const sel=ui.inline.optImage?'.answer-option[data-option="'+ui.inline.optImage.o+'"] .option-block[data-opt-block="'+ui.inline.optImage.b+'"]':'.statement[data-stmt="'+ui.inline.block+'"]';
 for(const el of pages.querySelectorAll('[data-item="'+CSS.escape(ui.inline.id)+'"] '+sel)){
  el.classList.add('block-current');
  const pic=el.querySelector('.asset-picture');
  if(!pic)continue;
  if(ui.cropMode)startCropView(pic);
  else pic.insertAdjacentHTML('beforeend',['nw','n','ne','e','se','s','sw','w'].map(h=>'<span class="img-handle h-'+h+'" data-h="'+h+'" title="'+(h.length===2?'Arraste para mudar o tamanho (mantém a proporção)':h==='n'||h==='s'?'Arraste para mudar a altura':'Arraste para mudar a largura')+'" aria-hidden="true"></span>').join(''));
 }
 paintImageSize();
}
