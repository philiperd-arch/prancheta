// Lista de avaliações, renomear e exemplo de avaliação final.
import {app,button,dialog,get,store,ui} from './core.js';
import {esc} from '../render.js';
import {parseDocument} from '../services.js';
import {mutate,render,show} from './sheet.js';

export const docName=d=>d.fileName||d.title||'Avaliação sem nome';
function commitRename(field,save){
 if(field.dataset.done)return;
 field.dataset.done='1';
 const target=store.data.docs.find(d=>d.id===field.dataset.id);
 const value=field.value.trim();
 if(save&&target&&value&&value!==docName(target)){
  store.change(s=>{const d=s.docs.find(d=>d.id===target.id);if(value===d.title)delete d.fileName;else d.fileName=value;});
  render();
 }
 show('Avaliações salvas',docList());
}
export function docList(){
 return '<div class="doc-list">'+store.data.docs.map(d=>'<div class="doc-row" data-row="'+esc(d.id)+'">'+button('open-doc','file',esc(docName(d)),'data-id="'+esc(d.id)+'"'+(d.id===store.data.active?' aria-current="true"':'')+(d.fileName&&d.fileName!==d.title?' title="Título no cabeçalho: '+esc(d.title)+'"':''))+button('rename-doc','pencil','','class="doc-rename-btn" data-id="'+esc(d.id)+'" aria-label="Renomear '+esc(docName(d))+'" title="Renomear"')+(store.data.docs.length>1?button('delete-doc','close','','data-id="'+esc(d.id)+'" aria-label="Excluir '+esc(d.title)+'" title="Excluir avaliação"'):'')+'</div>').join('')+
  (!store.data.docs.some(d=>d.sourceImage==='avaliacao-final-comandos-eletricos')?button('import-final','upload','Importar Avaliação Final de Comandos Elétricos'):'')+'<p role="status" id="import-status"></p></div>';
}
export async function importFinalAssessment(control){
 control.disabled=true;
 try{
  const response=await fetch(import.meta.env.BASE_URL+'examples/avaliacao-final-comandos-eletricos.json');
  if(!response.ok)throw Error('Arquivo da avaliação indisponível.');
  const {doc:source,assets}=await response.json();
  const imported=parseDocument(source);
  imported.sourceImage='avaliacao-final-comandos-eletricos';
  ui.selected=null;ui.preview=false;
  mutate((_,state)=>{
   const existing=state.docs.find(d=>d.sourceImage===imported.sourceImage);
   if(existing){state.active=existing.id;return;}
   state.assets.push(...assets);
   state.docs.push(imported);
   state.active=imported.id;
  });
  dialog.close();
 }catch(error){
  const status=get('#import-status');
  if(status)status.textContent=error.message;
  control.disabled=false;
 }
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initDocumentList(){
 app.addEventListener('keydown',e=>{
  if(!e.target.classList?.contains('doc-rename'))return;
  if(e.key==='Enter'){e.preventDefault();commitRename(e.target,true);}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();commitRename(e.target,false);}
 },true);
 app.addEventListener('focusout',e=>{if(e.target.classList?.contains('doc-rename'))commitRename(e.target,true);});
}
