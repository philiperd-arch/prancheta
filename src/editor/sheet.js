// A folha na tela: redesenhar, paginar e pré-visualizar.
import {icon} from '../icons.js';
import {app,button,dialog,doc,get,pages,store,ui} from './core.js';
import {documentTypes} from '../header.js';
import {format,total} from '../models.js';
import {applyEvenPoints} from '../services.js';
import {continuous,esc,paginate} from '../render.js';
import {paintStatus} from './account.js';
import {paintCardCodes,shrinkCards,stretchCards} from './answer-card.js';
import {paintIssueMarks,paintOutline,spyInView,updateNavPages} from './outline.js';
import {docTypeOf,inspector} from './inspector.js';
import {paintProps} from './prop-fields.js';
import {applyView,mode,modes,phone,view,zoomNow} from './view.js';
import {paintItemTools} from './item-tools.js';
import {paintTable} from './table-view.js';
import {paintThumbs} from './page-thumbs.js';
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
import {EMBED} from '../embed.js';

export const mutate=edit=>{ui.notice='';store.change(s=>edit(s.docs.find(d=>d.id===s.active),s));render();};
export const baseTypes=['multiple_choice','multiple_response','true_false','essay','calculation'];
export const objective=q=>['multiple_choice','multiple_response','true_false'].includes(q.type);
export function render({preserveInspector=false}={}){
 if(ui.inline){commitInline();if(ui.inline.focus===undefined&&!ui.inline.fresh)ui.inline.focus=currentFocus();}
 // Múltipla escolha sem os pontos à mostra: o valor de cada questão acompanha o da avaliação.
 if(applyEvenPoints(doc()))store.persist().catch(()=>{});
 const d=doc(),count=d.items.filter(i=>i.kind==='question').length;
 app.classList.toggle('preview',ui.preview);
 paintScore(d);paintEye();
 get('#doc-title').innerHTML='<div><b title="'+esc(d.title)+'">'+esc(d.title)+'</b><small>'+esc(documentTypes.find(t=>t[0]===docTypeOf(d))?.[1]||'Avaliação')+' · '+count+(count===1?' questão':' questões')+' · '+format(total(d))+' pts</small></div>'+button('edit-title','pencil','','aria-label="Mudar o título" title="Mudar o título"');
 get('[data-action="undo"]').disabled=!store.canUndo;
 get('[data-action="redo"]').disabled=!store.canRedo;
 if(EMBED)get('#document-bar').innerHTML='';
 else if(ui.preview)get('#document-bar').innerHTML=previewBar(d);
 else get('#document-bar').innerHTML='<div class="db-left"><div class="mode-switch" role="group" aria-label="Modo de trabalho">'+modes.map(([m,ic,name,title])=>button('mode',ic,name,'data-mode="'+m+'" aria-pressed="'+(mode()===m)+'" title="'+title+'" aria-label="'+title+'"')).join('')+'</div><span id="received-slot">'+receivedPill()+'</span></div>'+
  '<span class="zoom">'+button('smaller','minus','','aria-label="Diminuir zoom" title="Diminuir zoom"')+'<output>'+(mode()==='pages'?view.thumb:zoomNow())+'%</output>'+button('larger','plus','','aria-label="Aumentar zoom" title="Aumentar zoom"')+button('zoom-fit','fitWidth','','aria-label="Ajustar à largura" title="Ajustar o zoom à largura"')+'</span>'+
  '<div class="document-tools">'+button('margin-menu','layout','Margens','id="margin-button" aria-haspopup="menu" aria-expanded="'+ui.marginMenuOpen+'"')+button('view-focus','focus','','id="focus-button" aria-label="Modo foco" aria-pressed="false" title="Modo foco: esconder os painéis (Ctrl+Shift+F)"')+'</div>';
 // Barra de baixo: página atual e quantidade de folhas. O zoom fica no meio da barra de cima.
 get('#status-nav').innerHTML='<span class="db-center">'+button('pv-prev','chevronLeft','','aria-label="Página anterior" title="Página anterior"')+'<output id="page-now"></output>'+button('pv-next','chevronRight','','aria-label="Próxima página" title="Próxima página"')+'</span><output id="sheet-count"></output>';
 paintOutline();
 if(!preserveInspector)inspector();else paintProps();
 paintRibbon();
 paintStatus();queuePages();
 applyView();paintPageNow();paintTable();
}
// O mesmo botão entra e sai: olho para ver a folha, olho cortado para voltar a editar.
function paintEye(){
 const b=app.querySelector('.app-actions [data-action=preview]');if(!b||b.classList.contains('on')===!!ui.preview)return;
 const title=ui.preview?'Sair da visualização e voltar a editar (Esc)':'Pré-visualizar: ver só a folha, sem as marcas de edição';
 b.classList.toggle('on',!!ui.preview);b.title=title;b.setAttribute('aria-label',title);
 b.innerHTML=icon(ui.preview?'eyeOff':'eye')+'<span>'+(ui.preview?'Sair':'Visualizar')+'</span>';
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
 const byWidth=(canvas.clientWidth-(phone()?12:64))/w,byHeight=(canvas.clientHeight-40)/h;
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
 const at=mode(),questions=doc().items.filter(i=>i.kind==='question').length;
 out.textContent=at!=='page'?questions+(questions===1?' questão':' questões'):n?'Página '+(currentSheet()+1)+' de '+n:'Página —';
}
function paintPreviewPage(){
 const out=get('#pv-page');if(!out)return;
 const n=pages.querySelectorAll('.sheet-wrap').length;
 out.textContent='Folha '+(n?currentSheet()+1:0)+' de '+n;
}
export const goToSheet=i=>scrollToSheet(i);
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
  '<div class="pv-actions">'+button('print','file','Imprimir / PDF','class="pv-print"')+'</div>';
}
export function setPreviewFit(fit){
 const sheet=currentSheet();
 store.data.settings.previewFit=fit;store.persist?.().catch?.(()=>{});
 pages.style.setProperty('--zoom',previewZoom());
 get('#document-bar').innerHTML=previewBar(doc());
 scrollToSheet(sheet);
 paintPreviewPage();
}
// Modo questões: a folha única cresce com o conteúdo, inclusive enquanto se digita.
let flowWatcher=null;
function followHeight(wrap,zoom){
 flowWatcher?.disconnect();flowWatcher=null;
 if(!wrap)return;
 const sheet=wrap.firstElementChild,fit=()=>{wrap.style.height=sheet.offsetHeight*zoom+'px';};
 fit();flowWatcher=new ResizeObserver(fit);flowWatcher.observe(sheet);
}
// Monta as folhas de verdade para imprimir ou conferir, e depois volta ao modo em que a pessoa estava.
export async function withPages(run){
 if(ui.inline)finishInline({silent:true});
 if(mode()==='page'){render();await waitPages();return run();}
 const canvas=get('#canvas'),top=canvas.scrollTop;
 ui.forcePages=true;render();await waitPages();
 try{return await run();}
 finally{ui.forcePages=false;render();waitPages().then(()=>{canvas.scrollTop=top;});}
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
   const state=store.data,d=doc(),t=state.templates.find(t=>t.id===d.templateId)||state.templates.find(t=>t.kind!=='model');
   const stage=document.createElement('div');
   const at=mode(),flow=at==='questions';
   const result=await (flow?continuous:paginate)(d,state,t,stage,ui.preview?null:ui.selected);
   if(ui.dirty)continue;
   if(ui.inline){commitInline();if(ui.inline.focus!==null&&!ui.inline.focusLock){const f=currentFocus();if(f)ui.inline.focus=f;}}
   const wraps=[...stage.children].map(sheet=>{
    const wrap=document.createElement('div');
    wrap.className='sheet-wrap';
    wrap.append(sheet);
    return wrap;
   });
   pages.replaceChildren(...wraps);
   const zoom=ui.preview?previewZoom():at==='pages'?view.thumb/100:zoomNow()/100;
   pages.style.setProperty('--zoom',zoom);
   followHeight(flow?wraps[0]:null,zoom);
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
   if(flow)shrinkCards();else stretchCards();
   paintCardCodes();
   if(!flow)updateNavPages();
   spyInView();paintThumbs();paintItemTools();
   // A folha foi redesenhada com a janela de equação aberta: refaz a prévia na folha.
   if(formula){formula.live=null;updateFormulaPreview();reattachInplace();placeFormulaPanel();}
   if(!flow)ui.pageCount=result.count;
   ui.pageStatus=result.warnings.join(' ');
   paintStatus();
  }
 }catch(error){ui.pageStatus='Falha ao compor as páginas: '+error.message;paintStatus();}
 finally{ui.running=false;for(const done of pagesWaiters.splice(0))done();}
}
// Telas que levam a outras: título, ação que as abre de novo e o nome do botão.
export const TO_REQUESTS=['requests','Voltar aos pedidos'];
const HOME={'Pedidos de questões':TO_REQUESTS,'Montar simulado':['plan-back','Voltar ao simulado'],'Minhas avaliações':['open','Voltar às avaliações'],'Revisão da avaliação':['check-doc','Voltar à revisão']};
let backTo=null;
// Telas por onde a pessoa passou desde que abriu a janela, com a altura em que cada uma estava: ao voltar, fica no mesmo ponto.
let trail=[];
// back: [ação, nome] da seta de voltar, no lugar do X. Sem dizer nada, a seta leva à tela de onde a pessoa veio,
// se for uma das de cima; null tira a seta (telas de começo). Quem redesenha a mesma tela mantém a seta que ela tinha.
export function show(title,body,back){
 const from=dialog.open?dialog.querySelector('.modal-header h2')?.textContent:'';
 backTo=back!==undefined?back:from===title?backTo:HOME[from]||null;
 let top=null;
 if(!dialog.open)trail=[];
 else if(from!==title){
  const i=trail.findIndex(x=>x.title===title);
  if(i<0){trail.push({title:from,top:dialog.scrollTop});top=0;}else{top=trail[i].top;trail.length=i;}
 }
 delete dialog.dataset.view;
 // Tela aberta a partir de outra: só a seta de voltar. O X fica na tela inicial.
 dialog.innerHTML='<div class="modal-header"><h2>'+esc(title)+'</h2>'+(backTo?button(backTo[0],'arrowLeft','','class="modal-back" aria-label="'+esc(backTo[1])+'" title="'+esc(backTo[1])+'"'):button('close','close','','aria-label="Fechar"'))+'</div><div class="modal-body">'+body+'</div>';
 if(!dialog.open)dialog.showModal();
 if(top!==null)dialog.scrollTop=top;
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
  if(ui.preview||mode()==='pages'||!e.target.closest('.sheet')||e.target.closest('[data-item],[data-document-field],button'))return;
  if(EMBED)return;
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
