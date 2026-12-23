import {questionCount,questionNumber} from './util.js';
import '@fontsource-variable/inter';
import 'katex/dist/katex.min.css';
import './styles.css';
import {block,blockTypes,clone,documentModel,format,id,levels,option,question,score,total,types} from './models.js';
import {openWorkspace} from './state.js';
import {documentTypes} from './header.js';
import {DEFAULT_CARD_INSTRUCTIONS,cardColumnsFit,categoryColor,categoryDot,esc,hyphenateText,imageFrame,itemElement,mathHtml,measureLayout,optionColumns,paginate,renderBlock} from './render.js';
import {applyVariant,bestCategoryOrder,chooseVariants,movableGroups,planOrder,sameOrder,swapGroups,variantsFor} from './organize.js';
import {codeSvg,encodeCard,hash16} from './cardcode.js';
import {icon} from './icons.js';
import {area,input,label,select} from './fields.js';
import {readImage} from './image-import.js';
import {correct,distribute,letters,parseDocument,statistics} from './services.js';
import {checkMargins,cm,marginPresets,pageSize,resolveMargins,sameMargins} from './margins.js';
import {cleanPaste,fromEditor,toEditor} from './richtext.js';
import {answerKey,applyImport,exportPayload,fileName,fingerprint,versions} from './transfer.js';
import cloudConfig from './cloud-config.js';
import {createClient} from './cloud.js';
import {createSync} from './sync.js';
import {looksLikeQuestions,parseQuestions} from './paste.js';
import {REQUEST_TYPES,STATUS as REQ_STATUS,dateBR,inviteLink,inviteMail,itemLabel as reqItemLabel,newToken,submissionToEditor,Q_STATUS,sentQuestions,reviewOf,statusAfterReview,previousVersion,correctionMail,INVITE_STATUS,inviteStatus,withEdits,sentQuestionText,editedQuestion} from './requests.js';
import {PART_STATUS,byId,disciplinesFor,groupByTeacher,itemCounters,nameOf,newId,nextColor,normalizeCatalog,partStatus,placeImported,planTotal,requestsFromPlan,suggestTeachers,sumCounters,usage} from './simulado.js';
import {safeImage} from './util.js';
import {checkDocument,findMatches,finder,replaceAll} from './check.js';
import {splitMath,typedMath,autoReplace,suggest,latexOf,insideMath} from './mathtext.js';
import {parse as mvParse,toLatex as mvLatex,toHtml as mvHtml,indexRows,slots as mvSlots,structure as mvStructure,firstEmpty,termBefore,clearPlaceholders,OPS as MV_OPS} from './mathvisual.js';
import {load as loadStored,save as saveStored} from './database.js';
import {seed} from './models.js';

const app=document.querySelector('#app');
const button=(action,symbol,text,attrs='')=>'<button type="button" data-action="'+action+'" '+attrs+'>'+icon(symbol)+'<span>'+text+'</span></button>';
app.innerHTML='<header class="app-bar"><div class="brand">'+icon('logo')+'<div>Prancheta<small>Editor de avaliações</small></div></div><div class="toolbar"><input id="import-file" type="file" accept="application/json,.json" hidden>'+button('undo','undo','', 'aria-label="Desfazer" title="Desfazer"')+button('redo','redo','', 'aria-label="Refazer" title="Refazer"')+'</div><div class="app-actions">'+(cloudConfig.url&&cloudConfig.key?button('account','cloud','Entrar','id="account-button" class="account-button" title="Conta e sincronização"'):'')+'<div class="score-summary" aria-label="Pontuação total"><small>Total</small><b id="total">0,00</b><span>pts</span></div></div></header><div class="ribbon" id="ribbon" role="toolbar" aria-label="Ferramentas de edição"></div><div class="workspace"><aside class="sidebar" id="nav"></aside><main class="main"><header class="document-bar" id="document-bar"></header><input id="question-image-files" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg" multiple hidden><div class="canvas" id="canvas"><div id="pages" class="pages"></div></div><footer id="status" class="status"></footer></main><aside class="inspector" id="inspector"></aside><div class="panel-resizer" data-side="left" role="separator" aria-orientation="vertical" aria-label="Ajustar largura do painel da esquerda" aria-valuemin="150" aria-valuemax="420" aria-valuenow="205" tabindex="0" title="Arraste para ajustar a largura. Duplo clique volta ao padrão."></div><div class="panel-resizer" data-side="right" role="separator" aria-orientation="vertical" aria-label="Ajustar largura do painel de propriedades" aria-valuemin="240" aria-valuemax="560" aria-valuenow="300" tabindex="0" title="Arraste para ajustar a largura. Duplo clique volta ao padrão."></div></div><dialog id="dialog"></dialog><div id="margin-menu" class="margin-menu" role="menu" aria-label="Margens" hidden></div>';
const get=s=>app.querySelector(s);
const dialog=get('#dialog');
// ---- Painéis laterais com largura ajustável ----
const panelLimits={left:{min:150,max:420,base:205,css:'--left-w'},right:{min:240,max:560,base:300,css:'--right-w'}};
const workspace=get('.workspace');
function readWidths(){try{return JSON.parse(localStorage.getItem('prancheta.panels')||'{}');}catch{return {};}}
function saveWidths(widths){try{localStorage.setItem('prancheta.panels',JSON.stringify(widths));}catch{}}
const panelWidths={...readWidths()};
function applyWidth(side,value,persist=false){
 const lim=panelLimits[side];
 const width=Math.round(Math.min(lim.max,Math.max(lim.min,value)));
 workspace.style.setProperty(lim.css,width+'px');
 const handle=get('.panel-resizer[data-side="'+side+'"]');
 handle?.setAttribute('aria-valuenow',width);
 panelWidths[side]=width;
 if(persist)saveWidths(panelWidths);
 return width;
}
for(const side of ['left','right'])if(panelWidths[side])applyWidth(side,panelWidths[side]);
function resetWidth(side){
 delete panelWidths[side];
 workspace.style.removeProperty(panelLimits[side].css);
 get('.panel-resizer[data-side="'+side+'"]')?.setAttribute('aria-valuenow',panelLimits[side].base);
 saveWidths(panelWidths);
}
const currentWidth=side=>(side==='left'?get('#nav'):get('#inspector')).getBoundingClientRect().width;
workspace.addEventListener('pointerdown',e=>{
 const handle=e.target.closest('.panel-resizer');
 if(!handle||e.button!==0)return;
 e.preventDefault();
 const side=handle.dataset.side,startX=e.clientX,startW=currentWidth(side);
 handle.setPointerCapture(e.pointerId);
 handle.classList.add('active');document.body.classList.add('resizing-panels');
 const onMove=ev=>applyWidth(side,startW+(side==='left'?ev.clientX-startX:startX-ev.clientX));
 const onUp=()=>{
  handle.classList.remove('active');document.body.classList.remove('resizing-panels');
  handle.removeEventListener('pointermove',onMove);
  saveWidths(panelWidths);
 };
 handle.addEventListener('pointermove',onMove);
 handle.addEventListener('pointerup',onUp,{once:true});
 handle.addEventListener('pointercancel',onUp,{once:true});
});
workspace.addEventListener('dblclick',e=>{
 const handle=e.target.closest('.panel-resizer');
 if(handle)resetWidth(handle.dataset.side);
});
workspace.addEventListener('keydown',e=>{
 const handle=e.target.closest('.panel-resizer');
 if(!handle)return;
 const side=handle.dataset.side,step=e.shiftKey?48:16;
 const grow=side==='left'?{ArrowRight:1,ArrowLeft:-1}:{ArrowLeft:1,ArrowRight:-1};
 if(e.key in grow){applyWidth(side,currentWidth(side)+grow[e.key]*step,true);e.preventDefault();}
 else if(e.key==='Home'){applyWidth(side,panelLimits[side].min,true);e.preventDefault();}
 else if(e.key==='End'){applyWidth(side,panelLimits[side].max,true);e.preventDefault();}
 else if(e.key==='Enter'){resetWidth(side);e.preventDefault();}
});

const pages=get('#pages');
let saveStatus='Carregando…', pageStatus='', pageCount=0, selected=null, preview=false;
let dirty=false,running=false,dragged=null,notice='',marginMenuOpen=false;
let inline=null,inlineTimer=null;// texto em edição direta na folha
// ---- Sincronização online (Supabase) ----
const client=cloudConfig.url&&cloudConfig.key?createClient(cloudConfig):null;
let cloudState=client?(client.user?'idle':'signed-out'):'off',cloudError='';
let sync=null;
const store=await openWorkspace(status=>{saveStatus=status;paintStatus();},()=>{snapshotLocal();if(client?.user&&!inline)sync?.schedule();}).catch(error=>{
 get('#status').textContent='Falha ao abrir o armazenamento local: '+error.message;
 throw error;
});
// Uma única vez: "manter a questão inteira" volta a ficar ligado em todas as questões (padrão ativado).
if(!store.data.settings.keepTogetherDefaultOn){
 for(const list of [...store.data.docs.map(d=>d.items),store.data.bank||[],(store.data.trash||[]).map(t=>t.item)])
  for(const q of list)if(q?.kind==='question'){q.layout??={};q.layout.keepTogether=true;}
 store.data.settings.keepTogetherDefaultOn=true;
 delete store.data.settings.keepTogetherDefaultOff;
 store.persist().catch(()=>{});
}
if(client)sync=createSync({
 client,
 getData:()=>store.data,
 adopt:edit=>{store.adopt(edit);afterRemote();},
 loadBase:()=>loadStored('cloud-base'),
 saveBase:list=>saveStored(list,'cloud-base'),
 seed:seed(),
 onStatus:(state,error)=>{cloudState=state;cloudError=error?.message||'';paintStatus();paintAccount();if(dialog.open&&dialog.dataset.view==='account'&&client.user)showAccount();},
 onAuthLost:()=>{cloudState='signed-out';paintAccount();paintGate();},
 onMeta:()=>paintStatus()
});
// Tela de entrada: com a conta online configurada, nada do editor aparece antes do login.
const gate=document.createElement('div');
gate.id='login-gate';gate.hidden=true;
gate.innerHTML='<form class="gate-card" id="gate-form"><div class="gate-brand">'+icon('logo')+'<div>Prancheta<small>Editor de avaliações</small></div></div>'+
 '<p class="hint">Entre com o seu e-mail e senha para abrir as avaliações.</p>'+
 '<label>E-mail<input name="email" type="email" autocomplete="username" required></label>'+
 '<label>Senha<input name="password" type="password" autocomplete="current-password" required></label>'+
 '<p class="warning" role="status"></p><button class="primary">Entrar</button></form>';
document.body.append(gate);
function paintGate(){
 const lock=!!client&&!client.user;
 gate.hidden=!lock;app.inert=lock;document.body.classList.toggle('locked',lock);
 if(lock){if(dialog.open)dialog.close();requestAnimationFrame(()=>gate.querySelector('input[name="email"]').focus());}
}
gate.addEventListener('submit',e=>{
 e.preventDefault();
 const form=e.target,data=new FormData(form),warn=form.querySelector('.warning'),submit=form.querySelector('button.primary');
 submit.disabled=true;warn.textContent='Entrando…';
 client.signIn(data.get('email'),data.get('password')).then(async()=>{
  form.reset();warn.textContent='';submit.disabled=false;
  await sync.reset();paintGate();paintAccount();
  await sync.run();
 },error=>{warn.textContent=error.message;submit.disabled=false;});
});
const doc=()=>store.data.docs.find(d=>d.id===store.data.active);
const item=()=>doc().items.find(q=>q.id===selected);
const mutate=edit=>{notice='';store.change(s=>edit(s.docs.find(d=>d.id===s.active),s));render();};
const baseTypes=['multiple_choice','multiple_response','true_false','essay','calculation'];
const objective=q=>['multiple_choice','multiple_response','true_false'].includes(q.type);

function exportStatus(){
 try{
  const d=doc();
  if(!d)return '';
  return store.data.settings.exports?.[d.id]===fingerprint(d)?'<span class="export-ok">Backup em arquivo atualizado</span>':'<span class="export-pending" title="Use Exportar para guardar uma cópia em arquivo">Alterações sem backup em arquivo</span>';
 }catch{return '';}
}
function cloudStatus(){
 if(!client)return '';
 const text={'signed-out':'Não conectado: as alterações ficam só neste navegador','idle':'Conectado','syncing':'Sincronizando…','synced':'Sincronizado online','error':'Sem sincronizar: '+cloudError}[cloudState]||'';
 let other='';
 let m=null;
 try{m=doc()&&sync?.meta.get('doc:'+doc().id);}catch{}
 if(m?.updated_by&&client.user&&m.updated_by.toLowerCase()!==client.user.toLowerCase()){
  const when=new Date(m.updated_at),recent=Date.now()-when<120000;
  other='<span class="cloud-other'+(recent?' recent':'')+'" title="'+esc(m.updated_by)+'">'+(recent?esc(m.updated_by.split('@')[0])+' está editando agora':'Última alteração: '+esc(m.updated_by.split('@')[0])+', '+when.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}))+'</span>';
 }
 return '<button type="button" class="cloud-status '+cloudState+'" data-action="account" title="Conta e sincronização">'+icon('cloud')+'<span>'+esc(text)+'</span></button>'+other;
}
function paintAccount(){
 const b=get('#account-button');
 if(!b||!client)return;
 b.querySelector('span').textContent=client.user?client.user.split('@')[0]:'Entrar';
 b.classList.toggle('signed-out',!client.user);
 b.classList.toggle('error',cloudState==='error');
}
function afterRemote(){
 if(selected&&!doc().items.some(i=>i.id===selected))selected=null;
 render();
}
function showAccount(){
 if(!client)return;
 const when=sync?.lastSync?sync.lastSync.toLocaleTimeString('pt-BR',{timeStyle:'short'}):'';
 const body=client.user
  ?'<div class="account-view"><p>Conectado como <b>'+esc(client.user)+'</b>.</p><p class="hint">As avaliações ficam guardadas online e neste navegador. Quem estiver na lista de editores vê e altera as mesmas avaliações.</p>'+
   (cloudState==='error'?'<p class="warning" role="status">'+esc(cloudError)+'</p>':'<p class="hint">'+(cloudState==='syncing'?'Sincronizando…':when?'Última sincronização às '+esc(when)+'.':'')+'</p>')+
   '<div class="account-actions">'+button('sync-now','cloud','Sincronizar agora','class="primary"')+button('sign-out','close','Sair')+'</div></div>'
  :'<form id="login-form" class="account-view"><p class="hint">Entre com o e-mail e a senha cadastrados no Supabase para ver e editar as avaliações compartilhadas.</p>'+
   '<label>E-mail<input name="email" type="email" autocomplete="username" required></label>'+
   '<label>Senha<input name="password" type="password" autocomplete="current-password" required></label>'+
   '<p class="warning" role="status"></p><div class="account-actions"><button class="primary">Entrar</button>'+button('close',null,'Agora não')+'</div></form>';
 show('Conta e sincronização',body);
 dialog.dataset.view='account';
 if(!client.user)requestAnimationFrame(()=>dialog.querySelector('input[name="email"]')?.focus());
}
function paintStatus(){
 get('#status').innerHTML='<span>'+esc(saveStatus)+'</span>'+cloudStatus()+exportStatus()+'<span role="status">'+esc([notice,pageStatus].filter(Boolean).join(' '))+'</span><span>A4 · '+(pageCount||'—')+' '+(pageCount===1?'página':'páginas')+'</span>';
}

// ---- Código de leitura do cartão-resposta (corretor no celular) ----
// Mede na folha a posição das bolinhas em relação às quatro marcas pretas e grava tudo, com o gabarito
// e os pontos, num código impresso no topo do cartão. O celular lê a foto sem precisar do computador.
function cardRows(d){
 const rows=[];let number=0;
 for(const q of d.items){
  if(q.kind!=='question')continue;
  number++;
  if(!q.options?.length||q.type==='matching')continue;
  const tf=q.type==='true_false';
  rows.push({number,type:tf?'tf':q.type==='multiple_response'?'mr':'mc',count:tf?2:q.options.length,
   answer:q.options.flatMap((o,i)=>q.answer?.correctOptionIds?.includes(o.id)?[i]:[]),points:score(q)/100});
 }
 return rows;
}
// Cartão-resposta: a borda arredondada desce até o fim da área útil da página (margem de baixo),
// quando ele é o último bloco da folha. Medido na folha já montada.
function stretchCards(){
 for(const card of pages.querySelectorAll('.answer-card')){
  card.style.minHeight='';
  const body=card.closest('.paper-body'),item=card.closest('.sheet-item');
  if(!body||!item)continue;
  const ib=item.getBoundingClientRect().bottom;
  if([...body.querySelectorAll('.sheet-item')].some(el=>el!==item&&el.getBoundingClientRect().bottom>ib+0.5))continue;
  const k=card.offsetHeight/(card.getBoundingClientRect().height||1);
  const gap=(body.getBoundingClientRect().bottom-card.getBoundingClientRect().bottom)*k-0.5;
  if(gap>0)card.style.minHeight=(card.offsetHeight+gap)+'px';
 }
}
function paintCardCodes(){
 const d=doc();
 for(const card of pages.querySelectorAll('.answer-card')){
  const box=card.querySelector('[data-card-code]');
  if(!box)continue;
  const mark=k=>{const r=card.querySelector('.ac-mark.'+k)?.getBoundingClientRect();return r&&{x:r.left+r.width/2,y:r.top+r.height/2};};
  const tl=mark('tl'),tr=mark('tr'),bl=mark('bl');
  if(!tl||!tr||!bl||tr.x-tl.x<1||bl.y-tl.y<1){box.innerHTML='';continue;}
  const U=x=>(x-tl.x)/(tr.x-tl.x),V=y=>(y-tl.y)/(bl.y-tl.y);
  const cols=[...card.querySelectorAll('.ac-col')].map(col=>[...col.querySelectorAll('.ac-row')]).filter(r=>r.length);
  if(!cols.length){box.innerHTML='';continue;}
  const slots=row=>[...row.querySelectorAll(':scope>i')].map(i=>i.getBoundingClientRect());
  const first=slots(cols[0][0]);
  const center=r=>({x:r.left+r.width/2,y:r.top+r.height/2});
  const c0=center(first[0]),c1=first[1]?center(first[1]):{x:c0.x+first[0].width*1.2,y:c0.y};
  const r1=cols[0][1]?center(slots(cols[0][1])[0]):{x:c0.x,y:c0.y+first[0].height*1.3};
  const layout={y0:V(c0.y),dy:V(r1.y)-V(c0.y),dx:U(c1.x)-U(c0.x),rx:(first[0].width/2)/(tr.x-tl.x),ry:(first[0].height/2)/(bl.y-tl.y),
   cols:cols.map(rows=>({x0:U(center(slots(rows[0])[0]).x),rows:rows.length}))};
  const grid=encodeCard({examId:hash16(d.id),title:d.title,total:total(d)/100,rows:cardRows(d),layout});
  const svg=grid?codeSvg(grid):'';
  if(box.dataset.svg!==svg){box.innerHTML=svg;box.dataset.svg=svg;}
  box.title=grid?'Código de leitura do corretor no celular':'Prova grande demais para o código de leitura';
 }
}
// ---- Painel da estrutura: avisos, páginas, questão visível e busca ----
let navPages=new Map(),navInView=null,navFilter='';
const navFilterText=()=>navFilter.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const plainOf=html=>String(html||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ');
function searchText(q){
 const blocks=[...(q.statement||[]),...(q.options||[]).flatMap(o=>o.content||[])];
 return [q.content,q.title,...blocks.map(b=>b.content),...(q.subitems||[]).map(s=>s.content)].map(plainOf).join(' ');
}
const navMatches=(q,name,filter)=>(name+' '+searchText(q)).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(filter);
function navIssues(){
 const map=new Map();
 for(const i of checkDocument(doc(),{assets:store.data.assets})){
  if(!i.itemId||i.level==='info')continue;
  const cur=map.get(i.itemId)||{level:'warn',texts:[]};
  if(i.level==='error')cur.level='error';
  cur.texts.push(i.text);
  map.set(i.itemId,cur);
 }
 return map;
}
const navSearchBox=()=>'<div class="nav-search">'+icon('search')+'<input id="nav-search" type="search" placeholder="Buscar nas questões" aria-label="Buscar nas questões" value="'+esc(navFilter)+'"></div>'+
 '<div class="nav-group" role="radiogroup" aria-label="Agrupar a lista"><span>Agrupar:</span><button type="button" data-nav-group="page" class="'+(navGroup!=='category'?'on':'')+'" aria-pressed="'+(navGroup!=='category')+'">Página</button><button type="button" data-nav-group="category" class="'+(navGroup==='category'?'on':'')+'" aria-pressed="'+(navGroup==='category')+'">Categoria</button></div>';
let navGroup=(()=>{try{return localStorage.getItem('prancheta.navGroup')||'page';}catch{return 'page';}})();
get('#nav').addEventListener('click',e=>{
 const b=e.target.closest('[data-nav-group]');
 if(!b)return;
 navGroup=b.dataset.navGroup;
 try{localStorage.setItem('prancheta.navGroup',navGroup);}catch{}
 navigator();
});
// Página onde cada item começa (o mesmo número do rodapé da folha).
function updateNavPages(){
 const next=new Map();
 [...pages.querySelectorAll('.sheet-wrap')].forEach((wrap,i)=>{
  const label=(wrap.querySelector('.page-number')?.textContent.trim()||'Folha '+(i+1)).replace(/\s+de\s+\d+$/,'');
  for(const el of wrap.querySelectorAll('[data-item]'))if(!next.has(el.dataset.item))next.set(el.dataset.item,label);
 });
 const same=next.size===navPages.size&&[...next].every(([k,v])=>navPages.get(k)===v);
 navPages=next;
 if(!same)navigator();
}
// Destaca no painel a questão que está à vista na folha.
let spyFrame=0;
function spyInView(){
 spyFrame=0;
 if(preview)return;
 const canvas=get('#canvas'),top=canvas.getBoundingClientRect().top+canvas.clientHeight*.25;
 let best=null;
 for(const el of pages.querySelectorAll('.sheet-item[data-item]')){
  const r=el.getBoundingClientRect();
  if(r.bottom<top)continue;
  best=el.dataset.item;break;
 }
 if(best===navInView)return;
 navInView=best;
 for(const row of get('#nav').querySelectorAll('.outline-row'))row.classList.toggle('in-view',row.dataset.row===best);
 const row=best&&get('#nav').querySelector('.outline-row[data-row="'+CSS.escape(best)+'"]');
 if(row){
  const nav=get('#nav'),r=row.getBoundingClientRect(),n=nav.getBoundingClientRect();
  if(r.top<n.top+40||r.bottom>n.bottom-20)nav.scrollTop+=r.top-n.top-n.height/3;
 }
}
get('#canvas').addEventListener('scroll',()=>{if(!spyFrame)spyFrame=requestAnimationFrame(spyInView);},{passive:true});
function applyNavFilter(){
 const filter=navFilterText(),items=doc().items;
 let any=false;
 for(const row of get('#nav').querySelectorAll('.outline-row')){
  const q=items.find(x=>x.id===row.dataset.row);
  const ok=!filter||(q&&navMatches(q,itemLabel(q.id),filter));
  row.classList.toggle('filtered-out',!ok);any||=ok;
 }
 // Esconde o título da página quando nenhuma questão dela aparece.
 for(const head of get('#nav').querySelectorAll('.outline-page')){
  let el=head.nextElementSibling,show=false;
  while(el&&!el.classList.contains('outline-page')){if(el.classList.contains('outline-row')&&!el.classList.contains('filtered-out'))show=true;el=el.nextElementSibling;}
  head.hidden=!show;
 }
 let empty=get('#nav .outline-empty');
 if(filter&&!empty){get('#nav .outline-items')?.insertAdjacentHTML('beforeend','<p class="outline-empty">Nada encontrado.</p>');empty=get('#nav .outline-empty');}
 if(empty)empty.hidden=!filter||any;
}
get('#nav').addEventListener('input',e=>{if(e.target.id==='nav-search'){navFilter=e.target.value;applyNavFilter();}});
get('#nav').addEventListener('keydown',e=>{
 if(e.target.id!=='nav-search')return;
 if(e.key==='Escape'&&navFilter){e.preventDefault();e.stopPropagation();e.target.value='';navFilter='';applyNavFilter();}
 // Enter vai para a primeira questão encontrada.
 if(e.key==='Enter'){
  e.preventDefault();
  const row=get('#nav .outline-row:not(.filtered-out)');
  if(row){selectItem(row.dataset.row);pages.querySelector('[data-item="'+CSS.escape(row.dataset.row)+'"]')?.scrollIntoView({block:'start',behavior:'smooth'});}
 }
});
function navigator(){
 const search=document.activeElement?.id==='nav-search'?[document.activeElement.selectionStart,document.activeElement.selectionEnd]:null;
 const navScroll=get('#nav').scrollTop;
 paintNav();
 get('#nav').scrollTop=navScroll;
 applyNavFilter();
 if(search){const i=get('#nav-search');i?.focus();i?.setSelectionRange(...search);}
}
function paintNav(){
 get('#nav').innerHTML='<div class="nav-heading">ESPAÇO DE TRABALHO</div>'+button('open','files','Avaliações','class="nav-current"')+button('trash','trash','Lixeira'+((store.data.trash||[]).length?'<em class="badge">'+store.data.trash.length+'</em>':''),'class="nav-trash"')+button('bank','files','Banco de questões'+((store.data.bank||[]).length?'<em class="badge">'+store.data.bank.length+'</em>':''),'class="nav-trash nav-bank"')+'<div class="nav-heading with-action">DOCUMENTO '+button('add','plus','','aria-label="Adicionar bloco" title="Adicionar bloco"')+'</div>'+button('document','file','Dados da avaliação','class="outline '+(!selected?'active':'')+'"')+(doc().items.length?navSearchBox()+'<div class="outline-items">'+(()=>{
  const issues=navIssues(),filter=navFilterText();
  let lastPage=null,html='';
  // Agrupamento: pela página onde cada item começa, ou pela categoria da questão.
  const byCat=navGroup==='category';
  const cats=categoriesOf(doc());
  // Por categoria: o cartão-resposta fica no topo; os outros blocos (texto, quebra…) entram na categoria
  // da questão que vem logo depois deles na prova (ou da anterior, se forem os últimos).
  const all=doc().items,qCat=q=>categoryById(doc(),q.categoryId)?.name||'Sem categoria';
  const groupOf=q=>{
   if(q.kind==='question')return qCat(q);
   if(q.type==='answer-card')return 'Cartão-resposta';
   const i=all.indexOf(q);
   const next=all.slice(i+1).find(x=>x.kind==='question')||all.slice(0,i).reverse().find(x=>x.kind==='question');
   return next?qCat(next):'Sem categoria';
  };
  // Grupos na ordem em que aparecem na prova (o cartão-resposta primeiro); dentro deles, a ordem da prova.
  const order=byCat?[...new Set(['Cartão-resposta',...all.map(groupOf)])]:[];
  const items=byCat?[...doc().items].sort((a,b)=>order.indexOf(groupOf(a))-order.indexOf(groupOf(b))):doc().items;
  for(const q of items){
   const name=itemLabel(q.id),page=byCat?groupOf(q):navPages.get(q.id);
   if(page&&page!==lastPage){
    const cat=byCat&&cats.find(c=>c.name===page);
    html+='<div class="outline-page'+(byCat?' by-cat':'')+'" data-page-label="'+esc(page)+'">'+(cat?categoryDot(cat):'')+esc(page)+'</div>';lastPage=page;
   }
   const hidden=filter&&!navMatches(q,name,filter);
   const issue=issues.get(q.id);
   html+='<div class="outline-row'+(q.id===selected?' active':'')+(q.id===navInView?' in-view':'')+(hidden?' filtered-out':'')+'" data-row="'+esc(q.id)+'"><button class="outline '+(q.id===selected?'active':'')+'" draggable="true" data-select="'+esc(q.id)+'">'+icon('grip')+(q.kind==='question'?categoryDot(categoryById(doc(),q.categoryId)):'')+'<span>'+esc(name)+'</span>'+navBadges(q)+(issue?'<em class="nav-issue '+issue.level+'" title="'+esc(issue.texts.join('\n'))+'" aria-label="'+esc(issue.texts.join('. '))+'">!</em>':'')+'</button>'+button('delete-item','close','','class="outline-delete" data-id="'+esc(q.id)+'" aria-label="Excluir '+esc(name)+'" title="Excluir '+esc(name)+'"')+'</div>';
  }
  return html+(filter?'<p class="outline-empty"'+(doc().items.some(q=>navMatches(q,itemLabel(q.id),filter))?' hidden':'')+'>Nada encontrado.</p>':'');
 })()+'</div>':'')+button('add','plus','Adicionar bloco','class="add-outline"');
}

// ---- Campos com formatação visível (negrito aparece em negrito) ----
const richField=(name,value,{single=false,label:aria='',placeholder=''}={})=>'<div class="rich-field'+(single?' single':'')+'" contenteditable="true" role="textbox" aria-multiline="'+(!single)+'" aria-label="'+esc(aria)+'" data-name="'+esc(name)+'" data-placeholder="'+esc(placeholder)+'" spellcheck="true">'+toEditor(value)+'</div>';
const isRich=el=>el?.classList?.contains('rich-field')||el?.classList?.contains('inline-field')||el?.classList?.contains('inline-cell');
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
  if(looksLikeQuestions(plainText)&&confirm('O texto colado parece ter questões com alternativas.\n\nSeparar automaticamente em questões, alternativas e gabarito?')){
   e.preventDefault();
   finishInline({silent:true});
   showPaste(plainText);
   return;
  }
 }
 document.execCommand('insertHTML',false,cleanPaste(data.getData('text/html'),data.getData('text/plain'),field.classList.contains('single')));
});
// Estado dos botões B, I, U, x₂ e x² conforme o texto selecionado.
const commandOf={b:'bold',i:'italic',u:'underline',sub:'subscript',sup:'superscript'};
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

// ---- Categorias (disciplinas) da avaliação ----
const categoryPalette=['#1c7ed6','#f08c00','#2f9e44','#e03131','#7048e8','#0c8599','#d6336c','#8d5a2b','#5c940d','#495057'];
const categoriesOf=d=>d.categories||[];
const categoryById=(d,categoryId)=>categoriesOf(d).find(c=>c.id===categoryId);
let categoryAssign=null;
function categoryRow(c,count){
 return '<div class="cat-row" data-id="'+esc(c.id)+'"><input type="color" class="cat-color" value="'+esc(categoryColor(c.color))+'" aria-label="Cor da categoria" title="Escolher cor">'+
  '<input type="text" class="cat-name" value="'+esc(c.name)+'" placeholder="Nome da disciplina" aria-label="Nome da categoria" maxlength="60">'+
  '<span class="cat-count">'+(count?count+' '+(count===1?'questão':'questões'):'')+'</span>'+
  button('cat-del','close','','class="cat-del" aria-label="Excluir categoria" title="Excluir categoria"')+'</div>';
}
function nextCategoryColor(used){return categoryPalette.find(c=>!used.includes(c))||categoryPalette[used.length%categoryPalette.length];}
function categoriesForm({addNew=false}={}){
 const d=doc(),cats=categoriesOf(d);
 const counts=id=>d.items.filter(i=>i.kind==='question'&&i.categoryId===id).length;
 const rows=cats.map(c=>categoryRow(c,counts(c.id)));
 if(addNew||!cats.length)rows.push(categoryRow({id:'new-'+id(),name:'',color:nextCategoryColor(cats.map(c=>c.color))},0));
 return '<form id="categories-form"><p class="hint">Para provas com mais de uma disciplina. Cada questão pode ter uma categoria, que aparece como uma bolinha colorida ao lado do texto. Organizar para economizar espaço e as versões A/B não misturam questões de categorias diferentes.</p>'+
  '<div class="cat-list">'+rows.join('')+'</div>'+button('cat-add','plus','Adicionar categoria','class="cat-add"')+
  '<label class="check-field"><input type="checkbox" name="legend" '+(d.categoryLegend===false?'':'checked')+'><span>Mostrar a legenda das cores no início da prova</span></label>'+
  '<p class="warning" role="status"></p><button class="primary">Salvar categorias</button></form>';
}
function openCategories({assignTo=null,addNew=false}={}){
 categoryAssign=assignTo;
 show('Categorias da avaliação',categoriesForm({addNew}));
 requestAnimationFrame(()=>{const names=[...dialog.querySelectorAll('.cat-name')];(names.find(n=>!n.value)||names[0])?.focus();});
}
function saveCategories(form){
 const status=form.querySelector('[role="status"]');
 const rows=[...form.querySelectorAll('.cat-row')].map(row=>({id:row.dataset.id,name:row.querySelector('.cat-name').value.trim(),color:row.querySelector('.cat-color').value}));
 const filled=rows.filter(r=>r.name);
 const names=filled.map(r=>r.name.toLocaleLowerCase('pt-BR'));
 if(new Set(names).size!==names.length){status.textContent='Há duas categorias com o mesmo nome.';return;}
 const before=new Set(categoriesOf(doc()).map(c=>c.id));
 const cats=filled.map(r=>({...r,id:r.id.startsWith('new-')?id():r.id}));
 const created=cats.find((c,i)=>filled[i].id.startsWith('new-'));
 const keep=new Set(cats.map(c=>c.id));
 const assign=categoryAssign;categoryAssign=null;
 mutate(d=>{
  d.categories=cats;
  d.categoryLegend=form.elements.legend.checked;
  for(const q of d.items)if(q.categoryId&&!keep.has(q.categoryId))delete q.categoryId;
  if(assign&&created){const q=d.items.find(i=>i.id===assign);if(q)q.categoryId=created.id;}
 });
 dialog.close();
 notice=cats.length?cats.length+' '+(cats.length===1?'categoria salva':'categorias salvas')+'.':'Categorias removidas.';paintStatus();
 void before;
}

// Alinhamento e hifenização dos blocos de texto.
const alignIcons={
 left:'<path d="M3 6h18M3 10h12M3 14h18M3 18h12"/>',
 center:'<path d="M3 6h18M6 10h12M3 14h18M6 18h12"/>',
 right:'<path d="M3 6h18M9 10h12M3 14h18M9 18h12"/>',
 justify:'<path d="M3 6h18M3 10h18M3 14h18M3 18h18"/>'
};
function paragraphFields(q,fallback='left'){
 const current=q.textAlign||fallback;
 const names={left:'Alinhar à esquerda',center:'Centralizar',right:'Alinhar à direita',justify:'Justificar'};
 return '<fieldset class="paragraph-fields"><legend>Parágrafo</legend><div class="align-group" role="radiogroup" aria-label="Alinhamento do texto">'+
  Object.keys(alignIcons).map(a=>'<label class="align-chip" title="'+names[a]+'"><input type="radio" name="textAlign" value="'+a+'" '+(current===a?'checked':'')+' aria-label="'+names[a]+'"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">'+alignIcons[a]+'</svg></span></label>').join('')+
  '</div><label class="check-field" title="Separa as palavras em sílabas no fim da linha, segundo as regras do português. Combina com o texto justificado."><input type="checkbox" name="hyphenate" '+(q.hyphenate!==false?'checked':'')+'><span>Hifenização automática</span></label></fieldset>';
}
const spanSelect=q=>select('blockSpan',[['auto','Automática'],['column','Uma coluna'],['full','Largura inteira']],q.layout?.span==null?'auto':q.layout.span?'full':'column');
const columnsSelect=q=>select('optionColumns',[['1','Uma coluna'],['2','2 colunas'],['4','4 colunas'],['auto','Automática']],q.layout?.columns==null?'1':String(q.layout.columns));
// Grupos de propriedades que abrem e fecham (o estado fica guardado neste navegador).
const closedGroups=(()=>{try{return new Set(JSON.parse(localStorage.getItem('prancheta.closedGroups')||'[]'));}catch{return new Set();}})();
const toolGroup=(name,html)=>'<details class="prop-group tool-group" data-group="'+esc('tools:'+name)+'"'+(closedGroups.has('tools:'+name)?'':' open')+'><summary>'+esc(name)+'</summary><div class="tool-group-body">'+html+'</div></details>';
const propGroup=(name,html)=>html?'<details class="prop-group" data-group="'+esc(name)+'"'+(closedGroups.has(name)?'':' open')+'><summary>'+esc(name)+'</summary><div class="prop-group-body">'+html+'</div></details>':'';
document.addEventListener('toggle',e=>{
 const g=e.target.closest?.('.prop-group');
 if(!g)return;
 if(g.open)closedGroups.delete(g.dataset.group);else closedGroups.add(g.dataset.group);
 try{localStorage.setItem('prancheta.closedGroups',JSON.stringify([...closedGroups]));}catch{}
},true);
// Campo longo: nome em cima e valor na largura toda (não fica cortado).
const wideLabel=(name,control)=>'<label class="field field-wide"><span>'+esc(name)+'</span>'+control+'</label>';
const propRow=(name,control,title='')=>'<label class="prop-row"'+(title?' title="'+esc(title)+'"':'')+'><span class="prop-name">'+esc(name)+'</span><span class="prop-value">'+control+'</span></label>';
const propCheck=(name,field,on,title)=>propRow(name,'<input type="checkbox" name="'+field+'" '+(on?'checked':'')+'><span class="prop-check-text">'+(on?'Sim':'Não')+'</span>',title);
function pointRows(q){
 const rows=[];
 rows.push(q.subitems.length
  ?propRow('Pontuação',input('pointsTotal',format(score(q),2),'text','disabled title="Soma dos subitens"'))
  :propRow('Pontuação',input('points',q.points,'number','min="0" step="0.01" required')));
 if(!q.subitems.length)rows.push(propRow('Fixar pontuação',select('pointsLocked',[['0','Desativado'],['1','Ativado']],q.pointsLocked?'1':'0'),'Usado pela ferramenta Distribuir pontos (em Ferramentas): esta questão mantém o valor atual e o restante da nota é repartido entre as outras questões.'));
 return rows.join('');
}
function layoutRows(q){
 const rows=[propRow('Largura',spanSelect(q))];
 if(objective(q)&&q.type!=='true_false'){
  rows.push(propRow('Alternativas',columnsSelect(q)));
  if(q.layout?.columns&&q.layout.columns!==1)rows.push(propRow('Ordem das alternativas',select('optionOrder',[['column','De cima para baixo (A, B, C na 1ª coluna)'],['row','Da esquerda para a direita (A, B na 1ª linha)']],q.layout?.order==='row'?'row':'column')));
 }
 if(!objective(q)&&!q.subitems.length)rows.push(propRow('Linhas de resposta',input('responseLines',q.responseLines??3,'number','min="0" max="35" required')));
 rows.push(propRow('Inteira na mesma página',select('keepTogether',[['0','Desativado'],['1','Ativado']],q.layout?.keepTogether?'1':'0'),'Se marcado, a questão nunca é dividida entre duas páginas: se não couber, passa inteira para a página seguinte.'));
 return rows.join('');
}
function summaryForm(q,d){
 const cats=categoriesOf(d),cat=categoryById(d,q.categoryId);
 const category=propRow('Categoria','<span class="category-select">'+(cat?categoryDot(cat):'<span class="cat-dot cat-none"></span>')+select('categoryId',[['','Sem categoria'],...cats.map(c=>[c.id,c.name]),['__new','+ Nova categoria…']],q.categoryId||'')+'</span>');
 let key;
 if(objective(q)){
  const type=q.type==='multiple_response'?'checkbox':'radio';
  key='<fieldset class="q-key"><legend>Gabarito</legend>'+(['multiple_choice','multiple_response'].includes(q.type)?'<div class="prop-table key-count">'+propRow('Nº de alternativas',select('optionCount',[2,3,4,5,6,7,8].map(n=>[String(n),String(n)]),String(q.options.length)),'Quantidade fixa de alternativas desta questão')+'</div>':'')+'<p class="hint">'+(type==='checkbox'?'Marque todas as corretas.':'Clique na letra correta.')+'</p><div class="key-letters">'+
   q.options.map((o,i)=>{
    const on=q.answer.correctOptionIds.includes(o.id),text=plain(o.content.map(b=>b.content).join(' '));
    return '<label class="key-chip'+(on?' on':'')+'" title="'+esc(text||'(em branco)')+'"><input type="'+type+'" name="correct" value="'+esc(o.id)+'" '+(on?'checked':'')+' aria-label="Alternativa '+letters(i)+'"><span>'+letters(i)+'</span></label>';
   }).join('')+'</div>'+(q.type==='true_false'?'':'<div class="key-actions">'+button('shuffle-options','shuffle','Embaralhar alternativas','class="shuffle-options"')+'</div>')+'</fieldset>'+
   label('Resolução do professor',richField('explanation',q.answer.explanation,{label:'Resolução do professor',placeholder:'Comentário ou cálculo (sai só no gabarito comentado)'}));
 }else{
  key='<fieldset class="q-key"><legend>Gabarito</legend><p class="hint">Resposta esperada (sai só no gabarito).</p>'+richField('explanation',q.answer.explanation,{label:'Resposta esperada',placeholder:'Escreva a resposta esperada'})+'</fieldset>';
 }
  return '<form id="properties" class="q-summary-form">'+
   propGroup('Questão','<div class="prop-table">'+propRow('Tipo',select('type',Object.entries(types).filter(([v])=>baseTypes.includes(v)||v===q.type),q.type),'Tipo da questão')+category+pointRows(q)+'</div>')+
   propGroup('Diagramação','<div class="prop-table">'+layoutRows(q)+'</div>')+key+'<span class="danger" role="status" hidden></span></form>'+commentsSection(q);
}
function questionSummary(q,d){
 const number=d.items.slice(0,d.items.indexOf(q)+1).filter(i=>i.kind==='question').length;
 const text=plain(q.statement.filter(b=>b.type==='text').map(b=>b.content).join(' '));
 const extras=q.statement.filter(b=>b.type!=='text').map(b=>statementTypes[b.type]||blockTypes[b.type]||b.type);
 const checks=[];
 if(objective(q))checks.push(q.answer.correctOptionIds.length?['ok','Resposta correta marcada ('+esc(correct(q))+')']:['warn','Nenhuma resposta correta marcada']);
 if(objective(q)&&q.options.some(o=>!plain(o.content.map(b=>b.content).join(''))))checks.push(['warn','Há alternativas em branco']);
 if(!text||text==='Digite o enunciado aqui.')checks.push(['warn','Enunciado ainda não preenchido']);
 return '<div class="q-summary"><div class="q-summary-head"><b>Questão '+questionNumber(number,questionCount(d.items))+'</b></div>'+
  (q.author?.name?'<p class="q-author">Autoria: <b>'+esc(q.author.name)+'</b>'+(q.author.email?' <small>'+esc(q.author.email)+'</small>':'')+(q.author.at?' <small>· enviada em '+esc(new Date(q.author.at).toLocaleDateString('pt-BR'))+'</small>':'')+'</p>':'')+
  (extras.length?'<p class="q-summary-extra">Também tem: '+esc(extras.join(', '))+'</p>':'')+
  summaryForm(q,d)+
  (checks.length?'<ul class="q-summary-checks">'+checks.map(([kind,msg])=>'<li class="'+kind+'">'+msg+'</li>').join('')+'</ul>':'')+
  '</div>';
}

// Tipo de documento: o escolhido, ou deduzido das opções (documentos antigos são "Prova").
function docTypeOf(d){
 if(d.docType&&documentTypes.some(t=>t[0]===d.docType))return d.docType;
 if(d.showScore===false)return 'lista';
 if(d.showDiscipline===false&&d.showTeacher===false)return 'simulado';
 return 'prova';
}
function inspector(){
 const d=doc(),q=item();
 const body=q?(q.kind==='question'?'':q.type==='break'?'<p>O bloco seguinte começa em uma nova folha.</p>':q.type==='answer-card'?cardFields(q):(['text','callout','title','subtitle'].includes(q.type)?formatBar()+label(blockTypes[q.type],richField('content',q.content,{single:['title','subtitle'].includes(q.type),label:blockTypes[q.type],placeholder:q.type==='callout'?'Texto de apoio da questão seguinte':'Digite o texto'}))+(['text','callout'].includes(q.type)?paragraphFields(q):''):label(q.type==='draft'?'Título do rascunho':blockTypes[q.type],area('content',q.content,q.type==='draft'?'rows="1" placeholder="Rascunho"':'rows="7"')))+(q.type==='draft'?'<p class="hint">Em <b>Largura do bloco</b>, escolha <b>Uma coluna</b> para o rascunho ocupar só o resto da coluna (em folhas com 2 ou 3 colunas, definidas em Dados da avaliação). Nas demais opções, ele ocupa a largura toda até o fim da página.'+((d.columns??templateOf(d).columns??1)<2?' Esta avaliação está com uma coluna só.':'')+'</p>':'')):
 [
 '<details class="prop-group" data-group="Cabeçalho"'+(closedGroups.has('Cabeçalho')?'':' open')+'><summary>Cabeçalho</summary><div class="prop-group-body">',
 label('Tipo de documento',select('docType',documentTypes.map(([v,n])=>[v,n]),docTypeOf(d))),
 '<p class="hint">Ajusta disciplina, professor, campo Valor e pontos das questões. Depois dá para mudar cada um abaixo.</p>',
 wideLabel('Título',input('title',d.title,'text','required')),
 wideLabel('Subtítulo',input('subtitle',d.subtitle)),
 wideLabel('Instituição',input('institution',d.institution)),
 label('Largura da imagem do cabeçalho (mm)',input('headerImageWidthMm',d.headerImageWidthMm??19,'number','min="5" max="32" step="1" required')),
 label('Disciplina',input('discipline',d.discipline,'text',d.showDiscipline===false?'disabled':'')),
 label('Mostrar disciplina (cabeçalho e rodapé)',select('showDiscipline',[['1','Ativado'],['0','Desativado']],d.showDiscipline!==false?'1':'0')),
 label('Professor(a)',input('teacher',d.teacher,'text',d.showTeacher===false?'disabled':'')),
 label('Mostrar professor(a) no cabeçalho',select('showTeacher',[['1','Ativado'],['0','Desativado']],d.showTeacher!==false?'1':'0')),
 (()=>{const cat=catalog();return label('Curso',select('courseId',[['','—'],...cat.courses.map(c=>[c.id,c.name])],d.courseId||''))+label('Ano',select('yearId',[['','—'],...cat.years.map(y=>[y.id,y.name])],d.yearId||''))+
  label('Turma',input('className',d.className,'text','list="class-list"'))+'<datalist id="class-list">'+cat.classes.filter(c=>(!d.courseId||!c.courseId||c.courseId===d.courseId)&&(!d.yearId||!c.yearId||c.yearId===d.yearId)).map(c=>'<option value="'+esc(c.name)+'">').join('')+'</datalist>';})(),
 label('Data',input('date',d.date,'date')),
 label('Campo Valor (pts) no cabeçalho',select('showScore',[['1','Ativado'],['0','Desativado']],d.showScore!==false?'1':'0')),
 label('Rótulo "Nota:" (o espaço continua)',select('showGradeLabel',[['1','Ativado'],['0','Desativado']],d.showGradeLabel!==false?'1':'0')),
 label('Pontos ao lado das questões',select('showQuestionPoints',[['1','Ativado'],['0','Desativado']],d.showQuestionPoints!==false?'1':'0')),
 '</div></details><details class="prop-group" data-group="Avaliação"'+(closedGroups.has('Avaliação')?'':' open')+'><summary>Avaliação</summary><div class="prop-group-body">',
 label('Valor da avaliação (pts)',input('target',d.target,'number','min="0" step="0.01" aria-describedby="value-hint"'))+
 '<p class="hint" id="value-hint">Atualiza o cabeçalho automaticamente. O Total soma os pontos das questões.</p>',
 '<div class="doc-categories">'+button('categories','tags','Categorias da prova'+(categoriesOf(d).length?' ('+categoriesOf(d).length+')':''),'class="cat-manage-doc"')+'<p class="hint">Para provas multidisciplinares: cada disciplina ganha uma cor.</p></div>',
 '</div></details><details class="prop-group" data-group="Folha"'+(closedGroups.has('Folha')?'':' open')+'><summary>Folha</summary><div class="prop-group-body">',
 label('Colunas da folha',select('columns',[[1,'Uma coluna'],[2,'Duas colunas'],[3,'Três colunas']],d.columns??(store.data.templates.find(t=>t.id===d.templateId)||store.data.templates[0]).columns)),
 label('Orientação',select('orientation',[['portrait','Retrato'],['landscape','Paisagem']],d.orientation)),
 '</div></details>'
 ].join('');
 const layoutField=q&&q.type!=='break'
  ?(q.kind==='question'?'':label('Largura do bloco',spanSelect(q)))
  :'';
 const index=q?d.items.indexOf(q):-1;
 if(q?.kind==='question'){
  get('#inspector').innerHTML='<div class="inspector-title">'+icon('panel')+'<h2>Propriedades</h2></div><div class="inspector-body">'+questionSummary(q,d)+
   '<div class="item-actions">'+button('up',null,'Subir',index===0?'disabled':'')+button('down',null,'Descer',index===d.items.length-1?'disabled':'')+button('remove','trash','Lixeira','class="danger" title="Mover para a lixeira"')+'</div></div>';
  return;
 }
 get('#inspector').innerHTML='<div class="inspector-title">'+icon('panel')+'<h2>Propriedades</h2></div><div class="inspector-body"><h3>'+esc(q?q.kind==='question'?'Questão':blockTypes[q.type]:'Avaliação')+'</h3><form id="properties">'+layoutField+body+'<span class="danger" role="status" hidden></span></form>'+(q?'<div class="item-actions">'+button('up',null,'Subir',index===0?'disabled':'')+button('down',null,'Descer',index===d.items.length-1?'disabled':'')+button('remove','trash','Lixeira','class="danger" title="Mover para a lixeira"')+'</div>':'')+'</div>';
}

function changeQuestionType(q,type){
 if(type===q.type)return;
 const choice=t=>t==='multiple_choice'||t==='multiple_response';
 const original=q.type;
 // Ao sair de múltipla escolha, as alternativas ficam guardadas para o caso de voltar.
 if(choice(original)&&!choice(type))q.savedOptions={options:q.options,correct:q.answer.correctOptionIds};
 q.type=type;
 if(choice(type)&&!choice(original)){
  if(q.savedOptions?.options?.length){q.options=q.savedOptions.options;q.answer.correctOptionIds=q.savedOptions.correct||[];}
  else{q.options=Array.from({length:4},()=>option(''));q.answer.correctOptionIds=[];}
  delete q.savedOptions;
 }else if(type==='true_false'){
  q.options=question('true_false').options;q.answer.correctOptionIds=[];
 }else if(!objective(q)){
  q.options=[];q.answer.correctOptionIds=[];
 }
 if(type==='multiple_choice')q.answer.correctOptionIds=q.answer.correctOptionIds.slice(0,1);
}

function render({preserveInspector=false}={}){
 if(inline){commitInline();if(inline.focus===undefined&&!inline.fresh)inline.focus=currentFocus();}
 const d=doc(),points=total(d);
 app.classList.toggle('preview',preview);
 get('#total').textContent=format(points);
 get('[data-action="undo"]').disabled=!store.canUndo;
 get('[data-action="redo"]').disabled=!store.canRedo;
 const mismatch=d.target!=null&&d.showScore!==false&&points!==Math.round(d.target*100);
 if(preview)get('#document-bar').innerHTML=previewBar(d);
 else get('#document-bar').innerHTML='<div><div class="crumb">Avaliações / Documento</div><h1>'+esc(d.title)+'</h1>'+(mismatch?'<span class="score-alert">Meta de '+format(Math.round(d.target*100))+' pts</span>':'')+'<span id="received-slot">'+receivedPill()+'</span></div><div class="document-tools">'+button('margin-menu','layout','Margens','id="margin-button" aria-haspopup="menu" aria-expanded="'+marginMenuOpen+'"')+'<div class="zoom zoom-center">'+button('smaller','minus','','aria-label="Diminuir zoom"')+'<output>'+store.data.settings.zoom+'%</output>'+button('larger','plus','','aria-label="Aumentar zoom"')+'</div>'+(!preview?button('add','plus','Adicionar','class="primary"'):'')+'</div>';
 navigator();
 if(!preserveInspector)inspector();
 paintRibbon();
 paintStatus();queuePages();
}

// Pré-visualizar com transição suave: painéis deslizam para fora e a folha se ajusta.
function togglePreview(){
 if(inline)finishInline({silent:true});
 closeContextMenu();
 // A mesma folha continua na tela ao entrar/sair da pré-visualização (o zoom muda).
 const sheet=currentSheet();
 preview=!preview;
 render();
 waitPages().then(()=>{scrollToSheet(sheet);paintPreviewPage();});
}
// ---- Pré-visualização: fundo escuro, folha ajustada à tela, contador de folhas e atalhos ----
const PAGE_PX={w:210*96/25.4,h:297*96/25.4};
// Rola a área da folha para que a folha i fique no topo (com uma folga).
function scrollToSheet(i,smooth=false){
 const canvas=get('#canvas'),w=pages.querySelectorAll('.sheet-wrap')[i];if(!w)return;
 const top=canvas.scrollTop+w.getBoundingClientRect().top-canvas.getBoundingClientRect().top-(preview?16:28);
 canvas.scrollTo({top,behavior:smooth?'smooth':'auto'});
}
function previewZoom(){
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
function paintPreviewPage(){
 const out=get('#pv-page');if(!out)return;
 const n=pages.querySelectorAll('.sheet-wrap').length;
 out.textContent='Folha '+(n?currentSheet()+1:0)+' de '+n;
}
function goSheet(delta){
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
function setPreviewFit(fit){
 const sheet=currentSheet();
 store.data.settings.previewFit=fit;store.persist?.().catch?.(()=>{});
 pages.style.setProperty('--zoom',previewZoom());
 get('#document-bar').innerHTML=previewBar(doc());
 scrollToSheet(sheet);
 paintPreviewPage();
}
get('#canvas').addEventListener('scroll',()=>{if(preview)paintPreviewPage();},{passive:true});
addEventListener('resize',()=>{if(preview&&typeof (store.data.settings.previewFit??'page')==='string')setPreviewFit(store.data.settings.previewFit??'page');});
document.addEventListener('keydown',e=>{
 if(!preview||dialog.open||e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
 if(e.key==='Escape'){e.preventDefault();togglePreview();}
 else if(e.key==='PageDown'||(e.key===' '&&!e.shiftKey)){e.preventDefault();goSheet(1);}
 else if(e.key==='PageUp'||(e.key===' '&&e.shiftKey)){e.preventDefault();goSheet(-1);}
 else if(e.key==='Home'){e.preventDefault();get('#canvas').scrollTo({top:0,behavior:'smooth'});}
 else if(e.key==='End'){e.preventDefault();get('#canvas').scrollTo({top:get('#canvas').scrollHeight,behavior:'smooth'});}
});
let pagesWaiters=[];
const waitPages=()=>running||dirty?new Promise(r=>pagesWaiters.push(r)):Promise.resolve();
async function queuePages(){
 dirty=true;
 if(running)return;
 running=true;
 try{
  while(dirty){
   dirty=false;
   const state=store.data,d=doc(),t=state.templates.find(t=>t.id===d.templateId)||state.templates[0];
   const stage=document.createElement('div');
   const result=await paginate(d,state,t,stage,preview?null:selected);
   if(dirty)continue;
   if(inline){commitInline();if(inline.focus!==null&&!inline.focusLock){const f=currentFocus();if(f)inline.focus=f;}}
   const wraps=[...stage.children].map(sheet=>{
    const wrap=document.createElement('div');
    wrap.className='sheet-wrap';
    wrap.append(sheet);
    return wrap;
   });
   pages.replaceChildren(...wraps);
   pages.style.setProperty('--zoom',preview?previewZoom():state.settings.zoom/100);
   pages.classList.toggle('show-margins',state.settings.margins);
   pages.classList.toggle('horizontal',d.orientation==='landscape');
   if(preview)paintPreviewPage();
   if(!preview)for(const el of pages.querySelectorAll('[data-item]'))el.draggable=true;
   flashMoved();
   paintPresence();
   paintHeaderSelection();
   paintOptionDelete();
   activateInline();
   stretchCards();
   paintCardCodes();
   updateNavPages();spyInView();
   // A folha foi redesenhada com a janela de equação aberta: refaz a prévia na folha.
   if(formula){formula.live=null;updateFormulaPreview();reattachInplace();placeFormulaPanel();}
   pageCount=result.count;pageStatus=result.warnings.join(' ');
   paintStatus();
  }
 }catch(error){pageStatus='Falha ao compor as páginas: '+error.message;paintStatus();}
 finally{running=false;for(const done of pagesWaiters.splice(0))done();}
}

function show(title,body){
 delete dialog.dataset.view;
 dialog.innerHTML='<div class="modal-header"><h2>'+esc(title)+'</h2>'+button('close','close','','aria-label="Fechar"')+'</div><div class="modal-body">'+body+'</div>';
 if(!dialog.open)dialog.showModal();
}
function move(from,to){
 if(from===to||from<0||to<0||to>=doc().items.length)return;
 mutate(d=>d.items.splice(to,0,d.items.splice(from,1)[0]));
}
app.addEventListener('input',e=>{
 const field=e.target;
 const rich=isRich(field);
 const form=rich?field.closest('form'):field.form;
 const name=rich?field.dataset.name:field.name;
 if(form?.id!=='properties'||!name)return;
 const invalid=form.querySelector(':invalid');
 const message=form.querySelector('[role="status"]');
 message.hidden=!invalid;
 message.textContent=invalid?.validationMessage??'';
 if(!rich&&!field.validity.valid)return;
 const value=rich?fromEditor(field.innerHTML):field.type==='number'?(field.value===''?null:field.valueAsNumber):field.value;
 if(name==='categoryId'&&value==='__new'){
  field.value=item()?.categoryId||'';
  openCategories({assignTo:selected,addNew:true});
  return;
 }
 if(name==='optionCount'){
  const q=item(),n=Number(value);
  const filled=q.options.slice(n).filter(o=>(o.content||[]).some(b=>b.type!=='text'||plain(b.content)));
  if(filled.length&&!confirm('Com '+n+' alternativas, '+(filled.length===1?'1 alternativa preenchida será apagada':filled.length+' alternativas preenchidas serão apagadas')+' (as últimas da lista).\n\nContinuar? Dá para desfazer com Ctrl+Z.')){field.value=String(q.options.length);return;}
 }
 const correct=name==='correct'?new FormData(field.form).getAll('correct'):null;
 store.change(state=>{
  const d=state.docs.find(d=>d.id===state.active);
  const q=d.items.find(i=>i.id===selected);
  if(!q){
   if(['showDiscipline','showTeacher','showScore','showGradeLabel','showQuestionPoints'].includes(name)){d[name]=field.type==='checkbox'?field.checked:value==='1';return;}
   if(name==='docType'){const preset=documentTypes.find(t=>t[0]===value);if(preset){d.docType=value;Object.assign(d,preset[2]);}return;}
   d[name]=name==='columns'?Number(value):typeof value==='string'?value.trim():value;
   if(name==='title'&&!d.title)d.title='Nova avaliação';
   return;
  }
  if(name==='blockSpan'){
   q.layout??={};
   if(value==='auto')delete q.layout.span;
   else q.layout.span=value==='full';
   if(q.kind==='question')q.updatedAt=new Date().toISOString();
   return;
  }
  if(q.kind!=='question'){
   if(name==='content')q.content=value;
   else if(name==='hyphenate')q.hyphenate=field.checked;
   else if(name==='cardColumns'){if(value==='auto')delete q.cardColumns;else q.cardColumns=Number(value);}
   else if(name==='textAlign'){if(value==='left')delete q.textAlign;else q.textAlign=value;}
   else q[name]=value;
   return;
  }
  if(name==='categoryId'){if(value)q.categoryId=value;else delete q.categoryId;}
  else if(name==='hyphenate')q.hyphenate=field.checked;
  else if(name==='textAlign'){if(value==='justify')delete q.textAlign;else q.textAlign=value;}
  else if(name==='hidePoints'){if(value==='1')q.hidePoints=true;else delete q.hidePoints;}
  else if(name==='pointsLocked'){if(field.type==='checkbox'?field.checked:value==='1')q.pointsLocked=true;else delete q.pointsLocked;}
  else if(name==='keepTogether'){q.layout??={};q.layout.keepTogether=field.type==='checkbox'?field.checked:value==='1';}
  else if(name==='optionCount'){
   const n=Math.max(2,Math.min(8,Number(value)||4));
   while(q.options.length<n)q.options.push(option(''));
   const gone=q.options.splice(n).map(o=>o.id);
   q.answer.correctOptionIds=q.answer.correctOptionIds.filter(x=>!gone.includes(x));
  }
  else if(name==='optionOrder'){q.layout??={};if(value==='row')q.layout.order='row';else delete q.layout.order;}
  else if(name==='optionColumns'){q.layout??={};if(value==='1')delete q.layout.columns;else q.layout.columns=value==='auto'?'auto':Number(value);}
  else if(name==='type')changeQuestionType(q,value);
  else if(name==='correct')q.answer.correctOptionIds=correct;
  else if(name==='explanation')q.answer.explanation=value;
  else if(name.startsWith('statementAlt'))q.statement[Number(name.slice(12))].alt=value;
  else if(name.startsWith('statementWidth'))q.statement[Number(name.slice(14))].widthPercent=value;
  else if(name.startsWith('statement'))q.statement[Number(name.slice(9))].content=value;
  else if(name.startsWith('subitem')){
   const [,property,index]=/^subitem(Text|Points|Lines)(\d+)$/.exec(name);
   q.subitems[Number(index)][{Text:'content',Points:'points',Lines:'lines'}[property]]=value;
  }
  else if(name.startsWith('option')){
   const {content}=q.options[Number(name.slice(6))];
   if(!content.length)content.push(block());
   content[0].content=value;
  }else q[name]=value;
  q.updatedAt=new Date().toISOString();
 });
 render({preserveInspector:!['showDiscipline','showTeacher','showScore','showGradeLabel','showQuestionPoints','docType'].includes(name)&&name!=='optionCount'&&name!=='optionColumns'&&name!=='type'&&name!=='categoryId'&&name!=='cardColumns'&&name!=='correct'});
 if(name==='type'||name==='categoryId')get('#properties select[name="'+name+'"]')?.focus();
});

app.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='paste-form'){addPastedQuestions(e.target);return;}
 if(e.target.id==='request-form'){createRequestFrom(e.target);return;}
 if(e.target.id==='batch-form'){e.preventDefault();importBatch(e.target);return;}
 if(e.target.id==='find-form'){paintFindResults();return;}
 if(e.target.id==='table-form'){
  const index=Number(e.target.dataset.index),value=new FormData(e.target).get('table');
  dialog.close();
  mutateItem(q=>{if(q.statement[index])q.statement[index].content=value;},null);
  return;
 }
 if(e.target.id==='login-form'){
  const form=e.target,data=new FormData(form),warn=form.querySelector('.warning'),submit=form.querySelector('button.primary');
  submit.disabled=true;warn.textContent='Entrando…';
  client.signIn(data.get('email'),data.get('password')).then(async()=>{
   await sync.reset();
   paintAccount();dialog.close();
   await sync.run();
  },error=>{warn.textContent=error.message;submit.disabled=false;});
  return;
 }
 if(e.target.id==='create-document'){
  const data=new FormData(e.target);
  const next=documentModel(data.get('title').trim()||'Nova avaliação');
  selected=null;preview=false;
  mutate((_,s)=>{s.docs.push(next);s.active=next.id;});
  dialog.close();
 }
 const data=new FormData(e.target);
 if(e.target.id==='key-form'){
  const key=answerKey(doc(),data.get('commented')==='1');
  selected=null;preview=false;
  mutate((_,s)=>{s.docs.push(key);s.active=key.id;});
  notice='Gabarito criado. A avaliação original continua disponível em Abrir.';paintStatus();
  dialog.close();
 }
 if(e.target.id==='versions-form'){
  const {list,key}=versions(doc(),{count:Number(data.get('count')),seed:String(data.get('seed')).trim(),mixQuestions:data.has('mixQuestions'),mixOptions:data.has('mixOptions')});
  selected=null;preview=false;
  mutate((_,s)=>{s.docs.push(...list,key);s.active=list[0].id;});
  notice=list.length+' versões e o gabarito das versões foram criados. Veja todos em Abrir.';paintStatus();
  dialog.close();
 }
 if(e.target.id==='categories-form'){saveCategories(e.target);return;}
 if(e.target.id==='organize-form'){organizeQuestions(e.target);return;}
 if(e.target.id==='margins-form'){
  const read=name=>Math.round(Number(String(data.get(name)).replace(',','.'))*100)/10;
  const m={top:read('top'),bottom:read('bottom'),left:read('left'),right:read('right'),mirror:data.has('mirror')};
  const error=checkMargins(m,doc().orientation);
  const status=e.target.querySelector('[role="status"]');
  if(error){status.textContent=error;return;}
  mutate((d,st)=>{d.margins=m;st.settings.lastCustomMargins=m;});
  dialog.close();
 }
 if(e.target.id==='distribute-form'){
  const status=e.target.querySelector('[role="status"]');
  try{
   store.change(s=>distribute(s.docs.find(d=>d.id===s.active),data.get('mode'),Number(data.get('step'))));
   render();dialog.close();
  }catch(error){status.textContent=error.message;}
 }
});

app.addEventListener('change',async e=>{
 if(e.target.id==='import-file'&&e.target.files.length){
  const file=e.target.files[0];
  e.target.value='';
  await importFile(file);
  return;
 }
 if(e.target.id!=='question-image-files'||!e.target.files.length)return;
 const files=Array.from(e.target.files);
 e.target.value='';
 const at=pendingImageAt,opt=pendingImageOption;pendingImageAt=null;pendingImageOption=null;
 await insertImages(files,at,opt);
});

app.addEventListener('click',e=>{
 if(marginMenuOpen&&!e.target.closest('#margin-menu,#margin-button'))closeMarginMenu();
 const documentField=e.target.closest('[data-document-field]');
 if(documentField&&!preview){
  if(e.target.closest('[data-header-text][contenteditable]'))return;// clique dentro do texto em edição
  if(!headerSelected||selected)selectHeader();// já selecionado: não redesenha o painel (mantém o foco)
  return;
 }
 const control=e.target.closest('[data-action],[data-select],[data-item]');
 if(!control)return;
 const action=control.dataset.action;
 if(!action){
  if(preview)return;
  const picked=control.dataset.select||control.dataset.item,now=Date.now();
  if(inline&&picked===inline.id)return;// clique dentro do texto em edição (o duplo clique é tratado no mousedown)
  selectItem(picked);
  // Clique no painel da esquerda: leva a folha até a questão.
  if(control.dataset.select){
   const go=()=>pages.querySelector('[data-item="'+CSS.escape(picked)+'"]')?.scrollIntoView({block:'start',behavior:'smooth'});
   requestAnimationFrame(go);
  }
  return;
 }
 if(action==='new')show('Nova avaliação','<form id="create-document">'+label('Título',input('title','','text','required autofocus'))+'<button class="primary">Criar avaliação</button></form>');
 if(action==='open')show('Avaliações salvas',docList());
 if(action==='import-final')importFinalAssessment(control);
 if(action==='close')dialog.close();
 if(action==='save')store.persist().catch(()=>{});
 if(action==='import')get('#import-file').click();
 if(action==='account')showAccount();
 if(action==='sync-now')sync?.run();
 if(action==='comment-add')addComment();
 if(action==='comment-resolve'||action==='comment-delete'){
  const cid=control.dataset.id;
  if(action==='comment-delete'&&!confirm('Apagar este comentário?'))return;
  mutateComments(list=>action==='comment-delete'?list.filter(c=>c.id!==cid):list.map(c=>c.id===cid?{...c,resolved:!c.resolved}:c));
 }
 if(action==='history')showHistory();
 if(action==='bank')showBank();
 if(action==='bank-insert')insertFromBank([control.dataset.id]);
 if(action==='bank-insert-selected')insertFromBank([...dialog.querySelectorAll('.bank-list input[type=checkbox]:checked')].map(c=>c.value));
 if(action==='bank-delete'){
  const entry=(store.data.bank||[]).find(q=>q.id===control.dataset.id);
  if(entry&&confirm('Tirar esta questão do banco?\n\n'+bankText(entry).slice(0,120)+'\n\nAs avaliações que já usam a questão não mudam.')){
   store.change(s=>{s.bank=(s.bank||[]).filter(q=>q.id!==entry.id);});
   navigator();paintBank();
  }
 }
 if(action==='history-restore'||action==='history-copy')restoreVersion(control.dataset.source,control.dataset.ref,action==='history-copy');
 if(action==='sign-out'&&confirm('Sair da conta?\n\nAs avaliações continuam neste navegador, mas deixam de ser sincronizadas até você entrar de novo.')){
  client.signOut();cloudState='signed-out';sync.reset();paintAccount();paintStatus();paintGate();
 }
 if(action==='export')exportDocument();
 if(action==='print'){
  // Antes de imprimir, avisa se a verificação encontrou erros.
  const errors=checkDocument(doc(),{assets:store.data.assets}).filter(i=>i.level==='error');
  if(errors.length&&!control.dataset.force){showCheck(true);return;}
  dialog.open&&dialog.close();
  window.print();
 }
 if(action==='check-doc')showCheck();
 if(action==='find')showFind();
 if(action==='paste-questions')showPaste();
 if(action==='cat-up'||action==='cat-down'){const li=control.closest('li');if(action==='cat-up'&&li.previousElementSibling)li.parentNode.insertBefore(li,li.previousElementSibling);if(action==='cat-down'&&li.nextElementSibling)li.parentNode.insertBefore(li.nextElementSibling,li);}
 if(action==='requests'){sendQueue=null;showRequests();}
 if(action==='req-tab'){reqTab=control.dataset.tab;showRequests();}
 if(action.startsWith('cg-'))catalogAction(action,control);
 if(action==='plan-edit')showPlanForm();
 if(action==='plan-catalog'){reqTab='catalog';catTab='teachers';showRequests();}
 if(action==='plan-add'&&planDraft){planDraft.parts.push({id:newId('p'),disciplineId:'',count:5,teacherId:'',auto:true});paintPlanForm();}
 if(action==='plan-del'&&planDraft){planDraft.parts.splice(Number(control.dataset.i),1);paintPlanForm();}
 if(action==='plan-linked'&&planDraft){
  const have=new Set(planDraft.parts.map(p=>p.disciplineId));
  const add=disciplinesFor(catalog(),planDraft.courseId,planDraft.yearId).filter(x=>!have.has(x.id));
  planDraft.parts=planDraft.parts.filter(p=>p.disciplineId||p.requestId);
  for(const x of add)planDraft.parts.push({id:newId('p'),disciplineId:x.id,count:5,teacherId:'',auto:true});
  suggestAll();paintPlanForm();
  if(!add.length)dialog.querySelector('#plan-form .warning').textContent='Nenhuma disciplina vinculada a este curso e ano que já não esteja na lista. Os vínculos ficam em Cadastros → Professores.';
 }
 if(action==='plan-save'||action==='plan-request')savePlan(action==='plan-request');
 if(action==='central-send')startCentralSend();
 if(action==='send-next'&&sendQueue){sendQueue.i++;if(sendQueue.i<sendQueue.tokens.length)showInviteMail(sendQueue.tokens[sendQueue.i]);else{const n=sendQueue.tokens.length;sendQueue=null;centralSel=null;notice=plural(n,'convite preparado','convites preparados')+'.';paintStatus();reqTab='central';showRequests();}}
 if(action==='import-batch')showImportBatch();
 if(action==='rq-approve-all'||action==='rq-approve-item'){
  const {r}=reviewCache,only=control.dataset.item;
  const keys=sentQuestions(r).filter(x=>(!only||x.itemId===only)&&['pending','resubmitted'].includes(reviewOf(r,x.key))).map(x=>x.key);
  if(keys.length)saveReview(rv=>{const at=new Date().toISOString();for(const k of keys)rv[k]={...(rv[k]||{}),status:'approved',at};},plural(keys.length,'questão aprovada','questões aprovadas')+'.');
 }
 if(action==='rq-edit'){const box=control.closest('.rq-card').querySelector('.rq-edit');box.hidden=!box.hidden;if(!box.hidden)box.querySelector('textarea').focus();}
 if(action==='rq-edit-save'){
  const {r}=reviewCache,key=control.dataset.key,x=sentQuestions(r).find(y=>y.key===key);
  const text=control.closest('.rq-edit').querySelector('textarea').value;
  const q=x&&editedQuestion(r.review[key]?.edited||x.q,text);
  if(!q)alert('Não foi possível reconhecer a questão. Escreva o enunciado e as alternativas a) b) c)…, com * depois da correta.');
  else saveReview(rv=>{rv[key]={...(rv[key]||{}),edited:q,editedAt:new Date().toISOString(),editedBy:client?.user||''};},'Questão editada. O original enviado pelo professor continua guardado.');
 }
 if(action==='rq-edit-undo')saveReview(rv=>{const k=control.dataset.key;if(rv[k]){delete rv[k].edited;delete rv[k].editedAt;delete rv[k].editedBy;}},'Edição desfeita: vale a questão como o professor enviou.');
 if(action==='request-new')showRequestForm();
 if(action==='request-mail')showInviteMail(control.dataset.token);
 if(action==='request-review')showRequestReview(control.dataset.id);
 if(action==='rq-import')importKeys([control.dataset.key]);
 if(action==='rq-import-selected'){const keys=[...dialog.querySelectorAll('.rq-pick:checked')].map(c=>c.value);if(!keys.length){alert('Marque as questões que quer importar.');}else importKeys(keys);}
 if(action==='rq-approve')saveReview(rv=>{rv[control.dataset.key]={...(rv[control.dataset.key]||{}),status:'approved',at:new Date().toISOString()};});
 if(action==='rq-reject')saveReview(rv=>{rv[control.dataset.key]={...(rv[control.dataset.key]||{}),status:'rejected',at:new Date().toISOString()};});
 if(action==='rq-unfix')saveReview(rv=>{rv[control.dataset.key]={...(rv[control.dataset.key]||{}),status:'pending',at:new Date().toISOString()};});
 if(action==='rq-fix'){const box=control.closest('.rq-card').querySelector('.rq-fix');box.hidden=!box.hidden;if(!box.hidden)box.querySelector('textarea').focus();}
 if(action==='rq-fix-send'){
  const note=control.closest('.rq-card').querySelector('.rq-fix textarea').value.trim();
  if(!note){alert('Escreva o que precisa mudar: a pessoa vê esta observação.');}
  else saveReview(rv=>{rv[control.dataset.key]={...(rv[control.dataset.key]||{}),status:'correction',note,at:new Date().toISOString()};},'Questão devolvida para correção. Avise a pessoa pelo botão “Escrever e-mail”.');
 }
 if(action==='rq-mail')showCorrectionMail();
 if(action==='rq-back')paintReview();
 if(action==='request-cancel')cancelRequest(control.dataset.id);
 if(action==='request-add-row'){const last=[...dialog.querySelectorAll('.req-item-row')].pop();get('#req-rows')?.insertAdjacentHTML('beforeend',requestRow({docId:control.dataset.doc||last?.querySelector('[name="docId"]')?.value},{withDoc:!control.dataset.doc}));}
 if(action==='request-edit'){const r=reqCache.requests.find(x=>x.id===control.dataset.id);if(r)showRequestForm(r);}
 if(action==='request-due'){const box=control.closest('.req-row').querySelector('.req-due');box.hidden=!box.hidden;}
 if(action==='request-due-save')saveDue(control.dataset.id,control.closest('.req-due').querySelector('input').value);
 if(action==='invite-sent')markInviteSent(control.dataset.token);
 if(action==='invite-revoke')inviteRevoke(control.dataset.token);
 if(action==='invite-renew')inviteRenew(control.dataset.token);
 if(action==='request-del-row'){const rows=dialog.querySelectorAll('.req-item-row');if(rows.length>1)control.closest('.req-item-row').remove();}
 if(action==='copy-invite'){copyToClipboard(get('#invite-body')?.value||'','Mensagem copiada.');if(control.dataset.token)markInviteSent(control.dataset.token);}
 if(action==='copy-link'){copyToClipboard(control.dataset.link,'Link copiado.');markInviteSent(control.dataset.token);}
 if(action==='go-item'){dialog.close();goToItem(control.dataset.id);}
 if(action==='replace-all')doReplaceAll();
 if(action==='answer-key')show('Gerar gabarito',keyForm());
 if(action==='versions')show('Gerar versões embaralhadas',versionsForm());
 if(action==='distribute')show('Distribuir pontos',distributeForm());
 if(action==='categories')openCategories({assignTo:item()?.kind==='question'?selected:null});
 if(action==='cat-add'){
  const list=dialog.querySelector('.cat-list');
  const used=[...list.querySelectorAll('.cat-color')].map(i=>i.value);
  list.insertAdjacentHTML('beforeend',categoryRow({id:'new-'+id(),name:'',color:nextCategoryColor(used)},0));
  list.lastElementChild.querySelector('.cat-name').focus();
 }
 if(action==='cat-del'){
  const row=control.closest('.cat-row'),count=row.querySelector('.cat-count').textContent;
  if(!count||confirm('Excluir a categoria “'+(row.querySelector('.cat-name').value||'sem nome')+'”? '+count+' ficarão sem categoria.'))row.remove();
 }
 if(action==='answer-card')addAnswerCard();
 if(action==='organize')show('Organizar questões',organizeForm());
 if(action==='stats')show('Estatísticas da avaliação',statsView());
 if(action==='phone-grader'){
  const card=doc().items.some(i=>i.type==='answer-card');
  show('Corretor no celular','<div class="phone-help">'+
   (card?'':'<p class="check-warn">Esta prova ainda não tem cartão-resposta. Use <b>Montagem da prova → Capa com cartão-resposta</b>; o cartão sai com o código de leitura no canto.</p>')+
   '<ol><li>No computador, abra o atalho <b>Abrir corretor no celular.bat</b> (na pasta do editor). A janela mostra o endereço para digitar no celular.</li>'+
   '<li>Com o celular no mesmo Wi-Fi, abra esse endereço no Chrome e toque em <b>Adicionar à tela inicial</b>.</li>'+
   '<li>No app, cadastre a turma (cole a lista de nomes), toque em <b>Fotografar cartão</b>, confira as respostas, escolha o aluno e salve a nota.</li>'+
   '<li>Na aba <b>Notas</b>, exporte a planilha (CSV) para o Excel ou para o diário.</li></ol>'+
   '<p class="hint">O código no canto do cartão guarda a prova, o gabarito e os pontos: <b>imprima o cartão depois de terminar o gabarito</b>. Se mudar o gabarito ou os pontos, imprima de novo.</p></div>');
 }
 if(action==='document'){if(inline)finishInline({silent:true});selectHeader();get('#pages .paper-header')?.scrollIntoView({block:'nearest',behavior:'smooth'});}
 if(action==='preview')togglePreview();
 if(action==='pv-prev')goSheet(-1);
 if(action==='pv-next')goSheet(1);
 if(action==='pv-fit-width')setPreviewFit('width');
 if(action==='pv-fit-page')setPreviewFit('page');
 if(action==='pv-smaller'||action==='pv-larger')setPreviewFit(Math.min(220,Math.max(30,Math.round(previewZoom()*100/5)*5+(action==='pv-larger'?10:-10))));
 if(action==='undo'){store.undo();selected=null;render();}
 if(action==='redo'){store.redo();selected=null;render();}
 if(action==='margins'){mutate((_,s)=>{s.settings.margins=!s.settings.margins;});if(marginMenuOpen)openMarginMenu();}
 if(action==='margin-menu'){if(marginMenuOpen)closeMarginMenu();else openMarginMenu();}
 if(action==='set-margins'){
  const preset=control.dataset.preset;
  const value=preset==='last'?store.data.settings.lastCustomMargins:marginPresets.find(p=>p.id===preset)?.margins;
  closeMarginMenu();
  mutate(d=>{if(value)d.margins={...value};else delete d.margins;});
 }
 if(action==='custom-margins'){closeMarginMenu();show('Margens personalizadas',marginsForm());}
 if(['smaller','larger'].includes(action))mutate((_,s)=>{s.settings.zoom=Math.min(150,Math.max(35,s.settings.zoom+(action==='larger'?10:-10)));});
 if(action==='rename-doc'){
  const target=store.data.docs.find(d=>d.id===control.dataset.id);
  const row=control.closest('.doc-row');
  if(!target||!row)return;
  row.innerHTML='<input class="doc-rename" data-id="'+esc(target.id)+'" value="'+esc(docName(target))+'" maxlength="120" aria-label="Novo nome da avaliação"><span class="hint doc-rename-hint">Enter salva · Esc cancela</span>';
  const field=row.querySelector('input');field.focus();field.select();
  return;
 }
 if(action==='delete-doc'){
  const target=store.data.docs.find(d=>d.id===control.dataset.id);
  if(target&&store.data.docs.length>1&&confirm('Excluir a avaliação “'+target.title+'”?\n\nSe excluir por engano, use Desfazer.')){
   if(target.id===store.data.active)selected=null;
   mutate((_,s)=>{
    s.docs=s.docs.filter(d=>d.id!==target.id);
    if(s.active===target.id)s.active=s.docs[0].id;
   });
   show('Avaliações salvas',docList());
  }
 }
 if(action==='open-doc'){
  selected=null;preview=false;mutate((_,s)=>{s.active=control.dataset.id;});dialog.close();
 }
 if(action==='add'){
  const block_=type=>[type,blockTypes[type],'block'];
  const groups=[
   ['Questões','file',baseTypes.map(type=>[type,types[type],'question'])],
   ['Textos','notebook',['title','subtitle','text','callout'].map(block_)],
   ['Espaços para o aluno','layout',[block_('answer'),block_('notes'),block_('draft'),['draft-column','Rascunho (uma coluna)','block']]],
   ['Página','minus',[block_('separator'),block_('break'),['answer-card','Capa com cartão-resposta','block']]]
  ];
  show('Adicionar ao documento','<div class="add-menu">'+groups.map(([title,symbol,list])=>'<section class="add-group"><h3>'+esc(title)+'</h3><div class="add-grid">'+list.map(([type,name,kind])=>button('insert',symbol,esc(name),'data-kind="'+kind+'" data-type="'+type+'"')).join('')+'</div></section>').join('')+'</div>');
 }
 if(action==='insert'&&control.dataset.type==='answer-card'){dialog.close();addAnswerCard();return;}
 if(action==='insert'){
  const next=control.dataset.kind==='question'?question(control.dataset.type,'Digite o enunciado aqui.'):control.dataset.type==='draft-column'?{...block('draft'),layout:{span:false}}:block(control.dataset.type);
  // Mesma largura do item anterior (ignorando quebras de página).
  const previous=[...doc().items].reverse().find(i=>i.type!=='break');
  if(control.dataset.type!=='draft-column'&&control.dataset.type!=='break'&&previous?.layout&&'span' in previous.layout){
   next.layout={...next.layout,span:previous.layout.span};
  }
  selected=next.id;mutate(d=>d.items.push(next));dialog.close();
  if(canInline(next))startInline(next.id,{select:true});
  else get('#properties textarea')?.focus();
 }
 if(action==='shuffle-options'&&item()?.kind==='question'){
  const q=item();
  if(q.options.length<2||q.type==='true_false')return;
  const shuffle=list=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  // Alternativas travadas (por exemplo "Todas as anteriores") ficam no lugar.
  const movable=q.options.filter(o=>!o.locked);
  let order;
  for(let tries=0;tries<10;tries++){
   const mixed=shuffle(movable);
   order=q.options.map(o=>o.locked?o:mixed.shift());
   if(order.some((o,i)=>o.id!==q.options[i].id))break;
  }
  const ids=order.map(o=>o.id);
  mutate(d=>{
   const target=d.items.find(i=>i.id===q.id);
   target.options=ids.map(id=>target.options.find(o=>o.id===id));
   target.updatedAt=new Date().toISOString();
  });
  const now=item(),right=now.options.flatMap((o,i)=>now.answer.correctOptionIds.includes(o.id)?[letters(i)]:[]);
  notice='Alternativas embaralhadas.'+(right.length?' Gabarito agora: '+right.join(', ')+'.':'')+' Use Desfazer para voltar.';paintStatus();
 }
 if(action==='delete-item')askTrash(control.dataset.id);
 if(action==='remove'&&item())askTrash(selected);
 if(action==='trash')showTrash();
 if(action==='restore-trash')restoreTrash(control.dataset.id);
 if(action==='toggle-trash'){
  const entryId=control.dataset.id;
  if(openTrash.has(entryId))openTrash.delete(entryId);else openTrash.add(entryId);
  const scroll=get('.trash-list')?.scrollTop||0;
  showTrash();
  const list=get('.trash-list');if(list)list.scrollTop=scroll;
 }
 if(action==='purge-trash'){
  const entry=(store.data.trash||[]).find(t=>t.id===control.dataset.id);
  if(entry&&confirm('Excluir definitivamente “'+trashTitle(entry)+'”?\n\nEsta ação não pode ser desfeita.')){
   store.change(s=>{s.trash=s.trash.filter(t=>t.id!==entry.id);});
   render();showTrash();
  }
 }
 if(action==='empty-trash'){
  const n=(store.data.trash||[]).length;
  if(n&&confirm('Esvaziar a lixeira e excluir definitivamente '+(n===1?'1 item':n+' itens')+'?\n\nEsta ação não pode ser desfeita.')){
   store.change(s=>{s.trash=[];});
   render();showTrash();
  }
 }
 if(action==='up'||action==='down'){
  const i=doc().items.findIndex(q=>q.id===selected);
  move(i,i+(action==='up'?-1:1));
 }
});

const questionsOf=d=>d.items.filter(i=>i.kind==='question');
const percent=(part,whole)=>whole?Math.round(part/whole*100)+'%':'—';
const randomCode=()=>Math.random().toString(36).slice(2,8).toUpperCase();

function markExported(documentId){
 const d=store.data.docs.find(d=>d.id===documentId);
 if(!d)return;
 store.data.settings.exports={...store.data.settings.exports,[documentId]:fingerprint(d)};
 store.persist().catch(()=>{});
 paintStatus();
}

async function exportDocument(){
 const d=doc();
 const text=JSON.stringify(exportPayload(store.data,d),null,1);
 const name=fileName(docName(d));
 try{
  if(window.showSaveFilePicker){
   const handle=await window.showSaveFilePicker({suggestedName:name,types:[{description:'Avaliação do Prancheta',accept:{'application/json':['.json']}}]});
   const writable=await handle.createWritable();
   await writable.write(text);await writable.close();
  }else{
   const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
   const link=Object.assign(document.createElement('a'),{href:url,download:name});
   document.body.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  markExported(d.id);
  notice='Avaliação exportada em '+name+'.';paintStatus();
 }catch(error){
  if(error.name==='AbortError')return;
  notice='Falha ao exportar: '+error.message;paintStatus();
 }
}

async function importFile(file){
 try{
  const json=JSON.parse(await file.text());
  let opened;
  store.change(s=>{opened=applyImport(s,json);});
  selected=null;preview=false;
  render();
  markExported(opened);
  notice='Importado de '+file.name+'.';paintStatus();
 }catch(error){
  notice='Não foi possível importar '+file.name+': '+(error instanceof SyntaxError?'o arquivo não é um JSON válido.':error.message);
  paintStatus();
 }
}

function keyForm(){
 const missing=questionsOf(doc()).filter(q=>objective(q)&&!q.answer.correctOptionIds.length).length;
 return '<form id="key-form"><p class="hint">Cria uma nova avaliação com as respostas. A avaliação original não é alterada.</p>'+
  (missing?'<p class="warning">'+missing+' '+(missing===1?'questão objetiva está':'questões objetivas estão')+' sem resposta marcada.</p>':'')+
  label('Tipo de gabarito',select('commented',[['0','Simples: só as respostas'],['1','Comentado: com resolução e critérios']],'0'))+
  '<button class="primary">Gerar gabarito</button></form>';
}

function versionsForm(){
 return '<form id="versions-form"><p class="hint">Cria cópias da avaliação com a ordem embaralhada e um gabarito único com todas as versões. A avaliação original não é alterada.</p>'+
  label('Quantidade de versões',select('count',[[2,'2 versões (A e B)'],[3,'3 versões (A a C)'],[4,'4 versões (A a D)'],[5,'5 versões (A a E)']],2))+
  label('Código do embaralhamento',input('seed',randomCode(),'text','maxlength="20" aria-describedby="seed-hint"'))+
  '<p class="hint" id="seed-hint">Use o mesmo código para gerar exatamente as mesmas versões de novo.</p>'+
  '<label class="check-field"><input type="checkbox" name="mixQuestions" checked><span>Embaralhar a ordem das questões</span></label>'+
  '<label class="check-field"><input type="checkbox" name="mixOptions" checked><span>Embaralhar as alternativas (Verdadeiro/Falso não muda)</span></label>'+
  '<button class="primary">Gerar versões</button></form>';
}

function distributeForm(){
 const d=doc(),locked=questionsOf(d).filter(q=>q.pointsLocked).length;
 return '<form id="distribute-form"><p class="hint">Reparte o valor da avaliação ('+(d.target==null?'não definido':format(Math.round(d.target*100))+' pts')+') entre as questões. '+
  (locked?locked+' '+(locked===1?'questão mantém':'questões mantêm')+' a pontuação atual.':'Para manter a nota de uma questão, marque “Manter esta pontuação” nas propriedades dela.')+' Dá para desfazer.</p>'+
  label('Forma de distribuir',select('mode',[['equal','Igual para todas as questões'],['proportional','Proporcional às pontuações atuais']],'equal'))+
  label('Arredondamento',select('step',[[10,'Décimos (0,1)'],[1,'Centésimos (0,01)']],10))+
  '<p class="warning" role="status"></p><button class="primary">Distribuir</button></form>';
}

function statsView(){
 const d=doc(),s=statistics(d),count=questionsOf(d).length;
 if(!count)return '<p>Esta avaliação ainda não tem questões.</p>';
 const avg=s.average?levels[Math.min(4,Math.max(0,Math.round(s.average)-1))]+' ('+s.average.toLocaleString('pt-BR',{maximumFractionDigits:1})+' de 5)':'—';
 const bar=(part,whole)=>'<span class="bar"><i style="width:'+(whole?part/whole*100:0)+'%"></i></span>';
 const card=(title,value)=>'<div><small>'+esc(title)+'</small><b>'+value+'</b></div>';
 const topics=[...s.topics].sort((a,b)=>b[1]-a[1]);
 return '<div class="stats"><div class="stat-cards">'+
  card('Questões',count)+card('Total',format(s.sum)+' pts')+card('Tempo estimado',s.minutes+' min')+card('Dificuldade média',esc(avg))+
  '</div><h3>Tipo de questão</h3><table><tr><th>Tipo</th><th>Pontos</th><th>%</th><th></th></tr>'+
  '<tr><td>Objetivas</td><td>'+format(s.objective)+'</td><td>'+percent(s.objective,s.sum)+'</td><td>'+bar(s.objective,s.sum)+'</td></tr>'+
  '<tr><td>Discursivas e cálculo</td><td>'+format(s.discursive)+'</td><td>'+percent(s.discursive,s.sum)+'</td><td>'+bar(s.discursive,s.sum)+'</td></tr></table>'+
  '<h3>Dificuldade</h3><table><tr><th>Nível</th><th>Questões</th><th>Pontos</th><th></th></tr>'+
  s.rows.map((r,i)=>'<tr><td>'+levels[i]+'</td><td>'+r.count+'</td><td>'+format(r.points)+'</td><td>'+bar(r.points,s.sum)+'</td></tr>').join('')+'</table>'+
  (categoriesOf(d).length?'<h3>Categorias</h3><table><tr><th>Categoria</th><th>Questões</th><th>Pontos</th><th>%</th></tr>'+[...categoriesOf(d),{id:'',name:'Sem categoria'}].map(c=>{const qs=questionsOf(d).filter(q=>(q.categoryId||'')===c.id);return qs.length?'<tr><td>'+(c.id?categoryDot(c):'')+esc(c.name)+'</td><td>'+qs.length+'</td><td>'+format(qs.reduce((a,q)=>a+score(q),0))+'</td><td>'+percent(qs.reduce((a,q)=>a+score(q),0),s.sum)+'</td></tr>':'';}).join('')+'</table>':'')+
  '<h3>Conteúdos</h3><table><tr><th>Conteúdo</th><th>Pontos</th><th>%</th></tr>'+
  topics.map(([t,p])=>'<tr><td>'+esc(t)+'</td><td>'+format(p)+'</td><td>'+percent(p,s.sum)+'</td></tr>').join('')+'</table></div>';
}

// Folha A4 na orientação da avaliação ao imprimir ou salvar em PDF.
const pageStyle=document.head.appendChild(document.createElement('style'));
let screenTitle=document.title;
window.addEventListener('beforeprint',()=>{
 const d=doc();
 pageStyle.textContent='@page{size:A4 '+(d.orientation==='landscape'?'landscape':'portrait')+';margin:0}';
 screenTitle=document.title;document.title=docName(d);
});
window.addEventListener('afterprint',()=>{document.title=screenTitle;});

const templateOf=d=>store.data.templates.find(t=>t.id===d.templateId)||store.data.templates[0];
function marginIcon(m,highlight=false){
 const {width,height}=pageSize('portrait'),w=width/10,h=height/10;
 const sheetAt=(x,mm)=>'<rect x="'+(x+.4)+'" y=".4" width="'+(w-.8)+'" height="'+(h-.8)+'" class="mi-page"/>'+
  '<path class="mi-guide" d="M'+(x+mm.left/10)+' .4V'+(h-.4)+'M'+(x+w-mm.right/10)+' .4V'+(h-.4)+'M'+(x+.4)+' '+(mm.top/10)+'H'+(x+w-.4)+'M'+(x+.4)+' '+(h-mm.bottom/10)+'H'+(x+w-.4)+'"/>';
 const star=highlight?'<path class="mi-star" d="M10.5 11.6l1.5 3.1 3.4.5-2.5 2.4.6 3.4-3-1.6-3 1.6.6-3.4-2.5-2.4 3.4-.5z"/>':'';
 if(m.mirror){
  const even={...m,left:m.right,right:m.left};
  return '<svg class="margin-icon wide" viewBox="0 0 '+(w*2)+' '+h+'" aria-hidden="true">'+sheetAt(0,even)+sheetAt(w,m)+'</svg>';
 }
 return '<svg class="margin-icon" viewBox="0 0 '+w+' '+h+'" aria-hidden="true">'+sheetAt(0,m)+star+'</svg>';
}
function marginItem(id,name,m,active,last=false){
 const sides=m.mirror?[['Sup.',m.top],['Inf.',m.bottom],['Int.',m.left],['Ext.',m.right]]:[['Sup.',m.top],['Inf.',m.bottom],['Esq.',m.left],['Dir.',m.right]];
 return '<button type="button" role="menuitemradio" aria-checked="'+active+'" class="margin-item'+(active?' active':'')+'" data-action="set-margins" data-preset="'+id+'"><span class="margin-thumb">'+marginIcon(m,last)+'</span>'+
  '<span class="margin-text"><b>'+esc(name)+'</b><span class="margin-values">'+sides.map(([l,v])=>'<span>'+l+'</span><span>'+cm(v)+'</span>').join('')+'</span></span></button>';
}
function openMarginMenu(){
 const d=doc(),t=templateOf(d);
 const current=resolveMargins(d,t),last=store.data.settings.lastCustomMargins;
 const items=[];
 if(last)items.push(marginItem('last','Última configuração personalizada',last,Boolean(d.margins)&&sameMargins(current,last)&&!marginPresets.some(p=>p.margins&&sameMargins(p.margins,last)),true));
 for(const p of marginPresets){
  const m=p.margins||resolveMargins({},t);
  items.push(marginItem(p.id,p.margins?p.name:p.name+' ('+t.name+')',m,p.margins?Boolean(d.margins)&&sameMargins(current,p.margins):!d.margins));
 }
 const menu=get('#margin-menu');
 menu.innerHTML=items.join('')+'<div class="margin-footer">'+
  '<button type="button" role="menuitemcheckbox" aria-checked="'+Boolean(store.data.settings.margins)+'" data-action="margins">'+icon(store.data.settings.margins?'check':'layout')+'<span>Mostrar guias de margem</span></button>'+
  '<button type="button" role="menuitem" data-action="custom-margins">'+icon('settings')+'<span>Margens personalizadas…</span></button></div>';
 const button=get('#margin-button'),box=button.getBoundingClientRect();
 menu.hidden=false;
 menu.style.left=Math.max(8,Math.min(box.left,innerWidth-menu.offsetWidth-8))+'px';
 menu.style.top=(box.bottom+6)+'px';
 menu.style.maxHeight=Math.max(200,innerHeight-box.bottom-18)+'px';
 marginMenuOpen=true;
 button.setAttribute('aria-expanded','true');
 (menu.querySelector('.margin-item.active')||menu.querySelector('button'))?.focus();
}
function closeMarginMenu(){
 marginMenuOpen=false;
 get('#margin-menu').hidden=true;
 get('#margin-button')?.setAttribute('aria-expanded','false');
}
function marginsForm(){
 const d=doc(),m=resolveMargins(d,templateOf(d));
 const field=(name,text,value)=>label(text,input(name,(Math.round(value*10)/100).toLocaleString('pt-BR',{maximumFractionDigits:2}),'text','inputmode="decimal" pattern="[0-9]+([,.][0-9]{1,2})?" required'));
 return '<form id="margins-form"><p class="hint">Valores em centímetros. As margens valem para todas as páginas desta avaliação.</p>'+
  '<div class="field-grid">'+field('top','Superior',m.top)+field('bottom','Inferior',m.bottom)+field('left','Esquerda (interna)',m.left)+field('right','Direita (externa)',m.right)+'</div>'+
  '<label class="check-field"><input type="checkbox" name="mirror" '+(m.mirror?'checked':'')+'><span>Margens espelhadas para impressão frente e verso: a interna fica do lado da encadernação</span></label>'+
  '<p class="warning" role="status"></p><button class="primary">Aplicar</button></form>';
}
document.addEventListener('keydown',e=>{
 if(!marginMenuOpen)return;
 if(e.key==='Escape'){closeMarginMenu();get('#margin-button')?.focus();return;}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  const items=[...get('#margin-menu').querySelectorAll('button')];
  const i=items.indexOf(document.activeElement);
  items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();
  e.preventDefault();
 }
});
window.addEventListener('resize',()=>{if(marginMenuOpen)closeMarginMenu();});

const plain=html=>String(html??'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
function trashTitle(entry){
 const it=entry.item;
 if(it.kind!=='question')return (blockTypes[it.type]||it.type)+(plain(it.content)?': '+plain(it.content):'');
 const text=plain(it.statement.filter(b=>b.type==='text').map(b=>b.content).join(' '));
 return text||types[it.type]||'Questão';
}
function askTrash(itemId,{silent=false}={}){
 const target=doc().items.find(q=>q.id===itemId);
 if(!target)return;
 const name=itemLabel(itemId);
 if(!silent&&!confirm('Mover '+(target.kind==='question'?'a '+name:'o bloco “'+name+'”')+' para a lixeira?\n\nVocê pode restaurar depois em Lixeira, no painel da esquerda.'))return;
 if(selected===itemId)selected=null;
 mutate((d,s)=>{
  const index=d.items.findIndex(q=>q.id===itemId);
  const [removed]=d.items.splice(index,1);
  s.trash??=[];
  s.trash.unshift({id:id(),item:removed,label:name,docId:d.id,docTitle:d.title,index,deletedAt:new Date().toISOString()});
 });
 notice=(target.kind==='question'?name+' enviada':'Bloco “'+name+'” enviado')+' para a lixeira.';paintStatus();
}
function restoreTrash(entryId){
 const entry=(store.data.trash||[]).find(t=>t.id===entryId);
 if(!entry)return;
 const origin=store.data.docs.find(d=>d.id===entry.docId);
 const restored=clone(entry.item);
 selected=restored.id;preview=false;
 mutate((_,s)=>{
  const target=s.docs.find(d=>d.id===entry.docId)||s.docs.find(d=>d.id===s.active);
  if(target.items.some(q=>q.id===restored.id))restored.id=id();
  target.items.splice(Math.min(entry.index,target.items.length),0,restored);
  s.trash=s.trash.filter(t=>t.id!==entryId);
  s.active=target.id;
 });
 selected=restored.id;render();
 notice=(entry.item.kind==='question'?'Questão restaurada':'Bloco restaurado')+(origin?' em “'+origin.title+'”.':' na avaliação aberta, porque a original não existe mais.');paintStatus();
 dialog.close();
}
const openTrash=new Set();
// Mostra a questão como na folha, com a resposta e a resolução logo abaixo.
function fillTrashPreview(box,entry){
 const d=store.data.docs.find(d=>d.id===entry.docId)||doc();
 const t={...(store.data.templates.find(t=>t.id===d.templateId)||store.data.templates[0]),categories:categoriesOf(d)};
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
function showTrash(){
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
 const when=iso=>new Date(iso).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
 return '<div class="trash-list">'+list.map(entry=>{
  const it=entry.item,exists=store.data.docs.some(d=>d.id===entry.docId);
  const meta=[it.kind==='question'?(types[it.type]||'Questão')+' · '+format(score(it),1)+' pts':blockTypes[it.type]||it.type,'de “'+(exists?store.data.docs.find(d=>d.id===entry.docId).title:entry.docTitle)+'”'+(exists?'':' (excluída)'),when(entry.deletedAt)];
  return '<div class="trash-entry'+(openTrash.has(entry.id)?' open':'')+'"><button type="button" class="trash-text" data-action="toggle-trash" data-id="'+esc(entry.id)+'" aria-expanded="'+openTrash.has(entry.id)+'" title="'+(openTrash.has(entry.id)?'Ocultar':'Ver')+' a questão inteira"><b>'+icon('chevron')+esc(entry.label||'Item')+'</b><span class="trash-snippet">'+esc(it.kind==='question'?trashTitle(entry):plain(it.content)||'(sem texto)')+'</span><small>'+meta.map(esc).join(' · ')+'</small></button>'+
   '<div class="trash-actions">'+button('restore-trash','undo','Restaurar','class="primary" data-id="'+esc(entry.id)+'"')+button('purge-trash','close','','class="trash-purge" data-id="'+esc(entry.id)+'" aria-label="Excluir definitivamente" title="Excluir definitivamente"')+'</div>'+(openTrash.has(entry.id)?'<div class="trash-preview" data-trash-preview="'+esc(entry.id)+'"></div>':'')+'</div>';
 }).join('')+'</div><div class="trash-footer"><span class="hint">'+list.length+' '+(list.length===1?'item':'itens')+' na lixeira</span>'+button('empty-trash','trash','Esvaziar lixeira','class="danger"')+'</div>';
}
// Ordem das categorias na prova (cada categoria continua junta; muda só qual vem antes).
function categoryOrderField(){
 const d=doc(),used=[];
 for(const q of d.items)if(q.kind==='question'&&!used.includes(q.categoryId||''))used.push(q.categoryId||'');
 if(used.length<2)return '';
 return '<fieldset class="cat-order-field"><legend>Ordem das categorias</legend><p class="hint">As questões de uma categoria nunca se misturam com as de outra.</p>'+
  '<label class="check-field"><input type="checkbox" name="autoOrder" checked><span>Escolher a ordem automaticamente: a que ocupa menos espaço</span></label>'+
  '<ol class="cat-order auto">'+
  used.map(id=>{const c=categoryById(d,id);return '<li data-cat="'+esc(id)+'">'+(c?categoryDot(c):'<span class="cat-none"></span>')+'<span class="cat-name">'+esc(c?.name||'Sem categoria')+'</span>'+
   button('cat-up',null,'↑','class="mini" aria-label="Subir" title="Subir"')+button('cat-down',null,'↓','class="mini" aria-label="Descer" title="Descer"')+'</li>';}).join('')+'</ol></fieldset>';
}
function organizeForm(){
 const hasDraft=doc().items.some(i=>i.type==='draft');
 const check=(name,text,on=true)=>'<label class="check-field"><input type="checkbox" name="'+name+'"'+(on?' checked':'')+'><span>'+text+'</span></label>';
 return '<form id="organize-form"><p class="hint">Procura a arrumação que deixa menos espaço em branco: muda a ordem das questões e, se permitido, as colunas das alternativas e o tamanho das imagens. Cada tentativa é montada na folha de verdade, por isso leva alguns segundos. Quebras de página e títulos do início continuam no lugar, e textos de apoio continuam junto da questão que vem depois deles. A nova arrumação só é aplicada se não aumentar o número de páginas. Dá para desfazer.</p>'+
  categoryOrderField()+
  '<fieldset class="org-options"><legend>O que pode mudar</legend>'+
  check('adjust','Colunas das alternativas (1, 2 ou 4, quando o texto for curto) e imagens do enunciado até 70% do tamanho')+
  check('fill','Sobra no fim de cada página: mais linhas de resposta na última discursiva da página')+
  check('draft','Sobra na última página: bloco de Rascunho'+(hasDraft?' (substitui os rascunhos atuais)':''))+
  '</fieldset>'+
  '<p class="hint">Gabaritos e versões gerados antes continuam com a ordem antiga.</p>'+
  '<div class="org-progress" hidden><div class="bar"><i></i></div><span></span></div>'+
  '<p class="warning" role="status"></p><button class="primary">Organizar</button></form>';
}
// Questão com linhas de resposta que podem crescer (discursiva, cálculo, desenho…).
const growsLines=q=>q.kind==='question'&&!q.options?.length&&!q.subitems?.length&&q.type!=='fill';
async function organizeQuestions(form){
 const status=form.querySelector('[role="status"]'),submit=form.querySelector('button.primary');
 const box=form.querySelector('.org-progress');
 const progress=(text,frac)=>{box.hidden=false;box.querySelector('span').textContent=text;box.querySelector('i').style.width=Math.round(Math.min(1,frac)*100)+'%';};
 const opts={draft:form.draft?.checked,adjust:form.adjust?.checked,fill:form.fill?.checked,auto:form.autoOrder?.checked};
 submit.disabled=true;status.textContent='';
 try{
  const d=clone(doc()),t=templateOf(d);
  const base={...d,items:d.items.filter(i=>i.type!=='draft')};
  const scratch=document.createElement('div');
  // Monta na folha de verdade: páginas, espaço livre de cada uma e em que página ficou cada item.
  const real=async items=>{
   const r=await paginate({...base,items},store.data,t,scratch,null);
   const pageOf=new Map();
   [...scratch.querySelectorAll('.sheet')].forEach((s,i)=>s.querySelectorAll('[data-item]').forEach(el=>{if(!pageOf.has(el.dataset.item))pageOf.set(el.dataset.item,i);}));
   return {...r,pageOf,blank:r.free.slice(0,-1).reduce((a,b)=>a+b,0)};
  };
  const betterReal=(a,b)=>a.count<b.count||(a.count===b.count&&a.blank<b.blank-1);
  progress('Medindo as questões…',.03);
  const before=await real(d.items);
  const plainBefore=await real(base.items);
  const layout=await measureLayout(base,store.data,t);
  const heights=layout.heights;
  // 1) Variantes de cada questão (colunas das alternativas, tamanho das imagens), medidas de uma vez.
  const variants=new Map();
  if(opts.adjust){
   const clones=[];
   for(const q of base.items){
    if(q.kind!=='question')continue;
    const list=variantsFor(q,{currentCols:q.options?.length?optionColumns(q):1});
    if(list.length<2)continue;
    list.forEach((v,i)=>{if(i)clones.push({...applyVariant(q,v),id:q.id+'§'+i});});
    variants.set(q.id,list);
   }
   if(clones.length){
    progress('Medindo as variações (colunas e imagens)…',.08);
    const m=await measureLayout({...base,items:clones},store.data,t);
    for(const [id,list] of variants)list.forEach((v,i)=>{v.height=i?m.heights.get(id+'§'+i):heights.get(id);});
   }
  }
  // 2) Pela estimativa: ordem das categorias + variantes; guarda as melhores combinações.
  progress('Procurando a melhor combinação…',.15);
  const manual=[...form.querySelectorAll('.cat-order li')].map(li=>li.dataset.cat);
  let categoryOrder=opts.auto?bestCategoryOrder(base.items,layout,heights):manual;
  let chosen=variants.size?chooseVariants(base.items,layout,heights,variants,{categoryOrder}):{pick:new Map(),found:[],heights};
  if(opts.auto&&variants.size){
   const again=bestCategoryOrder(base.items,layout,chosen.heights);
   if(again.join('|')!==categoryOrder.join('|')){categoryOrder=again;chosen=chooseVariants(base.items,layout,heights,variants,{categoryOrder});}
  }
  const withPick=pick=>base.items.map(it=>{const i=pick.get(it.id);return i?applyVariant(it,variants.get(it.id)[i]):it;});
  const build=pick=>{const h=new Map(heights);for(const [id,i] of pick)if(i)h.set(id,variants.get(id)[i].height);return planOrder(withPick(pick),{...layout,categoryOrder},h);};
  const runs=list=>list.filter(i=>i.kind==='question').map(i=>i.categoryId||'').filter((c,i,a)=>i===0||c!==a[i-1]);
  const mixed=runs(base.items).length>new Set(runs(base.items)).size;
  const sign=items=>items.map(i=>i.id+':'+(i.layout?.columns??'')+':'+(i.statement||[]).map(b=>b.widthPercent??'').join(',')).join('|');
  const candidates=[...(mixed?[]:[base.items]),build(new Map()),...chosen.found.map(f=>build(f.pick)),build(chosen.pick)];
  const seen=new Set();
  let best=null,tries=0;
  for(const items of candidates){
   const s=sign(items);if(seen.has(s))continue;seen.add(s);
   const r=await real(items);tries++;
   if(!best||betterReal(r,best.r))best={items,r};
   progress('Conferindo na folha montada… ('+tries+')',.2+.1*tries/candidates.length);
  }
  // 3) Na folha de verdade: troca e move questões da mesma categoria (e seção), preferindo questões
  //    em páginas diferentes, e fica com o que deixa menos espaço em branco.
  const budget=12000,t0=performance.now();
  let misses=0;
  while(performance.now()-t0<budget&&misses<250&&best.r.blank>2){
   const groups=movableGroups(best.items);
   const pairs=[];
   for(let a=0;a<groups.length;a++)for(let b=a+1;b<groups.length;b++){
    const A=groups[a],B=groups[b];
    if(A.section!==B.section||A.category!==B.category)continue;
    const pa=best.r.pageOf.get(best.items[A.end].id),pb=best.r.pageOf.get(best.items[B.end].id);
    pairs.push({A,B,far:pa!==pb});
   }
   const pool=pairs.filter(p=>p.far).length?pairs.filter(p=>p.far):pairs;
   const varIds=[...variants.keys()];
   if(!pool.length&&!varIds.length)break;
   let items;
   // Às vezes troca a variante (colunas/imagem) de uma questão, já na folha de verdade.
   if(varIds.length&&(!pool.length||Math.random()<.35)){
    const id=varIds[Math.floor(Math.random()*varIds.length)],list=variants.get(id);
    const v=list[Math.floor(Math.random()*list.length)],orig=base.items.find(x=>x.id===id);
    items=best.items.map(it=>it.id===id?applyVariant(orig,v):it);
   }else{
   const {A,B}=pool[Math.floor(Math.random()*pool.length)];
   if(Math.random()<.5)items=swapGroups(best.items,A,B);
   else{ // move B para logo antes de A
    const moving=best.items.slice(B.start,B.end+1),rest=[...best.items.slice(0,B.start),...best.items.slice(B.end+1)];
    items=[...rest.slice(0,A.start),...moving,...rest.slice(A.start)];
   }
   }
   const s=sign(items);if(seen.has(s)){misses++;continue;}seen.add(s);
   const r=await real(items);tries++;
   if(betterReal(r,best.r)){best={items,r};misses=0;}else misses++;
   progress('Testando arranjos na folha… ('+tries+' tentativas)',.3+.5*(performance.now()-t0)/budget);
  }
  if(best.r.count>plainBefore.count){
   status.textContent='Não achei uma arrumação sem aumentar o número de páginas. Nada foi alterado.';box.hidden=true;submit.disabled=false;return;
  }
  let items=best.items,cur=best.r,extraLines=0;
  // 4) Sobra no fim de cada página: mais linhas de resposta na última discursiva daquela página,
  //    conferindo que nenhum item muda de página.
  if(opts.fill){
   progress('Usando a sobra das páginas…',.85);
   const same=(a,b)=>[...b.entries()].every(([id,p])=>a.get(id)===p);
   const lineCache=new Map();
   for(let p=0;p<cur.free.length;p++){
    if(p===cur.free.length-1&&opts.draft)continue;
    if(cur.free[p]<6)continue;
    const target=items.filter(it=>growsLines(it)&&cur.pageOf.get(it.id)===p).at(-1);
    if(!target)continue;
    const lines=target.responseLines??3;
    if(!lineCache.has(target.id)){
     const m=await measureLayout({...base,items:[{...target,id:'a'},{...target,id:'b',responseLines:lines+5}]},store.data,t);
     lineCache.set(target.id,(m.heights.get('b')-m.heights.get('a'))/5/(96/25.4));
    }
    const lineMM=lineCache.get(target.id);
    if(!(lineMM>0))continue;
    for(let n=Math.min(35-lines,Math.floor((cur.free[p]-1)/lineMM));n>0;n--){
     const trial=items.map(it=>it.id===target.id?{...it,responseLines:lines+n}:it);
     const r=await real(trial);
     if(r.count===cur.count&&same(r.pageOf,cur.pageOf)){items=trial;cur=r;extraLines+=n;break;}
     if(n<=Math.floor((cur.free[p]-1)/lineMM)-2)break;
    }
   }
  }
  // 5) Rascunho na última página (como antes).
  let draftNote='';
  if(opts.draft){
   const trial=[...items,{...block('draft','Rascunho'),autoDraft:true}];
   const check=await real(trial);
   const last=cur.free.at(-1)||0;
   if(check.count===cur.count&&last>=25&&!check.warnings.some(w=>w.includes('Rascunho'))){items=trial;draftNote=' Rascunho de '+Math.round(last)+' mm no final.';}
   else draftNote=' Não sobrou espaço suficiente para o Rascunho na última página (mínimo de 2,5 cm).';
  }
  progress('Pronto.',1);
  if(sign(items)===sign(d.items)&&!extraLines){status.textContent='A arrumação atual já é a mais compacta. Nada foi alterado.'+(opts.draft?draftNote:'');box.hidden=true;submit.disabled=false;return;}
  // Resumo do que mudou.
  const orig=new Map(base.items.map(i=>[i.id,i]));
  let colChanges=0,imgChanges=0;
  for(const it of items){
   const o=orig.get(it.id);if(!o||it.kind!=='question')continue;
   if((o.layout?.columns??null)!==(it.layout?.columns??null))colChanges++;
   if((o.statement||[]).some((b,k)=>b.type==='image'&&b.widthPercent!==it.statement[k]?.widthPercent))imgChanges++;
  }
  const orderNote=opts.auto&&categoryOrder.length>1?' Ordem das categorias: '+categoryOrder.map(id=>categoryById(d,id)?.name||'Sem categoria').join(' → ')+'.':'';
  const parts=[colChanges?colChanges+(colChanges===1?' questão com as alternativas em outra quantidade de colunas':' questões com as alternativas em outra quantidade de colunas'):'',imgChanges?imgChanges+(imgChanges===1?' imagem reduzida':' imagens reduzidas'):'',extraLines?'+'+extraLines+(extraLines===1?' linha de resposta':' linhas de resposta'):''].filter(Boolean);
  selected=null;
  mutate(doc=>{doc.items=items;});
  dialog.close();
  const pages=n=>n+' '+(n===1?'página':'páginas');
  notice='Questões organizadas: '+pages(before.count)+' → '+pages(cur.count)+', '+Math.round(cur.blank)+' mm em branco antes do fim (eram '+Math.round(plainBefore.blank)+').'+(parts.length?' Ajustes: '+parts.join(', ')+'.':'')+orderNote+draftNote+' Use Desfazer para voltar.';
  paintStatus();
 }catch(error){
  status.textContent='Não foi possível organizar: '+error.message;box.hidden=true;submit.disabled=false;
 }
}
// ---- Editor ampliado de questão ----

// ---- Enunciado em blocos ----
const statementTypes={text:'Texto',image:'Imagem',table:'Tabela',math:'Equação'};
const symbols=['Ω','µ','Δ','°','±','√','π','≤','≥','≠','≈','→','·','×','∞','φ','θ','λ'];
function formatBar(){
 const tool=(fmt,text,title,extra='')=>'<button type="button" class="fmt-btn'+extra+'" data-fmt="'+fmt+'" title="'+title+'" aria-label="'+title+'">'+text+'</button>';
 return '<div class="fmt-bar" role="toolbar" aria-label="Formatação do texto">'+
  tool('b','<b>B</b>','Negrito (Ctrl+B)')+tool('i','<i>I</i>','Itálico (Ctrl+I)')+tool('u','<u>U</u>','Sublinhado (Ctrl+U)')+
  '<span class="fmt-sep"></span>'+tool('sub','x<sub>2</sub>','Subscrito')+tool('sup','x<sup>2</sup>','Sobrescrito')+
  '<span class="fmt-sep"></span>'+tool('math','<i>ƒ</i>x','Equação',' fmt-wide')+
  '<span class="fmt-sep"></span><details class="fmt-more"><summary class="fmt-btn" title="Símbolos">Ω <span aria-hidden="true">▾</span></summary><div class="fmt-symbols">'+symbols.map(s=>'<button type="button" class="fmt-btn fmt-sym" data-insert="'+s+'" title="Inserir '+s+'">'+s+'</button>').join('')+'</div></details>'+
  '</div>';
}
const statementDefaults={text:'',table:'Grandeza | Valor\nTensão | 220 V',math:'P = V \\cdot I'};
// ---- Imagens: arquivo, colar (Ctrl+V) ou arrastar ----
let pendingImageAt=null,pendingImageOption=null;
async function insertImages(files,at,optionId=null){
 const documentId=doc().id,questionId=selected;
 const images=files.filter(f=>/^image\/(png|jpeg|webp|svg\+xml)$/.test(f.type)||/\.(png|jpe?g|webp|svg)$/i.test(f.name||''));
 const showStatus=message=>{if(message){notice=message;paintStatus();}};
 if(!images.length){showStatus('Use imagens PNG, JPG, WEBP ou SVG.');return;}
 showStatus('Carregando '+(images.length===1?'a imagem':'as imagens')+'…');
 const results=await Promise.allSettled(images.map(f=>readImage(f.name?f:new File([f],'imagem-colada.png',{type:f.type}))));
 const assets=results.filter(r=>r.status==='fulfilled').map(r=>r.value);
 const exists=state=>state.docs.find(d=>d.id===documentId)?.items.find(q=>q.id===questionId);
 if(!exists(store.data))return;
 if(assets.length){
  store.change(state=>{
   const q=exists(state);
   const made=assets.map(asset=>({...block('image'),assetId:asset.id,alt:asset.name==='imagem-colada.png'?'':asset.name,widthPercent:optionId?40:60,...(optionId?{alignment:'left'}:{})}));
   const opt=optionId&&q.options?.find(o=>o.id===optionId);
   // Alternativa com figura: a imagem entra depois do texto da alternativa.
   if(opt)opt.content.push(...made);
   else{
    const position=at==null?q.statement.length:Math.min(at,q.statement.length);
    q.statement.splice(position,0,...made);
   }
   state.assets.push(...assets);
   q.updatedAt=new Date().toISOString();
  });
  render({preserveInspector:doc().id!==documentId||selected!==questionId});
 }
 showStatus(results.flatMap((r,i)=>r.status==='rejected'?[(images[i].name||'Imagem')+' — '+r.reason.message]:[]).join(' '));
}
document.addEventListener('paste',e=>{
 const onSheet=e.target.closest?.('#pages .inline-field');
 if(!(e.target.closest?.('#properties')||onSheet)||item()?.kind!=='question')return;
 const files=[...(e.clipboardData?.files||[])].filter(f=>f.type.startsWith('image/'));
 if(!files.length)return;
 e.preventDefault();
 if(onSheet?.dataset.edit==='option'){insertImages(files,null,onSheet.dataset.optionId);return;}
 const index=onSheet?currentStatementIndex():null;
 insertImages(files,index==null?null:index+1);
});
app.addEventListener('dragover',e=>{
 const form=e.target.closest('#properties');
 if(!form||item()?.kind!=='question'||!e.dataTransfer.types.includes('Files'))return;
 e.preventDefault();e.dataTransfer.dropEffect='copy';
 form.classList.add('image-drop-active');
});
app.addEventListener('dragleave',e=>{
 const form=e.target.closest('#properties');
 if(form&&!form.contains(e.relatedTarget))form.classList.remove('image-drop-active');
});
app.addEventListener('drop',e=>{
 const form=e.target.closest('#properties');
 if(!form||item()?.kind!=='question'||!e.dataTransfer.files.length)return;
 e.preventDefault();
 form.classList.remove('image-drop-active');
 insertImages([...e.dataTransfer.files],null);
});

// Imagem arrastada do computador para uma questão na folha.
function questionDropTarget(e){
 if(preview||!e.dataTransfer?.types?.includes('Files'))return null;
 const node=e.target.closest?.('#pages [data-item]');
 const q=node&&doc().items.find(i=>i.id===node.dataset.item);
 return q?.kind==='question'?node:null;
}
pages.addEventListener('dragover',e=>{
 const node=questionDropTarget(e);
 if(!node)return;
 e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='copy';
 for(const el of pages.querySelectorAll('.image-drop-active'))if(el!==node)el.classList.remove('image-drop-active');
 node.classList.add('image-drop-active');
 const opt=e.target.closest('.answer-option');
 for(const el of pages.querySelectorAll('.img-drop-target'))if(el!==opt)el.classList.remove('img-drop-target');
 opt?.classList.add('img-drop-target');
},true);
pages.addEventListener('dragleave',e=>{
 const node=e.target.closest?.('#pages [data-item]');
 if(node&&!node.contains(e.relatedTarget))node.classList.remove('image-drop-active');
},true);
pages.addEventListener('drop',e=>{
 const node=questionDropTarget(e);
 if(!node)return;
 e.preventDefault();e.stopPropagation();
 node.classList.remove('image-drop-active');
 for(const el of pages.querySelectorAll('.img-drop-target'))el.classList.remove('img-drop-target');
 const files=[...e.dataTransfer.files].filter(f=>f.type.startsWith('image/')||/\.(png|jpe?g|webp|svg)$/i.test(f.name));
 if(!files.length){notice='Solte um arquivo de imagem (PNG, JPG, WEBP ou SVG).';paintStatus();return;}
 const st=e.target.closest('.statement[data-stmt]');
 const at=st?Number(st.dataset.stmt)+1:null;
 const optEl=e.target.closest('.answer-option');
 const dropQ=doc().items.find(i=>i.id===node.dataset.item);
 const optionId=optEl?dropQ?.options?.[Number(optEl.dataset.option)]?.id:null;
 if(inline&&inline.id!==node.dataset.item)finishInline({silent:true});
 if(inline)commitInline();
 selected=node.dataset.item;
 insertImages(files,at,optionId);
},true);

// ---- Edição direta na folha (duplo clique) ----
const inlineTypes=['text','callout','title','subtitle'];
const canInline=it=>Boolean(it)&&(it.kind==='question'||inlineTypes.includes(it.type));
const inlineItem=()=>inline&&doc().items.find(i=>i.id===inline.id);
const fieldValue=f=>f.dataset.edit==='table'?tableValue(f):fromEditor(f.innerHTML);
// Conteúdo da tabela: uma linha por linha, colunas separadas por |.
const tableRows=content=>String(content||'').split('\n').filter(r=>r.trim()).map(r=>r.split('|').map(c=>c.trim()));
const tableValue=table=>[...table.rows].map(tr=>[...tr.cells].map(td=>fromEditor(td.innerHTML).replace(/\|/g,'/').replace(/\n/g,' ').trim()).join(' | ')).join('\n');
const fieldKey=el=>[el.dataset.edit,el.dataset.optionId||'',el.dataset.block||'',el.dataset.index||''].join(':');
// Hifenização durante a edição: mesmas regras da folha impressa (hifens opcionais, que não são salvos).
function fieldHyphenates(it,f){
 if(it.kind==='question'){
  if(f.dataset.edit==='option'){
   const b=it.options?.find(o=>o.id===f.dataset.optionId)?.content.find(b=>b.id===f.dataset.block);
   return b?.hyphenate!==false;
  }
  return ['statement','subitem'].includes(f.dataset.edit)&&it.hyphenate!==false;
 }
 return f.textContent.includes('\u00ad')||(it.hyphenate!==false&&['text','callout'].includes(it.type));
}
function hyphenateField(f){
 const sel=getSelection();
 const walker=document.createTreeWalker(f,NodeFilter.SHOW_TEXT);
 const nodes=[];while(walker.nextNode())if(!walker.currentNode.parentElement.closest('.math-chip,.math-src'))nodes.push(walker.currentNode);
 // Converte a posição do cursor: conta só os caracteres que não são hífen opcional.
 const plainIndex=(text,offset)=>text.slice(0,offset).replace(/\u00ad/g,'').length;
 const toOffset=(text,plain)=>{let n=0,i=0;for(;i<text.length&&n<plain;i++)if(text[i]!=='\u00ad')n++;return i;};
 const marks=sel.rangeCount?[['anchor',sel.anchorNode,sel.anchorOffset],['focus',sel.focusNode,sel.focusOffset]]:[];
 const moved={};
 for(const node of nodes){
  const plain=node.data.replace(/\u00ad/g,''),next=hyphenateText(plain);
  if(next===node.data)continue;
  for(const [k,n,o] of marks)if(n===node)moved[k]=toOffset(next,plainIndex(node.data,o));
  node.data=next;
  for(const [k,n] of marks)if(n===node&&moved[k]!=null)moved[k]={node,offset:moved[k]};
 }
 if(moved.anchor||moved.focus){
  const [,an,ao]=marks[0],[,fn,fo]=marks[1];
  const A=moved.anchor||{node:an,offset:ao},F=moved.focus||{node:fn,offset:fo};
  try{sel.setBaseAndExtent(A.node,A.offset,F.node,F.offset);}catch{}
 }
}
// Copiar/recortar do texto em edição sem levar os hifens opcionais.
for(const type of ['copy','cut'])pages.addEventListener(type,e=>{
 if(!e.target.closest?.('.inline-field[data-hyphenate]'))return;
 const sel=getSelection();if(sel.isCollapsed||!sel.rangeCount)return;
 const box=document.createElement('div');box.append(sel.getRangeAt(0).cloneContents());
 e.clipboardData.setData('text/plain',sel.toString().replace(/\u00ad/g,''));
 e.clipboardData.setData('text/html',box.innerHTML.replace(/\u00ad|&shy;/g,''));
 e.preventDefault();
 if(type==='cut')document.execCommand('delete');
});
let hyphenTimer=null;
pages.addEventListener('input',e=>{
 const f=e.target.closest?.('.inline-field[data-hyphenate]');
 if(!f||e.isComposing)return;
 clearTimeout(hyphenTimer);
 hyphenTimer=setTimeout(()=>{if(f.isConnected&&!f.closest('.composing'))hyphenateField(f);},250);
});
function fieldText(it,el){
 const kind=el.dataset.edit;
 if(kind==='block')return it.content;
 if(kind==='statement')return it.statement?.find(b=>b.id===el.dataset.block)?.content;
 if(kind==='option')return it.options?.find(o=>o.id===el.dataset.optionId)?.content.find(b=>b.id===el.dataset.block)?.content;
 if(kind==='subitem')return it.subitems?.[Number(el.dataset.index)]?.content;
 if(kind==='table')return it.statement?.find(b=>b.id===el.dataset.block)?.content;
 // Equação abaixo do texto: vira um campo com a fórmula centralizada, navegável como o texto.
 if(kind==='mathblock'){const c=it.statement?.find(b=>b.id===el.dataset.block)?.content??'';return c?'$$'+c.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'$$':'';}
}
function setFieldText(it,key,value){
 const [kind,optionId,blockId,index]=key.split(':');
 if(kind==='block'){it.content=value;return;}
 if(kind==='statement'||kind==='table'){const b=it.statement.find(b=>b.id===blockId);if(b)b.content=value;return;}
 if(kind==='mathblock'){
  const i=it.statement.findIndex(b=>b.id===blockId),b=it.statement[i];
  if(!b)return;
  if(b.type!=='math'){b.content=value;return;}
  const parts=splitMath(value.replace(/\u00ad/g,'')).filter(p=>p.tex!=null||p.text.trim());
  const un=t=>t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
  if(!parts.length){it.statement.splice(i,1);if(!it.statement.length)it.statement.push(block('text',''));return;}
  if(parts.length===1&&parts[0].tex!=null){b.content=un(parts[0].tex);return;}
  // Escreveu texto ao lado da equação: o bloco vira texto (com a equação centralizada dentro).
  b.type='text';b.content=value;
  return;
 }
 if(kind==='option'){const b=it.options.find(o=>o.id===optionId)?.content.find(b=>b.id===blockId);if(b)b.content=value;return;}
 if(kind==='subitem'){const sub=it.subitems[Number(index)];if(sub)sub.content=value;}
}
const inlineFields=()=>inline?[...pages.querySelectorAll('[data-item="'+CSS.escape(inline.id)+'"] .inline-field, [data-item="'+CSS.escape(inline.id)+'"] table.inline-table')]:[];
function caretOffset(field){
 const sel=getSelection();
 if(!sel.rangeCount||!field.contains(sel.focusNode))return null;
 const r=document.createRange();
 r.selectNodeContents(field);
 r.setEnd(sel.focusNode,sel.focusOffset);
 return r.toString().length;
}
function placeCaret(field,offset){
 field.focus({preventScroll:true});
 const r=document.createRange();
 if(offset==null){r.selectNodeContents(field);r.collapse(false);}
 else{
  const walker=document.createTreeWalker(field,NodeFilter.SHOW_TEXT);
  let left=offset,done=false;
  while(walker.nextNode()){
   const n=walker.currentNode;
   if(left<=n.data.length){r.setStart(n,left);done=true;break;}
   left-=n.data.length;
  }
  if(!done){r.selectNodeContents(field);r.collapse(false);}else r.collapse(true);
 }
 const sel=getSelection();sel.removeAllRanges();sel.addRange(r);
}
function currentFocus(){
 const active=document.activeElement;
 if(!active?.classList?.contains('inline-field'))return null;
 return {key:fieldKey(active),offset:caretOffset(active)};
}
// Grava o texto digitado (sem redesenhar a folha, para não perder o cursor).
function commitInline(){
 clearTimeout(inlineTimer);inlineTimer=null;
 if(!inline)return false;
 const changes=inlineFields().map(f=>[fieldKey(f),fieldValue(f),f]).filter(([,value,f])=>value!==f.dataset.original);
 if(!changes.length)return false;
 const itemId=inline.id;
 store.change(s=>{
  const it=s.docs.find(d=>d.id===s.active)?.items.find(i=>i.id===itemId);
  if(!it)return;
  for(const [key,value] of changes)setFieldText(it,key,value);
  if(it.kind==='question')it.updatedAt=new Date().toISOString();
 });
 for(const [,value,f] of changes)f.dataset.original=value;
 get('[data-action="undo"]').disabled=!store.canUndo;
 get('[data-action="redo"]').disabled=!store.canRedo;
 navigator();
 return true;
}
function startInline(itemId,{point=null,select=false,edge=null}={}){
 const it=doc().items.find(i=>i.id===itemId);
 if(preview||!canInline(it))return;
 if(inline&&inline.id!==itemId)commitInline();
 let hit=point&&document.elementFromPoint(point.x,point.y)?.closest('.statement:not(.statement-text)');
 if(hit&&it.statement?.[Number(hit.dataset.stmt)]?.type==='math')hit=null;
 setTimeout(()=>sendPresence(true));
 inline={id:itemId,point,select,fresh:true,focus:undefined,edge,block:hit?Number(hit.dataset.stmt):null};
 selected=itemId;
 hideAnswerTip();
 render();
 if(!point)get('[data-item="'+CSS.escape(itemId)+'"]')?.scrollIntoView({block:'center',behavior:'smooth'});
}
function finishInline({silent=false,defer=false}={}){
 if(!inline)return;
 if(formula)closeFormula(true);
 commitInline();
 inline=null;
 setTimeout(()=>sendPresence(true));
 getSelection()?.removeAllRanges();
 // defer: recompõe depois do clique terminar, para não trocar a folha no meio dele.
 if(defer)document.addEventListener('mouseup',()=>setTimeout(()=>{if(!inline)render();}),{once:true});
 else if(!silent)render();
 if(client?.user)sync?.schedule();
}
// Depois de compor as páginas: transforma os textos da questão em campos editáveis.
function activateInline(){
 if(!inline)return;
 const it=inlineItem();
 if(!it){inline=null;paintRibbon();return;}
 const articles=[...pages.querySelectorAll('[data-item="'+CSS.escape(inline.id)+'"]')];
 if(it.kind==='question')for(const st of articles.flatMap(a=>[...a.querySelectorAll('.statement[data-stmt]')])){
  const b=it.statement[Number(st.dataset.stmt)];
  if(b?.type!=='math'||b.inline)continue;
  st.classList.add('statement-mathfield');
  st.innerHTML='<div class="rich mathblock-field" data-edit="mathblock" data-block="'+esc(b.id)+'" data-placeholder="Equação"></div>';
 }
 if(inline.block!=null&&it.statement?.[inline.block]?.type==='math')inline.block=null;
 const fields=articles.flatMap(a=>[...a.querySelectorAll('[data-edit]')]);
 for(const a of articles){a.draggable=false;a.classList.add('inline-editing');}
 // Tabelas do enunciado: cada célula vira um campo.
 if(it.kind==='question')for(const st of articles.flatMap(a=>[...a.querySelectorAll('.statement[data-stmt]')])){
  const b=it.statement[Number(st.dataset.stmt)],table=st.querySelector('table');
  if(b?.type!=='table'||!table)continue;
  table.classList.add('inline-table');
  table.dataset.edit='table';table.dataset.block=b.id;
  const rows=tableRows(b.content);
  [...table.rows].forEach((tr,r)=>[...tr.cells].forEach((td,c)=>{
   td.innerHTML=toEditor(rows[r]?.[c]??'');
   td.contentEditable='true';td.spellcheck=true;td.classList.add('inline-cell');
  }));
  table.dataset.original=tableValue(table);
 }
 for(const f of fields){
  const hy=fieldHyphenates(it,f);
  f.innerHTML=toEditor(fieldText(it,f)??'');
  chipify(f);
  if(hy){f.dataset.hyphenate='';f.lang='pt-BR';hyphenateField(f);}
  f.contentEditable='true';
  f.spellcheck=true;
  f.classList.add('inline-field');
  f.setAttribute('role','textbox');
  f.setAttribute('aria-label',f.dataset.placeholder||'Texto');
  f.dataset.original=fromEditor(f.innerHTML);
 }
 inline.height=inlineHeight();
 const {point,select,focus,fresh,edge}=inline;
 inline.point=null;inline.select=false;inline.focus=undefined;inline.fresh=false;inline.focusLock=false;inline.edge=null;
 markBlock();
 // Veio pelas setas da questão anterior/seguinte: cursor no começo (↓) ou no fim (↑) do texto.
 if(edge&&fields.length){
  const f=edge==='start'?fields[0]:fields.at(-1);
  f.scrollIntoView({block:'nearest'});placeCaret(f,edge==='start'?0:null);paintRibbon();return;
 }
 if(focus){
  const f=fields.find(f=>fieldKey(f)===focus.key);
  if(f){placeCaret(f,focus.offset);return;}
 }
 // Depois de mexer na tabela pela faixa, o cursor volta para a célula.
 if(pendingCell&&inline.block!=null){
  const table=pages.querySelector('[data-item="'+CSS.escape(inline.id)+'"] .statement[data-stmt="'+inline.block+'"] table');
  const cell=table?.rows[pendingCell.r]?.cells[pendingCell.c];
  pendingCell=null;
  if(cell){placeCaret(cell,null);paintRibbon();return;}
 }
 // Duplo clique numa equação (no texto ou abaixo dele): já abre a janela de edição.
 if(fresh&&point){
  const chip=document.elementFromPoint(point.x,point.y)?.closest?.('.inline-field .math-chip');
  if(chip)setTimeout(()=>{
   if(!inline)return;
   if(chip?.isConnected){const r=chip.getBoundingClientRect();expandChip(chip,point.x<r.left+r.width/2?'start':'end');}
  });
 }
 // Depois de uma mudança feita pela faixa, o cursor não volta para o texto.
 if(!fresh||inline.block!=null||!fields.length){paintRibbon();return;}
 if(point){
  const r=document.caretRangeFromPoint?.(point.x,point.y);
  const pos=!r&&document.caretPositionFromPoint?.(point.x,point.y);
  const node=r?.startContainer||pos?.offsetNode;
  const f=node&&fields.find(f=>f.contains(node));
  if(f){
   f.focus({preventScroll:true});
   const range=document.createRange();
   range.setStart(node,r?r.startOffset:pos.offset);range.collapse(true);
   const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
   return;
  }
 }
 const first=fields[0];
 placeCaret(first,null);
 if(select){getSelection().selectAllChildren(first);}
}
pages.addEventListener('input',e=>{
 if(!e.target.closest?.('.inline-field,.inline-cell'))return;
 clearTimeout(inlineTimer);
 inlineTimer=setTimeout(commitInline,500);
 // Páginas ao vivo: se a questão mudou de altura, recompõe depois de uma pausa (o cursor fica onde estava).
 clearTimeout(relayoutTimer);
 relayoutTimer=setTimeout(()=>{
  if(!inline||e.isComposing)return;
  if(Math.abs(inlineHeight()-(inline.height||0))>2)render();
 },900);
});
let relayoutTimer=null;
const inlineHeight=()=>inline?[...pages.querySelectorAll('[data-item="'+CSS.escape(inline.id)+'"]')].reduce((sum,a)=>sum+a.getBoundingClientRect().height,0):0;
pages.addEventListener('focusin',e=>{
 if(inline&&e.target.classList?.contains('inline-field')&&(inline.block!=null||inline.optImage)){inline.block=null;inline.optImage=null;markBlock();paintRibbon();}
 const cell=e.target.closest?.('.inline-cell');
 if(inline&&cell){
  lastCell={r:cell.parentElement.rowIndex,c:cell.cellIndex};
  const st=cell.closest('.statement');
  if(inline.block!==Number(st.dataset.stmt)){inline.block=Number(st.dataset.stmt);markBlock();paintRibbon();}
 }
});
let lastCell=null,pendingCell=null;
// ↑/↓ no texto em edição: na primeira/última linha de um campo, passa para o campo de cima/baixo
// (enunciado, linhas de tabela, alternativas, subitens), mantendo a posição horizontal.
function caretRect(){
 const sel=getSelection();
 if(!sel.rangeCount)return null;
 const r=sel.getRangeAt(0).cloneRange();r.collapse(sel.focusNode===r.endContainer&&sel.focusOffset===r.endOffset?false:true);
 let rect=[...r.getClientRects()].pop();
 if(!rect||!rect.height){
  // Linha vazia ou campo vazio: usa o elemento no ponto do cursor (sem mexer no texto).
  const n=sel.focusNode,el=n.nodeType===1?(n.childNodes[sel.focusOffset]||n.childNodes[sel.focusOffset-1]||n):n.parentElement;
  rect=(el.nodeType===1?el:el.parentElement).getBoundingClientRect();
 }
 return rect;
}
// Retângulo do cursor mesmo quando o navegador não dá um (fim de linha, antes de quebra): usa o caractere ao lado.
function caretBox(){
 const sel=getSelection();if(!sel.rangeCount)return null;
 const n=sel.focusNode,o=sel.focusOffset;
 const r=document.createRange();r.setStart(n,o);r.collapse(true);
 let b=[...r.getClientRects()].pop();
 if(b&&b.height)return b;
 if(n.nodeType===3){
  const t=n.data;
  for(const [a,z] of [[o-1,o],[o,o+1]]){
   if(a<0||z>t.length||t.slice(a,z)==='\n')continue;
   r.setStart(n,a);r.setEnd(n,z);b=r.getBoundingClientRect();
   if(b.height)return b;
  }
 }
 // Encostado numa fórmula ou outro elemento: a linha dele.
 const skip=(x,d)=>{while(x?.nodeType===3&&!x.data.replace(/\u00ad/g,''))x=d<0?x.previousSibling:x.nextSibling;return x;};
 let el=n.nodeType===3?(o===0?skip(n.previousSibling,-1):null)||(o===n.data.length?skip(n.nextSibling,1):null):n.childNodes[o-1]||n.childNodes[o];
 if(el?.nodeType===3){const t=el.data,rr=document.createRange();const a=el===skip(n.previousSibling,-1)?Math.max(0,t.length-1):0;rr.setStart(el,a);rr.setEnd(el,Math.min(t.length,a+1));const e=rr.getBoundingClientRect();if(e.height)return e;}
 if(el?.nodeType===1){const e=el.getBoundingClientRect();if(e.height)return e;}
 return null;
}
const editSurfaces=()=>inlineFields().flatMap(f=>f.tagName==='TABLE'?[...f.rows]:[f]);
function caretAt(el,x,y){
 const r=document.caretRangeFromPoint?.(x,y);
 if(r&&el.contains(r.startContainer)){
  const target=r.startContainer.nodeType===1?r.startContainer.closest?.('.inline-field,.inline-cell'):r.startContainer.parentElement.closest('.inline-field,.inline-cell');
  (target||el).focus({preventScroll:true});
  const sel=getSelection();sel.removeAllRanges();sel.addRange(r);
  return true;
 }
 const p=document.caretPositionFromPoint?.(x,y);
 if(p&&el.contains(p.offsetNode)){
  el.closest('.inline-field,.inline-cell')?.focus({preventScroll:true});
  getSelection().collapse(p.offsetNode,p.offset);return true;
 }
 return false;
}
pages.addEventListener('keydown',e=>{
 if(!inline||(e.key!=='ArrowUp'&&e.key!=='ArrowDown')||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing)return;
 const field=e.target.closest?.('.inline-field,.inline-cell');
 if(!field)return;
 const sel=getSelection();if(!sel.isCollapsed)return;
 const caret=caretRect();if(!caret)return;
 const cs=getComputedStyle(field),fr=field.getBoundingClientRect(),k=pageScale(field);
 const line=(parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.3)*k;
 const up=e.key==='ArrowUp';
 // Saindo de uma equação centralizada aberta: vai para a linha de cima/de baixo do mesmo texto.
 const open=srcOf(sel.focusNode);
 if(open?.classList.contains('display')){
  let sib=up?open.previousSibling:open.nextSibling;
  while(sib?.nodeType===3&&!sib.data)sib=up?sib.previousSibling:sib.nextSibling;
  if(sib){
   e.preventDefault();
   const chip=collapseSrc(open)||null;
   let n=chip?(up?chip.previousSibling:chip.nextSibling):null;
   while(n?.nodeType===3&&!n.data&&(up?n.previousSibling:n.nextSibling))n=up?n.previousSibling:n.nextSibling;
   if(!up&&n?.nodeType===3&&n.data==='\n'&&n.nextSibling?.nodeType===3)n=n.nextSibling,n.data.startsWith('\n')||(n._skip=true);
   if(n?.nodeType===3){
    const at=up?(n.data.endsWith('\n')?n.data.length-1:n.data.length):(!n._skip&&n.data.startsWith('\n')?1:0);
    setCaret(n,at);
    // O navegador ajusta a seleção depois de redesenhar a linha: confirma a posição no quadro seguinte.
    requestAnimationFrame(()=>{if(n.isConnected)setCaret(n,Math.min(at,n.data.length));});
   }
   else if(chip){const m=document.createTextNode('');chip[up?'before':'after'](m);setCaret(m,0);}
   return;
  }
 }
 // Equação centralizada logo acima/abaixo, dentro do mesmo texto: o cursor entra nela (mostra o LaTeX).
 if(!open){
  const box=caretBox()||caret;
  let best=null,gap=Infinity;
  for(const c of field.querySelectorAll('.math-chip.display:not([data-preview])')){
   const r=c.getBoundingClientRect(),d=up?box.top-r.bottom:r.top-box.bottom;
   if(d>-2&&d<gap){gap=d;best=c;}
  }
  if(best&&gap<line*1.1){e.preventDefault();expandChip(best,up?'end':'start');return;}
 }
 const edge=up?caret.top-(fr.top+parseFloat(cs.paddingTop)*k)<line*.7:(fr.bottom-parseFloat(cs.paddingBottom)*k)-caret.bottom<line*.7;
 if(!edge)return;
 const list=editSurfaces(),here=field.classList.contains('inline-cell')?field.parentElement:field;
 const next=list[list.indexOf(here)+(up?-1:1)];
 // Equação abaixo do texto: o cursor entra direto no LaTeX dela.
 if(next?.dataset?.edit==='mathblock'){
  e.preventDefault();
  next.scrollIntoView({block:'nearest'});
  const chip=next.querySelector('.math-chip');
  if(chip)expandChip(chip,up?'end':'start');else placeCaret(next,0);
  return;
 }
 if(!next){
  // Fim do texto desta questão: continua editando a questão (ou bloco de texto) vizinha.
  const items=doc().items,i=items.findIndex(x=>x.id===inline.id);
  let k=i+(up?-1:1);
  while(items[k]&&!canInline(items[k]))k+=up?-1:1;
  if(!items[k])return;
  e.preventDefault();
  startInline(items[k].id,{edge:up?'end':'start'});
  return;
 }
 e.preventDefault();
 let el=next;
 const x=caret.left+1;
 if(next.tagName==='TR'){
  const cells=[...next.cells];
  el=cells.find(c=>{const r=c.getBoundingClientRect();return x>=r.left&&x<=r.right;})||cells.reduce((a,c)=>Math.abs(c.getBoundingClientRect().left-x)<Math.abs(a.getBoundingClientRect().left-x)?c:a,cells[0]);
 }
 el.scrollIntoView({block:'nearest'});
 const r=el.getBoundingClientRect(),ecs=getComputedStyle(el);
 const tx=Math.max(r.left+1,Math.min(r.right-2,x));
 const ty=up?r.bottom-parseFloat(ecs.paddingBottom)*k-Math.min(line/2,r.height/2):r.top+parseFloat(ecs.paddingTop)*k+Math.min(line/2,r.height/2);
 if(!caretAt(el,tx,ty))placeCaret(el,up?null:0);
});
// Clique numa imagem, tabela ou fórmula da questão em edição: seleciona o bloco.
pages.addEventListener('click',e=>{
 if(!inline||e.target.closest('.inline-field,.inline-cell,.img-handle,.crop-stage'))return;
 const ob=e.target.closest('.option-block');
 if(ob&&ob.closest('[data-item]')?.dataset.item===inline.id&&!e.target.closest('.letter,.opt-delete')){
  inline.block=null;inline.optImage={o:Number(ob.closest('.answer-option').dataset.option),b:Number(ob.dataset.optBlock)};
  document.activeElement?.blur?.();
  markBlock();paintRibbon();return;
 }
 const st=e.target.closest('.statement:not(.statement-text)');
 if(!st||st.closest('[data-item]')?.dataset.item!==inline.id)return;
 inline.block=Number(st.dataset.stmt);inline.optImage=null;
 document.activeElement?.blur?.();
 markBlock();paintRibbon();
 // Equação abaixo do texto: um clique seleciona; dois cliques abrem o editor.
 if(e.detail===2&&inlineItem()?.statement[inline.block]?.type==='math')openFormula({mode:'block',edit:inline.block});
 if(e.detail===2&&inlineItem()?.statement[inline.block]?.type==='table')tableDialog(inline.block);
});
pages.addEventListener('focusout',e=>{
 if(e.target.classList?.contains('inline-field')||e.target.classList?.contains('inline-cell'))commitInline();
});
pages.addEventListener('keydown',e=>{
 const cell=e.target.closest?.('.inline-cell');
 if(cell&&e.key==='Enter'&&!e.shiftKey){
  e.preventDefault();e.stopPropagation();
  const below=cell.closest('table').rows[cell.parentElement.rowIndex+1]?.cells[cell.cellIndex];
  if(below)placeCaret(below,null);
  return;
 }
 if(cell&&e.key==='Escape'){e.preventDefault();finishInline();return;}
 const field=e.target.closest?.('.inline-field');
 if(!field||!inline)return;
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finishInline();return;}
 if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey){
  // Enter numa alternativa cria a próxima; em título e subtítulo, conclui.
  if(field.dataset.edit==='option'){
   // O número de alternativas é fixo (painel): Enter só passa para a próxima.
   e.preventDefault();e.stopPropagation();
   const all=inlineFields().filter(f=>f.dataset.edit==='option'),next=all[all.indexOf(field)+1];
   if(next)placeCaret(next,null);
   return;
  }
  if(['H2','H3'].includes(field.tagName)){e.preventDefault();e.stopPropagation();finishInline();}
 }
});
// Clique fora da questão em edição conclui; dois cliques numa questão ou texto (folha ou lista) começam a edição.
// Usa o mousedown porque a folha pode ser redesenhada entre os dois cliques.
let lastDown={};
document.addEventListener('mousedown',e=>{
 // Cabeçalho: dois cliques editam o texto do campo direto na folha.
 const headerField=!preview&&e.button===0&&e.target.closest?.('#pages [data-document-field]');
 if(headerField){
  if(e.target.closest('[data-header-text][contenteditable]'))return;
  if(inline)finishInline({defer:true});
  const key='header:'+headerField.dataset.documentField,now=Date.now();
  if(lastDown.id===key&&now-lastDown.time<450){lastDown={};e.preventDefault();startHeaderEdit(headerField,{x:e.clientX,y:e.clientY});return;}
  lastDown={id:key,time:now};
  return;
 }
 const node=e.target.closest?.('#pages [data-item], #nav [data-select]');
 const picked=node?.dataset.item||node?.dataset.select||null;
 if(inline&&picked!==inline.id&&!e.target.closest('#ribbon,dialog,.fmt-more,#formula-panel,.math-peek'))finishInline({defer:true});
 if(!picked||preview||e.button!==0||(inline&&inline.id===picked)){lastDown={};return;}
 const now=Date.now();
 if(lastDown.id===picked&&now-lastDown.time<450&&canInline(doc().items.find(i=>i.id===picked))){
  lastDown={};
  e.preventDefault();
  startInline(picked,{point:node.closest('#pages')?{x:e.clientX,y:e.clientY}:null});
  return;
 }
 lastDown={id:picked,time:now};
},true);
// Cabeçalho selecionado (destacado) e editado na folha, como as questões.
let headerSelected=false;
function paintHeaderSelection(){
 const on=headerSelected&&!selected&&!preview;
 for(const el of pages.querySelectorAll('.paper-header'))el.classList.toggle('selected',on);
}
function selectHeader(){
 if(inline)finishInline({silent:true});
 selected=null;headerSelected=true;
 navigator();inspector();paintRibbon();paintStatus();
 for(const el of pages.querySelectorAll('.sheet-item.selected'))el.classList.remove('selected');
 paintHeaderSelection();
 paintOptionDelete();
}
function startHeaderEdit(fieldEl,point){
 const name=fieldEl.dataset.documentField;
 const el=fieldEl.querySelector('[data-header-text]');
 if(!headerSelected||selected)selectHeader();
 if(!el){
  // Data, imagem e campos sem texto: vai para o campo no painel.
  const input=get('#properties')?.elements.namedItem(name);
  if(input){input.focus();if(input.type==='date')input.showPicker?.();}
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
function selectItem(itemId){
 if(itemId)headerSelected=false;
 selected=itemId;
 navigator();
 inspector();
 paintRibbon();
 paintStatus();
 for(const el of pages.querySelectorAll('.sheet-item.selected'))el.classList.remove('selected');
 if(itemId)for(const el of pages.querySelectorAll('[data-item="'+CSS.escape(itemId)+'"]'))el.classList.add('selected');
 paintHeaderSelection();
 paintOptionDelete();
}
function focusedOptionId(){
 const f=document.activeElement;
 return f?.classList?.contains('inline-field')&&f.dataset.edit==='option'?f.dataset.optionId:null;
}
// Altera o item atual (em edição ou selecionado) e redesenha, mantendo o cursor onde estava.
function mutateItem(edit,focus){
 const target=inline?.id||selected;
 if(!target)return;
 // Foco pedido explicitamente (ex.: bloco recém-inserido) não é trocado pelo cursor antigo durante a paginação.
 if(inline){commitInline();inline.focus=focus===undefined?currentFocus():focus;inline.focusLock=Boolean(focus);}
 mutate((d,s)=>{const it=d.items.find(i=>i.id===target);if(it)edit(it,s);});
}


// Bloco do enunciado em que se está trabalhando (texto com o cursor, ou imagem/tabela/fórmula clicada).
function currentStatementIndex(){
 const it=inlineItem()||item();
 if(it?.kind!=='question')return null;
 const f=document.activeElement;
 if(f?.classList?.contains('inline-field')&&f.dataset.edit==='statement'){
  const i=it.statement.findIndex(b=>b.id===f.dataset.block);
  if(i>=0)return i;
 }
 return inline?.block!=null&&inline.block<it.statement.length?inline.block:null;
}
function markBlock(){
 for(const el of pages.querySelectorAll('.statement.block-current,.option-block.block-current'))el.classList.remove('block-current');
 for(const el of pages.querySelectorAll('.img-handle,.crop-stage,.blk-grip'))el.remove();
 // Alça para arrastar figuras, equações e tabelas do enunciado (a tabela só se move por ela).
 if(inline)for(const st of pages.querySelectorAll('[data-item="'+CSS.escape(inline.id)+'"] .statement[data-stmt]:not(.statement-text)'))st.insertAdjacentHTML('afterbegin','<span class="blk-grip" title="Arraste para mover" aria-hidden="true">⠿</span>');
 for(const el of pages.querySelectorAll('.asset-picture.cropping')){el.classList.remove('cropping');const f=el.querySelector('.crop');if(f)f.style.visibility='';}
 if(cropMode&&(inline?.id!==cropMode.id||imageKey()!==cropMode.key))cropMode=null;
 if(inline?.block==null&&!inline?.optImage)return;
 const sel=inline.optImage?'.answer-option[data-option="'+inline.optImage.o+'"] .option-block[data-opt-block="'+inline.optImage.b+'"]':'.statement[data-stmt="'+inline.block+'"]';
 for(const el of pages.querySelectorAll('[data-item="'+CSS.escape(inline.id)+'"] '+sel)){
  el.classList.add('block-current');
  const pic=el.querySelector('.asset-picture');
  if(!pic)continue;
  if(cropMode)startCropView(pic);
  else pic.insertAdjacentHTML('beforeend',['nw','n','ne','e','se','s','sw','w'].map(h=>'<span class="img-handle h-'+h+'" data-h="'+h+'" title="'+(h.length===2?'Arraste para mudar o tamanho (mantém a proporção)':h==='n'||h==='s'?'Arraste para mudar a altura':'Arraste para mudar a largura')+'" aria-hidden="true"></span>').join(''));
 }
 paintImageSize();
}
// ---- Imagem: largura, altura e corte ----
// O tamanho guardado é a largura (% da largura do texto) e heightScale (1 = proporção original).
// O corte (cropTop/Right/Bottom/Left em % da imagem original) remove de fato a área cortada.
let cropMode=null;
const CSS_CM=96/2.54;
const pageScale=el=>{const sheet=el.closest('.sheet')||el;return sheet.getBoundingClientRect().width/(sheet.offsetWidth||1)||1;};
// Onde está a imagem selecionada: um bloco do enunciado ({stmt}) ou de uma alternativa ({o,b}).
const imageKey=()=>inline?.optImage?'o'+inline.optImage.o+':'+inline.optImage.b:inline?.block!=null?'s'+inline.block:null;
const blockAt=(q,at)=>at?.stmt!=null?q.statement?.[at.stmt]:q.options?.[at?.o]?.content?.[at?.b];
const currentImage=()=>{
 const it=inlineItem();
 if(it?.kind!=='question')return null;
 const at=inline.optImage?{o:inline.optImage.o,b:inline.optImage.b}:inline.block!=null?{stmt:inline.block}:null;
 const b=at&&blockAt(it,at);
 if(b?.type!=='image')return null;
 const sel=at.stmt!=null?'.statement[data-stmt="'+at.stmt+'"]':'.answer-option[data-option="'+at.o+'"] .option-block[data-opt-block="'+at.b+'"]';
 const pic=pages.querySelector('[data-item="'+CSS.escape(inline.id)+'"] '+sel+' .asset-picture');
 return {it,at,b,pic,asset:store.data.assets.find(a=>a.id===b.assetId)};
};
// Remove a imagem da alternativa selecionada (Delete ou botão na faixa).
function removeOptionImage(){
 const cur=currentImage();
 if(!cur||cur.at.stmt!=null)return false;
 const {o,b}=cur.at;
 inline.optImage=null;
 mutateItem(q=>{q.options[o]?.content.splice(b,1);if(!q.options[o].content.some(x=>x.type==='text'))q.options[o].content.unshift(block('text',''));},null);
 notice='Imagem da alternativa '+letters(o)+' removida. Ctrl+Z desfaz.';
 return true;
}
// Imagens antigas não guardavam o tamanho original: lê da própria <img>.
const naturalSize=(asset,pic)=>{
 if(asset?.width&&asset?.height)return {width:asset.width,height:asset.height};
 const img=pic?.querySelector('img');
 return img?.naturalWidth?{width:img.naturalWidth,height:img.naturalHeight}:null;
};
const cropFractions=b=>{
 const f=n=>Math.max(0,Math.min(90,Number(n)||0))/100;
 let t=f(b.cropTop),r=f(b.cropRight),bo=f(b.cropBottom),l=f(b.cropLeft);
 if(l+r>.9)r=Math.max(0,.9-l);
 if(t+bo>.9)bo=Math.max(0,.9-t);
 return {t,r,b:bo,l};
};
function mutateImage(at,edit,size){
 mutateItem((q,s)=>{
  const b=blockAt(q,at);if(!b)return;
  edit(b);
  const a=s.assets.find(a=>a.id===b.assetId);
  if(a&&size&&!(a.width&&a.height)){a.width=size.width;a.height=size.height;}
 },null);
}
function paintImageSize(){
 const w=get('#rb-img-w'),h=get('#rb-img-h');
 if(!w||!h)return;
 const cur=currentImage();
 const box=cur?.pic?.querySelector('.crop');
 if(!box)return;
 const k=pageScale(box),r=box.getBoundingClientRect();
 if(document.activeElement!==w)w.value=(r.width/k/CSS_CM).toFixed(2).replace('.',',');
 if(document.activeElement!==h)h.value=(r.height/k/CSS_CM).toFixed(2).replace('.',',');
}
const readCm=v=>Number(String(v).replace(',','.'));
// Caixa de Largura/Altura da barra (em cm, como no Word).
function setImageSize(dim,cm){
 const cur=currentImage();
 const box=cur?.pic?.querySelector('.crop');
 if(!cur||!box||!(cm>0))return paintImageSize();
 const size=naturalSize(cur.asset,cur.pic);
 const k=pageScale(box),r=box.getBoundingClientRect();
 const W=r.width/k,H=r.height/k,avail=cur.pic.parentElement.getBoundingClientRect().width/k;
 const lock=cur.b.lockRatio!==false,px=cm*CSS_CM,stretch=Number(cur.b.heightScale)||1;
 let newW=W,newStretch=stretch;
 if(dim==='w'){newW=px;if(!lock)newStretch=stretch*W/px;}
 else{if(lock)newW=W*px/H;else newStretch=stretch*px/H;}
 const percent=Math.max(5,Math.min(100,newW/avail*100));
 if(percent!==newW/avail*100&&lock&&dim==='h')notice='A imagem não pode passar da largura do texto.';
 mutateImage(cur.at,b=>{b.widthPercent=Math.round(percent*10)/10;b.heightScale=Math.max(.1,Math.min(10,newStretch));if(b.heightScale===1)delete b.heightScale;},size);
}
// Alças da imagem: cantos mudam o tamanho mantendo a proporção; laterais mudam só a largura; topo/base só a altura.
pages.addEventListener('pointerdown',e=>{
 const handle=e.target.closest('.img-handle');
 if(!handle||!inline)return;
 e.preventDefault();e.stopPropagation();
 const cur=currentImage();if(!cur?.pic)return;
 const {pic,at,b}=cur,size=naturalSize(cur.asset,pic);
 if(!size)return;
 // Garante a caixa exata (com proporção) para poder esticar.
 if(!pic.querySelector('.crop-exact')){
  pic.querySelector('.crop')?.remove();
  pic.insertAdjacentHTML('afterbegin',imageFrame(b,{...cur.asset,...size}));
 }
 const box=pic.querySelector('.crop'),k=pageScale(pic);
 const r0=box.getBoundingClientRect(),avail=pic.parentElement.getBoundingClientRect().width/k;
 const W=r0.width/k,H=r0.height/k,x0=e.clientX,y0=e.clientY,h=handle.dataset.h;
 const centered=pic.style.marginInline==='auto';
 const stretch=Number(b.heightScale)||1;
 let next=null;
 handle.setPointerCapture?.(e.pointerId);
 document.body.classList.add('img-resizing');
 const moveTo=ev=>{
  const dx=(ev.clientX-x0)/k*(h.includes('w')?-1:1)*(centered?2:1),dy=(ev.clientY-y0)/k*(h.includes('n')?-1:1);
  let w=W,ht=H;
  if(h.length===2){
   // Cantos: proporção mantida, segue o maior deslocamento.
   const sc=Math.max((W+dx)/W,(H+dy)/H);
   w=W*sc;ht=H*sc;
  }else if(h==='e'||h==='w')w=W+dx;
  else ht=H+dy;
  w=Math.max(avail*.05,Math.min(avail,w));ht=Math.max(8,ht);
  if(h.length===2)ht=w*H/W;
  next={percent:w/avail*100,stretch:stretch*(ht/H)/(w/W)};
  pic.style.width=next.percent+'%';
  box.style.aspectRatio=w+' / '+ht;
  handle.dataset.size=(w/CSS_CM).toFixed(1).replace('.',',')+' × '+(ht/CSS_CM).toFixed(1).replace('.',',')+' cm';
 };
 const stop=()=>{
  window.removeEventListener('pointermove',moveTo);
  window.removeEventListener('pointerup',stop);
  document.body.classList.remove('img-resizing');
  if(next)mutateImage(at,x=>{
   x.widthPercent=Math.round(next.percent*10)/10;
   const st=Math.max(.1,Math.min(10,next.stretch));
   if(Math.abs(st-1)<.005)delete x.heightScale;else x.heightScale=Math.round(st*1000)/1000;
  },size);
 };
 window.addEventListener('pointermove',moveTo);
 window.addEventListener('pointerup',stop);
});
// Ferramenta Cortar: mostra a imagem inteira, com a parte cortada esmaecida, e alças pretas para ajustar.
function toggleCrop(on=!cropMode){
 const cur=currentImage();
 if(on&&cur?.pic){
  const size=naturalSize(cur.asset,cur.pic);
  if(!size){notice='Aguarde a imagem carregar para cortar.';render();return;}
  cropMode={id:inline.id,key:imageKey(),size,crop:cropFractions(cur.b)};
  markBlock();paintRibbon();
 }else if(cropMode)applyCrop();
}
function startCropView(pic){
 const cur=currentImage();if(!cur)return;
 const {t,r,b,l}=cropMode.crop,fw0=1-cropFractions(cur.b).l-cropFractions(cur.b).r;
 const size=cropMode.size,stretch=Number(cur.b.heightScale)||1;
 // Largura da imagem inteira, mantendo a escala atual da parte visível.
 cropMode.fullPercent=100/fw0;
 cropMode.base={...cropFractions(cur.b)};
 const ratio=size.height/size.width*stretch;
 const frame=pic.querySelector('.crop');
 frame.style.visibility='hidden';
 const stage=document.createElement('div');
 stage.className='crop-stage';
 stage.style.cssText='width:'+(100/fw0)+'%;aspect-ratio:1 / '+ratio+';left:'+(-cropMode.base.l/fw0*100)+'%;top:0';
 const src=esc(pic.querySelector('img')?.src||''),filter=cur.b.gray?' style="filter:grayscale(1)"':'';
 stage.innerHTML='<img class="crop-dim" src="'+src+'" alt=""'+filter+'><img class="crop-lit" src="'+src+'" alt=""'+filter+'><div class="crop-box">'+['nw','n','ne','e','se','s','sw','w'].map(h=>'<span class="crop-handle c-'+h+'" data-c="'+h+'"></span>').join('')+'</div>';
 pic.classList.add('cropping');
 pic.append(stage);
 // Alinha verticalmente: o topo visível continua no mesmo lugar.
 const fh0=1-cropMode.base.t-cropMode.base.b;
 stage.style.top=(-cropMode.base.t/fh0*frame.getBoundingClientRect().height/pageScale(pic))+'px';
 paintCropBox();
}
function paintCropBox(){
 const box=pages.querySelector('.crop-stage .crop-box');
 if(!box)return;
 const {t,r,b,l}=cropMode.crop;
 Object.assign(box.style,{left:l*100+'%',top:t*100+'%',right:r*100+'%',bottom:b*100+'%'});
 const lit=box.parentElement.querySelector('.crop-lit');
 if(lit)lit.style.clipPath='inset('+[t,r,b,l].map(n=>n*100+'%').join(' ')+')';
}
pages.addEventListener('pointerdown',e=>{
 const handle=e.target.closest('.crop-handle');
 const stage=e.target.closest('.crop-stage');
 if(!cropMode||!stage)return;
 e.preventDefault();e.stopPropagation();
 const rect=stage.getBoundingClientRect(),c0={...cropMode.crop},x0=e.clientX,y0=e.clientY;
 const h=handle?.dataset.c||'move';
 const moveTo=ev=>{
  const dx=(ev.clientX-x0)/rect.width,dy=(ev.clientY-y0)/rect.height,c={...c0};
  const min=.05;
  if(h==='move'){
   const mx=Math.max(-c0.l,Math.min(c0.r,dx)),my=Math.max(-c0.t,Math.min(c0.b,dy));
   c.l=c0.l+mx;c.r=c0.r-mx;c.t=c0.t+my;c.b=c0.b-my;
  }else{
   if(h.includes('w'))c.l=Math.max(0,Math.min(1-c0.r-min,c0.l+dx));
   if(h.includes('e'))c.r=Math.max(0,Math.min(1-c0.l-min,c0.r-dx));
   if(h.includes('n'))c.t=Math.max(0,Math.min(1-c0.b-min,c0.t+dy));
   if(h.includes('s'))c.b=Math.max(0,Math.min(1-c0.t-min,c0.b-dy));
  }
  cropMode.crop=c;paintCropBox();
 };
 const stop=()=>{window.removeEventListener('pointermove',moveTo);window.removeEventListener('pointerup',stop);};
 window.addEventListener('pointermove',moveTo);
 window.addEventListener('pointerup',stop);
},true);
function applyCrop(cancel=false){
 const mode=cropMode;cropMode=null;
 if(!mode)return;
 const cur=currentImage();
 if(cancel||!cur){markBlock();paintRibbon();return;}
 const {t,r,b,l}=mode.crop,base=mode.base;
 const same=['t','r','b','l'].every(k=>Math.abs(mode.crop[k]-base[k])<.001);
 if(same){markBlock();paintRibbon();return;}
 // Mantém a escala: a largura visível muda na mesma proporção do corte.
 const oldW=Number(cur.b.widthPercent)||70,fw0=1-base.l-base.r,fw=1-l-r;
 let percent=oldW*fw/fw0;
 if(percent>100)percent=100;
 const round=n=>Math.round(n*1000)/10;
 mutateImage(cur.at,x=>{
  x.cropTop=round(t);x.cropRight=round(r);x.cropBottom=round(b);x.cropLeft=round(l);
  x.widthPercent=Math.max(5,Math.round(percent*10)/10);
 },mode.size);
 notice='Imagem cortada. Ctrl+Z desfaz.';
}
document.addEventListener('keydown',e=>{
 if(!cropMode)return;
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();applyCrop(true);}
 else if(e.key==='Enter'){e.preventDefault();e.stopPropagation();applyCrop();}
},true);
// Clicar fora da imagem conclui o corte.
document.addEventListener('pointerdown',e=>{
 if(cropMode&&!e.target.closest('.crop-stage,#rb-crop,#ribbon'))applyCrop();
},true);
const focusedSubitem=()=>{
 const f=document.activeElement;
 return f?.classList?.contains('inline-field')&&f.dataset.edit==='subitem'?Number(f.dataset.index):null;
};
function insertGroup(enabled=true){
 const kinds=[['text','plus','Texto','Novo parágrafo de texto no enunciado'],['image','image','Imagem','Imagem do computador. Com o cursor numa alternativa, a figura entra na alternativa. Também dá para colar com Ctrl+V ou arrastar para a folha'],['table','layout','Tabela','Tabela no enunciado'],['math','wand','Equação','Equação numa linha própria, centralizada (ou no meio do texto)'],['support','notebook','Motivador','Texto motivador em caixa, logo depois do título "Questão N" (se já houver um, entra depois do bloco atual)']];
 return kinds.map(([type,ic,name,title])=>ribbonButton('rb-insert',icon(ic)+'<span>'+name+'</span>',type==='support'?title:title+' — entra depois do bloco atual','data-type="'+type+'"'+(enabled?'':' disabled'))).join('');
}
// Grupos que aparecem conforme o que está selecionado: bloco do enunciado ou subitem.
const imageRibbonBody=b=>ribbonButton('rb-crop',icon('crop')+'<span class="rb-text">'+(cropMode?'Concluir':'Cortar')+'</span>',cropMode?'Concluir o corte (Enter). Esc cancela.':'Cortar a imagem: arraste as alças pretas','id="rb-crop" aria-pressed="'+!!cropMode+'"')+
   '<div class="rb-size"><label class="rb-field" title="Largura da imagem em centímetros">Largura <input id="rb-img-w" type="text" inputmode="decimal" class="rb-cm"> cm</label><label class="rb-field" title="Altura da imagem em centímetros">Altura <input id="rb-img-h" type="text" inputmode="decimal" class="rb-cm"> cm</label></div>'+
   '<div class="rb-size"><label class="rb-field rb-check" title="Ao mudar largura ou altura, a outra acompanha"><input id="rb-img-lock" type="checkbox"'+(b.lockRatio!==false?' checked':'')+'> Proporção</label>'+
   ribbonButton('rb-img-reset','<span class="rb-text">Restaurar</span>','Desfazer corte e distorção (volta à proporção original)',(b.heightScale&&b.heightScale!==1)||b.cropTop||b.cropRight||b.cropBottom||b.cropLeft?'':'disabled')+'</div>'+
   '<label class="rb-field rb-stack" title="Descrição da imagem (para leitores de tela)">Descrição <input id="rb-img-alt" type="text" class="rb-alt" value="'+esc(b.alt??'')+'"></label>';
function contextGroups(it){
 if(it?.kind!=='question'||!inline)return '';
 let out='';
 const index=currentStatementIndex();
 const b=index!=null?it.statement[index]:null;
 if(b){
  const last=it.statement.length-1;
  const move=ribbonButton('rb-stmt-up','↑','Subir este bloco',index===0?'disabled':'')+ribbonButton('rb-stmt-down','↓','Descer este bloco',index===last?'disabled':'')+ribbonButton('rb-stmt-remove',icon('trash'),'Remover este bloco do enunciado',it.statement.length===1?'disabled':'');
  let body='';
  if(b.type==='image')body=imageRibbonBody(b);
  else if(b.type==='table')body=ribbonButton('rb-table',icon('plus')+'<span>Linha</span>','Inserir linha abaixo da célula atual','data-op="row+"')+ribbonButton('rb-table',icon('plus')+'<span>Coluna</span>','Inserir coluna à direita da célula atual','data-op="col+"')+ribbonButton('rb-table','<span class="rb-text">− lin</span>','Excluir a linha da célula atual','data-op="row-"')+ribbonButton('rb-table','<span class="rb-text">− col</span>','Excluir a coluna da célula atual','data-op="col-"')+ribbonButton('rb-edit-table',icon('pencil'),'Editar a tabela como texto (colunas separadas por |)');
  else if(b.type==='math')body=ribbonButton('rb-math-edit',icon('pencil')+'<span>Editar</span>','Abrir o editor de equação (ou clique na equação)');
  if(b.type==='support')body='<label class="rb-field" title="Fonte do texto (autor, obra, site, data). Aparece abaixo da caixa, à direita.">Fonte <input id="rb-support-source" type="text" class="rb-alt" data-block="'+esc(b.id)+'" placeholder="Autor, obra, ano" value="'+esc(b.source??'')+'"></label>';
  const name={text:'Texto do enunciado',image:'Imagem do enunciado',table:'Tabela do enunciado',math:'Equação',support:'Texto motivador'}[b.type]||'Bloco do enunciado';
  if(b.type!=='text'||it.statement.length>1)out+=rbGroup(name,body+move,' rb-context');
 }
 // Imagem dentro de uma alternativa.
 const oi=inline.optImage,ob=oi&&it.options?.[oi.o]?.content?.[oi.b];
 if(ob?.type==='image')out+=rbGroup('Imagem da alternativa '+letters(oi.o),imageRibbonBody(ob)+ribbonButton('rb-opt-img-remove',icon('trash'),'Remover a imagem da alternativa (Delete)'),' rb-context');
 const sub=focusedSubitem();
 if(sub!=null&&it.subitems?.[sub]){
  const si=it.subitems[sub];
  out+=rbGroup('Subitem '+letters(sub),'<label class="rb-field">Pts <input id="rb-sub-points" type="number" min="0" step="0.1" value="'+esc(si.points)+'"></label><label class="rb-field">Linhas <input id="rb-sub-lines" type="number" min="0" max="35" step="1" value="'+esc(si.lines??1)+'"></label>',' rb-context');
 }
 return out;
}
const latexSnippets=[
 ['\\frac{a}{b}','<sup>a</sup>⁄<sub>b</sub>','Fração'],['\\sqrt{x}','√x','Raiz quadrada'],['x^{2}','x²','Potência'],['x_{i}','xᵢ','Índice'],
 ['\\cdot','·','Multiplicação (ponto)'],['\\times','×','Multiplicação (×)'],['\\div','÷','Divisão'],['\\pm','±','Mais ou menos'],
 ['\\approx','≈','Aproximadamente'],['\\neq','≠','Diferente'],['\\leq','≤','Menor ou igual'],['\\geq','≥','Maior ou igual'],
 ['\\Delta','Δ','Delta'],['\\Omega','Ω','Ômega (ohm)'],['\\mu','µ','Mi (micro)'],['\\pi','π','Pi'],
 ['\\alpha','α','Alfa'],['\\beta','β','Beta'],['\\theta','θ','Teta'],['\\lambda','λ','Lambda'],
 ['\\varphi','φ','Fi (ângulo de fase)'],['\\omega','ω','Ômega minúsculo'],['^{\\circ}','°','Grau'],['\\infty','∞','Infinito'],
 ['\\sum_{i=1}^{n}','Σ','Somatório'],['\\overline{x}','x̄','Barra (média, negação)'],['\\text{ V}','V','Texto/unidade dentro da fórmula'],['\\left( x \\right)','( )','Parênteses que crescem']
];
// Prévia da fórmula na folha enquanto digita na faixa.
function previewMath(value){
 const at=currentStatementIndex(),it=inlineItem();
 if(at==null||it?.statement[at]?.type!=='math')return;
 for(const st of pages.querySelectorAll('[data-item="'+CSS.escape(it.id)+'"] .statement[data-stmt="'+at+'"]')){
  try{st.innerHTML=renderBlock({...it.statement[at],content:value},store.data);}catch{}
 }
}
// ---- Fórmulas: no meio do texto (bloco único no campo) ou equação abaixo, com janela de edição ao lado ----
// ---- Matemática direto no texto ----
// $…$ digitado vira fórmula assim que o segundo $ é digitado; $$…$$, fórmula centralizada.
// O cursor que entra numa fórmula (setas, Backspace, Delete ou clique) mostra o LaTeX ali mesmo, para editar;
// ao sair, ela é desenhada de novo. Fora das fórmulas, atalhos viram símbolos (\alpha → α, -> → →, x^2 → x²),
// e ao digitar \ aparece uma lista de comandos.
function chipify(f){
 const walker=document.createTreeWalker(f,NodeFilter.SHOW_TEXT);
 const nodes=[];
 while(walker.nextNode()){const n=walker.currentNode;if(/[$\\]/.test(n.data)&&!n.parentElement.closest('.math-chip,.math-src'))nodes.push(n);}
 for(const node of nodes){
  const parts=splitMath(node.data.replace(/\u00ad/g,''));
  if(!parts.some(p=>p.tex!=null))continue;
  const frag=document.createDocumentFragment();
  for(const p of parts)frag.append(p.tex!=null?makeChip(p.tex,p.display):document.createTextNode(p.text));
  node.replaceWith(frag);
 }
}
function makeChip(tex,display=false){
 const chip=document.createElement('span');
 chip.className='math-chip'+(display?' display':'');chip.contentEditable='false';chip.dataset.tex=tex;
 if(display)chip.dataset.display='';
 chip.title='Clique para editar o LaTeX';
 try{chip.innerHTML=mathHtml(tex,display);}catch{chip.textContent=tex;}
 return chip;
}
const setCaret=(node,offset)=>{const r=document.createRange();r.setStart(node,offset);r.collapse(true);const s=getSelection();s.removeAllRanges();s.addRange(r);};
// Fórmula → LaTeX editável no lugar (where: 'start' = logo depois do $ de abertura; 'end' = antes do de fechamento).
function expandChip(chip,where='end'){
 const d=chip.dataset.display!=null?'$$':'$';
 const span=document.createElement('span');
 span.className='math-src'+(d==='$$'?' display':'');
 span.textContent=d+chip.dataset.tex+d;
 chip.replaceWith(span);
 const t=span.firstChild;
 span.closest('.inline-field')?.focus({preventScroll:true});
 setCaret(t,where==='start'?d.length:where==='all'?t.data.length:t.data.length-d.length);
 return span;
}
// LaTeX editável → fórmula de novo (ou texto comum, se o $ foi apagado).
function collapseSrc(span){
 const parts=splitMath(span.textContent.replace(/\u00ad/g,''));
 const frag=document.createDocumentFragment();
 let first=null;
 for(const p of parts){const n=p.tex?makeChip(p.tex,p.display):document.createTextNode(p.text??'');if(p.tex&&!first)first=n;frag.append(n);}
 span.replaceWith(frag);
 return first;
}
const srcOf=node=>(node?.nodeType===1?node:node?.parentElement)?.closest?.('.math-src')||null;
// Fórmula encostada no cursor: antes (dir<0) ou depois (dir>0).
function chipBeside(dir){
 const sel=getSelection();
 if(!sel.rangeCount||!sel.isCollapsed)return null;
 let node=sel.focusNode,off=sel.focusOffset,c=null;
 if(!node?.parentElement?.closest?.('.inline-field')&&!node?.classList?.contains('inline-field'))return null;
 if(node.nodeType===3){
  const data=node.data.replace(/\u00ad/g,'');
  const plain=node.data.slice(0,off).replace(/\u00ad/g,'').length;
  if(dir<0?plain>0:plain<data.length)return null;
  c=dir<0?node.previousSibling:node.nextSibling;
 }else c=dir<0?node.childNodes[off-1]:node.childNodes[off];
 while(c&&c.nodeType===3&&!c.data.replace(/\u00ad/g,''))c=dir<0?c.previousSibling:c.nextSibling;
 return c?.classList?.contains('math-chip')&&c.dataset.preview==null?c:null;
}
// Fonte de fórmula que o cursor deixou: volta a ser fórmula.
document.addEventListener('selectionchange',()=>{
 if(!inline)return;
 const sel=getSelection();
 let here=srcOf(sel.focusNode);
 // Cursor encostado no $ de fora (fim ou começo da fonte): já está fora da fórmula, que volta a ser desenhada.
 if(here&&sel.isCollapsed){
  const r=document.createRange();r.selectNodeContents(here);r.setEnd(sel.focusNode,sel.focusOffset);
  const pos=r.toString().length,whole=here.textContent,parts=splitMath(whole.replace(/\u00ad/g,''));
  // Entre os dois $ de $$ também conta como fora (não dá para escrever ali).
  const d=parts[0]?.display?2:1,atStart=pos<=d-1,atEnd=pos>=whole.length-(d-1);
  if(parts.length===1&&parts[0].tex&&(atStart||atEnd)){
   const mark=document.createTextNode('');
   here[atStart?'before':'after'](mark);
   collapseSrc(here);setCaret(mark,0);here=null;
  }
 }
 for(const span of pages.querySelectorAll('.inline-field .math-src'))if(span!==here)collapseSrc(span);
 paintMathMenu();paintPeek();
});
// ---- Prévia da fórmula enquanto se edita o LaTeX no texto ----
let peek=null;
function paintPeek(){
 const sel=getSelection(),span=inline?srcOf(sel.focusNode):null;
 if(!span||!span.isConnected){if(peek)peek.hidden=true;return;}
 if(!peek){
  peek=document.createElement('div');peek.className='math-peek';peek.setAttribute('aria-live','polite');
  peek.addEventListener('mousedown',e=>e.preventDefault());
  peek.addEventListener('click',e=>{if(e.target.closest('[data-peek=visual]'))openVisualFromSrc();});
  document.body.append(peek);
 }
 const text=span.textContent.replace(/\u00ad/g,''),parts=splitMath(text);
 const p=parts.length===1&&parts[0].tex!=null?parts[0]:null;
 let body;
 if(p&&p.tex){try{body=mathHtml(p.tex.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'),p.display);}catch(err){body='<span class="peek-err">'+esc(err.message)+'</span>';}}
 else{
  // Ainda sem o $ do fim: mostra a fórmula como está até aqui.
  const disp=text.startsWith('$$'),raw=text.replace(/^\$\$?/,'').replace(/\$+$/,'').trim();
  let pic='';
  if(raw)try{pic=mathHtml(raw.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'),disp);}catch{}
  body=(pic||'<span class="peek-err">Fórmula vazia</span>')+(raw?'<div class="peek-err peek-open">Termine com '+(disp?'$$':'$')+' para voltar ao texto</div>':'');
 }
 peek.innerHTML='<div class="peek-math">'+body+'</div><div class="peek-foot"><small>Prévia · sai pelo $ do fim ou com ↑ ↓</small><button type="button" data-peek="visual" title="Montar com botões, sem LaTeX (Alt+=)">Editor visual</button></div>';
 peek.hidden=false;
 const r=span.getBoundingClientRect(),h=peek.offsetHeight,w=peek.offsetWidth;
 let top=r.top-h-8;if(top<70)top=r.bottom+8;
 peek.style.top=top+'px';
 peek.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';
}
addEventListener('scroll',()=>{if(peek&&!peek.hidden)paintPeek();},true);
// Do LaTeX no texto para o editor visual (para quem não conhece LaTeX).
function openVisualFromSrc(){
 const span=srcOf(getSelection().focusNode)||pages.querySelector('.inline-field .math-src');
 if(!span)return;
 const chip=collapseSrc(span);
 if(peek)peek.hidden=true;
 if(chip)openFormula({mode:'inline',chip,view:'visual'});
}

let lastAuto=null;
pages.addEventListener('input',e=>{
 const f=e.target.closest?.('.inline-field');
 if(!f||!inline||e.isComposing)return;
 const sel=getSelection();
 if(!sel.isCollapsed||sel.focusNode?.nodeType!==3){paintMathMenu();return;}
 let node=sel.focusNode,off=sel.focusOffset;
 lastAuto=null;
 if(srcOf(node)){
  // Digitou o $ (ou $$) que fecha a fórmula, com o cursor no fim: ela já volta a ser desenhada.
  const span=srcOf(node),r=document.createRange();
  r.selectNodeContents(span);r.setEnd(node,off);
  const whole=span.textContent.replace(/\u00ad/g,''),parts=splitMath(whole);
  if(e.data?.endsWith('$')&&r.toString().length===span.textContent.length&&parts.length===1&&parts[0].tex){
   const mark=document.createTextNode('');span.after(mark);collapseSrc(span);setCaret(mark,0);
  }
  paintMathMenu();paintPeek();return;
 }
 if(node.parentElement.closest('.math-chip')){paintMathMenu();return;}
 if(e.inputType==='insertText'&&e.data){
  // Hifens opcionais da hifenização ao vivo atrapalham as contas: saem deste trecho (voltam sozinhos).
  if(node.data.includes('\u00ad')){off=node.data.slice(0,off).replace(/\u00ad/g,'').length;node.data=node.data.replace(/\u00ad/g,'');setCaret(node,off);}
  const before=node.data.slice(0,off);
  // "$" (ou "$$") seguido de um caractere: começa uma fórmula, já com o LaTeX à mostra e a prévia acima.
  // R$ 10, R$10 e "$ " não abrem fórmula (o $ vem depois de letra/algarismo ou antes de espaço).
  const opening=/(^|[^\p{L}\p{N}$\\])(\$\$?)([^\s$])$/u.exec(before);
  if(opening&&e.data.length===1&&!insideMath(before.slice(0,opening.index+opening[1].length))){
   const at=opening.index+opening[1].length;
   const after=node.splitText(off);
   const span=document.createElement('span');
   span.className='math-src'+(opening[2]==='$$'?' display':'');
   span.textContent=before.slice(at);
   node.data=before.slice(0,at);
   node.after(span);
   if(!after.data)after.remove();
   setCaret(span.firstChild,span.firstChild.data.length);
   paintMathMenu();paintPeek();
   return;
  }
  const typed=e.data.endsWith('$')?typedMath(before):null;
  if(typed&&typed.tex){
   const after=node.splitText(off);
   node.data=before.slice(0,typed.start);
   const chip=makeChip(typed.tex,typed.display);
   node.after(chip);
   if(!after.data)after.data='';
   setCaret(after,0);
  }else{
   const rep=autoReplace(before);
   if(rep){
    const at=off-rep.remove;
    lastAuto={node,at,insert:rep.insert,original:before.slice(at)};
    node.data=node.data.slice(0,at)+rep.insert+node.data.slice(off);
    setCaret(node,at+rep.insert.length);
   }
  }
 }
 paintMathMenu();
});
// Ctrl+Z logo depois de uma troca automática: volta o que foi digitado.
function undoAuto(){
 const a=lastAuto;lastAuto=null;
 const sel=getSelection();
 if(!a||!a.node.isConnected||sel.focusNode!==a.node||sel.focusOffset!==a.at+a.insert.length||a.node.data.slice(a.at,a.at+a.insert.length)!==a.insert)return false;
 a.node.data=a.node.data.slice(0,a.at)+a.original+a.node.data.slice(a.at+a.insert.length);
 setCaret(a.node,a.at+a.original.length);
 a.node.parentElement.closest('.inline-field')?.dispatchEvent(new Event('input',{bubbles:true}));
 return true;
}
pages.addEventListener('keydown',e=>{
 if(!inline||!e.target.closest?.('.inline-field'))return;
 if(mathMenu&&!mathMenu.el.hidden){
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();mathMenu.index=(mathMenu.index+(e.key==='ArrowDown'?1:-1)+mathMenu.items.length)%mathMenu.items.length;drawMathMenu();return;}
  if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();e.stopPropagation();acceptMath(mathMenu.index);return;}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();mathMenu.dismissed=mathMenu.key;closeMathMenu();return;}
 }
 if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&lastAuto){if(undoAuto()){e.preventDefault();e.stopPropagation();}return;}
 // Alt+= (como no Word): editor visual de equação, para a fórmula em edição ou uma nova no cursor.
 if(e.altKey&&(e.key==='='||e.code==='Equal')){
  e.preventDefault();e.stopPropagation();
  if(srcOf(getSelection().focusNode))openVisualFromSrc();
  else openFormula({mode:'inline',field:e.target.closest('.inline-field'),view:'visual'});
  return;
 }
 if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey&&e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
 const dir={ArrowLeft:-1,Backspace:-1,ArrowRight:1,Delete:1}[e.key];
 if(!dir||e.shiftKey)return;
 const chip=chipBeside(dir);
 if(!chip)return;
 e.preventDefault();e.stopPropagation();
 expandChip(chip,dir<0?'end':'start');
},true);
// Um clique na fórmula abre o LaTeX no lugar, com o cursor do lado clicado.
pages.addEventListener('click',e=>{
 const chip=e.target.closest?.('.math-chip:not([data-preview])');
 if(!chip||!inline||!chip.closest('.inline-field'))return;
 e.preventDefault();e.stopPropagation();
 const r=chip.getBoundingClientRect();
 expandChip(chip,e.clientX<r.left+r.width/2?'start':'end');
},true);

// ---- Sugestões ao digitar \ ----
let mathMenu=null;
function closeMathMenu(){if(mathMenu)mathMenu.el.hidden=true;}
function paintMathMenu(){
 const sel=getSelection(),node=sel.focusNode;
 if(!inline||!sel.isCollapsed||node?.nodeType!==3||!node.parentElement.closest('.inline-field')||node.parentElement.closest('.math-chip')){closeMathMenu();return;}
 const off=sel.focusOffset,before=node.data.slice(0,off).replace(/\u00ad/g,'');
 const m=/\\([a-zA-Z]*)$/.exec(before);
 if(!m){closeMathMenu();if(mathMenu)mathMenu.dismissed=null;return;}
 const items=suggest(m[1]);
 const key=m.index+':'+node.data.length;
 if(!items.length||mathMenu?.dismissed===m.index){closeMathMenu();return;}
 const src=srcOf(node);
 const inMath=Boolean(src)||insideMath(before.slice(0,m.index));
 if(!mathMenu){
  const el=document.createElement('div');el.className='math-menu';el.setAttribute('role','listbox');el.hidden=true;
  el.addEventListener('mousedown',ev=>ev.preventDefault());
  el.addEventListener('click',ev=>{const b=ev.target.closest('[data-i]');if(b)acceptMath(Number(b.dataset.i));});
  document.body.append(el);
  mathMenu={el,index:0,dismissed:null};
 }
 const same=mathMenu.items&&mathMenu.items.map(c=>c.name).join()===items.map(c=>c.name).join();
 Object.assign(mathMenu,{items,node,start:off-(before.length-m.index),end:off,inMath,key,index:same?mathMenu.index:0});
 drawMathMenu();
 const rect=caretRect();
 if(rect){
  mathMenu.el.style.left=Math.min(innerWidth-300,Math.max(6,rect.left))+'px';
  const below=rect.bottom+6,h=mathMenu.el.offsetHeight||240;
  mathMenu.el.style.top=(below+h>innerHeight?Math.max(6,rect.top-h-6):below)+'px';
 }
}
const boxes=tex=>tex.replace(/\{\}/g,'{\\square}').replace(/\[\]/g,'[\\square]').replace(/\\to \}/,'\\to \\square}').replace(/\\left\(\s+\\right\)/,'\\left(\\square\\right)').replace(/cases\}\s+\\\\\s+\\end/,'cases}\\square\\\\\\square\\end');
function drawMathMenu(){
 const {el,items,index,inMath}=mathMenu;
 el.innerHTML=items.map((c,i)=>{
  let pic='';try{pic=mathHtml(boxes(latexOf(c)),false);}catch{pic=esc(c.symbol||c.name);}
  return '<button type="button" role="option" data-i="'+i+'" aria-selected="'+(i===index)+'"><span class="mm-pic">'+pic+'</span><span class="mm-name">\\'+esc(c.name)+'</span><small>'+esc(c.label||(c.symbol&&!inMath?'insere '+c.symbol:''))+'</small></button>';
 }).join('')+'<p class="mm-hint">↑↓ escolher · Enter ou Tab inserir · Esc fechar'+(inMath?'':' · estruturas entram como fórmula')+'</p>';
 el.hidden=false;
 el.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'});
}
// Posição do cursor dentro do LaTeX inserido: no primeiro {} (ou no espaço do meio).
const caretIn=latex=>{const a=latex.indexOf('{}');if(a>=0)return a+1;const b=latex.indexOf('[]');if(b>=0)return b+1;const c=latex.indexOf('  ');return c>=0?c+1:latex.length;};
function acceptMath(i){
 const c=mathMenu?.items?.[i];if(!c)return;
 const {node,start,end,inMath}=mathMenu;
 closeMathMenu();
 if(!node.isConnected)return;
 const data=node.data.replace(/\u00ad/g,'');node.data=data;
 if(inMath){
  const latex=latexOf(c)+(c.structure?'':' ');
  node.data=data.slice(0,start)+latex+data.slice(end);
  setCaret(node,start+(c.structure?caretIn(latex):latex.length));
 }else if(!c.structure&&c.symbol){
  node.data=data.slice(0,start)+c.symbol+data.slice(end);
  setCaret(node,start+c.symbol.length);
 }else{
  // Estrutura fora de fórmula: entra como fórmula já aberta, com o cursor dentro.
  const latex=latexOf(c),after=node.splitText(end);
  node.data=data.slice(0,start);
  const span=document.createElement('span');span.className='math-src';span.textContent='$'+latex+'$';
  node.after(span);
  setCaret(span.firstChild,1+caretIn(latex));
 }
 node.parentElement?.closest('.inline-field')?.dispatchEvent(new Event('input',{bubbles:true}));
}
addEventListener('scroll',()=>closeMathMenu(),true);
const formulaGroups=[
 ['Estruturas',[['\\frac{a}{b}','a⁄b','Fração'],['\\sqrt{x}','√x','Raiz quadrada'],['\\sqrt[n]{x}','ⁿ√x','Raiz de índice n'],['x^{2}','x²','Potência'],['x_{i}','xᵢ','Índice'],['x_{i}^{2}','xᵢ²','Índice e potência'],['\\sum_{i=1}^{n}','Σ','Somatório'],['\\int_{a}^{b}','∫','Integral'],['\\lim_{x \\to 0}','lim','Limite'],['\\left( x \\right)','( )','Parênteses que crescem'],['\\left| x \\right|','|x|','Módulo'],['\\overline{x}','x̄','Barra'],['\\vec{v}','v⃗','Vetor'],['\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}','[ ]','Matriz 2×2'],['\\text{ texto}','T','Texto dentro da fórmula']]],
 ['Gregas',[['\\alpha','α'],['\\beta','β'],['\\gamma','γ'],['\\delta','δ'],['\\Delta','Δ'],['\\epsilon','ε'],['\\theta','θ'],['\\lambda','λ'],['\\mu','μ'],['\\pi','π'],['\\rho','ρ'],['\\sigma','σ'],['\\tau','τ'],['\\phi','φ'],['\\varphi','ϕ'],['\\omega','ω'],['\\Omega','Ω']]],
 ['Operadores',[['\\cdot','·'],['\\times','×'],['\\div','÷'],['\\pm','±'],['=','='],['\\neq','≠'],['\\approx','≈'],['\\equiv','≡'],['<','<'],['>','>'],['\\leq','≤'],['\\geq','≥'],['\\propto','∝'],['\\infty','∞'],['\\partial','∂'],['\\%','%']]],
 ['Setas',[['\\rightarrow','→'],['\\leftarrow','←'],['\\Rightarrow','⇒'],['\\Leftrightarrow','⇔'],['\\uparrow','↑'],['\\downarrow','↓'],['\\land','∧'],['\\lor','∨'],['\\neg','¬'],['\\overline{A}','Ā'],['\\oplus','⊕'],['\\forall','∀'],['\\exists','∃'],['\\in','∈']]],
 ['Elétrica',[['\\Omega','Ω'],['\\mu','µ'],['^{\\circ}','°'],['\\angle','∠'],['\\text{ V}','V'],['\\text{ A}','A'],['\\text{ W}','W'],['\\text{ k}\\Omega','kΩ'],['\\text{ Hz}','Hz'],['V_{RMS}','Vrms'],['P = V \\cdot I','P=VI'],['V = R \\cdot I','V=RI'],['\\cos\\varphi','cos φ'],['\\sqrt{3}','√3']]]
];
// ---- Editor visual de equações (como o do Word): caixas para preencher, sem precisar de LaTeX ----
// Digite normalmente; ^ abre a potência, _ o índice, / transforma o que vem antes em fração,
// \nome + espaço vira símbolo ou estrutura. Setas e Tab andam entre as caixas. Tudo vira LaTeX.
let mv=null;
function mvMount(el,tex){
 mv={el,root:mvParse(tex),undo:[]};
 mv.caret={row:mv.root,i:mv.root.length};
 mvPaint(false);
}
function mvPaint(sync=true){
 if(!mv)return;
 const ids=new Map(),rows=[];
 const rid=r=>{if(!ids.has(r)){ids.set(r,rows.length);rows.push(r);}return ids.get(r);};
 mv.el.innerHTML=mvHtml(mv.root,{caret:mv.caret,rid,raw:t=>{try{return mathHtml(t,false);}catch{return esc(t);}}});
 mv.el.classList.toggle('empty',!mv.root.length);
 mv.rows=rows;
 const latex=mvLatex(mv.root);
 const code=formula?.panel.querySelector('.mv-code');if(code)code.textContent=latex;
 if(sync&&formula){formula.panel.querySelector('.fx-tex').value=latex;updateFormulaPreview();}
}
function mvSnap(){mv.undo.push(mvLatex(mv.root));if(mv.undo.length>200)mv.undo.shift();}
function mvInsert(nodes){
 mvSnap();
 const {row,i}=mv.caret;
 row.splice(i,0,...nodes);
 const empty=firstEmpty(nodes);
 mv.caret=empty?{row:empty,i:0}:{row,i:i+nodes.length};
 mvPaint();
}
function mvInsertCode(code){
 if(!mv)return;
 mv.el.focus();
 if(code==='x^{2}')return mvInsert([mvStructure('sup')]);
 if(code==='x_{i}')return mvInsert([mvStructure('sub')]);
 if(code==='x_{i}^{2}')return mvInsert([mvStructure('sub'),mvStructure('sup')]);
 if(code.startsWith('\\text{')){
  const t=prompt('Texto dentro da fórmula:',code.slice(6,-1).trim());
  if(t!=null&&t.trim())mvInsert([{t:'text',v:(code.startsWith('\\text{ ')?' ':'')+t.trim()}]);
  return;
 }
 mvInsert(clearPlaceholders(mvParse(code)));
}
// Movimento do cursor entre as caixas.
function mvLeft(){
 const {row,i}=mv.caret;
 if(i>0){
  const n=row[i-1],sl=mvSlots(n);
  if(sl.length){const r=n[sl.at(-1)];mv.caret={row:r,i:r.length};}else mv.caret={row,i:i-1};
  return;
 }
 const info=indexRows(mv.root).get(row);if(!info)return;
 const sl=mvSlots(info.node),k=sl.indexOf(info.slot);
 if(k>0){const r=info.node[sl[k-1]];mv.caret={row:r,i:r.length};}
 else mv.caret={row:info.parent,i:info.at};
}
function mvRight(){
 const {row,i}=mv.caret;
 if(i<row.length){
  const n=row[i],sl=mvSlots(n);
  if(sl.length)mv.caret={row:n[sl[0]],i:0};else mv.caret={row,i:i+1};
  return;
 }
 mvExit(1);
}
// Sai da caixa atual: para a próxima caixa da mesma estrutura ou para depois dela.
function mvExit(dir){
 const {row}=mv.caret,info=indexRows(mv.root).get(row);
 if(!info){mv.caret={row,i:dir>0?row.length:0};return;}
 const sl=mvSlots(info.node),k=sl.indexOf(info.slot),j=k+dir;
 if(j>=0&&j<sl.length){const r=info.node[sl[j]];mv.caret={row:r,i:dir>0?0:r.length};}
 else mv.caret={row:info.parent,i:info.at+(dir>0?1:0)};
}
function mvVertical(up){
 const info=indexRows(mv.root).get(mv.caret.row);if(!info)return false;
 const n=info.node,pairs={frac:['a','b'],op:['hi','lo'],sqrt:['n','a']}[n.t];
 if(pairs){
  const [top,bottom]=pairs,to=up?top:bottom;
  if(info.slot!==to&&n[to]){mv.caret={row:n[to],i:Math.min(mv.caret.i,n[to].length)};return true;}
 }
 if((n.t==='sup'&&!up)||(n.t==='sub'&&up)){mv.caret={row:info.parent,i:info.at+1};return true;}
 return false;
}
function mvBackspace(){
 const {row,i}=mv.caret;
 if(i>0){
  const n=row[i-1],sl=mvSlots(n);
  if(sl.length&&sl.some(s=>n[s].length)){const r=n[sl.at(-1)];mv.caret={row:r,i:r.length};mvPaint(false);return;}
  mvSnap();row.splice(i-1,1);mv.caret={row,i:i-1};mvPaint();return;
 }
 const info=indexRows(mv.root).get(row);if(!info)return;
 const n=info.node;
 if(mvSlots(n).every(s=>!n[s].length)){mvSnap();info.parent.splice(info.at,1);mv.caret={row:info.parent,i:info.at};mvPaint();return;}
 mv.caret={row:info.parent,i:info.at};mvPaint(false);
}
function mvDelete(){
 const {row,i}=mv.caret;
 if(i>=row.length)return;
 const n=row[i],sl=mvSlots(n);
 if(sl.length&&sl.some(s=>n[s].length)){mv.caret={row:n[sl[0]],i:0};mvPaint(false);return;}
 mvSnap();row.splice(i,1);mvPaint();
}
// "\nome" digitado logo antes do cursor: vira estrutura ou símbolo.
function mvCommand(){
 const {row,i}=mv.caret;
 let j=i;
 while(j>0&&row[j-1].t==='c'&&/[a-zA-Z]/.test(row[j-1].v))j--;
 if(j===i||j===0||row[j-1].t!=='c'||row[j-1].v!=='\\')return false;
 const name=row.slice(j,i).map(n=>n.v).join('');
 const st=mvStructure(name);
 const nodes=st?[st]:[{t:'cmd',v:'\\'+name}];
 mvSnap();
 row.splice(j-1,i-j+1,...nodes);
 const empty=firstEmpty(nodes);
 mv.caret=empty?{row:empty,i:0}:{row,i:j-1+nodes.length};
 mvPaint();
 return true;
}
function mvType(ch){
 const {row,i}=mv.caret;
 if(ch===' '){mvCommand();return;}
 if(!/[a-zA-Z]/.test(ch))mvCommand();
 if(ch==='^'||ch==='_'){mvInsert([mvStructure(ch==='^'?'sup':'sub')]);return;}
 if(ch==='/'){
  const c=mv.caret;
  mvSnap();
  const j=termBefore(c.row,c.i),num=c.row.splice(j,c.i-j),f={t:'frac',a:num,b:[]};
  c.row.splice(j,0,f);
  mv.caret={row:num.length?f.b:f.a,i:0};
  mvPaint();return;
 }
 mvInsert([{t:'c',v:ch==='*'?'·':ch}]);
}
function mvKey(e){
 if(!mv)return;
 const k=e.key;
 if(e.ctrlKey||e.metaKey){
  if(k.toLowerCase()==='z'){e.preventDefault();const prev=mv.undo.pop();if(prev!=null){mv.root=mvParse(prev);mv.caret={row:mv.root,i:mv.root.length};mvPaint();}}
  return;
 }
 const moves={ArrowLeft:mvLeft,ArrowRight:mvRight,Home:()=>{mv.caret.i=0;},End:()=>{mv.caret.i=mv.caret.row.length;},Tab:()=>mvExit(e.shiftKey?-1:1)};
 if(moves[k]){e.preventDefault();moves[k]();mvPaint(false);return;}
 if(k==='ArrowUp'||k==='ArrowDown'){e.preventDefault();if(mvVertical(k==='ArrowUp'))mvPaint(false);return;}
 if(k==='Backspace'){e.preventDefault();mvBackspace();return;}
 if(k==='Delete'){e.preventDefault();mvDelete();return;}
 if(k==='Enter'){e.preventDefault();mvCommand();closeFormula(true);return;}
 if(k.length===1&&!e.altKey){e.preventDefault();mvType(k);}
}
function mvClick(e){
 mv.el.focus();
 const t=e.target.closest('[data-r]');
 if(!t||!mv.el.contains(t)){
  // Clique na borda do quadro: começo ou fim, conforme o lado mais próximo.
  const r=mv.el.getBoundingClientRect();
  mv.caret={row:mv.root,i:e.clientX<r.left+r.width/2?0:mv.root.length};mvPaint(false);return;
 }
 const row=mv.rows[Number(t.dataset.r)];
 if(!row)return;
 if(t.dataset.i==null){
  // Clique na linha (fora de um símbolo): o cursor vai para o ponto mais próximo na horizontal.
  const kids=[...t.querySelectorAll(':scope > [data-i]')];
  let i=row.length;
  for(const k of kids){const r=k.getBoundingClientRect();if(e.clientX<r.left+r.width/2){i=Number(k.dataset.i);break;}}
  mv.caret={row,i};
 }
 else if(t.classList.contains('mv-ph'))mv.caret={row,i:0};
 else{
  const i=Number(t.dataset.i),r=t.getBoundingClientRect();
  // Dois cliques num texto da fórmula: muda o texto.
  if(e.detail===2&&row[i]?.t==='text'){const v=prompt('Texto dentro da fórmula:',row[i].v.trim());if(v!=null){mvSnap();row[i].v=(row[i].v.startsWith(' ')?' ':'')+v.trim();mvPaint();}return;}
  mv.caret={row,i:e.clientX>r.left+r.width/2?i+1:i};
 }
 mvPaint(false);
}
document.addEventListener('paste',e=>{
 if(!mv||!e.target.closest?.('.mv-editor'))return;
 e.preventDefault();
 const t=e.clipboardData.getData('text/plain').trim().replace(/^\$+|\$+$/g,'');
 if(t)mvInsert(mvParse(t));
});
let formula=null,lastFieldPos=null;
// Posições guardadas como "campo + deslocamento no texto", porque a folha pode ser redesenhada
// enquanto a janela está aberta (um Range do navegador ficaria apontando para o lugar errado).
const fieldOf=n=>n&&(n.nodeType===1?n:n.parentElement)?.closest?.('.inline-field');
const fieldByKey=k=>inlineFields().find(f=>f.classList.contains('inline-field')&&fieldKey(f)===k);
function textPos(field,node,offset){const r=document.createRange();r.selectNodeContents(field);r.setEnd(node,offset);return r.toString().length;}
function pointAt(field,off){
 const nodes=[];const w=document.createTreeWalker(field,NodeFilter.SHOW_TEXT);while(w.nextNode())nodes.push(w.currentNode);
 let left=off;
 for(let i=0;i<nodes.length;i++){
  const n=nodes[i],chip=n.parentElement.closest('.math-chip');
  if(chip){
   const len=chip.textContent.length;
   if(left===0)return {before:chip};
   if(left<len)return {after:chip};
   left-=len;
   while(i+1<nodes.length&&chip.contains(nodes[i+1]))i++;
   if(left===0)return {after:chip};
   continue;
  }
  if(left<=n.data.length)return {node:n,offset:left};
  left-=n.data.length;
 }
 return {end:true};
}
function rangeAt(field,start,end=start){
 const r=document.createRange();
 r.selectNodeContents(field);r.collapse(false);
 const set=(p,which)=>{
  if(p.node)r['set'+which](p.node,p.offset);
  else if(p.before)r['set'+which+'Before'](p.before);
  else if(p.after)r['set'+which+'After'](p.after);
 };
 const a=pointAt(field,start),b=pointAt(field,end);
 if(!a.end)set(a,'Start');
 if(!b.end)set(b,'End');
 return r;
}
function selectionPos(){
 const sel=getSelection();
 if(!sel.rangeCount)return null;
 const r=sel.getRangeAt(0),f=fieldOf(r.startContainer);
 if(!f||f!==fieldOf(r.endContainer)||!f.isConnected)return null;
 return {key:fieldKey(f),start:textPos(f,r.startContainer,r.startOffset),end:textPos(f,r.endContainer,r.endOffset)};
}
// Lembra onde estava o cursor no texto em edição, para a equação entrar ali mesmo depois de usar a janela.
document.addEventListener('selectionchange',()=>{if(!formula){const p=selectionPos();if(p)lastFieldPos=p;}});
const chipIndex=chip=>[...fieldOf(chip).querySelectorAll('.math-chip:not([data-preview])')].indexOf(chip);
function formulaChip(f=formula){
 const field=f?.chipKey&&fieldByKey(f.chipKey);
 return field?.querySelectorAll('.math-chip:not([data-preview])')[f.chipAt]||null;
}
function openFormula(opts){
 closeFormula(false);
 let pos=null,tex='';
 const chip=opts.chip||null;
 if(chip){tex=chip.dataset.tex;}
 else{
  const cur=selectionPos();
  pos=cur&&(!opts.field||cur.key===fieldKey(opts.field))?cur:(lastFieldPos&&fieldByKey(lastFieldPos.key)?lastFieldPos:null);
  if(!pos&&opts.field?.classList.contains('inline-field')){const n=opts.field.textContent.length;pos={key:fieldKey(opts.field),start:n,end:n};}
  if(pos&&pos.end>pos.start&&opts.mode==='inline'){const f=fieldByKey(pos.key);if(f)tex=rangeAt(f,pos.start,pos.end).toString().replace(/\u00ad/g,'');}
 }
 const it=inlineItem();
 if(opts.edit!=null)tex=it?.statement[opts.edit]?.content??'';
 formula={mode:opts.mode,edit:opts.edit,at:opts.at,pos,itemId:inline?.id,
  chipKey:chip?fieldKey(fieldOf(chip)):null,chipAt:chip?chipIndex(chip):null,start:tex};
 const isNew=!chip&&opts.edit==null;
 const panel=document.createElement('div');
 panel.id='formula-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Editor de equação');
 panel.innerHTML='<div class="fx-head"><b>Equação</b>'+
  (isNew?'<div class="fx-mode" role="radiogroup"><button type="button" data-mode="inline"'+(pos?'':' disabled title="Clique antes num texto da questão"')+'>No texto</button><button type="button" data-mode="block">Equação abaixo</button></div>':'<span class="fx-kind">'+(chip?'No texto':'Equação abaixo')+'</span>')+
  '<button type="button" class="fx-close" title="Cancelar (Esc)" aria-label="Cancelar">×</button></div>'+
  '<div class="fx-views" role="tablist"><button type="button" data-view="visual" title="Montar a equação com caixas, como no Word">Visual</button><button type="button" data-view="latex" title="Escrever em LaTeX">LaTeX</button></div>'+
  '<div class="mv-editor" tabindex="0" role="textbox" aria-label="Equação (editor visual)"></div>'+
  '<p class="mv-help">Digite direto. <kbd>^</kbd> potência · <kbd>_</kbd> índice · <kbd>/</kbd> fração · <kbd>\\</kbd>nome + espaço (\\alpha, \\sqrt…) · setas e <kbd>Tab</kbd> andam entre as caixas · <kbd>Enter</kbd> conclui</p>'+
  '<div class="fx-preview" aria-live="polite"></div>'+
  '<div class="fx-tabs">'+formulaGroups.map(([name],i)=>'<button type="button" data-tab="'+i+'"'+(i?'':' class="on"')+'>'+name+'</button>').join('')+'</div>'+
  '<div class="fx-palette"></div>'+
  '<textarea class="fx-tex" spellcheck="false" rows="3" placeholder="Digite em LaTeX, por exemplo: P = \\frac{V^2}{R}"></textarea>'+
  '<p class="mv-code-line">LaTeX: <code class="mv-code"></code></p>'+
  '<div class="fx-foot"><small>A equação na folha muda enquanto você edita · Enter ou clicar fora conclui · Esc cancela</small>'+(isNew?'':'<button type="button" class="fx-remove">Remover</button>')+'<button type="button" class="fx-ok primary">Concluir</button></div>';
 document.body.append(panel);
 formula.panel=panel;
 const ta=panel.querySelector('.fx-tex');
 ta.value=tex;
 if(formula.mode==='inline'&&!pos&&!chip)formula.mode='block';
 setFormulaMode(formula.mode);
 paintPalette(0);
 setFormulaView(opts.view||store.data.settings.fxView||'visual',false);
 placeFormulaPanel();
}
// A folha foi redesenhada (o texto em volta mudou): o editor visual volta para a equação nova, com o mesmo estado.
function reattachInplace(){
 if(!formula||!mv||!formula.inplace||formula.inplace.isConnected)return;
 const host=formulaChip()||(formula.live?.classList.contains('math-chip')?formula.live:null);
 if(!host)return;
 host.classList.add('mv-host');host.innerHTML='';host.append(formula.inplace);
 mvPaint(false);
 formula.inplace.focus({preventScroll:true});
}
// Visual (caixas, como no Word) ou LaTeX. A escolha fica guardada para a próxima vez.
function setFormulaView(view,remember=true){
 if(!formula)return;
 const p=formula.panel,ta=p.querySelector('.fx-tex');
 p.dataset.view=view;
 for(const b of p.querySelectorAll('.fx-views button'))b.classList.toggle('on',b.dataset.view===view);
 if(remember)store.data.settings.fxView=view;
 formula.inplace=null;p.classList.remove('inplace');
 if(view==='visual'){
  updateFormulaPreview();
  // Na própria equação: a fórmula da folha vira o editor visual (caixas), sem quadro à parte.
  const host=formulaChip()||(formula.live?.classList.contains('math-chip')?formula.live:null);
  let el=p.querySelector('.mv-editor');
  if(host){
   el=document.createElement('span');
   el.className='mv-editor mv-inplace';el.tabIndex=0;el.setAttribute('role','textbox');el.setAttribute('aria-label','Equação (editor visual)');
   host.classList.add('mv-host');host.innerHTML='';host.append(el);
   formula.inplace=el;p.classList.add('inplace');
  }
  mvMount(el,ta.value);
  mv.el.focus({preventScroll:true});
 }else{
  mv=null;
  ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);
 }
 updateFormulaPreview();
 placeFormulaPanel();
}
function setFormulaMode(mode){
 formula.mode=mode;
 for(const b of formula.panel.querySelectorAll('.fx-mode button'))b.classList.toggle('on',b.dataset.mode===mode);
 updateFormulaPreview();
}
function paintPalette(i){
 for(const b of formula.panel.querySelectorAll('.fx-tabs button'))b.classList.toggle('on',Number(b.dataset.tab)===i);
 formula.panel.querySelector('.fx-palette').innerHTML=formulaGroups[i][1].map(([code,label,title])=>'<button type="button" data-code="'+esc(code)+'" title="'+esc(title||code)+'">'+label+'</button>').join('');
}
// Prévia em tempo real na própria folha, enquanto se digita na janela.
function updateFormulaPreview(){
 if(!formula)return;
 const tex=formula.panel.querySelector('.fx-tex').value;
 const html=t=>{try{return mathHtml(t,false);}catch{return esc(t);}};
 const disp=t=>{try{return mathHtml(t,true);}catch{return esc(t);}};
 const empty='<span class="fx-empty">equação</span>';
 const box=formula.panel.querySelector('.fx-preview');
 box.classList.toggle('empty',!tex.trim());
 box.innerHTML=tex.trim()?(formula.mode==='inline'&&!formula.chipKey||formula.chipKey&&formulaChip()?.dataset.display==null?html(tex):disp(tex)):'Prévia da equação';
  if(formula.inplace?.isConnected)return;
  if(formula.chipKey){const c=formulaChip();if(c){c.classList.remove('mv-host');c.classList.add('editing');c.innerHTML=tex.trim()?(c.dataset.display!=null?disp(tex):html(tex)):empty;}return;}
 if(formula.edit!=null){
  const st=pages.querySelector('[data-item="'+CSS.escape(formula.itemId)+'"] .statement[data-stmt="'+formula.edit+'"]');
  if(st){st.classList.add('fx-editing');st.innerHTML=tex.trim()?disp(tex):empty;}
  return;
 }
 // Nova: um marcador temporário no lugar onde ela vai entrar.
 const field=formula.pos&&fieldByKey(formula.pos.key);
 if(formula.mode==='inline'&&field&&formula.live?.isConnected&&formula.live.classList.contains('math-chip')){formula.live.classList.remove('mv-host');formula.live.innerHTML=tex.trim()?html(tex):empty;return;}
 removeLive();
 if(formula.mode==='inline'&&field){
  const chip=document.createElement('span');
  chip.className='math-chip editing';chip.contentEditable='false';chip.dataset.preview='';
  chip.innerHTML=tex.trim()?html(tex):empty;
  const r=rangeAt(field,formula.pos.end);
  try{r.insertNode(chip);formula.live=chip;}catch{}
 }else{
  const art=pages.querySelector('[data-item="'+CSS.escape(formula.itemId)+'"]');
  const atBlock=formula.at!=null?art?.querySelector('.statement[data-stmt="'+(formula.at-1)+'"]'):null;
  const after=atBlock||field?.closest('.statement')||[...(art?.querySelectorAll('.statement[data-stmt]')||[])].pop();
  if(after){
   const div=document.createElement('div');
   div.className='statement fx-live';
   div.innerHTML=tex.trim()?disp(tex):empty;
   after.after(div);formula.live=div;
  }
 }
}
function removeLive(){
 if(formula?.live){formula.live.remove();formula.live=null;}
}
// Ao lado da questão: à direita da folha, na altura do texto/fórmula; se não couber, por cima da borda.
// Marca na folha a equação que está aberta no editor (contorno + etiqueta "Editando").
function markFormulaTarget(anchor){
 for(const m of pages.querySelectorAll('.fx-target'))if(m!==anchor)m.classList.remove('fx-target');
 if(anchor&&(anchor.classList.contains('math-chip')||anchor.classList.contains('statement')))anchor.classList.add('fx-target');
}
function formulaAnchor(){
 const art=pages.querySelector('[data-item="'+CSS.escape(formula?.itemId||'')+'"]');
 return {art,anchor:formulaChip()||(formula.edit!=null?art?.querySelector('.statement[data-stmt="'+formula.edit+'"]'):null)||formula.live||(formula.pos&&fieldByKey(formula.pos.key))||art};
}
function placeFormulaPanel(){
 if(!formula)return;
 const {art,anchor}=formulaAnchor();
 markFormulaTarget(anchor);
 if(formula.dragged)return;
 const panel=formula.panel;
 const sheet=art?.closest('.sheet');
 const w=panel.offsetWidth,h=panel.offsetHeight,vw=innerWidth,vh=innerHeight;
 const sr=sheet?.getBoundingClientRect(),ar=(anchor||art)?.getBoundingClientRect();
 // Na coluna ao lado da que tem a equação (prova em duas colunas), na altura dela.
 let left,top;
 const col=anchor?.closest?.('.paper-column'),cols=col?[...col.parentElement.children].filter(c=>c.classList.contains('paper-column')):[];
 if(ar&&anchor!==art&&cols.length>1){
  const i=cols.indexOf(col),right=i<cols.length-1,other=cols[right?i+1:i-1].getBoundingClientRect();
  // Começa na borda da coluna vizinha, para não cobrir a coluna da equação.
  left=Math.max(8,Math.min(vw-w-8,right?other.left:other.right-w));
  top=Math.max(70,Math.min(vh-h-10,ar.top-20));
 }
 // Uma coluna: ao lado da folha, se couber; senão logo abaixo da equação (ou acima).
 else if(ar&&anchor!==art&&sr&&sr.right+12+w<=vw-8){left=sr.right+12;top=Math.max(70,Math.min(vh-h-10,ar.top-20));}
 else if(ar&&anchor!==art){
  const below=ar.bottom+10,above=ar.top-h-10;
  top=below+h<=vh-8?below:above>=8?above:null;
  left=Math.max(8,Math.min(vw-w-8,ar.left+Math.min(ar.width,320)/2-w/2));
 }
 if(top==null){
  left=sr?sr.right+12:vw-w-16;
  if(left+w>vw-8)left=Math.max(8,vw-w-8);
  top=Math.max(70,Math.min(vh-h-10,ar?ar.top-10:80));
 }
 panel.style.left=left+'px';panel.style.top=top+'px';
}
function insertCode(code){
 const ta=formula.panel.querySelector('.fx-tex');
 const start=ta.selectionStart,end=ta.selectionEnd,sel=ta.value.slice(start,end);
 let text=code,caret=code.length;
 const brace=code.indexOf('{}');
 if(brace>=0){text=code.slice(0,brace+1)+sel+code.slice(brace+1);caret=brace+1+sel.length;}
 else if(/\{[a-z0-9 ]{1,6}\}/i.test(code)&&sel){const m=code.match(/\{([a-z0-9 ]{1,6})\}/i);text=code.replace(m[0],'{'+sel+'}');caret=text.length;}
 const pad=/^\\[a-zA-Z]+$/.test(code)&&/[a-zA-Z]/.test(ta.value[end]||'')?' ':'';
 ta.setRangeText(text+pad,start,end,'end');
 // Seleciona o primeiro marcador (a, b, x, n…) para digitar por cima.
 const m=/\{([a-z]|n|i=1|x \\to 0|a & b \\\\ c & d)\}/i.exec(text);
 if(m&&!sel){const at=start+m.index+1;ta.setSelectionRange(at,at+m[1].length);}
 else ta.setSelectionRange(start+caret+pad.length,start+caret+pad.length);
 ta.focus();updateFormulaPreview();
}
function closeFormula(apply){
 if(!formula)return;
 const f=formula;
 removeLive();
 formula=null;mv=null;
 for(const h of pages.querySelectorAll('.mv-host'))h.classList.remove('mv-host');
 for(const h of pages.querySelectorAll('.fx-target'))h.classList.remove('fx-target');
 const tex=f.panel.querySelector('.fx-tex').value.trim();
 f.panel.remove();
 const chip=formulaChip(f);
 chip?.classList.remove('editing');
 for(const el of pages.querySelectorAll('.fx-editing'))el.classList.remove('fx-editing');
 const restore=()=>{
  const field=f.pos&&fieldByKey(f.pos.key);
  if(!field)return;
  field.focus({preventScroll:true});
  const sel=getSelection();sel.removeAllRanges();sel.addRange(rangeAt(field,f.pos.start,f.pos.end));
 };
 // Cancelado: a folha volta ao que era.
 if(!apply||!inline||inline.id!==f.itemId){
  if(chip){try{chip.innerHTML=mathHtml(chip.dataset.tex,chip.dataset.display!=null);}catch{}}
  if(f.edit!=null&&inline){const st=pages.querySelector('[data-item="'+CSS.escape(f.itemId)+'"] .statement[data-stmt="'+f.edit+'"]');const b=inlineItem()?.statement[f.edit];if(st&&b)try{st.innerHTML=renderBlock(b,store.data);}catch{}}
  if(!apply)restore();
  return;
 }
 if(f.chipKey){
  if(!chip)return;
  if(!tex)chip.remove();
  else{chip.dataset.tex=tex;try{chip.innerHTML=mathHtml(tex,chip.dataset.display!=null);}catch{}}
  commitInline();
  return;
 }
 if(f.edit!=null){
  if(!tex)return;
  mutateItem(q=>{const b=q.statement[f.edit];if(b?.type==='math')b.content=tex;},null);
  return;
 }
 if(!tex){restore();return;}
 const field=f.pos&&fieldByKey(f.pos.key);
 if(f.mode==='inline'&&field){
  field.focus({preventScroll:true});
  const r=rangeAt(field,f.pos.start,f.pos.end);r.deleteContents();
  const c=makeChip(tex);r.insertNode(c);
  const after=document.createRange();after.setStartAfter(c);after.collapse(true);
  const sel=getSelection();sel.removeAllRanges();sel.addRange(after);
  commitInline();
  notice='Equação inserida no texto. Clique nela para editar.';paintStatus();
  return;
 }
 // Equação abaixo: entra depois do bloco do texto onde estava o cursor (ou na posição pedida).
 const it=inlineItem();
 let at=f.at;
 if(at==null){const id=field?.dataset.block;const i=it.statement.findIndex(b=>b.id===id);at=i>=0?i+1:it.statement.length;}
 inline.block=at;
 mutateItem(q=>{q.statement.splice(Math.min(at,q.statement.length),0,{...block('math',tex)});},null);
 notice='Equação inserida. Clique nela para editar.';paintStatus();
}
document.addEventListener('click',e=>{
 if(!formula)return;
 const p=formula.panel;
 if(!p.contains(e.target))return;
 if(e.target.closest('.mv-editor')){mvClick(e);return;}
 const view=e.target.closest('.fx-views [data-view]');
 if(view){setFormulaView(view.dataset.view);return;}
 const code=e.target.closest('[data-code]');
 if(code){if(mv)mvInsertCode(code.dataset.code);else insertCode(code.dataset.code);return;}
 const tab=e.target.closest('[data-tab]');
 if(tab){paintPalette(Number(tab.dataset.tab));return;}
 const mode=e.target.closest('.fx-mode button');
 if(mode&&!mode.disabled){setFormulaMode(mode.dataset.mode);if(p.dataset.view==='visual')setFormulaView('visual',false);else p.querySelector('.fx-tex').focus();return;}
 if(e.target.closest('.fx-close'))closeFormula(false);
 else if(e.target.closest('.fx-ok'))closeFormula(true);
 else if(e.target.closest('.fx-remove')){
  const f=formula;
  if(f.chipKey){f.panel.querySelector('.fx-tex').value='';closeFormula(true);}
  else if(f.edit!=null){closeFormula(false);inline.block=null;mutateItem(q=>{q.statement.splice(f.edit,1);if(!q.statement.length)q.statement.push(block('text',''));},null);}
 }
});
document.addEventListener('input',e=>{if(formula&&e.target.classList?.contains('fx-tex'))updateFormulaPreview();});
document.addEventListener('keydown',e=>{
 if(!formula||!(formula.panel.contains(e.target)||e.target.closest?.('.mv-inplace')))return;
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeFormula(false);}
 else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();e.stopPropagation();closeFormula(true);}
 else{if(mv&&e.target.closest?.('.mv-editor'))mvKey(e);e.stopPropagation();}
},true);
// Clicar fora da janela (e fora da faixa) conclui a fórmula.
document.addEventListener('pointerdown',e=>{
 if(!formula)return;
 if(e.target.closest?.('.mv-inplace')){e.preventDefault();return;}
 if(!formula.panel.contains(e.target)&&!e.target.closest('#ribbon'))closeFormula(true);
},true);
// Clique dentro da equação em edição (editor visual na folha): move o cursor entre as caixas.
document.addEventListener('click',e=>{
 if(!formula||!mv||!e.target.closest?.('.mv-inplace'))return;
 e.preventDefault();e.stopPropagation();mvClick(e);
},true);
// A janela da equação é flutuante: arraste pelo título.
document.addEventListener('pointerdown',e=>{
 const head=formula&&e.target.closest?.('#formula-panel .fx-head');
 if(!head||e.target.closest('button'))return;
 e.preventDefault();
 const p=formula.panel,r=p.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;
 head.setPointerCapture(e.pointerId);
 const move=ev=>{
  const left=Math.max(0,Math.min(innerWidth-r.width,ev.clientX-dx)),top=Math.max(0,Math.min(innerHeight-40,ev.clientY-dy));
  p.style.left=left+'px';p.style.top=top+'px';formula.dragged=true;
 };
 const up=()=>{head.removeEventListener('pointermove',move);head.removeEventListener('pointerup',up);};
 head.addEventListener('pointermove',move);head.addEventListener('pointerup',up);
});
addEventListener('resize',()=>placeFormulaPanel());
get('#canvas').addEventListener('scroll',()=>placeFormulaPanel(),{passive:true});
function insertLatex(code){
 const input=get('#rb-math');
 if(!input)return;
 const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;
 const sel=input.value.slice(start,end);
 // Se houver texto selecionado, ele entra no primeiro {…} da estrutura.
 let text=code,caret=code.length;
 const brace=code.indexOf('{');
 if(brace>=0){const close=code.indexOf('}',brace);text=code.slice(0,brace+1)+(sel||code.slice(brace+1,close))+code.slice(close);caret=brace+1+(sel||code.slice(brace+1,close)).length;}
 input.value=input.value.slice(0,start)+text+(/[a-z]$/i.test(text)&&!sel?' ':'')+input.value.slice(end);
 input.focus();
 input.setSelectionRange(start+(brace>=0?brace+1:caret+1),start+(brace>=0?caret:caret+1));
 previewMath(input.value);
}
function tableDialog(index){
 const q=inlineItem()||item(),b=q?.statement?.[index];
 if(!b||b.type!=='table')return;
 show('Editar tabela','<form id="table-form" data-index="'+index+'">'+label('Tabela',area('table',b.content,'rows="8" spellcheck="false" autofocus'))+'<p class="hint">Uma linha por linha da tabela. Separe as colunas com |. A primeira linha é o cabeçalho.</p><button class="primary">Aplicar</button></form>');
}

// ---- Atalhos de teclado, duplicar e menu do botão direito ----
function cloneWithNewIds(source){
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
function duplicateItem(itemId){
 const source=doc().items.find(i=>i.id===itemId);
 if(!source||source.type==='answer-card')return;
 if(inline)finishInline({silent:true});
 const copy=cloneWithNewIds(source);
 selected=copy.id;
 mutate(d=>{const i=d.items.findIndex(x=>x.id===itemId);d.items.splice(i+1,0,copy);});
 notice=itemLabel(copy.id)+' criada como cópia.';paintStatus();
}
function moveItem(itemId,step){
 const i=doc().items.findIndex(x=>x.id===itemId);
 if(i<0)return;
 if(inline){commitInline();inline.focus=currentFocus();}
 move(i,i+step);
}
// Campos onde se digita texto: ali Ctrl+Z desfaz a digitação. Em listas e caixas de marcar, Ctrl+Z desfaz a alteração na prova.
const typingText=el=>Boolean(el?.closest?.('textarea,[contenteditable="true"],input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit])'));
const typingIn=el=>Boolean(el?.closest?.('input,textarea,select,[contenteditable="true"]'));
document.addEventListener('keydown',e=>{
 const mod=e.ctrlKey||e.metaKey,key=e.key.toLowerCase();
 if(dialog.open&&!(mod&&key==='s'))return;
 if(e.key==='Escape'&&inline&&ctxMenu.hidden&&!e.target.closest?.('#ribbon input,#ribbon select')){e.preventDefault();finishInline();return;}
 if(mod&&(key==='f'||key==='h')&&!preview){e.preventDefault();showFind();return;}
 if(mod&&key==='s'){e.preventDefault();if(inline)commitInline();store.persist().catch(()=>{});notice='Salvo.';paintStatus();return;}
 if(mod&&(key==='z'||key==='y')&&!typingText(e.target)){
  e.preventDefault();
  const redo=key==='y'||e.shiftKey;
  if(redo?store.canRedo:store.canUndo){
   const keep=selected,focusName=e.target.closest?.('#properties')&&e.target.name;
   redo?store.redo():store.undo();
   selected=doc().items.some(i=>i.id===keep)?keep:null;// mantém a questão selecionada
   render();
   if(focusName)get('#properties [name="'+focusName+'"]')?.focus();
   notice=redo?'Refeito.':'Desfeito.';paintStatus();
  }
  return;
 }
 const target=inline?.id||selected;
 if(!target||preview)return;
 if(inline?.optImage&&!cropMode&&(e.key==='Delete'||e.key==='Backspace')&&!typingIn(e.target)){e.preventDefault();removeOptionImage();return;}
 if(e.altKey&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();moveItem(target,e.key==='ArrowUp'?-1:1);return;}
 if(mod&&key==='d'){e.preventDefault();duplicateItem(target);return;}
 if(typingIn(e.target))return;
 // ↑/↓ com uma questão selecionada (sem editar): vai para a anterior/seguinte.
 if(!inline&&!mod&&!e.altKey&&!e.shiftKey&&(e.key==='ArrowUp'||e.key==='ArrowDown')&&(e.target===document.body||e.target.closest?.('#pages'))){
  const items=doc().items,i=items.findIndex(x=>x.id===target),next=items[i+(e.key==='ArrowUp'?-1:1)];
  if(next){e.preventDefault();selectItem(next.id);pages.querySelector('[data-item="'+CSS.escape(next.id)+'"]')?.scrollIntoView({block:'nearest',behavior:'smooth'});}
  return;
 }
 // Delete e Enter só quando o foco está na folha, na lista ou em lugar nenhum (não em botões).
 if(!(e.target===document.body||e.target.closest?.('#pages,#nav')))return;
 if(e.key==='Delete'){e.preventDefault();askTrash(target);return;}
 if(e.key==='Enter'&&canInline(doc().items.find(i=>i.id===target))){e.preventDefault();startInline(target);}
});


// ---- Copiar, recortar e colar questões e blocos ----
const CLIP_TYPE='application/x-prancheta-item';
let itemClipboard=null;
function itemPayload(itemId){
 const it=doc().items.find(i=>i.id===itemId);
 if(!it||it.type==='answer-card')return null;
 const ids=new Set();
 const walk=blocks=>{for(const b of blocks||[])if(b.assetId)ids.add(b.assetId);};
 walk(it.statement);for(const o of it.options||[])walk(o.content);
 if(it.assetId)ids.add(it.assetId);
 const category=it.categoryId?categoryById(doc(),it.categoryId):null;
 return {kind:'prancheta-item',version:1,items:[structuredClone(it)],assets:store.data.assets.filter(a=>ids.has(a.id)),category:category?structuredClone(category):null};
}
const itemText=it=>{
 const strip=h=>String(h||'').replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').trim();
 if(it.kind!=='question')return strip(it.content);
 return [strip((it.statement||[]).filter(b=>b.type==='text').map(b=>b.content).join('\n')),...(it.options||[]).map((o,i)=>'ABCDEFGH'[i]+') '+strip(o.content.map(b=>b.content).join(' ')))].join('\n');
};
function copyItem(itemId,clipboardData){
 const payload=itemPayload(itemId);
 if(!payload)return false;
 itemClipboard=payload;
 const text=itemText(payload.items[0]);
 if(clipboardData){clipboardData.setData('text/plain',text);clipboardData.setData(CLIP_TYPE,JSON.stringify(payload));}
 else navigator.clipboard?.writeText(text).catch(()=>{});
 return true;
}
function pastePayload(payload){
 if(!payload?.items?.length)return;
 if(inline)finishInline({silent:true});
 const copies=payload.items.map(cloneWithNewIds);
 const after=selected;
 mutate((d,s)=>{
  // imagens que ainda não existem neste espaço de trabalho
  for(const a of payload.assets||[])if(!s.assets.some(x=>x.id===a.id))s.assets.push(structuredClone(a));
  // categoria: usa a desta avaliação com o mesmo nome, ou cria
  if(payload.category){
   d.categories??=[];
   let cat=d.categories.find(c=>c.id===payload.category.id)||d.categories.find(c=>c.name===payload.category.name);
   if(!cat){cat=structuredClone(payload.category);d.categories.push(cat);}
   for(const c of copies)if(c.categoryId)c.categoryId=cat.id;
  }else for(const c of copies)delete c.categoryId;
  const at=after?d.items.findIndex(i=>i.id===after):-1;
  d.items.splice(at<0?d.items.length:at+1,0,...copies);
 });
 selected=copies[0].id;
 render();
 notice=itemLabel(copies[0].id)+' colada.';paintStatus();
 goToItem(copies[0].id);
}
document.addEventListener('copy',e=>{
 if(preview||inline||typingIn(e.target)||dialog.open)return;
 if(String(getSelection()||'').trim())return;// texto selecionado na página: cópia normal
 if(selected&&copyItem(selected,e.clipboardData)){e.preventDefault();notice=itemLabel(selected)+' copiada. Use Ctrl+V para colar depois da questão selecionada.';paintStatus();}
});
document.addEventListener('cut',e=>{
 if(preview||inline||typingIn(e.target)||dialog.open||!selected)return;
 const target=selected;
 if(copyItem(target,e.clipboardData)){e.preventDefault();askTrash(target,{silent:true});notice=itemLabel(target)+' recortada. Use Ctrl+V para colar.';paintStatus();}
});
document.addEventListener('paste',e=>{
 if(preview||inline||typingIn(e.target)||dialog.open)return;
 const data=e.clipboardData;
 let payload=null;
 try{payload=JSON.parse(data.getData(CLIP_TYPE)||'null');}catch{}
 const text=data.getData('text/plain');
 if(!payload&&itemClipboard&&text===itemText(itemClipboard.items[0]))payload=itemClipboard;
 if(payload?.kind==='prancheta-item'){e.preventDefault();pastePayload(payload);return;}
 if(text&&looksLikeQuestions(text)){e.preventDefault();showPaste(text);}
});
async function pasteFromMenu(){
 if(itemClipboard){pastePayload(itemClipboard);return;}
 try{
  const text=await navigator.clipboard.readText();
  if(text&&looksLikeQuestions(text)){showPaste(text);return;}
 }catch{}
 notice='Nada para colar: copie uma questão antes (Ctrl+C com ela selecionada).';paintStatus();
}

// ---- Banco de questões (compartilhado online junto com as avaliações) ----
const bankText=q=>plain((q.statement||[]).filter(b=>b.type==='text').map(b=>b.content).join(' '));
let bankFilter={query:'',category:'',type:''};
// Banco de questões em lista (compacta) ou em quadro (cartões com enunciado e alternativas).
let bankView=(()=>{try{return localStorage.getItem('prancheta.bankView')==='grid'?'grid':'list';}catch{return 'list';}})();
const bankViewToggle=()=>'<div class="bank-view" role="radiogroup" aria-label="Visualização">'+[['list','Lista'],['grid','Quadro']].map(([k,n])=>'<button type="button" data-bank-view="'+k+'" class="'+(bankView===k?'on':'')+'" aria-pressed="'+(bankView===k)+'">'+n+'</button>').join('')+'</div>';
function saveToBank(itemId){
 const q=doc().items.find(i=>i.id===itemId);
 if(!q||q.kind!=='question')return;
 if(inline?.id===itemId)commitInline();
 const text=bankText(q);
 if((store.data.bank||[]).some(b=>bankText(b)===text&&text)){
  if(!confirm('Já existe uma questão com o mesmo enunciado no banco. Guardar outra cópia?'))return;
 }
 const copy=cloneWithNewIds(q);
 const cat=q.categoryId?categoryById(doc(),q.categoryId):null;
 delete copy.categoryId;
 copy.bankMeta={savedAt:new Date().toISOString(),from:doc().title,by:client?.user||'',category:cat?{name:cat.name,color:cat.color}:null};
 store.change(s=>{s.bank??=[];s.bank.unshift(copy);});
 navigator();
 notice=itemLabel(itemId)+' guardada no banco de questões.';paintStatus();
}
function showBank(){
 if(inline)finishInline({silent:true});
 const bank=store.data.bank||[];
 const cats=[...new Map(bank.filter(q=>q.bankMeta?.category).map(q=>[q.bankMeta.category.name,q.bankMeta.category])).values()];
 const usedTypes=[...new Set(bank.map(q=>q.type))];
 show('Banco de questões','<div class="bank" id="bank">'+
  '<div class="bank-filters"><input type="search" id="bank-query" placeholder="Buscar no enunciado e nas alternativas…" value="'+esc(bankFilter.query)+'">'+
  '<select id="bank-category"><option value="">Todas as categorias</option>'+cats.map(c=>'<option value="'+esc(c.name)+'"'+(bankFilter.category===c.name?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select>'+
  '<select id="bank-type"><option value="">Todos os tipos</option>'+usedTypes.map(t=>'<option value="'+t+'"'+(bankFilter.type===t?' selected':'')+'>'+esc(types[t]||t)+'</option>').join('')+'</select>'+bankViewToggle()+'</div>'+
  '<div class="bank-list'+(bankView==='grid'?' grid':'')+'" id="bank-list"></div>'+
  '<div class="account-actions"><span class="hint bank-hint">Clique com o botão direito numa questão da prova e escolha “Guardar no banco de questões”.</span>'+button('bank-insert-selected','plus','Inserir selecionadas','class="primary" disabled id="bank-insert-many"')+button('close',null,'Fechar')+'</div></div>');
 dialog.dataset.view='bank';
 paintBank();
 requestAnimationFrame(()=>get('#bank-query')?.focus());
}
function paintBank(){
 const box=get('#bank-list');
 if(!box)return;
 const words=bankFilter.query.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/\s+/).filter(Boolean);
 const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const bank=(store.data.bank||[]).filter(q=>{
  if(bankFilter.category&&q.bankMeta?.category?.name!==bankFilter.category)return false;
  if(bankFilter.type&&q.type!==bankFilter.type)return false;
  const all=norm(bankText(q)+' '+(q.options||[]).map(o=>plain(o.content.map(b=>b.content).join(' '))).join(' '));
  return words.every(w=>all.includes(w));
 });
 const when=iso=>iso?new Date(iso).toLocaleDateString('pt-BR'):'';
 box.innerHTML=bank.length?bank.map(q=>{
  const cat=q.bankMeta?.category;
  const right=(q.options||[]).flatMap((o,i)=>q.answer?.correctOptionIds?.includes(o.id)?['ABCDEFGH'[i]]:[]).join(', ');
  const text=bankText(q);
  if(bankView==='grid'){
   const opts=(q.options||[]).map((o,i)=>{const ok=q.answer?.correctOptionIds?.includes(o.id),t=plain(o.content.map(b=>b.content).join(' '));
    return '<li class="'+(ok?'ok':'')+'"><b>'+'ABCDEFGH'[i]+'</b>'+esc(t.slice(0,90))+(t.length>90?'…':'')+'</li>';}).join('');
   return '<label class="bank-card" style="--cat:'+esc(cat?.color||'#c9d6e0')+'"><div class="bank-card-head"><input type="checkbox" value="'+esc(q.id)+'"><small>'+(cat?esc(cat.name)+' · ':'')+esc(types[q.type]||'')+' · '+format(score(q))+' pts</small></div>'+
    '<p>'+esc(text.slice(0,320))+(text.length>320?'…':'')+'</p>'+(opts?'<ol>'+opts+'</ol>':'')+
    '<div class="bank-card-foot"><small>'+(q.bankMeta?.from?'de “'+esc(q.bankMeta.from)+'”':'')+(q.bankMeta?.savedAt?(q.bankMeta?.from?' · ':'')+when(q.bankMeta.savedAt):'')+'</small>'+
    '<div class="bank-actions">'+button('bank-insert','plus','Inserir','class="mini" data-id="'+esc(q.id)+'" title="Inserir na prova, depois da questão selecionada"')+button('bank-delete','trash','','class="mini danger" data-id="'+esc(q.id)+'" aria-label="Tirar do banco" title="Tirar do banco"')+'</div></div></label>';
  }
  return '<label class="bank-item"><input type="checkbox" value="'+esc(q.id)+'"><div class="bank-body"><p>'+esc(text.slice(0,220))+(text.length>220?'…':'')+'</p>'+
   '<small>'+(cat?'<span class="cat-dot" style="--cat:'+esc(cat.color||'#7d91a1')+';background:'+esc(cat.color||'#7d91a1')+'"></span>'+esc(cat.name)+' · ':'')+esc(types[q.type]||'')+' · '+format(score(q))+' pts'+(q.options?.length?' · '+q.options.length+' alternativas'+(right?' (gabarito '+right+')':''):'')+
   (q.bankMeta?.from?' · de “'+esc(q.bankMeta.from)+'”':'')+(q.bankMeta?.savedAt?' · '+when(q.bankMeta.savedAt):'')+'</small></div>'+
   '<div class="bank-actions">'+button('bank-insert','plus','Inserir','class="mini" data-id="'+esc(q.id)+'" title="Inserir na prova, depois da questão selecionada"')+button('bank-delete','trash','','class="mini danger" data-id="'+esc(q.id)+'" aria-label="Tirar do banco" title="Tirar do banco"')+'</div></label>';
 }).join(''):'<p class="hint">'+((store.data.bank||[]).length?'Nenhuma questão encontrada com esses filtros.':'O banco está vazio. Para guardar uma questão, clique com o botão direito nela e escolha “Guardar no banco de questões”.')+'</p>';
 updateBankButton();
}
get('#dialog').addEventListener('click',e=>{
 const b=e.target.closest('[data-bank-view]');if(!b)return;
 bankView=b.dataset.bankView;
 try{localStorage.setItem('prancheta.bankView',bankView);}catch{}
 // Mantém as questões já marcadas ao trocar de visualização.
 const checked=new Set([...dialog.querySelectorAll('#bank-list input[type=checkbox]:checked')].map(c=>c.value));
 dialog.querySelectorAll('[data-bank-view]').forEach(x=>{const on=x.dataset.bankView===bankView;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});
 get('#bank-list').classList.toggle('grid',bankView==='grid');
 paintBank();
 dialog.querySelectorAll('#bank-list input[type=checkbox]').forEach(c=>{c.checked=checked.has(c.value);});
 updateBankButton();
});
function updateBankButton(){
 const n=dialog.querySelectorAll('.bank-list input[type=checkbox]:checked').length,btn=get('#bank-insert-many');
 if(btn){btn.disabled=!n;btn.querySelector('span').textContent=n?'Inserir '+n+(n===1?' questão':' questões'):'Inserir selecionadas';}
}
get('#dialog').addEventListener('input',e=>{
 if(!e.target.closest('#bank'))return;
 if(e.target.id==='bank-query')bankFilter.query=e.target.value;
 else if(e.target.id==='bank-category')bankFilter.category=e.target.value;
 else if(e.target.id==='bank-type')bankFilter.type=e.target.value;
 else if(e.target.type==='checkbox'){updateBankButton();return;}
 paintBank();
});
function insertFromBank(ids){
 const entries=ids.map(i=>(store.data.bank||[]).find(q=>q.id===i)).filter(Boolean);
 if(!entries.length)return;
 dialog.close();
 if(inline)finishInline({silent:true});
 const copies=entries.map(e=>{const c=cloneWithNewIds(e);delete c.bankMeta;return {c,cat:e.bankMeta?.category};});
 const after=selected;
 mutate(d=>{
  d.categories??=[];
  for(const {c,cat} of copies){
   if(!cat)continue;
   let found=d.categories.find(x=>x.name===cat.name);
   if(!found){found={id:id(),name:cat.name,color:cat.color};d.categories.push(found);}
   c.categoryId=found.id;
  }
  const at=after?d.items.findIndex(i=>i.id===after):-1;
  d.items.splice(at<0?d.items.length:at+1,0,...copies.map(x=>x.c));
 });
 selected=copies.at(-1).c.id;
 render();
 notice=copies.length+(copies.length===1?' questão inserida':' questões inseridas')+' do banco.';paintStatus();
 goToItem(copies[0].c.id);
}

// ---- Excluir uma alternativa específica (× no fim da alternativa ou botão direito) ----
function deleteOption(itemId,index){
 const q=doc().items.find(i=>i.id===itemId);
 if(!q||!['multiple_choice','multiple_response'].includes(q.type))return;
 const o=q.options[index];
 if(!o)return;
 if(q.options.length<=2){notice='A questão precisa de pelo menos 2 alternativas.';paintStatus();return;}
 const filled=(o.content||[]).some(b=>b.type!=='text'||plain(b.content));
 if(filled&&!confirm('Excluir a alternativa '+letters(index)+'?\n\n“'+plain(o.content.map(b=>b.content).join(' ')).slice(0,100)+'”\n\nDá para desfazer com Ctrl+Z.'))return;
 const edit=x=>{
  x.options=x.options.filter(y=>y.id!==o.id);
  x.answer.correctOptionIds=x.answer.correctOptionIds.filter(y=>y!==o.id);
  x.updatedAt=new Date().toISOString();
 };
 if(inline?.id===itemId)mutateItem(edit);
 else{if(inline)finishInline({silent:true});selected=itemId;mutate(d=>{const x=d.items.find(i=>i.id===itemId);if(x)edit(x);});}
 notice='Alternativa '+letters(index)+' excluída. Ctrl+Z desfaz.';paintStatus();
}
// Coloca o × no fim das alternativas da questão selecionada ou em edição.
function paintOptionDelete(){
 for(const el of pages.querySelectorAll('.opt-delete'))el.remove();
 const target=inline?.id||selected;
 if(preview||!target)return;
 const q=doc().items.find(i=>i.id===target);
 if(!q||!['multiple_choice','multiple_response'].includes(q.type)||q.options.length<2)return;
 for(const opt of pages.querySelectorAll('[data-item="'+CSS.escape(target)+'"] .answer-option')){
  const i=Number(opt.dataset.option);
  const letterEl=opt.querySelector('.letter');
  if(letterEl){letterEl.title=q.answer.correctOptionIds.includes(q.options[i]?.id)?'Correta no gabarito. Clique para desmarcar; arraste para mudar a ordem':'Clique para marcar como correta no gabarito; arraste para mudar a ordem';letterEl.classList.add('opt-grip');}
  if(inline?.id!==target){opt.classList.add('opt-movable');opt.title='Arraste para mudar a ordem';}
  if(q.options.length>2)opt.insertAdjacentHTML('beforeend','<button type="button" class="opt-delete" data-delete-option="'+i+'" contenteditable="false" tabindex="-1" title="Excluir a alternativa '+letters(i)+'" aria-label="Excluir a alternativa '+letters(i)+'">×</button>');
 }
}
pages.addEventListener('mousedown',e=>{
 const btn=e.target.closest('.opt-delete');
 if(!btn)return;
 e.preventDefault();e.stopPropagation();
},true);
pages.addEventListener('click',e=>{
 const btn=e.target.closest('.opt-delete');
 if(!btn)return;
 e.preventDefault();e.stopPropagation();
 deleteOption(btn.closest('[data-item]').dataset.item,Number(btn.dataset.deleteOption));
},true);

// ---- Clique na letra da alternativa: marca (ou desmarca) a resposta correta ----
const objectiveType=q=>q&&['multiple_choice','multiple_response','true_false'].includes(q.type);
function toggleCorrect(itemId,index){
 const q=doc().items.find(i=>i.id===itemId);
 const o=q?.options?.[index];
 if(!objectiveType(q)||!o)return;
 const multi=q.type==='multiple_response',was=q.answer.correctOptionIds.includes(o.id);
 const edit=x=>{
  const ids=x.answer.correctOptionIds;
  x.answer.correctOptionIds=multi?(was?ids.filter(y=>y!==o.id):[...ids,o.id]):(was?[]:[o.id]);
  x.updatedAt=new Date().toISOString();
 };
 if(inline?.id===itemId)mutateItem(edit,null);
 else mutate(d=>{const x=d.items.find(i=>i.id===itemId);if(x)edit(x);});
 const now=doc().items.find(i=>i.id===itemId);
 const right=now.options.flatMap((y,i)=>now.answer.correctOptionIds.includes(y.id)?[letters(i)]:[]);
 notice=(right.length?'Gabarito: '+right.join(', ')+'.':'Questão sem resposta correta marcada.')+' Ctrl+Z desfaz.';paintStatus();
}
pages.addEventListener('click',e=>{
 if(preview)return;
 const letter=e.target.closest('.answer-option .letter');
 if(!letter)return;
 const art=letter.closest('[data-item]'),target=inline?.id||selected;
 if(!art||art.dataset.item!==target)return;// primeiro clique só seleciona a questão
 if(!objectiveType(doc().items.find(i=>i.id===target)))return;
 e.preventDefault();e.stopPropagation();
 toggleCorrect(target,Number(letter.closest('.answer-option').dataset.option));
},true);
// ---- Arrastar alternativas pela letra para mudar a ordem ----
let optDrag=null;
const canReorder=q=>q&&['multiple_choice','multiple_response'].includes(q.type)&&q.options.length>1;
pages.addEventListener('pointerdown',e=>{
 if(preview||e.button!==0||e.target.closest('.opt-delete,.inline-field,.asset-picture'))return;
 const opt=e.target.closest('.answer-option');
 if(!opt)return;
 const letter=e.target.closest('.letter');
 const art=opt.closest('[data-item]'),target=inline?.id||selected;
 if(!art||art.dataset.item!==target)return;
 // Em edição, o texto serve para selecionar palavras: o arraste fica só na letra.
 if(inline?.id===target&&!letter)return;
 const q=doc().items.find(i=>i.id===target);
 if(!canReorder(q))return;
 // Pela letra o arraste começa na hora; pelo texto, só depois de mover o mouse (clique e duplo clique continuam normais).
 if(letter){e.preventDefault();e.stopPropagation();}
 const r=opt.getBoundingClientRect();
 const ghost=opt.cloneNode(true);
 ghost.querySelector('.opt-delete')?.remove();
 ghost.className='answer-option opt-ghost';
 ghost.style.width=r.width+'px';
 document.body.append(ghost);
 optDrag={itemId:target,from:Number(opt.dataset.option),to:null,opt,ghost,dx:e.clientX-r.left,dy:e.clientY-r.top,pointer:e.pointerId,moved:false,x0:e.clientX,y0:e.clientY,captor:letter||opt};
 if(letter)try{letter.setPointerCapture(e.pointerId);}catch{}
 moveGhost(e);
},true);
function moveGhost(e){
 const d=optDrag;
 d.ghost.style.left=(e.clientX-d.dx)+'px';
 d.ghost.style.top=(e.clientY-d.dy)+'px';
}
pages.addEventListener('pointermove',e=>{
 const d=optDrag;
 if(!d||e.pointerId!==d.pointer)return;
 if(!d.moved&&Math.hypot(e.clientX-d.x0,e.clientY-d.y0)<4)return;
 if(!d.moved){
  d.moved=true;
  try{d.captor.setPointerCapture(d.pointer);}catch{}
  getSelection()?.removeAllRanges();
  d.opt.classList.add('opt-dragging');d.ghost.classList.add('on');document.body.classList.add('opt-drag-active');
 }
 moveGhost(e);
 // alternativa mais próxima do ponteiro (funciona também com alternativas em colunas)
 const opts=[...pages.querySelectorAll('[data-item="'+CSS.escape(d.itemId)+'"] .answer-option')];
 let best=null,dist=Infinity;
 for(const o of opts){
  const r=o.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  const k=Math.hypot((e.clientX-cx)/2,e.clientY-cy);
  if(k<dist){dist=k;best=o;}
 }
 for(const o of opts)o.classList.remove('drop-before','drop-after');
 if(!best){d.to=null;return;}
 const r=best.getBoundingClientRect(),i=Number(best.dataset.option);
 const after=e.clientY>r.top+r.height/2;
 best.classList.add(after?'drop-after':'drop-before');
 let to=after?i+1:i;
 if(to>d.from)to--;// posição final depois de tirar a alternativa do lugar
 d.to=to;
});
function endOptDrag(apply){
 const d=optDrag;
 if(!d)return;
 optDrag=null;
 d.ghost.remove();
 d.opt.classList.remove('opt-dragging');
 document.body.classList.remove('opt-drag-active');
 for(const o of pages.querySelectorAll('.drop-before,.drop-after'))o.classList.remove('drop-before','drop-after');
 if(!apply||!d.moved||d.to==null||d.to===d.from)return;
 const edit=q=>{const [o]=q.options.splice(d.from,1);q.options.splice(d.to,0,o);q.updatedAt=new Date().toISOString();};
 if(inline?.id===d.itemId)mutateItem(edit,null);
 else mutate(x=>{const q=x.items.find(i=>i.id===d.itemId);if(q)edit(q);});
 const q=doc().items.find(i=>i.id===d.itemId);
 const right=q.options.flatMap((o,i)=>q.answer.correctOptionIds.includes(o.id)?[letters(i)]:[]);
 notice='Alternativa '+letters(d.from)+' movida para '+letters(d.to)+'.'+(right.length?' Gabarito agora: '+right.join(', ')+'.':'')+' Ctrl+Z desfaz.';paintStatus();
}
pages.addEventListener('pointerup',e=>{
 if(!optDrag||e.pointerId!==optDrag.pointer)return;
 const moved=optDrag.moved;
 endOptDrag(true);
 if(moved){
  lastDown={};
  // o clique que vem logo depois de soltar não seleciona nem abre nada
  const eat=ev=>{ev.stopPropagation();ev.preventDefault();};
  window.addEventListener('click',eat,{capture:true,once:true});
  setTimeout(()=>window.removeEventListener('click',eat,{capture:true}),300);
 }
});
pages.addEventListener('pointercancel',()=>endOptDrag(false));
document.addEventListener('keydown',e=>{if(optDrag&&e.key==='Escape'){e.preventDefault();endOptDrag(false);}},true);
pages.addEventListener('dragstart',e=>{if(optDrag||imgDrag||e.target.closest?.('.asset-picture,.statement:not(.statement-text),.option-block,.math-chip'))e.preventDefault();},true);
// ---- Arrastar figuras, equações e tabelas dentro da questão ----
// Blocos (imagem, equação, tabela): mudam de posição no enunciado; imagem e equação também vão para uma alternativa.
// Equação no meio do texto (chip): muda de lugar no texto, onde o mouse soltar.
let imgDrag=null;
const blockKindOf=(q,from)=>{const b=from.stmt!=null?q.statement[from.stmt]:q.options?.[from.o]?.content?.[from.b];return b?.type;};
pages.addEventListener('pointerdown',e=>{
 if(preview||cropMode||formula||e.button!==0||e.target.closest('.img-handle,.crop-stage'))return;
 const target=inline?.id||selected;
 const art=e.target.closest('[data-item]');
 if(!art||art.dataset.item!==target)return;
 const q=doc().items.find(i=>i.id===target);
 if(q?.kind!=='question')return;
 // Equação no meio do texto (só com a questão em edição).
 const chip=inline&&e.target.closest('.inline-field .math-chip:not([data-preview])');
 if(chip){
  // Sem preventDefault: o duplo clique continua chegando para abrir a edição.
  imgDrag={itemId:target,kind:'chip',chip,el:chip,x0:e.clientX,y0:e.clientY,started:false,to:null};
  return;
 }
 const grip=e.target.closest('.blk-grip');
 const ob=e.target.closest('.option-block');
 const st=e.target.closest('.statement[data-stmt]:not(.statement-text)');
 let from=null,el=null;
 if(ob){from={o:Number(ob.closest('.answer-option').dataset.option),b:Number(ob.dataset.optBlock)};el=ob;}
 else if(st){from={stmt:Number(st.dataset.stmt)};el=st;}
 if(!from)return;
 const kind=blockKindOf(q,from);
 if(!['image','math','table'].includes(kind))return;
 // Tabela em edição: as células são para digitar; arrasta-se pela alça.
 if(kind==='table'&&inline&&!grip)return;
 imgDrag={itemId:target,kind,from,el,x0:e.clientX,y0:e.clientY,started:false,to:null};
},true);
function dropLine(rect){
 let line=document.querySelector('.blk-drop-line');
 if(!rect){line?.remove();return;}
 if(!line){line=document.createElement('div');line.className='blk-drop-line';document.body.append(line);}
 Object.assign(line.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:(rect.height||2)+'px'});
}
function blockDropTarget(x,y){
 const d=imgDrag,el=document.elementFromPoint(x,y);
 if(d.kind==='chip'){
  const r=document.caretRangeFromPoint?.(x,y);
  const field=r&&fieldOf(r.startContainer);
  if(!field||field.closest('[data-item]')?.dataset.item!==d.itemId||r.startContainer.parentElement?.closest?.('.math-chip'))return null;
  const rect=[...r.getClientRects()][0]||r.startContainer.parentElement.getBoundingClientRect();
  return {range:r,line:{left:rect.left-1,top:rect.top,width:2,height:rect.height||16}};
 }
 const art=el?.closest?.('[data-item]');
 if(!art||art.dataset.item!==d.itemId)return null;
 const opt=el.closest('.answer-option');
 if(opt&&d.kind!=='table'){
  const o=Number(opt.dataset.option);
  if(d.from.o===o)return null;
  return {o,el:opt,label:'Mover para a alternativa '+letters(o)};
 }
 // Posição no enunciado: antes do primeiro bloco cuja metade está abaixo do mouse.
 const sts=[...pages.querySelectorAll('[data-item="'+CSS.escape(d.itemId)+'"] .statement[data-stmt]')];
 if(!sts.length)return null;
 let index=null,ref=null,before=true;
 for(const st of sts){const r=st.getBoundingClientRect();if(y<r.top+r.height/2){index=Number(st.dataset.stmt);ref=st;break;}}
 if(index==null){ref=sts[sts.length-1];index=Number(ref.dataset.stmt)+1;before=false;}
 if(d.from.stmt!=null&&(index===d.from.stmt||index===d.from.stmt+1))return null;
 const r=ref.getBoundingClientRect();
 return {stmt:index,line:{left:r.left,top:(before?r.top:r.bottom)-2,width:r.width,height:3},label:'Mover para cá'};
}
window.addEventListener('pointermove',e=>{
 const d=imgDrag;
 if(!d)return;
 if(!d.started){
  if(Math.hypot(e.clientX-d.x0,e.clientY-d.y0)<6)return;
  d.started=true;
  // Sem o preventDefault no início, o navegador pode ter começado a selecionar texto: limpa.
  if(d.kind!=='chip')getSelection()?.removeAllRanges();
  document.body.classList.add('img-drag-active');
  d.el.classList.add('img-dragging');
  const ghost=document.createElement('div');
  ghost.className='img-ghost';
  const img=d.el.querySelector('img');
  const name={image:'Figura',math:'Equação',table:'Tabela',chip:'Equação'}[d.kind];
  ghost.innerHTML=(img?'<img src="'+esc(img.src)+'" alt="">':'<b class="ghost-kind">'+name+'</b>')+'<span>Arraste até o novo lugar</span>';
  document.body.append(ghost);d.ghost=ghost;
 }
 d.ghost.style.transform='translate('+(e.clientX+12)+'px,'+(e.clientY+12)+'px)';
 for(const el of pages.querySelectorAll('.img-drop-target'))el.classList.remove('img-drop-target');
 d.to=blockDropTarget(e.clientX,e.clientY);
 dropLine(d.to?.line||null);
 if(d.to?.el)d.to.el.classList.add('img-drop-target');
 d.ghost.querySelector('span').textContent=d.to?(d.to.label||'Soltar aqui'):'Arraste até o novo lugar';
});
function endImgDrag(apply){
 const d=imgDrag;imgDrag=null;
 if(!d)return;
 d.ghost?.remove();dropLine(null);
 d.el.classList.remove('img-dragging');
 document.body.classList.remove('img-drag-active');
 for(const el of pages.querySelectorAll('.img-drop-target'))el.classList.remove('img-drop-target');
 if(!d.started)return;
 // O clique que vem depois do arraste não deve selecionar nada.
 const eat=ev=>{ev.stopPropagation();ev.preventDefault();};
 window.addEventListener('click',eat,{capture:true,once:true});
 setTimeout(()=>window.removeEventListener('click',eat,true),300);
 if(!apply||!d.to)return;
 if(d.kind==='chip'){
  d.to.range.insertNode(d.chip);
  const after=document.createRange();after.setStartAfter(d.chip);after.collapse(true);
  fieldOf(d.chip)?.focus({preventScroll:true});
  const sel=getSelection();sel.removeAllRanges();sel.addRange(after);
  commitInline();
  notice='Equação movida. Ctrl+Z desfaz.';paintStatus();
  return;
 }
 const to=d.to,from=d.from;
 const edit=q=>{
  const list=from.stmt!=null?q.statement:q.options[from.o]?.content;
  const index=from.stmt!=null?from.stmt:from.b;
  const [b]=list?.splice(index,1)||[];
  if(!b)return;
  if(to.o!=null){
   if(b.type==='image'&&from.stmt!=null){b.alignment='left';b.widthPercent=Math.min(Number(b.widthPercent)||60,40);}
   q.options[to.o].content.push(b);
  }else{
   if(b.type==='image'&&from.o!=null)b.alignment='center';
   let at=to.stmt;
   if(from.stmt!=null&&from.stmt<at)at--;
   q.statement.splice(Math.min(at,q.statement.length),0,b);
  }
  if(!q.statement.length)q.statement.push(block('text',''));
  if(from.o!=null&&!q.options[from.o].content.some(x=>x.type==='text'))q.options[from.o].content.unshift(block('text',''));
  q.updatedAt=new Date().toISOString();
 };
 if(inline?.id===d.itemId){inline.block=null;inline.optImage=null;mutateItem(edit,null);}
 else mutate(dd=>{const q=dd.items.find(i=>i.id===d.itemId);if(q)edit(q);});
 const name={image:'Figura',math:'Equação',table:'Tabela'}[d.kind];
 notice=(to.o!=null?name+' movida para a alternativa '+letters(to.o):name+' movida')+'. Ctrl+Z desfaz.';
 paintStatus();
}
window.addEventListener('pointerup',()=>{if(imgDrag)endImgDrag(true);});
window.addEventListener('pointercancel',()=>{if(imgDrag)endImgDrag(false);});
document.addEventListener('keydown',e=>{if(imgDrag&&e.key==='Escape'){e.preventDefault();e.stopPropagation();endImgDrag(false);}},true);
// Menu do botão direito
const ctxMenu=document.createElement('div');
ctxMenu.className='ctx-menu';ctxMenu.hidden=true;ctxMenu.setAttribute('role','menu');
document.body.append(ctxMenu);
function closeContextMenu(){ctxMenu.hidden=true;}
function openContextMenu(itemId,x,y,optionIndex=null){
 const it=doc().items.find(i=>i.id===itemId);
 if(!it)return;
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
app.addEventListener('contextmenu',e=>{
 if(preview||e.target.closest('.inline-field'))return;// no texto: menu normal (corretor ortográfico)
 const node=e.target.closest('#pages [data-item], #nav [data-select]');
 if(!node)return;
 e.preventDefault();
 const itemId=node.dataset.item||node.dataset.select;
 if(inline&&inline.id!==itemId)finishInline();
 if(!inline&&selected!==itemId)selectItem(itemId);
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
 if(action==='copy'&&copyItem(itemId)){notice=itemLabel(itemId)+' copiada.';paintStatus();}
 if(action==='cut'&&copyItem(itemId)){if(inline?.id===itemId)finishInline({silent:true});askTrash(itemId,{silent:true});notice='Recortada. Use Colar para colocar em outro lugar.';paintStatus();}
 if(action==='paste'){selected=itemId;pasteFromMenu();}
 if(action==='up'||action==='down')moveItem(itemId,action==='up'?-1:1);
 if(action==='delete'){if(inline?.id===itemId)finishInline({silent:true});askTrash(itemId);}

});
document.addEventListener('mousedown',e=>{if(!ctxMenu.hidden&&!ctxMenu.contains(e.target))closeContextMenu();},true);
document.addEventListener('keydown',e=>{if(!ctxMenu.hidden&&e.key==='Escape'){e.preventDefault();closeContextMenu();}},true);
window.addEventListener('blur',closeContextMenu);
get('#canvas').addEventListener('scroll',closeContextMenu,{passive:true});

// ---- Verificar prova ----
function goToItem(itemId){
 if(!itemId)return;
 if(inline&&inline.id!==itemId)finishInline({silent:true});
 selectItem(itemId);
 const el=get('#pages [data-item="'+CSS.escape(itemId)+'"]');
 el?.scrollIntoView({block:'center',behavior:'smooth'});
 el?.classList.add('flash');setTimeout(()=>el?.classList.remove('flash'),1400);
}
function showCheck(beforePrint=false){
 if(inline)commitInline();
 const issues=checkDocument(doc(),{assets:store.data.assets});
 const icons={error:'✖',warn:'!',info:'i'};
 const names={error:'Erro',warn:'Atenção',info:'Sugestão'};
 const groups=new Map();
 for(const i of issues){const k=i.itemId||'';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);}
 const counts=['error','warn','info'].map(l=>[l,issues.filter(i=>i.level===l).length]).filter(([,n])=>n);
 const body=!issues.length?'<p class="check-ok">✔ Tudo certo: nenhum problema encontrado.</p>':
  '<p class="check-summary">'+counts.map(([l,n])=>'<span class="check-'+l+'">'+n+' '+(n===1?names[l].toLowerCase():{error:'erros',warn:'avisos',info:'sugestões'}[l])+'</span>').join(' · ')+'</p>'+
  '<div class="check-list">'+[...groups].map(([itemId,list])=>'<section><h4>'+(itemId?'<button type="button" class="link" data-action="go-item" data-id="'+esc(itemId)+'">'+esc(itemLabel(itemId))+'</button>':'Avaliação')+'</h4><ul>'+list.map(i=>'<li class="check-'+i.level+'"><span class="check-icon" title="'+names[i.level]+'">'+icons[i.level]+'</span>'+esc(i.text)+'</li>').join('')+'</ul></section>').join('')+'</div>';
 show(beforePrint?'Antes de imprimir':'Verificar prova',(beforePrint?'<p class="warning">A verificação encontrou erros nesta avaliação.</p>':'')+body+
  (beforePrint?'<div class="account-actions">'+button('close',null,'Voltar e corrigir','class="primary"')+button('print','file','Imprimir mesmo assim','data-force="1"')+'</div>':''));
}

// ---- Localizar e substituir ----
let findState={query:'',replacement:'',caseSensitive:false,wholeWord:false};
function showFind(){
 if(inline)finishInline({silent:true});
 const f=findState;
 show('Localizar e substituir','<form id="find-form" class="find-form" autocomplete="off">'+
  '<label>Localizar<input name="query" value="'+esc(f.query)+'" autofocus></label>'+
  '<label>Substituir por<input name="replacement" value="'+esc(f.replacement)+'"></label>'+
  '<div class="find-options"><label class="check-field"><input type="checkbox" name="caseSensitive"'+(f.caseSensitive?' checked':'')+'> Diferenciar maiúsculas</label><label class="check-field"><input type="checkbox" name="wholeWord"'+(f.wholeWord?' checked':'')+'> Palavra inteira</label></div>'+
  '<div id="find-results" class="find-results" aria-live="polite"></div>'+
  '<div class="account-actions">'+button('replace-all','undo','Substituir tudo','class="primary"')+button('close',null,'Fechar')+'</div></form>');
 dialog.dataset.view='find';
 paintFindResults();
 requestAnimationFrame(()=>{const i=dialog.querySelector('input[name=query]');i?.focus();i?.select();});
}
function readFind(){
 const form=get('#find-form');
 if(!form)return;
 findState={query:form.query.value,replacement:form.replacement.value,caseSensitive:form.caseSensitive.checked,wholeWord:form.wholeWord.checked};
}
function paintFindResults(){
 readFind();
 const box=get('#find-results');
 if(!box)return;
 const re=finder(findState.query,findState);
 if(!re){box.innerHTML='<p class="hint">Digite o que procurar. A busca passa por enunciados, alternativas, subitens, textos e resoluções desta avaliação.</p>';return;}
 const results=findMatches(doc().items,re);
 box.innerHTML='<p class="hint">'+(results.length?results.length+(results.length===1?' ocorrência':' ocorrências'):'Nada encontrado.')+'</p>'+
  results.slice(0,80).map(r=>'<button type="button" class="find-hit" data-action="go-item" data-id="'+esc(r.itemId)+'"><b>'+esc(itemLabel(r.itemId))+'</b> <small>'+esc(r.where)+'</small><span>'+esc(r.before)+'<mark>'+esc(r.match)+'</mark>'+esc(r.after)+'</span></button>').join('')+
  (results.length>80?'<p class="hint">Mostrando as 80 primeiras.</p>':'');
}
function doReplaceAll(){
 readFind();
 const re=finder(findState.query,findState);
 if(!re)return;
 const n=findMatches(doc().items,re).length;
 if(!n){paintFindResults();return;}
 if(!confirm('Substituir '+n+(n===1?' ocorrência':' ocorrências')+' de “'+findState.query+'” por “'+findState.replacement+'”?\n\nDá para desfazer com Ctrl+Z.'))return;
 let done=0;
 mutate(d=>{done=replaceAll(d.items,finder(findState.query,findState),esc(findState.replacement));});
 notice=done+(done===1?' substituição feita.':' substituições feitas.');paintStatus();
 paintFindResults();
}
get('#dialog').addEventListener('input',e=>{if(e.target.closest('#find-form'))paintFindResults();});

// ---- Pedidos de questões a outros professores ----
// O pedido fica no Supabase (question_requests); a pessoa recebe um link pessoal (convite.html#chave)
// que mostra todos os pedidos dela. Quando ela envia, a prova mostra o aviso e as questões podem ser importadas.
let reqCache={invites:[],requests:[],loaded:false,error:''},reviewCache=null;
const REQ_SEEN='prancheta.requestsSeen';
const reqForDoc=()=>{const d=doc();return d?reqCache.requests.filter(r=>r&&r.doc_id===d.id&&r.status!=='cancelled'):[];};
const reqReceived=()=>reqForDoc().filter(r=>r.status==='submitted');
const inviteOf=t=>reqCache.invites.find(i=>i.token===t);
const toInvitee=r=>({id:r.id,docTitle:r.doc_title,items:r.items||[],message:r.message,due:r.due,status:r.status});
const reqWhen=iso=>iso?new Date(iso).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'';
const receivedPill=()=>{const n=reqReceived().length;return n?button('requests','mail',n===1?'Questões recebidas':n+' pedidos com questões recebidas','class="received-pill" title="Revisar e importar as questões enviadas"'):'';};
function paintReceived(){const slot=get('#received-slot');if(slot)slot.innerHTML=receivedPill();}
async function loadRequests(){
 if(!client?.user)return;
 try{
  const [invites,requests]=await Promise.all([client.listInvites(),client.listRequests()]);
  const before=reqReceived().map(r=>r.id+r.status).join();
  reqCache={invites,requests,loaded:true,error:''};
  const now=reqReceived();
  if(now.map(r=>r.id+r.status).join()!==before){paintNav();paintReceived();}
  // Aviso uma vez por envio (reenvios contam de novo).
  let seen=[];try{seen=JSON.parse(localStorage.getItem(REQ_SEEN)||'[]');}catch{}
  const fresh=now.filter(r=>!seen.includes(r.id+'@'+r.submitted_at));
  if(fresh.length){
   const who=[...new Set(fresh.map(r=>inviteOf(r.invite_token)?.name||'Um professor'))].join(', ');
   notice=who+(fresh.length>1?' enviaram':' enviou')+' questões para esta prova. Clique em “Questões recebidas”, no topo, para revisar e importar.';
   paintStatus();
   try{localStorage.setItem(REQ_SEEN,JSON.stringify([...seen,...fresh.map(r=>r.id+'@'+r.submitted_at)].slice(-300)));}catch{}
  }
 }catch(e){
  reqCache.error=e.code==='PGRST205'||e.code==='42P01'||(e.status===404&&e.code)?'As tabelas de pedidos ainda não existem no Supabase. Rode o arquivo supabase.sql de novo no SQL Editor do Supabase.':e.message;
 }
 if(dialog.open&&dialog.dataset.view==='requests')showRequests();
}
function showRequests(){
 if(reqTab==='catalog')return showCatalog();
 if(reqTab==='central')return showCentral();
 if(reqTab==='panel')return showPanel();
 showRequestList();
}
function showRequestList(){
 if(needLogin())return;
 if(!client?.user){show('Pedir questões','<p class="hint">Para pedir questões a outros professores, entre na conta online. Os pedidos e as questões enviadas ficam guardados no Supabase.</p>');return;}
 if(!reqCache.loaded&&!reqCache.error)loadRequests();
 const list=reqForDoc();
 const invChip=inv=>{const st=inviteStatus(inv,reqCache.requests);return '<span class="inv-chip '+st+'" title="Situação do convite desta pessoa">'+esc(INVITE_STATUS[st])+'</span>';};
 const row=r=>{
  const inv=inviteOf(r.invite_token)||{};
  const live=!['imported','cancelled'].includes(r.status);
  return '<div class="req-row" data-req="'+esc(r.id)+'"><div class="req-main"><div><b>'+esc(inv.name||'Pessoa removida')+'</b> <small>'+esc(inv.email||'')+'</small> '+(inv.token?invChip(inv):'')+'</div>'+
   '<ul>'+(r.items||[]).map(it=>'<li>'+esc(itemLabelFor(it))+'</li>').join('')+'</ul>'+
   '<small>'+(r.due?'Prazo '+dateBR(r.due)+' · ':'')+(r.status==='open'?'Pedido em '+reqWhen(r.created_at):r.submitted_at?'Recebido em '+reqWhen(r.submitted_at):'')+reviewSummary(r)+'</small></div>'+
   '<span class="req-chip '+esc(r.status)+'">'+esc(REQ_STATUS[r.status]||r.status)+'</span>'+
   '<div class="req-actions">'+(r.status==='submitted'?button('request-review','check','Revisar e importar','class="mini primary" data-id="'+esc(r.id)+'"'):['reviewed','correction','imported'].includes(r.status)?button('request-review','check','Ver questões','class="mini" data-id="'+esc(r.id)+'"'):'')+
   (r.status==='open'?button('request-edit','pencil','Editar','class="mini" data-id="'+esc(r.id)+'"'):'')+
   (live?button('request-due','undo','Prorrogar prazo','class="mini" data-id="'+esc(r.id)+'"'):'')+
   (r.status!=='imported'?button('request-mail','mail','Convite','class="mini" data-token="'+esc(r.invite_token)+'" title="Mensagem com o link para enviar à pessoa"'):'')+
   (r.status==='open'?button('request-cancel','close','Cancelar','class="mini danger" data-id="'+esc(r.id)+'"'):'')+'</div>'+
   '<div class="req-due" hidden><label>Novo prazo<input type="date" value="'+esc(r.due||'')+'"></label>'+button('request-due-save',null,'Salvar prazo','class="mini primary" data-id="'+esc(r.id)+'"')+'</div></div>';
 };
 const people=reqCache.invites;
 const openCount=t=>reqCache.requests.filter(r=>r.invite_token===t&&['open','correction'].includes(r.status)).length;
 const person=p=>{
  const st=inviteStatus(p,reqCache.requests);
  return '<div class="req-person"><div class="req-person-main"><b>'+esc(p.name)+'</b> <small>'+esc(p.email)+' · '+openCount(p.token)+' em aberto'+(p.last_access_at?' · último acesso '+reqWhen(p.last_access_at):'')+'</small> '+invChip(p)+'</div>'+
   '<div class="req-person-actions"><label class="inv-exp">Link vale até<input type="date" value="'+esc(String(p.expires_at||'').slice(0,10))+'" data-exp="'+esc(p.token)+'"></label>'+
   (st==='revoked'?button('invite-renew',null,'Reativar com link novo','class="mini primary" data-token="'+esc(p.token)+'"'):
    button('request-mail','mail','Convite','class="mini" data-token="'+esc(p.token)+'"')+button('invite-renew',null,'Link novo','class="mini" data-token="'+esc(p.token)+'" title="Gera um link novo; o antigo para de funcionar"')+button('invite-revoke',null,'Revogar acesso','class="mini danger" data-token="'+esc(p.token)+'"'))+
   '</div></div>';
 };
show('Pedidos de questões',reqTabs()+'<div class="requests">'+
  '<p class="hint">Peça questões a outros professores: cada pessoa recebe um link pessoal (sem precisar de conta) com todos os pedidos feitos a ela, escreve ou cola as questões, com imagens e equações, e envia. Quando chegam, esta prova avisa e você revisa antes de importar.</p>'+
  (reqCache.error?'<p class="warning">'+esc(reqCache.error)+'</p>':!reqCache.loaded?'<p class="hint">Carregando os pedidos…</p>':'')+
  '<h3>Nesta avaliação</h3>'+(list.length?list.map(row).join(''):'<p class="hint">Nenhum pedido feito para esta avaliação.</p>')+
  '<div class="account-actions">'+button('request-new','plus','Novo pedido','class="primary"'+(reqCache.error?' disabled':''))+'</div>'+
  (people.length?'<details class="req-people"'+(reqPeopleOpen?' open':'')+'><summary>Pessoas convidadas ('+people.length+')</summary>'+people.map(person).join('')+'</details>':'')+
  '</div>');
 dialog.dataset.view='requests';
}
let reqPeopleOpen=false;
get('#dialog').addEventListener('toggle',e=>{if(e.target.classList?.contains('req-people'))reqPeopleOpen=e.target.open;},true);
const itemLabelFor=it=>reqItemLabel(it);
// Resumo da revisão: "3 importadas · 1 correção pedida".
function reviewSummary(r){
 const n={};for(const v of Object.values(r.review||{}))n[v.status]=(n[v.status]||0)+1;
 const parts=[['imported','importada','importadas'],['approved','aprovada','aprovadas'],['rejected','rejeitada','rejeitadas'],['correction','correção pedida','correções pedidas'],['resubmitted','corrigida','corrigidas']].filter(([k])=>n[k]).map(([k,a,b])=>n[k]+' '+(n[k]===1?a:b));
 return parts.length?' · '+parts.join(' · '):'';
}
// Uma linha do pedido. Num pedido novo cada linha escolhe a prova (um convite pode juntar várias provas).
function requestRow(it={},{withDoc=true}={}){
 const docId=it.docId||doc().id,d=store.data.docs.find(x=>x.id===docId)||doc();
 const cats=categoriesOf(d);
 const opt=(v,label,cur)=>'<option value="'+esc(v)+'"'+(String(cur??'')===String(v)?' selected':'')+'>'+esc(label)+'</option>';
 return '<div class="req-item-row'+(withDoc?' with-doc':'')+'" data-item-id="'+esc(it.id||'')+'">'+
  (withDoc?'<label class="req-doc">Prova<select name="docId">'+store.data.docs.map(x=>opt(x.id,x.title||'Sem título',docId)).join('')+'</select></label>':'')+
  '<label>Disciplina<input name="discipline" list="req-disciplines" required value="'+esc(it.discipline||'')+'"></label>'+
  '<label>Curso<select name="course">'+opt('','—',it.course)+[...new Set([...catalog().courses.map(c=>c.name),...(it.course?[it.course]:[])])].map(c=>opt(c,c,it.course)).join('')+'</select></label>'+
  '<label class="narrow">Ano<select name="year">'+opt('','—',it.year)+[...new Set([...catalog().years.map(y=>y.name),...(it.year?[it.year]:[])])].map(y=>opt(y,y,it.year)).join('')+'</select></label>'+
  '<label class="narrow">Quantidade<input name="count" type="number" min="1" max="30" value="'+esc(it.count||1)+'" required></label>'+
  '<label>Tipo<select name="type">'+Object.entries(REQUEST_TYPES).map(([k,v])=>opt(k,v,it.type||'multiple_choice')).join('')+'</select></label>'+
  '<label class="narrow">Pontos cada<input name="points" type="number" min="0" max="100" step="0.1" placeholder="—" value="'+esc(it.points??'')+'"></label>'+
  '<label class="req-cat"'+(cats.length?'':' hidden')+'>Categoria na prova<select name="categoryId">'+opt('','—',it.categoryId)+cats.map(c=>opt(c.id,c.name,it.categoryId)).join('')+'</select></label>'+
  '<label class="wide">Observações<input name="notes" placeholder="assunto, nível, formato…" value="'+esc(it.notes||'')+'"></label>'+
  button('request-del-row','close','','class="mini req-del" aria-label="Tirar esta linha" title="Tirar esta linha"')+'</div>';
}
function showRequestForm(edit=null){
 const people=reqCache.invites.filter(i=>i.active!==false);
 const names=[...new Set([...categoriesOf(doc()).map(c=>c.name),...catalog().disciplines.map(x=>x.name).filter(Boolean),...(store.data.disciplines||[])])];
 const inv=edit&&inviteOf(edit.invite_token);
 const docOf=edit&&store.data.docs.find(x=>x.id===edit.doc_id);
 show(edit?'Editar pedido':'Novo pedido de questões','<form id="request-form" class="request-form"'+(edit?' data-edit="'+esc(edit.id)+'" data-doc-id="'+esc(edit.doc_id)+'"':'')+'>'+
  (edit?'<p class="hint">Pedido para <b>'+esc(inv?.name||'')+'</b> na avaliação “'+esc(edit.doc_title)+'”. Dá para mudar enquanto a pessoa ainda não enviou; o link continua o mesmo.</p>':
  '<fieldset><legend>Para quem</legend><label>Pessoa<select name="who">'+people.map(p=>'<option value="'+esc(p.token)+'">'+esc(p.name)+' – '+esc(p.email)+'</option>').join('')+'<option value="__new"'+(people.length?'':' selected')+'>Nova pessoa…</option></select></label>'+
  '<div class="new-person"'+(people.length?' hidden':'')+'><label>Nome<input name="name" autocomplete="off"></label><label>E-mail<input name="email" type="email" autocomplete="off"></label></div></fieldset>')+
  '<fieldset><legend>Questões pedidas</legend><div id="req-rows">'+(edit?(edit.items||[]).map(it=>requestRow({...it,docId:edit.doc_id},{withDoc:false})).join(''):requestRow())+'</div>'+
  button('request-add-row','plus',edit?'Outra disciplina ou curso':'Outra linha (disciplina, curso ou prova)','class="mini"'+(edit?' data-doc="'+esc(edit.doc_id)+'"':''))+
  (edit?'':'<p class="hint">Cada linha pode ser de uma prova diferente: a pessoa recebe tudo no mesmo link e cada prova recebe só as suas questões.</p>')+'</fieldset>'+
  '<label>Mensagem (opcional)<textarea name="message" rows="2" placeholder="Ex.: nível médio, conteúdo do 2º trimestre.">'+esc(edit?.message||'')+'</textarea></label>'+
  '<label class="narrow-field">Prazo (opcional)<input name="due" type="date" value="'+esc(edit?.due||'')+'"></label>'+
  '<datalist id="req-disciplines">'+names.map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist>'+
  '<p class="warning" role="status"></p>'+
  '<div class="account-actions"><button class="primary">'+(edit?'Salvar alterações':'Criar pedido')+'</button>'+button('requests',null,'Voltar')+'</div></form>');
 dialog.dataset.view='request-new';
 if(edit&&!docOf)dialog.querySelector('.warning').textContent='A avaliação deste pedido não está aberta neste navegador; as categorias não aparecem.';
}
// Ordem automática ligada: as setas ficam apagadas (a ordem é escolhida ao organizar).
get('#dialog').addEventListener('change',e=>{if(e.target.name==='autoOrder')e.target.closest('form').querySelector('.cat-order')?.classList.toggle('auto',e.target.checked);});
get('#dialog').addEventListener('change',e=>{
 const form=e.target.closest('#request-form');if(!form)return;
 if(e.target.name==='who')form.querySelector('.new-person').hidden=e.target.value!=='__new';
 const row=e.target.closest('.req-item-row');
 // Trocou a prova da linha: as categorias passam a ser as daquela prova.
 if(e.target.name==='docId'&&row){
  const d=store.data.docs.find(x=>x.id===e.target.value),cats=categoriesOf(d||{});
  const box=row.querySelector('.req-cat');box.hidden=!cats.length;
  box.querySelector('select').innerHTML='<option value="">—</option>'+cats.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('');
 }
 // Disciplina com o mesmo nome de uma categoria da prova: já escolhe a categoria.
 if(e.target.name==='discipline'&&row){
  const d=store.data.docs.find(x=>x.id===(row.querySelector('[name="docId"]')?.value||form.dataset.docId))||doc();
  const sel=row.querySelector('[name="categoryId"]');
  const cat=categoriesOf(d).find(c=>c.name.trim().toLowerCase()===e.target.value.trim().toLowerCase());
  if(sel&&cat&&!sel.value)sel.value=cat.id;
 }
});
// Validade do link (Pessoas convidadas): salva ao escolher a data.
get('#dialog').addEventListener('change',async e=>{
 const t=e.target.dataset?.exp;if(!t)return;
 try{const u=await client.updateInvite(t,{expires_at:e.target.value||null});if(u)reqCache.invites=reqCache.invites.map(i=>i.token===t?u:i);notice=e.target.value?'Link vale até '+dateBR(e.target.value)+'.':'Link sem data de validade.';paintStatus();showRequests();}
 catch(err){alert(err.message);}
});
async function createRequestFrom(form){
 const data=new FormData(form),warn=form.querySelector('.warning'),btn=form.querySelector('button.primary');
 const rows=[...form.querySelectorAll('.req-item-row')].map(row=>{
  const v=n=>row.querySelector('[name="'+n+'"]')?.value??'';
  return {docId:v('docId'),item:{id:row.dataset.itemId||crypto.randomUUID().slice(0,8),discipline:v('discipline').trim(),course:v('course').trim(),year:v('year').trim(),count:Math.max(1,Math.min(30,Number(v('count'))||1)),type:v('type')||'multiple_choice',points:v('points')===''?null:Number(v('points')),categoryId:v('categoryId')||null,notes:v('notes').trim()}};
 }).filter(x=>x.item.discipline);
 if(!rows.length){warn.textContent='Preencha pelo menos uma disciplina.';return;}
 const message=String(data.get('message')||'').trim(),due=data.get('due')||null;
 btn.disabled=true;warn.textContent='Salvando…';
 try{
  if(form.dataset.edit){
   const rid=form.dataset.edit,r=reqCache.requests.find(x=>x.id===rid);
   if(r?.status!=='open'){warn.textContent='A pessoa já enviou as questões: o pedido não pode mais mudar (só o prazo).';btn.disabled=false;return;}
   const u=await client.updateRequest(rid,{items:rows.map(x=>x.item),message,due});
   if(u)reqCache.requests=reqCache.requests.map(x=>x.id===rid?{...x,...u}:x);
   notice='Pedido atualizado. A pessoa vê a mudança no mesmo link.';paintStatus();showRequests();return;
  }
  let token=data.get('who');
  if(token==='__new'){
   const name=String(data.get('name')||'').trim(),email=String(data.get('email')||'').trim().toLowerCase();
   if(!name||!/^\S+@\S+\.\S+$/.test(email)){warn.textContent='Preencha o nome e um e-mail válido.';btn.disabled=false;return;}
   const existing=reqCache.invites.find(i=>i.email.toLowerCase()===email);
   if(existing)token=existing.token;
   else{const inv=await client.saveInvite({token:newToken(),name,email,created_by:client.user});reqCache.invites.push(inv);token=inv.token;}
  }
  // Um pedido por prova, todos no mesmo link da pessoa.
  const byDoc=new Map();
  for(const x of rows){const id=x.docId||doc().id;if(!byDoc.has(id))byDoc.set(id,[]);byDoc.get(id).push(x.item);}
  for(const [docId,items] of byDoc){
   const d=store.data.docs.find(x=>x.id===docId);
   const r=await client.createRequest({invite_token:token,doc_id:docId,doc_title:d?.title||'',items,message,due});
   reqCache.requests.unshift(r);
  }
  showInviteMail(token,(byDoc.size>1?'Pedidos criados para '+byDoc.size+' provas.':'Pedido criado.')+' Agora envie o convite para a pessoa:');
 }catch(e){warn.textContent=e.status===409?'Já existe uma pessoa com este e-mail. Escolha-a na lista.':e.message;btn.disabled=false;}
}
function showInviteMail(token,lead=''){
 const inv=inviteOf(token);if(!inv)return;
 const link=inviteLink(location.href,token);
 const m=inviteMail(inv,reqCache.requests.filter(r=>r.invite_token===token).map(toInvitee),link);
 const gmail='https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(inv.email)+'&su='+encodeURIComponent(m.subject)+'&body='+encodeURIComponent(m.body);
 const sent='data-action="invite-sent" data-token="'+esc(token)+'"';
 show('Convite para '+inv.name,'<div class="invite-mail">'+(lead?'<p class="req-ok">'+esc(lead)+'</p>':'')+
  '<p class="hint">O link é pessoal: mostra a '+esc(inv.name.split(/\s+/)[0])+' todos os pedidos em aberto, de todas as provas. Um pedido novo para a mesma pessoa usa o mesmo link, então basta avisá-la.'+(inv.expires_at?' Vale até '+dateBR(String(inv.expires_at).slice(0,10))+'.':'')+'</p>'+
  '<label>Para<input readonly value="'+esc(inv.email)+'"></label>'+
  '<label>Assunto<input readonly value="'+esc(m.subject)+'"></label>'+
  '<label>Mensagem<textarea readonly rows="11" id="invite-body">'+esc(m.body)+'</textarea></label>'+
  '<div class="account-actions"><a class="button primary" href="'+esc(gmail)+'" target="_blank" rel="noopener" '+sent+'>'+icon('mail')+'<span>Abrir no Gmail</span></a>'+
  '<a class="button" href="'+esc(m.mailto)+'" '+sent+'>Outro programa de e-mail</a>'+
  button('copy-invite',null,'Copiar mensagem','data-token="'+esc(token)+'"')+button('copy-link',null,'Copiar link','data-link="'+esc(link)+'" data-token="'+esc(token)+'"')+
  (sendQueue?button('send-next',null,sendQueue.i+1<sendQueue.tokens.length?'Próximo convite ('+(sendQueue.i+2)+' de '+sendQueue.tokens.length+')':'Concluir','class="primary"'):button('requests',null,'Voltar'))+'</div></div>');
 if(sendQueue)dialog.querySelector('.invite-mail').insertAdjacentHTML('afterbegin','<p class="queue-step">Convite '+(sendQueue.i+1)+' de '+sendQueue.tokens.length+'</p>');
 dialog.dataset.view='invite';
}
// O editor abriu o e-mail ou copiou o link: o convite passa a "Enviado".
async function markInviteSent(token){
 const inv=inviteOf(token);
 if(!inv||inv.sent_at)return;
 try{const u=await client.updateInvite(token,{sent_at:new Date().toISOString()});if(u)reqCache.invites=reqCache.invites.map(i=>i.token===token?u:i);}catch{}
}
async function inviteRevoke(token){
 const inv=inviteOf(token);
 if(!confirm('Revogar o acesso de '+(inv?.name||'esta pessoa')+'?\n\nO link para de funcionar na hora. As questões já enviadas continuam aqui.'))return;
 try{const u=await client.updateInvite(token,{active:false});if(u)reqCache.invites=reqCache.invites.map(i=>i.token===token?u:i);notice='Acesso revogado.';paintStatus();showRequests();}
 catch(e){alert(e.message);}
}
async function inviteRenew(token){
 const inv=inviteOf(token);
 if(!confirm('Gerar um link novo para '+(inv?.name||'esta pessoa')+'?\n\nO link antigo para de funcionar; os pedidos continuam os mesmos.'))return;
 try{
  const fresh=newToken();
  const u=await client.updateInvite(token,{token:fresh,active:true,sent_at:null});
  if(!u)throw new Error('Pessoa não encontrada.');
  reqCache.invites=reqCache.invites.map(i=>i.token===token?u:i);
  reqCache.requests=reqCache.requests.map(r=>r.invite_token===token?{...r,invite_token:fresh}:r);
  showInviteMail(fresh,'Link novo criado: o antigo não funciona mais. Envie o novo:');
 }catch(e){alert(e.message);}
}
async function saveDue(rid,value){
 try{
  const u=await client.updateRequest(rid,{due:value||null});
  if(u)reqCache.requests=reqCache.requests.map(x=>x.id===rid?{...x,...u}:x);
  notice=value?'Prazo prorrogado para '+dateBR(value)+'.':'Prazo removido.';paintStatus();showRequests();
 }catch(e){alert(e.message);}
}
function copyToClipboard(text,ok){
 navigator.clipboard?.writeText(text).then(()=>{notice=ok;paintStatus();},()=>{prompt('Copie o texto:',text);});
}
async function showRequestReview(rid){
 show('Questões recebidas','<p class="hint">Carregando as questões…</p>');dialog.dataset.view='request-review';
 try{
  const r=await client.getRequest(rid);
  if(!r?.submission){show('Questões recebidas','<p class="hint">Este pedido ainda não tem questões enviadas.</p><div class="account-actions">'+button('requests',null,'Voltar')+'</div>');return;}
  r.review??={};
  reviewCache={r,inv:inviteOf(r.invite_token)||{},mail:false};
  paintReview();
 }catch(e){show('Questões recebidas','<p class="warning">'+esc(e.message)+'</p><div class="account-actions">'+button('requests',null,'Voltar')+'</div>');}
}
// Questão já importada para esta prova (mesmo pedido e mesma questão): não importa de novo.
const importedInDoc=(rid,key)=>doc().items.find(i=>i.requestInfo?.requestId===rid&&i.requestInfo?.key===key);
const canImport=(r,key)=>['pending','resubmitted','approved'].includes(reviewOf(r,key))&&!importedInDoc(r.id,key)&&r.doc_id===doc().id;
function paintReview(){
 const {r,inv}=reviewCache;
 const keep=dialog.querySelector('.req-review')?.scrollTop||0;
 const checked=new Set([...dialog.querySelectorAll('.rq-pick:checked')].map(c=>c.value));
 const {questions,assets}=submissionToEditor({...toInvitee(r),inviteName:inv.name},withEdits(r));
 const pic=(list,id)=>{const a=list.find(x=>x.id===id);return a?'<img class="req-pic" src="'+esc(safeImage(a.url))+'" alt="">':'';};
 const blocks=(list,pics)=>list.map(b=>b.type==='image'?pic(pics,b.assetId):'<span>'+b.content+'</span>').join('');
 const body=(q,pics)=>'<div class="paste-stmt">'+blocks(q.statement,pics)+'</div>'+
  (q.options.length?'<ol class="paste-opts">'+q.options.map((o,k)=>'<li class="'+(q.answer.correctOptionIds.includes(o.id)?'is-right':'')+'"><span class="letter">'+'ABCDEFGH'[k]+'</span><span>'+blocks(o.content,pics)+'</span></li>').join('')+'</ol>':'')+
  (q.answer.explanation?'<p class="hint">Resposta esperada: '+esc(q.answer.explanation)+'</p>':'');
 const card=(q,i)=>{
  const key=q.requestInfo.key,st=reviewOf(r,key),info=r.review[key]||{},inDoc=importedInDoc(r.id,key);
  const prev=previousVersion(r,key);
  let old='';
  if(prev){const it=(r.items||[]).find(x=>x.id===q.requestInfo.itemId);const o=submissionToEditor({...toInvitee(r),items:[it]},{items:[{itemId:it.id,questions:[prev.q]}],images:prev.images});if(o.questions[0])old='<details class="rq-old"><summary>Versão anterior ('+reqWhen(prev.at)+')</summary>'+body(o.questions[0],o.assets)+'</details>';}
  const btn=(a,label,cls='')=>button(a,null,label,'class="mini '+cls+'" data-key="'+esc(key)+'"');
  return '<div class="rq-card '+esc(st)+'" data-key="'+esc(key)+'">'+
   '<div class="paste-q-head">'+(canImport(r,key)?'<input type="checkbox" class="rq-pick" value="'+esc(key)+'"'+(checked.has(key)?' checked':'')+' aria-label="Selecionar para importar">':'')+
   '<b>Questão '+(i+1)+'</b><small>'+(q.type==='essay'?'discursiva':'múltipla escolha')+'</small><span class="rq-chip '+esc(st)+'">'+esc(Q_STATUS[st]||st)+'</span>'+(info.edited?'<span class="rq-chip edited" title="Editada por você em '+esc(reqWhen(info.editedAt))+'. O original continua guardado.">Editada</span>':'')+'</div>'+
   body(q,assets)+
   (info.note&&(st==='correction'||st==='resubmitted')?'<p class="rq-note"><b>Sua observação:</b> '+esc(info.note)+'</p>':'')+old+
   '<div class="rq-actions">'+
    (st==='imported'||inDoc?(inDoc?button('go-item',null,'Ir para a questão na prova','class="mini" data-id="'+esc(inDoc.id)+'"'):'<small class="hint">Importada em '+reqWhen(info.at)+'</small>'):
     (canImport(r,key)?btn('rq-import','Importar','primary'):'')+
     (st!=='approved'&&st!=='correction'?btn('rq-approve','Aprovar'):'')+
     (st!=='rejected'&&st!=='correction'?btn('rq-reject','Rejeitar','danger'):'')+
     (st!=='correction'?btn('rq-fix','Pedir correção'):btn('rq-unfix','Desfazer pedido de correção'))+
     (st!=='correction'?btn('rq-edit','Editar'):'')+(info.edited?btn('rq-edit-undo','Voltar ao original'):''))+
   '</div>'+
   '<div class="rq-edit" hidden><label>Editar a questão (alternativas a) b) c)…, com * depois da correta; **negrito**, $equação$)<textarea rows="8" spellcheck="true">'+esc(sentQuestionText(info.edited||sentQuestions(r).find(x=>x.key===key)?.q||{}))+'</textarea></label><p class="hint">As imagens e a resposta esperada continuam as da questão enviada.</p><div class="account-actions">'+btn('rq-edit-save','Salvar edição','primary')+'</div></div>'+
   '<div class="rq-fix" hidden><label>O que precisa mudar (a pessoa vê esta observação)<textarea rows="2"></textarea></label><div class="account-actions">'+btn('rq-fix-send','Devolver para correção','primary')+'</div></div>'+
   '</div>';
 };
 const groups=(r.items||[]).map(it=>{
  const qs=questions.filter(q=>q.requestInfo.itemId===it.id);
  const open=qs.filter(q=>['pending','resubmitted'].includes(reviewOf(r,q.requestInfo.key))).length;
  return qs.length?'<div class="req-item-title"><h3>'+esc(reqItemLabel(it))+'</h3>'+(open>1?button('rq-approve-item','check','Aprovar todas desta disciplina','class="mini" data-item="'+esc(it.id)+'"'):'')+'</div>'+qs.map(card).join(''):'';
 }).join('');
 const fixing=sentQuestions(r).filter(x=>reviewOf(r,x.key)==='correction').length;
 const importable=sentQuestions(r).filter(x=>canImport(r,x.key)).length;
 show('Questões de '+(inv.name||'convidado'),'<div class="req-review"><p class="hint">Enviadas em '+reqWhen(r.submitted_at)+' para “'+esc(r.doc_title)+'”. Aprove, rejeite ou peça correção de cada questão. Importar coloca a questão depois da questão selecionada (ou no fim), com os pontos e a categoria do pedido; a contribuição original fica guardada.</p>'+
  (sentQuestions(r).filter(x=>['pending','resubmitted'].includes(reviewOf(r,x.key))).length>1?'<div class="rq-bulk">'+button('rq-approve-all','check','Aprovar todas as pendentes','class="mini primary"')+'<small class="hint">Revisão coletiva: aprova de uma vez as questões que ainda não foram revisadas.</small></div>':'')+
  (fixing?'<div class="rq-mail"><span>'+fixing+(fixing===1?' questão devolvida':' questões devolvidas')+' para correção. Avise '+esc((inv.name||'a pessoa').split(/\s+/)[0])+':</span>'+button('rq-mail','mail','Escrever e-mail','class="mini primary"')+'</div>':'')+
  groups+
  (r.doc_id!==doc().id?'<p class="warning">Este pedido é da avaliação “'+esc(r.doc_title)+'”. Abra essa avaliação para importar.</p>':'')+
  '</div>'+
  '<div class="rq-footer"><label class="req-bank"><input type="checkbox" id="req-bank"'+(reviewCache.bank?' checked':'')+'> Guardar também no banco de questões</label>'+
  '<div class="account-actions">'+(importable?button('rq-import-selected','download','Importar selecionadas','class="primary"'):'')+button('requests',null,'Voltar')+'</div></div>');
 dialog.dataset.view='request-review';
 const box=dialog.querySelector('.req-review');if(box)box.scrollTop=keep;
}
async function saveReview(change,message){
 const {r}=reviewCache;
 const before=structuredClone(r.review);
 change(r.review);
 for(const x of sentQuestions(r))if(r.review[x.key])r.review[x.key].itemId=x.itemId;
 const status=statusAfterReview(r);
 try{
  const u=await client.updateRequest(r.id,{review:r.review,status});
  r.status=status;
  if(u)reqCache.requests=reqCache.requests.map(x=>x.id===r.id?{...x,...u}:x);
  if(message){notice=message;paintStatus();}
 }catch(e){r.review=before;alert('Não foi possível salvar a revisão: '+e.message);}
 paintNav();paintReceived();paintReview();
}
function importKeys(keys){
 const {r,inv}=reviewCache;
 keys=keys.filter(k=>canImport(r,k));
 if(!keys.length)return;
 const {questions,assets}=submissionToEditor({...toInvitee(r),inviteName:inv.name,inviteEmail:inv.email,submittedAt:r.submitted_at},withEdits(r),{only:keys});
 const toBank=dialog.querySelector('#req-bank')?.checked;
 reviewCache.bank=toBank;
 const current=item();
 if(inline)finishInline({silent:true});
 store.change(s=>{
  const d=s.docs.find(x=>x.id===s.active);
  s.assets??=[];
  const used=new Set(questions.flatMap(q=>[...q.statement,...q.options.flatMap(o=>o.content)]).filter(b=>b.type==='image').map(b=>b.assetId));
  s.assets.push(...assets.filter(a=>used.has(a.id)));
  const at=current?d.items.findIndex(i=>i.id===current.id):-1;
  d.items.splice(at<0?d.items.length:at+1,0,...questions);
  if(toBank){
   s.bank??=[];
   for(const q of questions){
    const copy=cloneWithNewIds(q),cat=q.categoryId?categoryById(d,q.categoryId):null;
    delete copy.categoryId;delete copy.requestInfo;
    copy.bankMeta={savedAt:new Date().toISOString(),from:d.title,by:inv.name||'',category:cat?{name:cat.name,color:cat.color}:null};
    s.bank.unshift(copy);
   }
  }
 });
 selected=questions[0].id;
 render();
 const at=new Date().toISOString();
 saveReview(rv=>{for(const q of questions)rv[q.requestInfo.key]={...(rv[q.requestInfo.key]||{}),status:'imported',at,questionId:q.id,docId:r.doc_id};},
  questions.length+(questions.length===1?' questão importada':' questões importadas')+' de '+(inv.name||'convidado')+'.');
}
function showCorrectionMail(){
 const {r,inv}=reviewCache;
 const link=inviteLink(location.href,r.invite_token);
 const m=correctionMail(inv,{...r,docTitle:r.doc_title},link);
 const gmail='https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(inv.email||'')+'&su='+encodeURIComponent(m.subject)+'&body='+encodeURIComponent(m.body);
 show('Avisar sobre a correção','<div class="invite-mail"><label>Para<input readonly value="'+esc(inv.email||'')+'"></label><label>Assunto<input readonly value="'+esc(m.subject)+'"></label><label>Mensagem<textarea readonly rows="11" id="invite-body">'+esc(m.body)+'</textarea></label>'+
  '<div class="account-actions"><a class="button primary" href="'+esc(gmail)+'" target="_blank" rel="noopener">'+icon('mail')+'<span>Abrir no Gmail</span></a><a class="button" href="'+esc(m.mailto)+'">Outro programa de e-mail</a>'+button('copy-invite',null,'Copiar mensagem')+button('rq-back',null,'Voltar')+'</div></div>');
 dialog.dataset.view='invite';
}
async function cancelRequest(rid){
 if(!confirm('Cancelar este pedido? A pessoa deixa de vê-lo no link dela.'))return;
 try{
  const u=await client.updateRequest(rid,{status:'cancelled'});
  if(u)reqCache.requests=reqCache.requests.map(r=>r.id===rid?u:r);
  paintNav();paintReceived();showRequests();
 }catch(e){alert(e.message);}
}

// ---- Simulado colaborativo: cadastros, montagem, central de convites, painel e importação em lote ----
// O cadastro (cursos, anos, turmas, disciplinas e professores com vínculos) é compartilhado entre os editores
// como as outras partes do espaço de trabalho. O plano do simulado fica na própria avaliação (doc.plan).
const plural=(n,one,many)=>n+' '+(n===1?one:many);
const catalog=()=>normalizeCatalog(store.data.catalog,store.data.disciplines||[]);
function changeCatalog(fn){store.change(s=>{s.catalog=normalizeCatalog(s.catalog,s.disciplines||[]);fn(s.catalog);});}
let reqTab='panel',catTab='teachers',planDraft=null,centralSel=null,sendQueue=null,batchCache=null;
const optionTag=(v,label,cur,extra='')=>'<option value="'+esc(v)+'"'+(String(cur??'')===String(v)?' selected':'')+extra+'>'+esc(label)+'</option>';
const pendingTeachers=()=>groupByTeacher(reqCache.requests,reqCache.invites);
function reqTabs(){
 const n=client?.user?pendingTeachers().length:0;
 return '<nav class="req-tabs" role="tablist">'+[['panel','Painel do simulado'],['list','Pedidos'],['central','Central de convites'],['catalog','Cadastros']].map(([k,l])=>
  '<button type="button" role="tab" data-action="req-tab" data-tab="'+k+'" aria-selected="'+(reqTab===k)+'">'+esc(l)+(k==='central'&&n?'<em class="badge alert" title="Professores com pedidos ainda não avisados">'+n+'</em>':'')+'</button>').join('')+'</nav>';
}
function needLogin(){
 if(client?.user)return false;
 show('Pedidos de questões',reqTabs()+'<p class="hint">Para pedir questões a outros professores, entre na conta online. Os pedidos e as questões enviadas ficam guardados no Supabase. Os <b>Cadastros</b> funcionam mesmo sem entrar.</p>');
 dialog.dataset.view='requests-login';
 return true;
}

// ---------- Painel do simulado (acompanhamento e contadores) ----------
function panelRows(d){
 const cat=catalog(),rows=[],linked=new Set();
 for(const p of d.plan?.parts||[]){
  const r=p.requestId?reqCache.requests.find(x=>x.id===p.requestId&&x.status!=='cancelled'):null;
  const it=r?(r.items||[]).find(i=>i.id===p.itemId):null;
  if(r&&it)linked.add(r.id+'/'+it.id);
  const teacher=byId(cat.teachers,p.teacherId);
  rows.push({request:r&&it?r:null,item:it||{id:p.itemId||p.id,count:p.count},name:nameOf(cat.disciplines,p.disciplineId)||'Disciplina',who:(r&&inviteOf(r.invite_token)?.name)||teacher?.name||'Sem professor'});
 }
 for(const r of reqForDoc())for(const it of r.items||[])if(!linked.has(r.id+'/'+it.id))rows.push({request:r,item:it,name:it.discipline||'Disciplina',who:inviteOf(r.invite_token)?.name||'Pessoa removida'});
 return rows.map(x=>({...x,c:x.request?itemCounters(x.request,x.item):{requested:Number(x.item.count)||0,drafted:0,received:0,approved:0,imported:0},st:partStatus(x.request,x.item,x.request&&inviteOf(x.request.invite_token))}));
}
const twoBar=(received,drafted,want)=>{
 const pct=n=>want?Math.min(100,Math.round(n/want*100)):0;
 return '<div class="sim-bar" role="img" aria-label="'+received+' recebidas e '+drafted+' em elaboração de '+want+'"><i class="got" style="width:'+pct(received)+'%"></i><i class="draft" style="width:'+Math.max(0,pct(received+drafted)-pct(received))+'%"></i></div>';
};
function showPanel(){
 if(needLogin())return;
 if(!reqCache.loaded&&!reqCache.error)loadRequests();
 const d=doc(),cat=catalog(),rows=panelRows(d);
 const sum=sumCounters(rows.map(x=>x.c)),drafting=Math.max(0,sum.drafted-sum.received);
 const course=nameOf(cat.courses,d.courseId),year=nameOf(cat.years,d.yearId);
 const fresh=reqReceived().length;
 const importable=rows.some(x=>x.c.approved>x.c.imported);
 const body=!rows.length?
  '<div class="sim-empty"><p>Monte o simulado: escolha o curso, o ano e as disciplinas com a quantidade de questões de cada uma. O sistema sugere o professor de cada disciplina pelos vínculos do cadastro e cria os pedidos.</p></div>':
  '<div class="sim-card"><div class="sim-head"><div><h3>'+esc(d.title)+'</h3><small>'+esc([course,year,plural(sum.requested,'questão','questões')].filter(Boolean).join(' · '))+'</small></div>'+(fresh?'<span class="sim-new">'+icon('mail')+' '+plural(fresh,'nova entrega','novas entregas')+'</span>':'')+'</div>'+
  '<div class="sim-total"><b>'+(sum.received+drafting)+'/'+sum.requested+'</b> <span>questões</span><small>'+sum.received+' recebidas'+(drafting?' · '+drafting+' em elaboração (rascunho até o envio)':'')+'</small></div>'+twoBar(sum.received,drafting,sum.requested)+
  '<dl class="sim-counters">'+[['Solicitadas',sum.requested],['Elaboradas',sum.drafted],['Recebidas',sum.received],['Aprovadas',sum.approved],['Importadas',sum.imported]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'+
  rows.map(x=>{
   const ready=x.request&&['submitted','reviewed','correction','imported'].includes(x.request.status);
   return '<div class="sim-row"><div class="sim-row-head"><div><b>'+esc(x.name)+'</b><small>'+esc(x.who)+'</small></div><span class="sim-chip '+esc(x.st)+'">'+esc(PART_STATUS[x.st])+'</span></div>'+
    twoBar(x.c.received,Math.max(0,x.c.drafted-x.c.received),x.c.requested)+
    '<div class="sim-row-foot"><small>'+(x.c.received||x.c.drafted?(x.c.received+Math.max(0,x.c.drafted-x.c.received))+'/'+x.c.requested:'0/'+x.c.requested)+(x.c.approved?' · '+x.c.approved+' aprovadas':'')+(x.c.imported?' · '+x.c.imported+' importadas':'')+'</small>'+
    (ready?button('request-review','check',x.request.status==='submitted'?'Revisar':'Ver questões','class="mini'+(x.request.status==='submitted'?' primary':'')+'" data-id="'+esc(x.request.id)+'"'):'')+'</div></div>';
  }).join('')+'</div>';
 show('Pedidos de questões',reqTabs()+'<div class="sim-panel">'+
  (reqCache.error?'<p class="warning">'+esc(reqCache.error)+'</p>':!reqCache.loaded?'<p class="hint">Carregando os pedidos…</p>':'')+body+
  '<div class="account-actions">'+button('plan-edit','settings',d.plan?.parts?.length?'Editar simulado':'Montar simulado','class="'+(d.plan?.parts?.length?'':'primary')+'"')+
  (importable?button('import-batch','download','Importar contribuições','class="primary"'):'')+button('request-new','plus','Pedido avulso','title="Pedir questões a uma pessoa sem montar o simulado"')+'</div></div>');
 dialog.dataset.view='requests';
}

// ---------- Montar o simulado ----------
function showPlanForm(){
 const d=doc(),cat=catalog();
 const courseId=d.courseId||cat.courses[0]?.id||'',yearId=d.yearId||cat.years[0]?.id||'';
 const parts=d.plan?.parts?.length?structuredClone(d.plan.parts):disciplinesFor(cat,courseId,yearId).map(x=>({id:newId('p'),disciplineId:x.id,count:5,teacherId:''}));
 planDraft={courseId,yearId,parts};
 suggestAll();paintPlanForm();
}
// Sugestão automática: disciplina sem professor escolhido recebe o primeiro sugerido.
function suggestAll(force=false){
 const cat=catalog();
 for(const p of planDraft.parts){
  if(p.requestId)continue;
  if(p.teacherId&&!force&&!p.auto)continue;
  const best=suggestTeachers(cat,{courseId:planDraft.courseId,yearId:planDraft.yearId,disciplineId:p.disciplineId})[0];
  p.teacherId=best?.id||'';p.auto=Boolean(best);
 }
}
function paintPlanForm(){
 const cat=catalog(),{courseId,yearId,parts}=planDraft;
 const total=planTotal(planDraft);
 const row=(p,i)=>{
  const sug=suggestTeachers(cat,{courseId,yearId,disciplineId:p.disciplineId}),sugIds=new Set(sug.map(t=>t.id));
  const others=cat.teachers.filter(t=>!sugIds.has(t.id));
  const r=p.requestId&&reqCache.requests.find(x=>x.id===p.requestId);
  const locked=Boolean(r&&r.status!=='cancelled');
  const frozen=locked&&r.status!=='open';
  const teacherSel='<select data-plan="teacherId" data-i="'+i+'"'+(locked?' disabled':'')+'>'+optionTag('','— sem professor —',p.teacherId)+
   (sug.length?'<optgroup label="Sugeridos (vínculos do cadastro)">'+sug.map(t=>optionTag(t.id,(t.exact?'★ ':'')+t.name,p.teacherId)).join('')+'</optgroup>':'')+
   (others.length?'<optgroup label="Outros professores">'+others.map(t=>optionTag(t.id,t.name,p.teacherId)).join('')+'</optgroup>':'')+'</select>';
  return '<div class="plan-row" data-i="'+i+'">'+
   '<label>Disciplina<select data-plan="disciplineId" data-i="'+i+'"'+(locked?' disabled':'')+'>'+optionTag('','— escolha —',p.disciplineId)+cat.disciplines.map(x=>optionTag(x.id,x.name,p.disciplineId)).join('')+'</select></label>'+
   '<label class="narrow">Questões<input type="number" min="1" max="30" data-plan="count" data-i="'+i+'" value="'+esc(p.count||1)+'"'+(frozen?' disabled title="O professor já enviou as questões"':'')+'></label>'+
   '<label>Professor'+teacherSel+'</label>'+
   '<span class="plan-flag">'+(locked?'<span class="sim-chip received">Pedido criado</span>':p.auto&&p.teacherId?'<small class="hint">sugerido</small>':!sug.length&&p.disciplineId?'<small class="hint">ninguém vinculado</small>':'')+'</span>'+
   (locked?'':button('plan-del','close','','class="mini req-del" data-i="'+i+'" aria-label="Tirar esta disciplina" title="Tirar esta disciplina"'))+'</div>';
 };
 show('Montar simulado','<form id="plan-form" class="plan-form">'+
  '<p class="hint">Escolha o curso, o ano e as disciplinas. Cada disciplina vira uma categoria da prova e um pedido para o professor escolhido; o mesmo professor recebe tudo num convite só.</p>'+
  '<div class="plan-top"><label>Curso<select data-plan="courseId">'+cat.courses.map(c=>optionTag(c.id,c.name,courseId)).join('')+'</select></label>'+
  '<label>Ano<select data-plan="yearId">'+cat.years.map(y=>optionTag(y.id,y.name,yearId)).join('')+'</select></label></div>'+
  '<fieldset><legend>Disciplinas participantes</legend><div id="plan-rows">'+(parts.length?parts.map(row).join(''):'<p class="hint">Nenhuma disciplina ainda.</p>')+'</div>'+
  '<div class="plan-tools">'+button('plan-add','plus','Disciplina','class="mini"')+button('plan-linked',null,'Usar as disciplinas vinculadas a este curso e ano','class="mini"')+button('plan-catalog',null,'Abrir cadastros','class="mini"')+'</div></fieldset>'+
  '<p class="plan-total">Total: <b id="plan-total">'+total+'</b> '+(total===1?'questão':'questões')+'</p>'+
  '<p class="warning" role="status"></p>'+
  '<div class="account-actions">'+button('plan-request','mail','Salvar e criar pedidos','class="primary"')+button('plan-save',null,'Só salvar')+button('requests',null,'Voltar')+'</div></form>');
 dialog.dataset.view='plan';
}
get('#dialog').addEventListener('change',e=>{
 const k=e.target.dataset?.plan;if(!k||!planDraft)return;
 const i=Number(e.target.dataset.i),v=e.target.value;
 if(k==='courseId'||k==='yearId'){planDraft[k]=v;suggestAll();paintPlanForm();return;}
 const p=planDraft.parts[i];if(!p)return;
 if(k==='count')p.count=Math.max(1,Math.min(30,Number(v)||1));
 else if(k==='disciplineId'){p.disciplineId=v;if(p.auto||!p.teacherId){p.teacherId='';p.auto=true;}suggestAll();paintPlanForm();return;}
 else if(k==='teacherId'){p.teacherId=v;p.auto=false;paintPlanForm();return;}
});
get('#dialog').addEventListener('input',e=>{
 if(e.target.dataset?.plan!=='count'||!planDraft)return;
 const p=planDraft.parts[Number(e.target.dataset.i)];if(p)p.count=Math.max(0,Math.min(30,Number(e.target.value)||0));
 const out=get('#plan-total');if(out)out.textContent=planTotal(planDraft);
});
async function savePlan(withRequests){
 const warn=dialog.querySelector('#plan-form .warning');
 const cat=catalog(),{courseId,yearId}=planDraft;
 const parts=planDraft.parts.filter(p=>p.disciplineId);
 if(!parts.length){warn.textContent='Escolha pelo menos uma disciplina.';return;}
 // Cada disciplina vira uma categoria da prova (a mesma, se já existir com esse nome).
 store.change(s=>{
  const d=s.docs.find(x=>x.id===s.active);
  d.categories??=[];
  for(const p of parts){
   const name=nameOf(cat.disciplines,p.disciplineId);
   let c=d.categories.find(x=>x.name.trim().toLowerCase()===name.trim().toLowerCase());
   if(!c){c={id:id(),name,color:byId(cat.disciplines,p.disciplineId)?.color||nextCategoryColor(d.categories.map(x=>x.color))};d.categories.push(c);}
   p.categoryId=c.id;
  }
  d.courseId=courseId;d.yearId=yearId;
  d.plan={parts:parts.map(p=>{const o={...p};delete o.auto;return o;})};
 });
 render({preserveInspector:false});
 // Quantidade mudada numa disciplina já pedida (e ainda sem envio): o pedido acompanha.
 if(client?.user)try{
  for(const p of doc().plan.parts.filter(p=>p.requestId)){
   const r=reqCache.requests.find(x=>x.id===p.requestId);
   if(r?.status!=='open')continue;
   const it=(r.items||[]).find(x=>x.id===p.itemId);
   if(it&&Number(it.count)!==Number(p.count)){
    const items=r.items.map(x=>x.id===p.itemId?{...x,count:Number(p.count)}:x);
    const u=await client.updateRequest(r.id,{items});if(u)reqCache.requests=reqCache.requests.map(x=>x.id===r.id?{...x,...u}:x);
   }
  }
 }catch(e){warn.textContent='Não foi possível atualizar a quantidade no pedido: '+e.message;return;}
 if(!withRequests){notice='Simulado salvo.';paintStatus();reqTab='panel';showRequests();return;}
 if(!client?.user){warn.textContent='Entre na conta online para criar os pedidos.';return;}
 const d=doc(),plan=d.plan;
 const missing=plan.parts.filter(p=>!p.requestId&&!p.teacherId);
 const groups=requestsFromPlan(plan,cat,{courseId,yearId});
 const noMail=groups.filter(g=>!/^\S+@\S+\.\S+$/.test(g.teacher.email||''));
 if(noMail.length){warn.textContent='Cadastre o e-mail de '+noMail.map(g=>g.teacher.name).join(', ')+' (Cadastros → Professores).';return;}
 warn.textContent='Criando os pedidos…';
 const made=[];
 try{
  for(const g of groups){
   const email=g.teacher.email.trim().toLowerCase();
   let inv=reqCache.invites.find(i=>i.email.toLowerCase()===email);
   if(!inv){inv=await client.saveInvite({token:newToken(),name:g.teacher.name,email,created_by:client.user});reqCache.invites.push(inv);}
   else if(inv.active===false){
    const u=await client.updateInvite(inv.token,{token:newToken(),active:true,sent_at:null});
    if(u){reqCache.invites=reqCache.invites.map(i=>i.token===inv.token?u:i);inv=u;}
   }
   const r=await client.createRequest({invite_token:inv.token,doc_id:d.id,doc_title:d.title||'',items:g.items.map(x=>x.item),message:'',due:null});
   reqCache.requests.unshift(r);
   made.push({g,r});
  }
 }catch(e){warn.textContent=e.message;}
 if(made.length)store.change(s=>{
  const dd=s.docs.find(x=>x.id===d.id);
  for(const {g,r} of made)for(const x of g.items){const p=dd.plan.parts.find(pp=>pp.id===x.partId);if(p){p.requestId=r.id;p.itemId=x.item.id;}}
 });
 centralSel=null;
 notice=made.length?plural(made.length,'pedido criado','pedidos criados')+(missing.length?'. '+plural(missing.length,'disciplina ficou','disciplinas ficaram')+' sem professor.':'. Envie os convites na Central de convites.'):'Nenhum pedido novo: as disciplinas já têm pedido ou estão sem professor.';
 paintStatus();reqTab=made.length?'central':'panel';showRequests();
}

// ---------- Central de convites ----------
function showCentral(){
 if(needLogin())return;
 if(!reqCache.loaded&&!reqCache.error)loadRequests();
 const groups=pendingTeachers();
 if(!centralSel)centralSel=new Set(groups.map(g=>g.invite.token));
 const chosen=groups.filter(g=>centralSel.has(g.invite.token));
 const sent=reqCache.invites.filter(i=>i.active!==false&&i.sent_at&&!groups.some(g=>g.invite.token===i.token)&&reqCache.requests.some(r=>r.invite_token===i.token&&['open','correction'].includes(r.status)));
 const card=g=>'<details class="central-card"'+(groups.length<=3?' open':'')+'><summary><label class="central-pick" onclick="event.stopPropagation()"><input type="checkbox" data-central="'+esc(g.invite.token)+'"'+(centralSel.has(g.invite.token)?' checked':'')+' aria-label="Enviar para '+esc(g.invite.name)+'"></label>'+
  '<div><b>'+esc(g.invite.name)+'</b><small>'+plural(g.lines.length,'solicitação','solicitações')+' · '+plural(g.total,'questão','questões')+'</small></div></summary>'+
  '<ul>'+g.lines.map(l=>'<li><div><b>'+esc(l.item.discipline||'Disciplina')+'</b><small>'+esc([l.item.course,l.item.year].filter(Boolean).join(' · ')||l.request.doc_title)+(l.request.doc_id!==doc().id?' · '+esc(l.request.doc_title):'')+'</small></div><span class="count-chip">'+plural(Number(l.item.count)||0,'questão','questões')+'</span></li>').join('')+'</ul></details>';
 show('Pedidos de questões',reqTabs()+'<div class="central">'+
  (reqCache.error?'<p class="warning">'+esc(reqCache.error)+'</p>':!reqCache.loaded?'<p class="hint">Carregando os pedidos…</p>':'')+
  '<h3>Solicitações pendentes de envio</h3>'+
  (groups.length?'<p class="hint">Os pedidos de todas as provas são agrupados por professor: cada um recebe um convite só, com tudo o que foi pedido a ele.</p>'+groups.map(card).join('')+
   '<label class="central-due">Prazo de entrega<input type="date" id="central-due" value="'+esc(groups.flatMap(g=>g.requests).map(r=>r.due).find(Boolean)||'')+'"></label>'+
   '<dl class="central-sum"><div><dt>Professores selecionados</dt><dd>'+chosen.length+'</dd></div><div><dt>Total de questões solicitadas</dt><dd>'+chosen.reduce((a,g)=>a+g.total,0)+'</dd></div></dl>'+
   '<div class="account-actions">'+button('central-send','mail','Enviar convites','class="primary"'+(chosen.length?'':' disabled'))+'</div>'+
   '<p class="hint">O envio é pelo seu e-mail: abre-se um convite por vez, já preenchido (Gmail ou outro programa), e você passa para o próximo.</p>':
   '<p class="hint">Nenhum pedido esperando convite. Monte o simulado ou crie um pedido; os novos aparecem aqui.</p>')+
  (sent.length?'<details class="req-people"><summary>Convites já enviados, com pedidos em aberto ('+sent.length+')</summary>'+sent.map(i=>'<div class="req-person"><div class="req-person-main"><b>'+esc(i.name)+'</b> <small>'+esc(i.email)+' · enviado em '+reqWhen(i.sent_at)+'</small></div><div class="req-person-actions">'+button('request-mail','mail','Reenviar','class="mini" data-token="'+esc(i.token)+'"')+'</div></div>').join('')+'</details>':'')+
  '</div>');
 dialog.dataset.view='central';
}
get('#dialog').addEventListener('change',e=>{
 const t=e.target.dataset?.central;if(!t||!centralSel)return;
 if(e.target.checked)centralSel.add(t);else centralSel.delete(t);
 const keep=dialog.querySelector('#central-due')?.value;
 showCentral();
 const due=dialog.querySelector('#central-due');if(due&&keep!=null)due.value=keep;
});
async function startCentralSend(){
 const groups=pendingTeachers().filter(g=>centralSel?.has(g.invite.token));
 if(!groups.length)return;
 const due=dialog.querySelector('#central-due')?.value||null;
 if(due)try{
  for(const r of groups.flatMap(g=>g.requests))if(r.due!==due){const u=await client.updateRequest(r.id,{due});if(u)reqCache.requests=reqCache.requests.map(x=>x.id===r.id?{...x,...u}:x);}
 }catch(e){alert('Não foi possível salvar o prazo: '+e.message);return;}
 sendQueue={tokens:groups.map(g=>g.invite.token),i:0};
 showInviteMail(sendQueue.tokens[0]);
}

// ---------- Cadastros ----------
const CAT_TABS=[['teachers','Professores'],['courses','Cursos'],['years','Anos'],['classes','Turmas'],['disciplines','Disciplinas']];
function showCatalog(){
 const cat=catalog();
 const sel=(field,list,cur,data)=>'<select data-cat-field="'+field+'" '+data+'>'+optionTag('','—',cur)+list.map(x=>optionTag(x.id,x.name,cur)).join('')+'</select>';
 const del=(kind,idv,extra='')=>button('cg-remove','close','','class="mini req-del" data-kind="'+kind+'" data-id="'+esc(idv)+'"'+extra+' aria-label="Excluir" title="Excluir"');
 let body='';
 if(catTab==='teachers'){
  body=(cat.teachers.length?cat.teachers.map(t=>'<div class="teacher-card" data-kind="teachers" data-id="'+esc(t.id)+'">'+
   '<div class="teacher-top"><label>Nome completo<input data-cat-field="name" value="'+esc(t.name)+'" placeholder="Professor(a)"></label><label>E-mail<input type="email" data-cat-field="email" value="'+esc(t.email||'')+'" placeholder="professor@escola.edu.br"></label>'+del('teachers',t.id)+'</div>'+
   '<h4>Vínculos acadêmicos</h4>'+(t.links.length?'<div class="link-table"><div class="link-head"><span>Curso</span><span>Ano</span><span>Disciplina</span><span></span></div>'+
    t.links.map(l=>'<div class="link-row" data-link="'+esc(l.id)+'">'+sel('courseId',cat.courses,l.courseId,'aria-label="Curso"')+sel('yearId',cat.years,l.yearId,'aria-label="Ano"')+sel('disciplineId',cat.disciplines,l.disciplineId,'aria-label="Disciplina"')+button('cg-link-remove','close','','class="mini req-del" data-teacher="'+esc(t.id)+'" data-link="'+esc(l.id)+'" aria-label="Tirar vínculo"')+'</div>').join('')+'</div>':'<p class="hint">Sem vínculos: este professor não é sugerido automaticamente.</p>')+
   button('cg-link-add','plus','Adicionar vínculo','class="mini link-add" data-teacher="'+esc(t.id)+'"')+'</div>').join(''):'<p class="hint">Nenhum professor cadastrado.</p>')+
   '<div class="plan-tools">'+button('cg-add-teacher','plus','Novo professor','class="mini primary"')+
   (reqCache.invites.some(i=>!cat.teachers.some(t=>(t.email||'').toLowerCase()===i.email.toLowerCase()))?button('cg-from-invites',null,'Trazer as pessoas já convidadas','class="mini"'):'')+'</div>';
 }else if(catTab==='classes'){
  body='<div class="cat-simple">'+(cat.classes.length?'<div class="link-head classes"><span>Turma</span><span>Curso</span><span>Ano</span><span></span></div>'+cat.classes.map(c=>'<div class="link-row classes" data-kind="classes" data-id="'+esc(c.id)+'"><input data-cat-field="name" value="'+esc(c.name)+'" placeholder="Ex.: 3º A" aria-label="Turma">'+sel('courseId',cat.courses,c.courseId,'aria-label="Curso"')+sel('yearId',cat.years,c.yearId,'aria-label="Ano"')+del('classes',c.id)+'</div>').join(''):'<p class="hint">Nenhuma turma cadastrada.</p>')+'</div>'+
   '<div class="plan-tools">'+button('cg-add','plus','Turma','class="mini primary" data-kind="classes"')+'</div>';
 }else{
  const list=cat[catTab],color=catTab==='disciplines';
  body='<div class="cat-simple">'+(list.length?list.map(x=>{const n=usage(cat,catTab,x.id);return '<div class="link-row simple'+(color?' with-color':'')+'" data-kind="'+catTab+'" data-id="'+esc(x.id)+'">'+(color?'<input type="color" data-cat-field="color" value="'+esc(x.color||'#1f6fd1')+'" aria-label="Cor">':'')+'<input data-cat-field="name" value="'+esc(x.name)+'" aria-label="Nome"><small>'+(n?n+' em uso':'')+'</small>'+del(catTab,x.id,' data-used="'+n+'"')+'</div>';}).join(''):'<p class="hint">Lista vazia.</p>')+'</div>'+
   '<div class="plan-tools">'+button('cg-add','plus',{courses:'Curso',years:'Ano',disciplines:'Disciplina'}[catTab],'class="mini primary" data-kind="'+catTab+'"')+'</div>';
 }
 show('Pedidos de questões',reqTabs()+'<div class="catalog" id="catalog-view">'+
  '<nav class="cat-tabs">'+CAT_TABS.map(([k,l])=>'<button type="button" data-action="cg-tab" data-tab="'+k+'" aria-pressed="'+(catTab===k)+'">'+l+' <small>'+cat[k].length+'</small></button>').join('')+'</nav>'+
  '<p class="hint">'+{teachers:'Cadastre cada professor uma vez, com os cursos, anos e disciplinas em que dá aula. Ao montar um simulado, o professor de cada disciplina já vem sugerido.',courses:'Cursos oferecidos pela escola.',years:'Anos (séries) dos cursos.',classes:'Turmas de cada curso e ano. Aparecem no campo Turma dos dados da avaliação.',disciplines:'Disciplinas: a cor é usada na categoria da prova quando ela entra num simulado.'}[catTab]+' O cadastro é compartilhado entre os editores.</p>'+
  body+'</div>');
 dialog.dataset.view='catalog';
}
get('#dialog').addEventListener('change',e=>{
 const field=e.target.dataset?.catField;if(!field||!e.target.closest('#catalog-view'))return;
 const host=e.target.closest('[data-kind][data-id]'),link=e.target.closest('[data-link]')?.dataset.link;
 const kind=host.dataset.kind,idv=host.dataset.id,value=field==='email'?e.target.value.trim().toLowerCase():field==='name'?e.target.value.trim():e.target.value;
 changeCatalog(c=>{
  const x=c[kind].find(y=>y.id===idv);if(!x)return;
  if(link){const l=x.links.find(y=>y.id===link);if(l)l[field]=value;}
  else x[field]=value;
 });
});
function catalogAction(action,control){
 const cat=catalog();
 if(action==='cg-tab'){catTab=control.dataset.tab;showCatalog();return;}
 if(action==='cg-add-teacher'){changeCatalog(c=>c.teachers.push({id:newId('t'),name:'',email:'',links:[{id:newId('l'),courseId:cat.courses[0]?.id||'',yearId:'',disciplineId:''}]}));showCatalog();dialog.querySelector('.teacher-card:last-of-type input')?.focus();return;}
 if(action==='cg-from-invites'){
  const known=new Set(cat.teachers.map(t=>(t.email||'').toLowerCase()));
  const add=reqCache.invites.filter(i=>!known.has(i.email.toLowerCase()));
  changeCatalog(c=>{for(const i of add)c.teachers.push({id:newId('t'),name:i.name,email:i.email.toLowerCase(),links:[]});});
  notice=plural(add.length,'professor trazido','professores trazidos')+' dos convites. Agora marque os vínculos de cada um.';paintStatus();showCatalog();return;
 }
 if(action==='cg-add'){
  const kind=control.dataset.kind;
  changeCatalog(c=>c[kind].push(kind==='classes'?{id:newId('k'),name:'',courseId:'',yearId:''}:kind==='disciplines'?{id:newId('d'),name:'',color:nextColor(c.disciplines.map(x=>x.color))}:{id:newId(kind[0]),name:''}));
  showCatalog();[...dialog.querySelectorAll('#catalog-view [data-cat-field="name"]')].pop()?.focus();return;
 }
 if(action==='cg-remove'){
  const kind=control.dataset.kind,idv=control.dataset.id,x=byId(cat[kind],idv);
  const used=Number(control.dataset.used)||0;
  if(kind==='teachers'?!confirm('Excluir '+(x?.name||'este professor')+' do cadastro?\n\nOs pedidos já feitos a ele continuam.'):used&&!confirm('“'+(x?.name||'')+'” está em uso ('+used+'). Excluir mesmo assim? Os vínculos e turmas ficam sem esse item.'))return;
  changeCatalog(c=>{c[kind]=c[kind].filter(y=>y.id!==idv);});showCatalog();return;
 }
 if(action==='cg-link-add'){changeCatalog(c=>{const t=c.teachers.find(y=>y.id===control.dataset.teacher);const last=t?.links.at(-1);t?.links.push({id:newId('l'),courseId:last?.courseId||'',yearId:last?.yearId||'',disciplineId:''});});showCatalog();return;}
 if(action==='cg-link-remove'){changeCatalog(c=>{const t=c.teachers.find(y=>y.id===control.dataset.teacher);if(t)t.links=t.links.filter(l=>l.id!==control.dataset.link);});showCatalog();return;}
}

// ---------- Importação em lote ----------
async function showImportBatch(){
 show('Importar contribuições','<p class="hint">Carregando as questões aprovadas…</p>');dialog.dataset.view='import-batch';
 const d=doc();
 try{
  const ids=reqForDoc().filter(r=>['submitted','reviewed','correction','imported'].includes(r.status)).map(r=>r.id);
  const full=(await Promise.all(ids.map(rid=>client.getRequest(rid)))).filter(Boolean);
  batchCache={docId:d.id,requests:full};
  paintImportBatch();
 }catch(e){show('Importar contribuições','<p class="warning">'+esc(e.message)+'</p><div class="account-actions">'+button('requests',null,'Voltar')+'</div>');}
}
function batchGroups(){
 const out=[];
 for(const r of batchCache.requests){
  r.review??={};
  for(const it of r.items||[]){
   const keys=sentQuestions(r).filter(x=>x.itemId===it.id);
   const ready=keys.filter(x=>reviewOf(r,x.key)==='approved'&&!importedInDoc(r.id,x.key)).map(x=>x.key);
   const waiting=keys.filter(x=>['pending','resubmitted'].includes(reviewOf(r,x.key))).length;
   const done=keys.filter(x=>reviewOf(r,x.key)==='imported'||importedInDoc(r.id,x.key)).length;
   out.push({r,it,ready,waiting,done,want:Number(it.count)||keys.length,who:inviteOf(r.invite_token)?.name||''});
  }
 }
 return out;
}
function paintImportBatch(){
 const groups=batchGroups(),d=doc();
 const want=panelRows(d).reduce((a,x)=>a+x.c.requested,0)||groups.reduce((a,g)=>a+g.want,0);
 const ready=groups.reduce((a,g)=>a+g.ready.length,0);
 const doneAll=groups.reduce((a,g)=>a+g.done,0);
 const mode=store.data.settings.importMode||'group';
 show('Importar contribuições','<form id="batch-form" class="batch">'+
  '<p class="hint">'+esc(d.title)+'. Entram só as questões <b>aprovadas</b>, com autoria, imagens, alternativas, equações e gabarito. Questão já importada não entra de novo.</p>'+
  (groups.length?groups.map((g,i)=>'<label class="batch-row'+(g.ready.length?'':' empty')+'"><input type="checkbox" name="g" value="'+i+'"'+(g.ready.length?' checked':' disabled')+'>'+
   '<div><b>'+esc(g.it.discipline||'Disciplina')+'</b><small>'+esc(g.who)+' · '+(g.ready.length?plural(g.ready.length,'questão aprovada','questões aprovadas'):'nenhuma aprovada para importar')+(g.waiting?' · '+g.waiting+' para revisar':'')+(g.done?' · '+g.done+' já importadas':'')+'</small></div>'+
   '<span class="count-chip '+(g.ready.length+g.done>=g.want?'ok':'')+'">'+(g.ready.length+g.done)+'/'+g.want+'</span></label>').join(''):'<p class="hint">Nenhuma contribuição recebida ainda.</p>')+
  '<fieldset class="batch-mode"><legend>Organização das questões</legend>'+
  [['group','Agrupar por disciplina','cada questão entra depois das outras da mesma disciplina'],['interleave','Intercalar disciplinas','no fim da prova, alternando as disciplinas'],['manual','Organizar manualmente','no fim da prova, na ordem em que chegaram; depois é só arrastar']].map(([v,l,h])=>'<label><input type="radio" name="mode" value="'+v+'"'+(mode===v?' checked':'')+'> '+l+' <small>('+h+')</small></label>').join('')+'</fieldset>'+
  '<label class="req-bank"><input type="checkbox" name="bank"> Guardar também no banco de questões</label>'+
  '<p class="batch-sum">Questões selecionadas <b id="batch-count">'+(ready+doneAll)+'/'+want+'</b></p>'+
  '<div class="account-actions"><button class="primary"'+(ready?'':' disabled')+'>'+icon('download')+'<span>Importar para o simulado</span></button>'+button('requests',null,'Voltar')+'</div></form>');
 dialog.dataset.view='import-batch';
}
get('#dialog').addEventListener('change',e=>{
 const form=e.target.closest('#batch-form');if(!form||!batchCache)return;
 const groups=batchGroups(),picked=[...form.querySelectorAll('input[name="g"]:checked')].map(c=>groups[Number(c.value)]);
 const n=picked.reduce((a,g)=>a+g.ready.length,0)+groups.reduce((a,g)=>a+g.done,0);
 const out=form.querySelector('#batch-count');if(out)out.textContent=n+'/'+out.textContent.split('/')[1];
 form.querySelector('button.primary').disabled=!picked.some(g=>g.ready.length);
});
async function importBatch(form){
 const groups=batchGroups(),picked=[...form.querySelectorAll('input[name="g"]:checked')].map(c=>groups[Number(c.value)]).filter(g=>g.ready.length);
 if(!picked.length)return;
 const mode=new FormData(form).get('mode')||'group',toBank=form.elements.bank.checked;
 const byReq=new Map();
 for(const g of picked){if(!byReq.has(g.r.id))byReq.set(g.r.id,{r:g.r,keys:[]});byReq.get(g.r.id).keys.push(...g.ready);}
 const fresh=[],allAssets=[],per=[];
 for(const {r,keys} of byReq.values()){
  const inv=inviteOf(r.invite_token)||{};
  const {questions,assets}=submissionToEditor({...toInvitee(r),inviteName:inv.name,inviteEmail:inv.email,submittedAt:r.submitted_at},withEdits(r),{only:keys});
  fresh.push(...questions);allAssets.push(...assets);per.push({r,questions});
 }
 if(inline)finishInline({silent:true});
 store.change(s=>{
  s.settings.importMode=mode;
  const d=s.docs.find(x=>x.id===s.active);
  s.assets??=[];
  const used=new Set(fresh.flatMap(q=>[...q.statement,...q.options.flatMap(o=>o.content)]).filter(b=>b.type==='image').map(b=>b.assetId));
  s.assets.push(...allAssets.filter(a=>used.has(a.id)));
  d.items=placeImported(d.items,fresh,mode);
  if(toBank){
   s.bank??=[];
   for(const q of fresh){
    const copy=cloneWithNewIds(q),cat=q.categoryId?categoryById(d,q.categoryId):null;
    delete copy.categoryId;delete copy.requestInfo;
    copy.bankMeta={savedAt:new Date().toISOString(),from:d.title,by:q.author?.name||'',category:cat?{name:cat.name,color:cat.color}:null};
    s.bank.unshift(copy);
   }
  }
 });
 selected=fresh[0]?.id||selected;render();
 const at=new Date().toISOString();
 let failed='';
 for(const {r,questions} of per){
  for(const q of questions)r.review[q.requestInfo.key]={...(r.review[q.requestInfo.key]||{}),status:'imported',at,questionId:q.id,docId:r.doc_id,itemId:q.requestInfo.itemId};
  const status=statusAfterReview(r);
  try{const u=await client.updateRequest(r.id,{review:r.review,status});r.status=status;if(u)reqCache.requests=reqCache.requests.map(x=>x.id===r.id?{...x,...u}:x);}
  catch(e){failed=e.message;}
 }
 notice=plural(fresh.length,'questão importada','questões importadas')+' para o simulado.'+(failed?' Atenção: a revisão não foi salva no servidor ('+failed+').':'');
 paintStatus();paintNav();paintReceived();
 reqTab='panel';showRequests();
}

// ---- Colar questões de texto ----
function showPaste(text=''){
 show('Colar questões de texto','<form id="paste-form" class="paste-form">'+
  '<p class="hint">Cole questões do Word, de um PDF ou de outra prova. O editor reconhece questões numeradas (1), 2.  Questão 3), alternativas (a) b) ou (A) (B)), a pontuação entre parênteses, como (2,0 pts), e o gabarito: “Resposta: B” ou um * depois da alternativa correta. O texto entra <b>sem formatação</b>.</p>'+
  '<textarea name="text" rows="12" spellcheck="false" placeholder="1) Qual dispositivo protege o motor contra sobrecarga?&#10;a) Contator&#10;b) Relé térmico *&#10;c) Botoeira">'+esc(text)+'</textarea>'+
  '<div id="paste-preview" class="paste-preview" aria-live="polite"></div>'+
  '<div class="account-actions"><button class="primary" id="paste-add" disabled>Adicionar</button>'+button('close',null,'Cancelar')+'</div></form>');
 dialog.dataset.view='paste';
 paintPastePreview();
 requestAnimationFrame(()=>dialog.querySelector('textarea')?.focus());
}
function paintPastePreview(){
 const form=get('#paste-form');
 if(!form)return;
 const qs=parseQuestions(form.text.value);
 const box=get('#paste-preview'),add=get('#paste-add');
 add.disabled=!qs.length;
 add.textContent=qs.length?'Adicionar '+qs.length+(qs.length===1?' questão':' questões'):'Adicionar';
 const typeName=t=>({multiple_choice:'múltipla escolha',multiple_response:'múltiplas respostas',true_false:'verdadeiro ou falso',essay:'discursiva'})[t];
 // Mostra o que foi reconhecido: enunciado completo e cada alternativa com a letra (a correta em verde).
 box.innerHTML=qs.map((q,i)=>{
  const right=q.options.map((o,k)=>o.correct?'ABCDEFGH'[k]:'').join('');
  const tags=[typeName(q.type),q.points!=null?String(q.points).replace('.',',')+' pts':null,q.options.length?(right?'gabarito '+right:'<span class="check-warn">sem gabarito</span>'):null].filter(Boolean).join(' · ');
  return '<div class="paste-q"><div class="paste-q-head"><b>Questão '+(i+1)+'</b><small>'+tags+'</small></div>'+
   '<div class="paste-stmt">'+(q.statement?esc(q.statement):'<span class="check-warn">sem enunciado</span>')+'</div>'+
   (q.options.length?'<ol class="paste-opts">'+q.options.map((o,k)=>'<li class="'+(o.correct?'is-right':'')+'"><span class="letter">'+'ABCDEFGH'[k]+'</span><span>'+(o.text?esc(o.text):'<span class="check-warn">vazia</span>')+'</span></li>').join('')+'</ol>':'')+
   '</div>';
 }).join('')||'<p class="hint">As questões reconhecidas aparecem aqui.</p>';
}
get('#dialog').addEventListener('input',e=>{if(e.target.closest('#paste-form'))paintPastePreview();});
function buildQuestion(p){
 const q=question(p.type,esc(p.statement).replace(/\n/g,'<br>'));
 if(p.type==='true_false'){
  if(p.options.length===2&&p.options.some(o=>o.correct))q.answer.correctOptionIds=q.options.filter((_,i)=>p.options[i].correct).map(o=>o.id);
 }else if(p.options.length){
  q.options=p.options.map(o=>option(esc(o.text)));
  q.answer.correctOptionIds=q.options.filter((_,i)=>p.options[i].correct).map(o=>o.id);
 }
 if(p.points!=null)q.points=p.points;
 return q;
}
function addPastedQuestions(form){
 const parsed=parseQuestions(form.text.value);
 if(!parsed.length)return;
 const fresh=parsed.map(buildQuestion);
 const current=item();
 const emptyCurrent=current?.kind==='question'&&/^(digite o enunciado aqui\.?)?$/i.test(String(current.statement?.[0]?.content||'').replace(/<[^>]*>/g,'').trim())&&current.statement.length===1;
 dialog.close();
 if(inline)finishInline({silent:true});
 mutate(d=>{
  let at=current?d.items.findIndex(i=>i.id===current.id):-1;
  if(emptyCurrent){d.items.splice(at,1);at--;}
  d.items.splice(at<0?d.items.length:at+1,0,...fresh);
 });
 selected=fresh[0].id;
 render();
 notice=fresh.length+(fresh.length===1?' questão adicionada.':' questões adicionadas.')+' Confira o gabarito em Verificar prova.';paintStatus();
 goToItem(fresh[0].id);
}

// Caixas de marcar do painel: o texto Sim/Não acompanha na hora.
app.addEventListener('change',e=>{
 const box=e.target.closest?.('.prop-row input[type=checkbox]');
 const text=box?.parentElement.querySelector('.prop-check-text');
 if(text)text.textContent=box.checked?'Sim':'Não';
});
// ---- Comentários nas questões (não saem na impressão) ----
const me=()=>client?.user||'Você';
const shortName=email=>String(email||'').split('@')[0];
function commentsSection(q){
 const list=q.comments||[];
 const open=list.filter(c=>!c.resolved).length;
 const when=iso=>new Date(iso).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
 return '<section class="comments" id="comments"><h3>Comentários'+(open?' <span class="count">'+open+'</span>':'')+'</h3>'+
  (list.length?'<ul>'+list.map(c=>'<li class="'+(c.resolved?'resolved':'')+'"><div class="c-head"><b>'+esc(shortName(c.author))+'</b><time>'+esc(when(c.at))+'</time></div><p>'+esc(c.text).replace(/\n/g,'<br>')+'</p><div class="c-actions">'+
   button('comment-resolve',null,c.resolved?'Reabrir':'Resolver','data-id="'+esc(c.id)+'" class="mini"')+(c.author===me()||!client?button('comment-delete',null,'Apagar','data-id="'+esc(c.id)+'" class="mini danger"'):'')+'</div></li>').join('')+'</ul>':'<p class="hint">Deixe um recado para quem for revisar esta questão. Os comentários não aparecem na prova impressa.</p>')+
  '<textarea id="comment-text" rows="2" placeholder="Escrever comentário…"></textarea>'+button('comment-add',null,'Comentar','class="mini primary"')+'</section>';
}
function mutateComments(edit){
 const target=selected;
 if(!target)return;
 const scroll=get('.inspector')?.scrollTop;
 mutate(d=>{const q=d.items.find(i=>i.id===target);if(q){q.comments=edit(q.comments||[]);if(!q.comments.length)delete q.comments;}});
 requestAnimationFrame(()=>{const box=get('.inspector');if(box&&scroll!=null)box.scrollTop=scroll;});
}
function addComment(){
 const text=get('#comment-text')?.value.trim();
 if(!text)return;
 mutateComments(list=>[...list,{id:id(),author:me(),text,at:new Date().toISOString(),resolved:false}]);
 requestAnimationFrame(()=>get('#comments')?.scrollIntoView({block:'end'}));
}
function openComments(itemId){
 if(inline&&inline.id!==itemId)finishInline({silent:true});
 selectItem(itemId);
 requestAnimationFrame(()=>{get('#comments')?.scrollIntoView({block:'center',behavior:'smooth'});get('#comment-text')?.focus({preventScroll:true});});
}
pages.addEventListener('click',e=>{
 const tag=e.target.closest('.comment-tag');
 if(tag){e.stopPropagation();openComments(tag.dataset.comments);}
},true);
app.addEventListener('keydown',e=>{
 if(e.target.id==='comment-text'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();addComment();}
});

// ---- Presença: quem está editando o quê (online) ----
let presence=[],presenceOk=true,presenceSent='';
function sendPresence(force=false){
 if(!client?.user||!presenceOk)return;
 const now=Math.floor(Date.now()/20000);
 const where=[doc()?.id||'',inline?.id||'',now].join('|');
 if(!force&&where===presenceSent)return;
 presenceSent=where;
 client.setPresence(doc()?.id,inline?.id||null).catch(e=>{if(e.status===404||e.code==='PGRST205')presenceOk=false;});
}
async function pollPresence(){
 if(!client?.user||!presenceOk)return;
 try{
  const rows=await client.listPresence();
  const mine=client.user.toLowerCase();
  const next=rows.filter(r=>r.email&&r.email.toLowerCase()!==mine&&r.item_id&&Date.now()-new Date(r.updated_at)<90000);
  const changed=JSON.stringify(next.map(r=>[r.email,r.item_id]))!==JSON.stringify(presence.map(r=>[r.email,r.item_id]));
  presence=next;
  if(changed){navigator();paintPresence();}
 }catch(e){if(e.status===404||e.code==='PGRST205')presenceOk=false;}
}
const editingBy=itemId=>presence.filter(r=>r.item_id===itemId&&r.doc_id===doc()?.id).map(r=>shortName(r.email));
function navBadges(q){
 const who=editingBy(q.id);
 const open=(q.comments||[]).filter(c=>!c.resolved).length;
 return (open?'<em class="nav-comments" title="'+open+(open===1?' comentário aberto':' comentários abertos')+'">💬'+open+'</em>':'')+
  (who.length?'<em class="nav-presence" title="'+esc(who.join(', '))+' editando agora">✎ '+esc(who[0])+'</em>':'');
}
function paintPresence(){
 for(const el of pages.querySelectorAll('.comment-tag'))el.remove();
 if(!preview)for(const q of doc().items){
  const open=(q.comments||[]).filter(c=>!c.resolved).length;
  if(!open)continue;
  const el=pages.querySelector('[data-item="'+CSS.escape(q.id)+'"]');
  el?.insertAdjacentHTML('beforeend','<button type="button" class="comment-tag" data-comments="'+esc(q.id)+'" title="Ver comentários">💬 '+open+'</button>');
 }
 for(const el of pages.querySelectorAll('.presence-tag'))el.remove();
 for(const el of pages.querySelectorAll('.sheet-item.others-editing'))el.classList.remove('others-editing');
 for(const r of presence){
  if(r.doc_id!==doc()?.id)continue;
  const el=pages.querySelector('[data-item="'+CSS.escape(r.item_id)+'"]');
  if(!el)continue;
  el.classList.add('others-editing');
  el.insertAdjacentHTML('beforeend','<span class="presence-tag" title="'+esc(r.email)+' está editando esta questão">✎ '+esc(shortName(r.email))+'</span>');
 }
}

// ---- Histórico de versões ----
// Neste navegador: uma cópia de cada avaliação a cada 10 minutos de trabalho (até 40 por avaliação).
let localHistory=null;
async function loadLocalHistory(){if(!localHistory)localHistory=(await loadStored('history').catch(()=>null))||{};return localHistory;}
async function snapshotLocal(){
 const d=doc();
 if(!d)return;
 const all=await loadLocalHistory();
 const list=all[d.id]||[];
 const json=JSON.stringify(d);
 const last=list[0];
 if(last&&(Date.now()-new Date(last.at)<600000||last.json===json))return;
 list.unshift({at:new Date().toISOString(),json,by:client?.user||''});
 all[d.id]=list.slice(0,40);
 saveStored(all,'history').catch(()=>{});
}
async function showHistory(){
 if(inline)finishInline({silent:true});
 const d=doc();
 show('Histórico de versões','<div class="history" id="history"><p class="hint">Carregando versões…</p></div>');
 dialog.dataset.view='history';
 const local=((await loadLocalHistory())[d.id]||[]).map((v,i)=>({source:'local',ref:String(i),at:v.at,by:v.by,summary:summarize(JSON.parse(v.json))}));
 let online=[],note='';
 if(client?.user){
  try{online=(await client.history('doc:'+d.id)).map(v=>({source:'online',ref:String(v.id),at:v.updated_at,by:v.updated_by}));}
  catch(e){note=e.status===404||e.code==='PGRST205'?'O histórico online ainda não foi ativado: rode de novo o arquivo supabase.sql no Supabase.':e.message;}
 }
 const all=[...online,...local].sort((a,b)=>new Date(b.at)-new Date(a.at));
 const when=iso=>new Date(iso).toLocaleString('pt-BR',{dateStyle:'medium',timeStyle:'short'});
 const box=get('#history');
 if(!box)return;
 box.innerHTML='<p class="hint">Versões anteriores de “'+esc(d.title)+'”. Restaurar substitui a avaliação atual (dá para desfazer com Ctrl+Z); “Como cópia” cria uma avaliação nova.</p>'+
  (note?'<p class="warning">'+esc(note)+'</p>':'')+
  (all.length?'<ul>'+all.map(v=>'<li><div><b>'+esc(when(v.at))+'</b><small>'+(v.source==='online'?'online'+(v.by?' · '+esc(shortName(v.by)):''):'neste navegador')+(v.summary?' · '+esc(v.summary):'')+'</small></div><div class="h-actions">'+
   button('history-restore',null,'Restaurar','class="mini" data-source="'+v.source+'" data-ref="'+esc(v.ref)+'"')+button('history-copy',null,'Como cópia','class="mini" data-source="'+v.source+'" data-ref="'+esc(v.ref)+'"')+'</div></li>').join('')+'</ul>':'<p class="hint">Ainda não há versões anteriores. Elas são guardadas automaticamente enquanto você trabalha (no máximo uma a cada 10 minutos).</p>');
}
function summarize(d){
 const n=(d.items||[]).filter(i=>i.kind==='question').length;
 return n+(n===1?' questão':' questões');
}
async function restoreVersion(source,ref,asCopy){
 let data=null;
 try{
  if(source==='local')data=JSON.parse((await loadLocalHistory())[doc().id][Number(ref)].json);
  else data=await client.historyVersion(ref);
 }catch(e){alert('Não foi possível abrir essa versão: '+e.message);return;}
 if(!data)return;
 const current=doc();
 if(asCopy){
  const copy={...structuredClone(data),id:id(),title:(data.title||'Avaliação')+' (versão anterior)'};
  store.change(s=>{s.docs.push(copy);s.active=copy.id;});
  selected=null;dialog.close();render();
  notice='Versão aberta como cópia: “'+copy.title+'”.';paintStatus();
  return;
 }
 if(!confirm('Substituir a avaliação atual por esta versão?\n\nDá para desfazer com Ctrl+Z.'))return;
 snapshotLocal();
 store.change(s=>{const i=s.docs.findIndex(x=>x.id===current.id);if(i>=0)s.docs[i]={...structuredClone(data),id:current.id};});
 selected=null;dialog.close();render();
 notice='Versão restaurada.';paintStatus();
}
// ---- Faixa de ferramentas (como no Word) ----
const alignIcon=lines=>'<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor">'+lines.map(([x,w],i)=>'<rect x="'+x+'" y="'+(2+i*3)+'" width="'+w+'" height="1.6" rx=".8"/>').join('')+'</svg>';
const alignments={left:['Alinhar à esquerda',[[1,14],[1,9],[1,14],[1,9]]],center:['Centralizar',[[1,14],[3.5,9],[1,14],[3.5,9]]],right:['Alinhar à direita',[[1,14],[6,9],[1,14],[6,9]]],justify:['Justificar',[[1,14],[1,14],[1,14],[1,14]]]};
const ribbonButton=(action,content,title,extra='',state=null)=>'<button type="button" class="rb-btn'+(state?' active':'')+'" data-action="'+action+'" title="'+esc(title)+'" aria-label="'+esc(title)+'"'+(state!=null?' aria-pressed="'+Boolean(state)+'"':'')+' '+extra+'>'+content+'</button>';
const rbGroup=(name,body,extra='')=>'<div class="rb-group'+extra+'" role="group" aria-label="'+esc(name)+'"><div class="rb-row">'+body+'</div><span class="rb-label">'+esc(name)+'</span></div>';
// Tamanho real da letra (em pt) no ponto do cursor ou no texto do item selecionado.
function currentFontPt(itemId){
 let el=null;
 const active=document.activeElement;
 if(active?.classList?.contains('inline-field')){
  const sel=getSelection();
  const node=sel.rangeCount&&active.contains(sel.focusNode)?sel.focusNode:active;
  el=node.nodeType===1?node:node.parentElement;
 }
 if(!el&&itemId){
  const item=pages.querySelector('[data-item="'+CSS.escape(itemId)+'"]');
  el=item?.querySelector('[data-edit]')||item;
 }
 if(!el)return null;
 const px=parseFloat(getComputedStyle(el).fontSize);
 return px?Math.round(px*0.75*2)/2:null;
}
const ptText=n=>String(n).replace('.',',')+' pt';
function paintRibbon(){
 const bar=get('#ribbon');
 if(!bar)return;
 bar.hidden=false;// na pré-visualização a faixa só fica transparente (a folha não sai do lugar)
 const it=inline?inlineItem():item();
 const editable=canInline(it);
 const isQuestion=it?.kind==='question';
 const paragraph=isQuestion||['text','callout'].includes(it?.type);
 const align=isQuestion?(it.textAlign||'justify'):(it?.textAlign||'left');
 const off=on=>on?'':'disabled';
 const tool=(fmt,text,title,extra='')=>'<button type="button" class="fmt-btn rb-btn" data-fmt="'+fmt+'" title="'+title+'" aria-label="'+title+'"'+extra+'>'+text+'</button>';
 const font=
  '<div class="fmt-bar rb-fmt" role="group" aria-label="Formatação do texto">'+
  tool('b','<b>N</b>','Negrito (Ctrl+B)')+tool('i','<i>I</i>','Itálico (Ctrl+I)')+tool('u','<u>S</u>','Sublinhado (Ctrl+U)')+
  tool('sub','x<sub>2</sub>','Subscrito')+tool('sup','x<sup>2</sup>','Sobrescrito')+
  tool('math','<i>ƒ</i>x','Equação: no meio do texto ou numa linha abaixo')+
  '<details class="fmt-more"><summary class="fmt-btn rb-btn" title="Símbolos">Ω <span aria-hidden="true">▾</span></summary><div class="fmt-symbols">'+symbols.map(sym=>'<button type="button" class="fmt-btn fmt-sym" data-insert="'+sym+'" title="Inserir '+sym+'">'+sym+'</button>').join('')+'</div></details>'+
  tool('clear','<span class="rb-clear">A<s>×</s></span>','Limpar formatação')+
  '</div>';
 const size=it?.layout?.size?String(it.layout.size):'';
 const pt=editable?currentFontPt(it.id):null;
 const fixed=[9,10,11,12,13,14,16,18,20];
 if(size&&!fixed.includes(Number(size)))fixed.push(Number(size)),fixed.sort((a,b)=>a-b);
 const sizes=[['',pt?'Auto ('+ptText(pt)+')':'Auto'],...fixed.map(n=>[String(n),ptText(n)])];
 paintRibbon.lastPt=pt;
 paintRibbon.lastWhere=[focusedOptionId(),currentStatementIndex(),focusedSubitem()].join('|');
 const para=Object.entries(alignments).map(([key,[title,lines]])=>ribbonButton('rb-align',alignIcon(lines),title,'data-value="'+key+'" '+off(paragraph),paragraph&&align===key)).join('')+
  '<span class="rb-sep"></span>'+ribbonButton('rb-hyphen','<span class="rb-text">hi‑fen</span>','Hifenização automática',off(paragraph),paragraph&&it.hyphenate!==false)+
  '<label class="rb-field" title="Tamanho da letra deste item'+(pt?' (no cursor: '+ptText(pt)+')':'')+'"><span class="rb-a">A<small>A</small></span><select id="rb-size" '+off(editable)+'>'+sizes.map(([v,t])=>'<option value="'+v+'"'+(v===size?' selected':'')+'>'+t+'</option>').join('')+'</select></label>'+
  // Espaço depois de cada parágrafo (Enter) do texto deste item.
  '<label class="rb-field" title="Espaço depois de cada parágrafo"><span class="rb-a">¶</span><select id="rb-para" '+off(paragraph)+'>'+[[0,'Sem espaço'],[3,'3 pt'],[6,'6 pt'],[12,'12 pt']].map(([v,t])=>'<option value="'+v+'"'+(paragraph&&(it.paraSpace??6)===v?' selected':'')+'>'+t+'</option>').join('')+'</select></label>';
 const edit=(inline?ribbonButton('rb-done',icon('check')+'<span>Concluir</span>','Concluir a edição do texto (Esc)','data-primary'):ribbonButton('rb-edit',icon('pencil')+'<span>Editar</span>','Editar o texto direto na folha (ou dê dois cliques)',off(editable)))+
  '';
 // Faixa com abas, como no Word. A aba de contexto (equação, tabela, imagem…) aparece sozinha quando um bloco
 // é selecionado; ao começar a digitar, a faixa volta para Página Inicial se estiver numa aba de ferramentas.
 const ctx=contextGroups(it);
 const ctxName=ctx?(/aria-label="([^"]+)"/.exec(ctx)?.[1]||'Seleção').replace(/ do enunciado$/,''):'';
 let tab=paintRibbon.tab||store.data.settings.ribbonTab||'home';
 if(ctx&&ctxName!==paintRibbon.lastCtx)tab='ctx';
 if(!ctx&&tab==='ctx')tab='home';
 if(inline&&!paintRibbon.wasInline&&['file','exam','score','collab','review'].includes(tab))tab='home';
 paintRibbon.lastCtx=ctxName;paintRibbon.wasInline=Boolean(inline);paintRibbon.tab=tab;
 const big=(action,ic,label,title,extra='')=>'<button type="button" class="rb-btn rb-big" data-action="'+action+'" title="'+esc(title)+'"'+extra+'>'+icon(ic)+'<span>'+label+'</span></button>';
 const fresh=reqReceived().length;
 const panels={
  file:rbGroup('Documento',big('new','plus','Novo','Nova avaliação')+big('open','folder','Abrir','Abrir uma avaliação do espaço de trabalho')+big('save','save','Salvar','Salvar agora'))+
   rbGroup('Arquivo .json',big('import','upload','Importar','Abrir uma avaliação salva em arquivo .json')+big('export','download','Exportar','Salvar esta avaliação em arquivo .json (backup)'))+
   rbGroup('Saída',big('print','file','PDF / Imprimir','Imprimir ou salvar como PDF'))+
   rbGroup('Versões',big('history','undo','Histórico de versões','Voltar a uma versão anterior desta avaliação')),
  home:rbGroup('Fonte',font)+rbGroup('Parágrafo',para)+rbGroup('Edição',edit+ribbonButton('find',icon('search')+'<span>Localizar</span>','Localizar e substituir (Ctrl+H)')),
  insert:rbGroup('Blocos da questão',insertGroup(isQuestion))+
   rbGroup('Avaliação',big('add','plus','Adicionar bloco','Nova questão, texto, título, imagem…')+big('paste-questions','upload','Colar questões de texto','Colar várias questões de uma vez (a), b), c)…)')+big('bank','library','Banco de questões','Inserir questões guardadas no banco')),
  exam:rbGroup('Capa',big('answer-card','check','Capa com cartão-resposta','Capa com cartão-resposta para o corretor no celular'))+
   rbGroup('Montagem',big('organize','layout','Organizar para economizar espaço','Reorganizar as questões para usar menos folhas')+big('versions','shuffle','Gerar versões A/B','Gerar versões com ordem diferente')),
  score:rbGroup('Pontos',big('distribute','wand','Distribuir pontos','Repartir a nota entre as questões'))+rbGroup('Análise',big('stats','chart','Estatísticas','Estatísticas da avaliação')),
  collab:rbGroup('Pedidos de questões',big('requests','mail','Pedir questões'+(fresh?'<em class="badge alert">'+fresh+'</em>':''),'Simulado colaborativo: pedidos, convites, painel e cadastros'))+
   rbGroup('Correção',big('phone-grader','check','Corretor no celular','Corrigir os cartões-resposta com a câmera do celular')),
  review:rbGroup('Conferência',big('check-doc','check','Verificar prova','Procurar problemas na avaliação'))+rbGroup('Ver',big('preview','eye','Pré-visualizar','Ver só a prova, sem as marcas de edição')),
  ctx:ctx+(inline?rbGroup('Edição',edit):'')
 };
 const tabs=[['file','Arquivo'],['home','Página Inicial'],['insert','Inserir'],['exam','Prova'],['score','Pontuação'],['collab','Colaboração',fresh],['review','Revisão'],...(ctx?[['ctx',ctxName]]:[])];
 const collapsed=Boolean(store.data.settings.ribbonCollapsed);
 bar.classList.toggle('collapsed',collapsed);
 bar.innerHTML='<div class="rb-tabs" role="tablist" aria-label="Abas da faixa">'+tabs.map(([k,l,n])=>'<button type="button" role="tab" class="rb-tab'+(k==='file'?' file':'')+(k==='ctx'?' context':'')+'" data-tab="'+k+'" aria-selected="'+(k===tab)+'" title="'+(k==='ctx'?'Ferramentas do bloco selecionado':'Duplo clique recolhe ou mostra a faixa')+'">'+esc(l)+(n?'<em class="badge alert">'+n+'</em>':'')+'</button>').join('')+
  '<button type="button" class="rb-collapse" data-tab-collapse aria-label="'+(collapsed?'Mostrar a faixa':'Recolher a faixa')+'" title="'+(collapsed?'Mostrar a faixa':'Recolher a faixa')+'">'+(collapsed?'▾':'▴')+'</button></div>'+
  '<div class="rb-panel" role="tabpanel"'+(collapsed?' hidden':'')+'>'+panels[tab]+'</div>';
 markBlock();
}
// Troca de aba (um clique) e recolher/mostrar a faixa (duplo clique numa aba ou a setinha).
get('#ribbon').addEventListener('mousedown',e=>{if(e.target.closest('.rb-tab,[data-tab-collapse]'))e.preventDefault();});// não tira o cursor do texto
get('#ribbon').addEventListener('click',e=>{
 if(e.target.closest('[data-tab-collapse]')){store.data.settings.ribbonCollapsed=!store.data.settings.ribbonCollapsed;paintRibbon();return;}
 const t=e.target.closest('.rb-tab');
 if(!t||e.detail>1)return;
 paintRibbon.preClick=Boolean(store.data.settings.ribbonCollapsed);
 paintRibbon.tab=t.dataset.tab;
 if(t.dataset.tab!=='ctx')store.data.settings.ribbonTab=t.dataset.tab;
 store.data.settings.ribbonCollapsed=false;
 paintRibbon();
});
get('#ribbon').addEventListener('dblclick',e=>{
 if(!e.target.closest('.rb-tab'))return;
 store.data.settings.ribbonCollapsed=!paintRibbon.preClick;paintRibbon();
});

// Atualiza os botões que dependem do cursor (alternativa atual).
document.addEventListener('selectionchange',()=>{
 if(!inline||document.activeElement?.closest?.('#ribbon'))return;// usando um campo da faixa
 const opt=focusedOptionId();
 if(focusedSubitem()!=null)paintRibbon.sub=focusedSubitem();
 else if(document.activeElement?.classList?.contains('inline-field'))paintRibbon.sub=null;
 const pt=currentFontPt(inline.id);
 const where=[opt,currentStatementIndex(),focusedSubitem()].join('|');
 if(where===paintRibbon.lastWhere&&pt===paintRibbon.lastPt)return;
 paintRibbon.lastWhere=where;
 const keep=document.activeElement;
 paintRibbon();
 if(keep&&document.activeElement!==keep)keep.focus({preventScroll:true});
});
get('#ribbon').addEventListener('click',e=>{
 const btn=e.target.closest('[data-action^="rb-"]');
 if(!btn||btn.disabled)return;
 e.stopPropagation();
 const action=btn.dataset.action;
 const it=inline?inlineItem():item();
 if(action==='rb-edit'&&it)startInline(it.id);
 if(action==='rb-done')finishInline();
 const stmtIndex=currentStatementIndex();
 if(action==='rb-insert'&&it?.kind==='question'){
  const type=btn.dataset.type;
  // O primeiro texto motivador vai logo depois do título da questão.
  const at=type==='support'&&!it.statement.some(b=>b.type==='support')?0:(stmtIndex??it.statement.length-1)+1;
  if(type==='math'){const f=document.activeElement?.classList?.contains('inline-field')?document.activeElement:null;openFormula({mode:'block',at,field:f});return;}
  if(type==='image'){const opt=focusedOptionId()||(inline?.optImage?it.options[inline.optImage.o]?.id:null);commitInline();pendingImageAt=at;pendingImageOption=opt;get('#question-image-files').click();return;}
  const fresh=block(type,statementDefaults[type]??'');
  const textual=type==='text'||type==='support';
  if(inline)inline.block=textual?null:at;
  mutateItem(q=>{q.statement.splice(at,0,fresh);},textual?{key:'statement::'+fresh.id+':',offset:0}:null);
  if(type==='table')tableDialog(at);
 }
 if(['rb-stmt-up','rb-stmt-down','rb-stmt-remove'].includes(action)&&stmtIndex!=null){
  if(action==='rb-stmt-remove'&&!confirm('Remover este bloco do enunciado?'))return;
  const to=stmtIndex+(action==='rb-stmt-up'?-1:1);
  if(inline)inline.block=action==='rb-stmt-remove'?null:(['text','support'].includes(it.statement[stmtIndex].type)?null:to);
  mutateItem(q=>{
   if(action==='rb-stmt-remove'){if(q.statement.length>1)q.statement.splice(stmtIndex,1);return;}
   if(to<0||to>=q.statement.length)return;
   [q.statement[stmtIndex],q.statement[to]]=[q.statement[to],q.statement[stmtIndex]];
  });
 }
 if(action==='rb-edit-table'&&stmtIndex!=null)tableDialog(stmtIndex);
 if(action==='rb-table'&&stmtIndex!=null&&it.statement[stmtIndex]?.type==='table'){
  commitInline();
  const rows=tableRows(inlineItem().statement[stmtIndex].content);
  const width=Math.max(...rows.map(r=>r.length),1);
  for(const r of rows)while(r.length<width)r.push('');
  const at=lastCell||{r:rows.length-1,c:width-1},op=btn.dataset.op;
  if(op==='row+')rows.splice(at.r+1,0,Array(width).fill(''));
  if(op==='col+')rows.forEach(r=>r.splice(at.c+1,0,''));
  if(op==='row-'&&rows.length>1)rows.splice(at.r,1);
  if(op==='col-'&&width>1)rows.forEach(r=>r.splice(at.c,1));
  lastCell=op==='row+'?{r:at.r+1,c:at.c}:op==='col+'?{r:at.r,c:at.c+1}:{r:Math.max(0,Math.min(at.r,rows.length-1)),c:Math.max(0,Math.min(at.c,(rows[0]?.length||1)-1))};
  pendingCell=lastCell;
  inline.block=stmtIndex;
  mutateItem(q=>{q.statement[stmtIndex].content=rows.map(r=>r.join(' | ')).join('\n');},null);
 }
 if(action==='rb-align')mutateItem(x=>{
  const v=btn.dataset.value;
  if(x.kind==='question'){if(v==='justify')delete x.textAlign;else x.textAlign=v;}
  else if(v==='left')delete x.textAlign;else x.textAlign=v;
 });
 if(action==='rb-math-edit'){const at=currentStatementIndex();if(at!=null)openFormula({mode:'block',edit:at});}
 if(action==='rb-crop')toggleCrop();
 if(action==='rb-opt-img-remove')removeOptionImage();
 if(action==='rb-img-reset'){const cur=currentImage();if(cur){const size=naturalSize(cur.asset,cur.pic),f=cropFractions(cur.b);mutateImage(cur.at,x=>{x.widthPercent=Math.min(100,Math.round((Number(x.widthPercent)||70)/(1-f.l-f.r)*10)/10);for(const k of ['cropTop','cropRight','cropBottom','cropLeft','heightScale'])delete x[k];},size);}}
 if(action==='rb-hyphen')mutateItem(x=>{x.hyphenate=x.hyphenate===false;});
});
get('#ribbon').addEventListener('input',e=>{if(e.target.id==='rb-math')previewMath(e.target.value);});
get('#ribbon').addEventListener('mousedown',e=>{
 const btn=e.target.closest('[data-latex]');
 if(!btn)return;
 e.preventDefault();
 insertLatex(btn.dataset.latex);
 btn.closest('details')?.removeAttribute('open');
 const input=get('#rb-math');
 if(input)input.dispatchEvent(new Event('change',{bubbles:true}));
});
get('#ribbon').addEventListener('change',e=>{
 const at=currentStatementIndex(),sub=focusedSubitem()??paintRibbon.sub;
 if(e.target.id==='rb-img-w')setImageSize('w',readCm(e.target.value));
 if(e.target.id==='rb-img-h')setImageSize('h',readCm(e.target.value));
 if(e.target.id==='rb-img-lock'){const cur=currentImage();if(cur)mutateImage(cur.at,b=>{if(e.target.checked)delete b.lockRatio;else b.lockRatio=false;});}
 if(e.target.id==='rb-support-source')mutateItem(q=>{const b=q.statement.find(x=>x.id===e.target.dataset.block);if(b?.type==='support'){if(e.target.value.trim())b.source=e.target.value.trim();else delete b.source;}});
 if(e.target.id==='rb-img-alt'){const cur=currentImage();if(cur)mutateImage(cur.at,b=>{b.alt=e.target.value;});}
 if(e.target.id==='rb-math'&&at!=null)mutateItem(q=>{q.statement[at].content=e.target.value;});
 if(e.target.id==='rb-sub-points'&&sub!=null)mutateItem(q=>{q.subitems[sub].points=Math.max(0,Number(e.target.value)||0);});
 if(e.target.id==='rb-sub-lines'&&sub!=null)mutateItem(q=>{q.subitems[sub].lines=Math.max(0,Math.min(35,Math.round(Number(e.target.value)||0)));});
 if(e.target.id==='rb-para')mutateItem(x=>{const v=Number(e.target.value);if(v===6)delete x.paraSpace;else x.paraSpace=v;});
 if(e.target.id==='rb-size')mutateItem(x=>{x.layout={...(x.layout||{})};if(e.target.value)x.layout.size=Number(e.target.value);else delete x.layout.size;});
});
// ---- Barra de formatação ----
let lastTextField=null;
const isTextField=el=>el?.matches?.('#properties textarea, #properties input[type="text"], #properties .rich-field, #pages .inline-field');
app.addEventListener('focusin',e=>{if(isTextField(e.target))lastTextField=e.target;});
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

// ---- Gabarito ao passar o mouse sobre uma questão ----
const answerTip=document.body.appendChild(Object.assign(document.createElement('div'),{className:'answer-tip',hidden:true}));
answerTip.setAttribute('role','tooltip');
let tipFor=null;
function answerTipHtml(q){
 const parts=[];
 if(objective(q)){
  const marked=q.options.map((o,i)=>[o,i]).filter(([o])=>q.answer.correctOptionIds.includes(o.id));
  parts.push(marked.length
   ?marked.map(([o,i])=>'<div class="tip-answer"><span class="tip-letter">'+letters(i)+'</span><span>'+(plain(o.content.map(b=>b.content).join(' '))?esc(plain(o.content.map(b=>b.content).join(' '))):'(alternativa em branco)')+'</span></div>').join('')
   :'<div class="tip-missing">Nenhuma resposta correta marcada.</div>');
 }
 const explanation=plain(q.answer?.explanation);
 if(explanation)parts.push('<div class="tip-expl">'+(objective(q)?'<b>Resolução:</b> ':'')+esc(explanation.length>320?explanation.slice(0,320)+'…':explanation)+'</div>');
 else if(!objective(q))parts.push('<div class="tip-missing">Sem resposta esperada cadastrada.</div>');
 const criteria=q.answer?.criteria||[];
 if(criteria.length)parts.push('<ul class="tip-criteria">'+criteria.map(c=>'<li>'+esc(c.description)+' <small>('+format(Math.round(c.points*100),1)+' pts)</small></li>').join('')+'</ul>');
 return '<div class="tip-head">Gabarito</div>'+parts.join('');
}
function showAnswerTip(node,q){
 // Objetivas: basta destacar a alternativa correta na folha. Discursivas: balão com a resposta esperada.
 if(!objective(q)){
 answerTip.innerHTML=answerTipHtml(q);
 answerTip.hidden=false;
 const r=node.getBoundingClientRect(),w=answerTip.offsetWidth,h=answerTip.offsetHeight;
 let left,top;
 if(node.closest('#nav')){left=r.right+10;top=r.top+r.height/2-h/2;}
 else{
  left=Math.min(innerWidth-w-10,r.right-w);
  top=r.top-h-8;
  if(top<76)top=Math.min(innerHeight-h-10,r.top+28);
 }
 answerTip.style.left=Math.max(10,left)+'px';
 answerTip.style.top=Math.max(10,Math.min(innerHeight-h-10,top))+'px';
 }
}
function hideAnswerTip(){
 if(!tipFor)return;
 answerTip.hidden=true;
 tipFor=null;
}
app.addEventListener('mouseover',e=>{
 if(dragged||document.body.classList.contains('resizing-panels'))return;
 const node=e.target.closest('#pages .sheet-item.question[data-item], #nav .outline-row');
 const itemId=node?.dataset.item||node?.querySelector('[data-select]')?.dataset.select;
 const q=itemId&&doc().items.find(i=>i.id===itemId);
 if(!q||q.kind!=='question'||objective(q)||inline?.id===itemId){hideAnswerTip();return;}
 if(tipFor===itemId)return;
 hideAnswerTip();
 tipFor=itemId;
 showAnswerTip(node,q);
});
app.addEventListener('mouseleave',hideAnswerTip);
for(const type of ['scroll','dragstart','mousedown'])app.addEventListener(type,hideAnswerTip,true);

const docName=d=>d.fileName||d.title||'Avaliação sem nome';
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
app.addEventListener('keydown',e=>{
 if(!e.target.classList?.contains('doc-rename'))return;
 if(e.key==='Enter'){e.preventDefault();commitRename(e.target,true);}
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();commitRename(e.target,false);}
},true);
app.addEventListener('focusout',e=>{if(e.target.classList?.contains('doc-rename'))commitRename(e.target,true);});
// ---- Capa com cartão-resposta ----
function cardFields(q){
 const d=doc(),objective_=d.items.filter(i=>i.kind==='question'&&i.options?.length&&i.type!=='matching');
 const width=Math.max(2,...objective_.map(i=>i.type==='true_false'?2:i.options.length));
 const fit=cardColumnsFit(d,templateOf(d),width,objective_.some(i=>i.type==='multiple_response'));
 const options=[['auto','Automático'],...[1,2,3,4,5].map(n=>[String(n),n===1?'1 coluna':n+' colunas'])];
 const columns=label('Colunas do cartão',select('cardColumns',options,q.cardColumns?String(q.cardColumns):'auto'))+
  '<p class="hint">'+(Number(q.cardColumns)>fit?'<b>Atenção:</b> nesta folha cabem no máximo '+fit+' colunas'+(width>2?' com '+width+' alternativas':'')+'; o cartão usa '+fit+'.':'Nesta folha cabem até '+fit+' colunas'+(width>2?' com '+width+' alternativas':'')+'. Automático usa cerca de 7 questões por coluna.')+'</p>';
 return columns+'<p class="hint">O cartão é montado automaticamente com as questões objetivas da prova, na mesma numeração, e se atualiza quando as questões mudam. Fica no início da prova, seguido de uma quebra de página.</p>'+
  label('Instruções',richField('content',q.content,{label:'Instruções do cartão-resposta',placeholder:DEFAULT_CARD_INSTRUCTIONS}))+
  '<p class="hint">Deixe em branco para usar o texto padrão.</p>';
}
function addAnswerCard(){
 const existing=doc().items.find(i=>i.type==='answer-card');
 if(existing){
  selected=existing.id;preview=false;render();
  get('[data-item="'+CSS.escape(existing.id)+'"]')?.scrollIntoView({block:'center',behavior:'smooth'});
  notice='Esta avaliação já tem uma capa com cartão-resposta.';paintStatus();
  return;
 }
 const card={...block('answer-card',''),layout:{span:true}};
 selected=card.id;preview=false;
 mutate(d=>{
  const items=[card];
  if(d.items[0]?.type!=='break')items.push(block('break'));
  d.items.unshift(...items);
 });
 get('#canvas')?.scrollTo({top:0,behavior:'smooth'});
 notice='Capa com cartão-resposta adicionada no início da prova. Use Desfazer para remover.';paintStatus();
}
function docList(){
 return '<div class="doc-list">'+store.data.docs.map(d=>'<div class="doc-row" data-row="'+esc(d.id)+'">'+button('open-doc','file',esc(docName(d)),'data-id="'+esc(d.id)+'"'+(d.id===store.data.active?' aria-current="true"':'')+(d.fileName&&d.fileName!==d.title?' title="Título no cabeçalho: '+esc(d.title)+'"':''))+button('rename-doc','pencil','','class="doc-rename-btn" data-id="'+esc(d.id)+'" aria-label="Renomear '+esc(docName(d))+'" title="Renomear"')+(store.data.docs.length>1?button('delete-doc','close','','data-id="'+esc(d.id)+'" aria-label="Excluir '+esc(d.title)+'" title="Excluir avaliação"'):'')+'</div>').join('')+
  (!store.data.docs.some(d=>d.sourceImage==='avaliacao-final-comandos-eletricos')?button('import-final','upload','Importar Avaliação Final de Comandos Elétricos'):'')+'<p role="status" id="import-status"></p></div>';
}
async function importFinalAssessment(control){
 control.disabled=true;
 try{
  const response=await fetch(import.meta.env.BASE_URL+'examples/avaliacao-final-comandos-eletricos.json');
  if(!response.ok)throw Error('Arquivo da avaliação indisponível.');
  const {doc:source,assets}=await response.json();
  const imported=parseDocument(source);
  imported.sourceImage='avaliacao-final-comandos-eletricos';
  selected=null;preview=false;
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
const dragTarget=e=>e.target.closest('[data-item],[data-select]');
const targetId=node=>node?.dataset.item||node?.dataset.select;
const imageTarget=e=>preview?null:e.target.closest('[data-header-image]');
const imageImports=new Map();
async function replaceHeaderImage(file,documentId){
 const request=readImage(file);
 imageImports.set(documentId,request);
 try{
  const asset=await request;
  if(imageImports.get(documentId)!==request||!store.data.docs.some(d=>d.id===documentId))return;
  store.change(state=>{
   const d=state.docs.find(d=>d.id===documentId);
   state.assets.push(asset);
   d.headerImageId=asset.id;
  });
  render({preserveInspector:true});
 }catch(error){
  if(imageImports.get(documentId)!==request)return;
  pageStatus=error.message;
  paintStatus();
 }finally{
  if(imageImports.get(documentId)===request)imageImports.delete(documentId);
 }
}
// ---- Arrastar para reordenar ----
let dropMark=null,justMoved=null,justMovedTimer=0,scrollTimer=0,scrollSpeed=0;
const itemLabel=itemId=>{
 const items=doc().items,i=items.findIndex(q=>q.id===itemId);
 if(i<0)return '';
 const q=items[i];
 return q.kind==='question'?'Questão '+questionNumber(items.slice(0,i+1).filter(x=>x.kind==='question').length,questionCount(items)):(blockTypes[q.type]||q.type);
};
const nodesOf=itemId=>app.querySelectorAll('[data-item="'+CSS.escape(itemId)+'"],[data-select="'+CSS.escape(itemId)+'"]');
function clearDropMark(){
 if(dropMark)for(const n of nodesOf(dropMark.id))n.classList.remove('drop-before','drop-after');
 dropMark=null;
}
function setDropMark(node,e){
 const overId=targetId(node);
 if(!overId||overId===dragged){clearDropMark();return null;}
 const box=node.getBoundingClientRect();
 const after=e.clientY>box.top+box.height/2;
 if(dropMark?.id!==overId||dropMark.after!==after){
  clearDropMark();
  dropMark={id:overId,after};
  // Uma questão dividida entre páginas aparece em mais de um bloco: marca só o pedaço certo.
  node.classList.add(after?'drop-after':'drop-before');
  for(const n of nodesOf(overId))if(n.classList.contains('outline'))n.classList.add(after?'drop-after':'drop-before');
 }
 return dropMark;
}
function autoScroll(e){
 const canvas=get('#canvas'),box=canvas.getBoundingClientRect(),edge=70;
 scrollSpeed=e.clientY<box.top+edge?-Math.ceil((box.top+edge-e.clientY)/4):e.clientY>box.bottom-edge?Math.ceil((e.clientY-box.bottom+edge)/4):0;
 if(scrollSpeed&&!scrollTimer){
  const step=()=>{if(!scrollSpeed||!dragged){scrollTimer=0;return;}canvas.scrollTop+=scrollSpeed;scrollTimer=requestAnimationFrame(step);};
  scrollTimer=requestAnimationFrame(step);
 }
}
function endDrag(){
 clearDropMark();
 for(const n of app.querySelectorAll('.is-dragging'))n.classList.remove('is-dragging');
 app.classList.remove('dragging-item');
 dragged=null;scrollSpeed=0;
}
function flashMoved(){
 if(!justMoved)return;
 for(const n of nodesOf(justMoved))n.classList.add('just-moved');
}
app.addEventListener('dragstart',e=>{
 if(preview)return;
 const node=dragTarget(e);
 dragged=targetId(node);
 if(!dragged)return;
 e.dataTransfer.setData('text/plain',dragged);
 e.dataTransfer.effectAllowed='move';
 const chip=document.createElement('div');
 chip.className='drag-chip';
 chip.innerHTML=icon('grip')+'<span>'+esc(itemLabel(dragged))+'</span>';
 document.body.append(chip);
 e.dataTransfer.setDragImage(chip,14,chip.offsetHeight/2);
 setTimeout(()=>chip.remove(),0);
 // Espera o navegador capturar a imagem antes de esmaecer o original.
 requestAnimationFrame(()=>{
  if(!dragged)return;
  app.classList.add('dragging-item');
  for(const n of nodesOf(dragged))n.classList.add('is-dragging');
 });
});
app.addEventListener('dragover',e=>{
 const target=imageTarget(e);
 if(target&&e.dataTransfer.types.includes('Files')){
  e.preventDefault();
  e.dataTransfer.dropEffect='copy';
  target.classList.add('image-drop-active');
  return;
 }
 if(!dragged)return;
 if(e.target.closest('#canvas'))autoScroll(e);else scrollSpeed=0;
 const node=dragTarget(e);
 if(node&&setDropMark(node,e)){e.preventDefault();e.dataTransfer.dropEffect='move';}
 else if(node&&targetId(node)===dragged){clearDropMark();e.preventDefault();e.dataTransfer.dropEffect='move';}
 // Entre dois blocos, mantém a última posição indicada.
 else if(dropMark&&e.target.closest('#pages,#nav')){e.preventDefault();e.dataTransfer.dropEffect='move';}
});
app.addEventListener('dragleave',e=>{
 const target=imageTarget(e);
 if(target&&!target.contains(e.relatedTarget))target.classList.remove('image-drop-active');
});
app.addEventListener('dragend',endDrag);
app.addEventListener('drop',e=>{
 const target=imageTarget(e);
 if(target&&e.dataTransfer.files.length){
  e.preventDefault();
  target.classList.remove('image-drop-active');
  replaceHeaderImage(e.dataTransfer.files[0],doc().id);
  return;
 }
 if(!dragged)return;
 e.preventDefault();
 const mark=dropMark,moving=dragged;
 endDrag();
 if(!mark)return;
 const index=id=>doc().items.findIndex(q=>q.id===id);
 const from=index(moving);
 let to=index(mark.id)+(mark.after?1:0);
 if(from<to)to--;
 if(from===to)return;
 justMoved=moving;
 clearTimeout(justMovedTimer);
 justMovedTimer=setTimeout(()=>{justMoved=null;},1600);
 move(from,to);
 flashMoved();
});
render();
store.persist().catch(()=>{});
if(client){
 paintAccount();
 paintGate();
 if(client.user){sync.run();loadRequests();}
 setInterval(()=>{if(client.user&&document.visibilityState==='visible')loadRequests();},60000);
 window.addEventListener('focus',()=>{if(client.user)loadRequests();});
 const again=()=>{if(document.visibilityState!=='visible')return;if(client.user&&!dragged&&!inline)sync.run();sendPresence();pollPresence();};
 setInterval(again,15000);
 setInterval(()=>{if(client.user&&document.visibilityState==='visible')pollPresence();},6000);
 window.addEventListener('focus',again);
 window.addEventListener('online',again);
}
