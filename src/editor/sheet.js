// A folha na tela: redesenhar, paginar e pré-visualizar.
import {app,button,dialog,doc,get,pages,store,ui} from './core.js';
import {documentTypes} from '../header.js';
import {format,total} from '../models.js';
import {applyEvenPoints} from '../services.js';
import {esc,paginate} from '../render.js';
import {paintStatus} from './account.js';
import {paintCardCodes,stretchCards} from './answer-card.js';
import {paintIssueMarks,paintOutline,spyInView,updateNavPages} from './outline.js';
import {docTypeOf,inspector} from './inspector.js';
import {applyView} from './view.js';
import {paintScore} from './score-meter.js';
import {activateInline,commitInline,currentFocus,finishInline} from './inline-edit.js';
import {paintHeaderSelection} from './selection.js';
import {formula,placeFormulaPanel,reattachInplace,updateFormulaPreview} from './formula-panel.js';
import {paintOptionDelete} from './options.js';
import {closeContextMenu} from './context-menu.js';
import {receivedPill} from './requests-dialog.js';
import {paintPresence} from './presence.js';
import {paintRibbon} from './ribbon.js';
import {flashMoved} from './reorder.js';

export const mutate=edit=>{ui.notice='';store.change(s=>edit(s.docs.find(d=>d.id===s.active),s));render();};
export const baseTypes=['multiple_choice','multiple_response','true_false','essay','calculation'];
export const objective=q=>['multiple_choice','multiple_response','true_false'].includes(q.type);
export function render({preserveInspector=false}={}){
 if(ui.inline){commitInline();if(ui.inline.focus===undefined&&!ui.inline.fresh)ui.inline.focus=currentFocus();}
 // Múltipla escolha sem os pontos à mostra: o valor de cada questão acompanha o da avaliação.
 if(applyEvenPoints(doc()))store.persist().catch(()=>{});
 const d=doc(),count=d.items.filter(i=>i.kind==='question').length;
 app.classList.toggle('preview',ui.preview);
 paintScore(d);
 get('#doc-title').innerHTML='<div><b title="'+esc(d.title)+'">'+esc(d.title)+'</b><small>'+esc(documentTypes.find(t=>t[0]===docTypeOf(d))?.[1]||'Avaliação')+' · '+count+(count===1?' questão':' questões')+' · '+format(total(d))+' pts</small></div>'+button('edit-title','pencil','','aria-label="Mudar o título" title="Mudar o título"');
 get('[data-action="undo"]').disabled=!store.canUndo;
 get('[data-action="redo"]').disabled=!store.canRedo;
 if(ui.preview)get('#document-bar').innerHTML=previewBar(d);
 else get('#document-bar').innerHTML='<div class="db-left"><div class="zoom">'+button('smaller','minus','','aria-label="Diminuir zoom" title="Diminuir zoom"')+'<output>'+store.data.settings.zoom+'%</output>'+button('larger','plus','','aria-label="Aumentar zoom" title="Aumentar zoom"')+button('zoom-fit','fitWidth','','aria-label="Ajustar à largura" title="Ajustar o zoom à largura"')+'</div><span id="received-slot">'+receivedPill()+'</span></div>'+
  '<div class="db-center">'+button('pv-prev','chevronLeft','','aria-label="Página anterior" title="Página anterior"')+'<output id="page-now"></output>'+button('pv-next','chevronRight','','aria-label="Próxima página" title="Próxima página"')+'</div>'+
  '<div class="document-tools">'+button('margin-menu','layout','Margens','id="margin-button" aria-haspopup="menu" aria-expanded="'+ui.marginMenuOpen+'"')+button('view-focus','focus','','id="focus-button" aria-label="Modo foco" aria-pressed="false" title="Modo foco: esconder os painéis (Ctrl+Shift+F)"')+button('add','plus','Inserir elemento','class="primary"')+'</div>';
 paintOutline();
 if(!preserveInspector)inspector();
 paintRibbon();
 paintStatus();queuePages();
 applyView();paintPageNow();
}
// Pré-visualizar com transição suave: painéis deslizam para fora e a folha se ajusta.
export function togglePreview(){
 if(ui.inline)finishInline({silent:true});
 closeContextMenu();
 // A mesma folha continua na tela ao entrar/sair da pré-visualização (o zoom muda).
 const sheet=currentSheet();
 ui.preview=!ui.preview;
 render();
 waitPages().then(()=>{scrollToSheet(sheet);paintPreviewPage();});
}
// ---- Pré-visualização: fundo escuro, folha ajustada à tela, contador de folhas e atalhos ----
const PAGE_PX={w:210*96/25.4,h:297*96/25.4};
// Rola a área da folha para que a folha i fique no topo (com uma folga).
function scrollToSheet(i,smooth=false){
 const canvas=get('#canvas'),w=pages.querySelectorAll('.sheet-wrap')[i];if(!w)return;
 const top=canvas.scrollTop+w.getBoundingClientRect().top-canvas.getBoundingClientRect().top-(ui.preview?16:28);
 canvas.scrollTo({top,behavior:smooth?'smooth':'auto'});
}
export function previewZoom(){
 const fit=store.data.settings.previewFit??'page',canvas=get('#canvas');
 if(typeof fit==='number')return fit/100;
 const land=doc().orientation==='landscape',w=land?PAGE_PX.h:PAGE_PX.w,h=land?PAGE_PX.w:PAGE_PX.h;
 const byWidth=(canvas.clientWidth-64)/w,byHeight=(canvas.clientHeight-40)/h;
 return Math.max(.3,Math.min(2.2,fit==='page'?Math.min(byWidth,byHeight):Math.min(byWidth,1.4)));
}
function currentSheet(){
 const canvas=get('#canvas'),mid=canvas.getBoundingClientRect().top+canvas.clientHeight/2;
 const wraps=[...pages.querySelectorAll('.sheet-wrap')];
 let best=0,dist=Infinity;
 wraps.forEach((w,i)=>{const r=w.getBoundingClientRect();const d=mid<r.top?r.top-mid:mid>r.bottom?mid-r.bottom:0;if(d<dist){dist=d;best=i;}});
 return best;
}
// Página à vista, no meio da barra acima da folha.
function paintPageNow(){
 const out=get('#page-now');if(!out)return;
 const n=pages.querySelectorAll('.sheet-wrap').length;
 out.textContent=n?'Página '+(currentSheet()+1)+' de '+n:'Página —';
}
function paintPreviewPage(){
 const out=get('#pv-page');if(!out)return;
 const n=pages.querySelectorAll('.sheet-wrap').length;
 out.textContent='Folha '+(n?currentSheet()+1:0)+' de '+n;
}
export function goSheet(delta){
 const n=pages.querySelectorAll('.sheet-wrap').length;
 scrollToSheet(Math.max(0,Math.min(n-1,currentSheet()+delta)),true);
}
function previewBar(d){
 const fit=store.data.settings.previewFit??'page';
 const pct=Math.round(previewZoom()*100);
 return '<div class="pv-title"><div class="crumb">Pré-visualização</div><h1>'+esc(d.title)+'</h1></div>'+
  '<div class="pv-center">'+button('pv-prev',null,'‹','aria-label="Folha anterior" title="Folha anterior (Page Up)"')+'<output id="pv-page">Folha 1</output>'+button('pv-next',null,'›','aria-label="Próxima folha" title="Próxima folha (Page Down)"')+
  '<span class="pv-sep"></span>'+button('pv-smaller','minus','','aria-label="Diminuir zoom"')+'<output>'+pct+'%</output>'+button('pv-larger','plus','','aria-label="Aumentar zoom"')+
  button('pv-fit-width',null,'Largura','class="pv-fit'+(fit==='width'?' on':'')+'" title="Ajustar à largura da tela"')+button('pv-fit-page',null,'Folha inteira','class="pv-fit'+(fit==='page'?' on':'')+'" title="Mostrar a folha inteira"')+'</div>'+
  '<div class="pv-actions">'+button('print','file','Imprimir / PDF','class="pv-print"')+button('preview','pencil','Voltar a editar','class="primary" title="Voltar a editar (Esc)"')+'</div>';
}
export function setPreviewFit(fit){
 const sheet=currentSheet();
 store.data.settings.previewFit=fit;store.persist?.().catch?.(()=>{});
 pages.style.setProperty('--zoom',previewZoom());
 get('#document-bar').innerHTML=previewBar(doc());
 scrollToSheet(sheet);
 paintPreviewPage();
}
let pagesWaiters=[];
export const waitPages=()=>ui.running||ui.dirty?new Promise(r=>pagesWaiters.push(r)):Promise.resolve();
async function queuePages(){
 ui.dirty=true;
 if(ui.running)return;
 ui.running=true;
 try{
  while(ui.dirty){
   ui.dirty=false;
   const state=store.data,d=doc(),t=state.templates.find(t=>t.id===d.templateId)||state.templates[0];
   const stage=document.createElement('div');
   const result=await paginate(d,state,t,stage,ui.preview?null:ui.selected);
   if(ui.dirty)continue;
   if(ui.inline){commitInline();if(ui.inline.focus!==null&&!ui.inline.focusLock){const f=currentFocus();if(f)ui.inline.focus=f;}}
   const wraps=[...stage.children].map(sheet=>{
    const wrap=document.createElement('div');
    wrap.className='sheet-wrap';
    wrap.append(sheet);
    return wrap;
   });
   pages.replaceChildren(...wraps);
   pages.style.setProperty('--zoom',ui.preview?previewZoom():state.settings.zoom/100);
   pages.classList.toggle('show-margins',state.settings.margins);
   pages.classList.toggle('horizontal',d.orientation==='landscape');
   if(ui.preview)paintPreviewPage();else paintPageNow();
   if(!ui.preview)for(const el of pages.querySelectorAll('[data-item]'))el.draggable=true;
   flashMoved();
   paintPresence();
   paintIssueMarks();
   paintHeaderSelection();
   paintOptionDelete();
   activateInline();
   stretchCards();
   paintCardCodes();
   updateNavPages();spyInView();
   // A folha foi redesenhada com a janela de equação aberta: refaz a prévia na folha.
   if(formula){formula.live=null;updateFormulaPreview();reattachInplace();placeFormulaPanel();}
   ui.pageCount=result.count;ui.pageStatus=result.warnings.join(' ');
   paintStatus();
  }
 }catch(error){ui.pageStatus='Falha ao compor as páginas: '+error.message;paintStatus();}
 finally{ui.running=false;for(const done of pagesWaiters.splice(0))done();}
}
export function show(title,body){
 delete dialog.dataset.view;
 dialog.innerHTML='<div class="modal-header"><h2>'+esc(title)+'</h2>'+button('close','close','','aria-label="Fechar"')+'</div><div class="modal-body">'+body+'</div>';
 if(!dialog.open)dialog.showModal();
}
export function move(from,to){
 if(from===to||from<0||to<0||to>=doc().items.length)return;
 mutate(d=>d.items.splice(to,0,d.items.splice(from,1)[0]));
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initSheet(){
 get('#canvas').addEventListener('scroll',()=>{if(ui.preview)paintPreviewPage();else paintPageNow();},{passive:true});
 // Clique num espaço vazio da folha: o painel da direita mostra as opções da página.
 get('#canvas').addEventListener('click',e=>{
  if(ui.preview||!e.target.closest('.sheet')||e.target.closest('[data-item],[data-document-field],button'))return;
  ui.propTab='page';inspector();
 });
 addEventListener('resize',()=>{if(ui.preview&&typeof (store.data.settings.previewFit??'page')==='string')setPreviewFit(store.data.settings.previewFit??'page');});
 document.addEventListener('keydown',e=>{
  if(!ui.preview||dialog.open||e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
  if(e.key==='Escape'){e.preventDefault();togglePreview();}
  else if(e.key==='PageDown'||(e.key===' '&&!e.shiftKey)){e.preventDefault();goSheet(1);}
  else if(e.key==='PageUp'||(e.key===' '&&e.shiftKey)){e.preventDefault();goSheet(-1);}
  else if(e.key==='Home'){e.preventDefault();get('#canvas').scrollTo({top:0,behavior:'smooth'});}
  else if(e.key==='End'){e.preventDefault();get('#canvas').scrollTo({top:get('#canvas').scrollHeight,behavior:'smooth'});}
 });
}
