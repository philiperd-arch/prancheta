// Painel da esquerda: lista de questões, avisos, busca e agrupamento.
import {button,doc,get,pages,store,ui} from './core.js';
import {categoryDot,esc} from '../render.js';
import {icon} from '../icons.js';
import {checkDocument} from '../check.js';
import {categoriesOf,categoryById} from './categories.js';
import {selectItem} from './selection.js';
import {navBadges} from './presence.js';
import {itemLabel} from './reorder.js';

// ---- Painel da estrutura: avisos, páginas, questão visível e busca ----
let navPages=new Map(),navInView=null,navFilter='';
const navFilterText=()=>navFilter.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const plainOf=html=>String(html||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ');
function searchText(q){
 const blocks=[...(q.statement||[]),...(q.options||[]).flatMap(o=>o.content||[])];
 return [q.content,q.title,...blocks.map(b=>b.content),...(q.subitems||[]).map(s=>s.content)].map(plainOf).join(' ');
}
const navMatches=(q,name,filter)=>(name+' '+searchText(q)).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(filter);
// Pendência: exclamação dentro de um triângulo amarelo, na lista e ao lado da questão na folha.
const issueIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 22.3 21H1.7Z" fill="#ffc915" stroke="#c98a00" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.6v5.2M12 17.9v.1" fill="none" stroke="#3b2a00" stroke-width="2.5" stroke-linecap="round"/></svg>';
export function paintIssueMarks(issues=navIssues()){
 for(const el of pages.querySelectorAll('.issue-mark'))el.remove();
 if(ui.preview)return;
 for(const [itemId,issue] of issues){
  const heading=pages.querySelector('[data-item="'+CSS.escape(itemId)+'"] .question-heading');
  heading?.insertAdjacentHTML('afterbegin','<span class="issue-mark" contenteditable="false" role="img" title="'+esc(issue.texts.join('\n'))+'" aria-label="Pendência: '+esc(issue.texts.join(' '))+'">'+issueIcon+'</span>');
 }
}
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
// Página onde cada item começa (o mesmo número do rodapé da folha).
export function updateNavPages(){
 const next=new Map();
 [...pages.querySelectorAll('.sheet-wrap')].forEach((wrap,i)=>{
  const label=(wrap.querySelector('.page-number')?.textContent.trim()||'Folha '+(i+1)).replace(/\s+de\s+\d+$/,'');
  for(const el of wrap.querySelectorAll('[data-item]'))if(!next.has(el.dataset.item))next.set(el.dataset.item,label);
 });
 const same=next.size===navPages.size&&[...next].every(([k,v])=>navPages.get(k)===v);
 navPages=next;
 if(!same)paintOutline();
}
// Destaca no painel a questão que está à vista na folha.
let spyFrame=0;
export function spyInView(){
 spyFrame=0;
 if(ui.preview)return;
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
export function paintOutline(){
 const search=document.activeElement?.id==='nav-search'?[document.activeElement.selectionStart,document.activeElement.selectionEnd]:null;
 const navScroll=get('#nav').scrollTop;
 paintNav();
 get('#nav').scrollTop=navScroll;
 applyNavFilter();
 if(search){const i=get('#nav-search');i?.focus();i?.setSelectionRange(...search);}
}
export function paintNav(){
 get('#nav').innerHTML='<div class="nav-heading">ESPAÇO DE TRABALHO</div>'+button('open','files','Avaliações','class="nav-current"')+button('trash','trash','Lixeira'+((store.data.trash||[]).length?'<em class="badge">'+store.data.trash.length+'</em>':''),'class="nav-trash"')+button('bank','files','Banco de questões'+((store.data.bank||[]).length?'<em class="badge">'+store.data.bank.length+'</em>':''),'class="nav-trash nav-bank"')+'<div class="nav-heading with-action">DOCUMENTO '+button('add','plus','','aria-label="Adicionar bloco" title="Adicionar bloco"')+'</div>'+button('document','file','Dados da avaliação','class="outline '+(!ui.selected?'active':'')+'"')+(doc().items.length?navSearchBox()+'<div class="outline-items">'+(()=>{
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
   html+='<div class="outline-row'+(q.id===ui.selected?' active':'')+(q.id===navInView?' in-view':'')+(hidden?' filtered-out':'')+'" data-row="'+esc(q.id)+'"><button class="outline '+(q.id===ui.selected?'active':'')+'" draggable="true" data-select="'+esc(q.id)+'">'+icon('grip')+(q.kind==='question'?categoryDot(categoryById(doc(),q.categoryId)):'')+'<span>'+esc(name)+'</span>'+navBadges(q)+(issue?'<em class="nav-issue" title="'+esc(issue.texts.join('\n'))+'" aria-label="'+esc(issue.texts.join('. '))+'">'+issueIcon+'</em>':'')+'</button>'+button('delete-item','close','','class="outline-delete" data-id="'+esc(q.id)+'" aria-label="Excluir '+esc(name)+'" title="Excluir '+esc(name)+'"')+'</div>';
  }
  return html+(filter?'<p class="outline-empty"'+(doc().items.some(q=>navMatches(q,itemLabel(q.id),filter))?' hidden':'')+'>Nada encontrado.</p>':'');
 })()+'</div>':'')+button('add','plus','Adicionar bloco','class="add-outline"');
 paintIssueMarks();
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initOutline(){
 get('#nav').addEventListener('click',e=>{
  const b=e.target.closest('[data-nav-group]');
  if(!b)return;
  navGroup=b.dataset.navGroup;
  try{localStorage.setItem('prancheta.navGroup',navGroup);}catch{}
  paintOutline();
 });
 get('#canvas').addEventListener('scroll',()=>{if(!spyFrame)spyFrame=requestAnimationFrame(spyInView);},{passive:true});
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
}
