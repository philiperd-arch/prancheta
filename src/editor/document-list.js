// Lista de avaliações, renomear e exemplo de avaliação final.
import {app,button,client,dialog,get,store,ui} from './core.js';
import {esc} from '../render.js';
import {parseDocument} from '../services.js';
import {input,label} from '../fields.js';
import {documentTypes} from '../header.js';
import {modelsOf} from '../document-models.js';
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
 show('Minhas avaliações',docList(),null);
}
// Nova avaliação: em branco, a partir de um tipo pronto ou de um modelo salvo. O simulado para várias turmas abre a Central.
export const MANY='central';
const startHint=from=>from==='type:simulado'?'Uma prova só, com o cartão-resposta na primeira folha e as questões em duas colunas. Você escreve, cola ou busca as questões no seu banco.':
 from===MANY?'Uma prova por turma, com regular e recuperação, e questões pedidas a outros professores. Abre o planejamento na Central de simulados.':'';
export function paintStart(form){
 const from=form.elements.from.value,hint=form.querySelector('#start-hint');
 hint.innerHTML=startHint(from);hint.hidden=!hint.innerHTML;
 form.querySelector('button.primary').textContent=from===MANY?'Planejar na Central':'Criar avaliação';
}
export function newDocumentForm(from=''){
 const opt=(value,name)=>'<option value="'+esc(value)+'"'+(value===from?' selected':'')+'>'+esc(name)+'</option>',models=modelsOf(store.data);
 return '<form id="create-document">'+label('Título',input('title','','text','required autofocus'))+
  label('Começar com','<select name="from">'+opt('','Avaliação em branco')+'<optgroup label="Tipos prontos">'+documentTypes.map(([k,n])=>k==='simulado'?opt('type:'+k,'Simulado de uma turma')+(client?opt(MANY,'Simulado para várias turmas'):''):opt('type:'+k,n)).join('')+'</optgroup>'+
   (models.length?'<optgroup label="Meus modelos">'+models.map(m=>opt('model:'+m.id,m.name+(m.withQuestions?' (com questões)':''))).join('')+'</optgroup>':'')+'</select>')+'<p class="hint" id="start-hint" role="status" hidden></p>'+
  (models.length?'':'<p class="hint">Para criar os seus modelos, abra uma avaliação e use <b>Arquivo → Salvar como modelo</b>.</p>')+
  '<button class="primary">Criar avaliação</button></form>';
}
const modelList=()=>{
 const models=modelsOf(store.data);
 return models.length?'<h3>Modelos</h3>'+models.map(m=>'<div class="doc-row">'+button('model-use','bookmark',esc(m.name),'class="model-use" data-id="'+esc(m.id)+'" title="Criar uma avaliação com este modelo"')+button('model-delete','close','','class="model-delete" data-id="'+esc(m.id)+'" aria-label="Excluir o modelo '+esc(m.name)+'" title="Excluir o modelo"')+'</div>').join(''):'';
};
export function docList(){
 return '<div class="doc-list">'+store.data.docs.map(d=>'<div class="doc-row" data-row="'+esc(d.id)+'">'+button('open-doc','file',esc(docName(d)),'data-id="'+esc(d.id)+'"'+(d.id===store.data.active?' aria-current="true"':'')+(d.fileName&&d.fileName!==d.title?' title="Título no cabeçalho: '+esc(d.title)+'"':''))+button('rename-doc','pencil','','class="doc-rename-btn" data-id="'+esc(d.id)+'" aria-label="Renomear '+esc(docName(d))+'" title="Renomear"')+(store.data.docs.length>1?button('delete-doc','close','','data-id="'+esc(d.id)+'" aria-label="Excluir '+esc(d.title)+'" title="Excluir avaliação"'):'')+'</div>').join('')+
  (!store.data.docs.some(d=>d.sourceImage==='avaliacao-final-comandos-eletricos')?button('import-final','upload','Importar Avaliação Final de Comandos Elétricos'):'')+modelList()+'<p role="status" id="import-status"></p></div>';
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
