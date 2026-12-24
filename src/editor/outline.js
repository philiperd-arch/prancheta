// Painel da esquerda: lista de questões, avisos, busca e agrupamento.
import {button,doc,get,pages,store,ui} from './core.js';
import {categoryDot,esc} from '../render.js';
import {icon} from '../icons.js';
import {checkDocument} from '../check.js';
import {categoriesOf,categoryById} from './categories.js';
import {selectItem} from './selection.js';
import {navBadges} from './presence.js';
import {itemLabel} from './reorder.js';
import {format,score} from '../models.js';
import {letters} from '../services.js';
import {objective} from './sheet.js';
import {reqReceived} from './requests-dialog.js';
import {view} from './view.js';
import {pick,pickBar,picked,prunePicks} from './multi-select.js';

// ---- Painel da estrutura: avisos, páginas, questão visível e busca ----
let navPages=new Map(),navInView=null,navFilter='';
const navFilterText=()=>navFilter.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const plainOf=html=>String(html||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ');
function searchText(q){
 const blocks=[...(q.statement||[]),...(q.options||[]).flatMap(o=>o.content||[])];
 return [q.content,q.title,q.navTitle,...blocks.map(b=>b.content),...(q.subitems||[]).map(s=>s.content)].map(plainOf).join(' ');
}
const navMatches=(q,name,filter)=>(name+' '+searchText(q)).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(filter);
// Texto curto que identifica a questão: o título dela ou o começo do enunciado, sem as marcas de fórmula.
export function contentSummary(q){
 if(q.navTitle)return q.navTitle;
 const box=document.createElement('template');
 box.innerHTML=(q.kind==='question'?(q.statement||[]).filter(b=>b.type==='text').map(b=>b.content).join(' '):typeof q.content==='string'?q.content:'').replace(/<(br|\/p|\/div)[^>]*>/gi,' ');
 const text=box.content.textContent.replace(/\$+([^$]*)\$+/g,(_,tex)=>tex.replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g,'$1/$2').replace(/\\(text|mathrm)\b/g,'').replace(/\\([a-zA-Z]+)/g,'$1').replace(/[{}\\]/g,'')).replace(/\s+/g,' ').trim();
 return /^digite o (enunciado|texto)/i.test(text)?'':text.slice(0,140);
}
// Filtros e opção de mostrar o conteúdo.
const filters={open:false,category:'',issues:false};
let showContent=(()=>{try{return localStorage.getItem('prancheta.navContent')!=='0';}catch{return true;}})(),lastIssues=new Map();
const filtering=()=>Boolean(navFilterText()||filters.category||filters.issues);
function passes(q){
 const text=navFilterText();
 if(text&&!navMatches(q,itemLabel(q.id),text))return false;
 if(filters.issues&&!lastIssues.has(q.id))return false;
 return !filters.category||(q.kind==='question'&&(categoryById(doc(),q.categoryId)?.id||'-')===filters.category);
}
const filterBox=()=>!filters.open?'':'<div class="nav-filter"><select data-nav-category aria-label="Filtrar por disciplina"><option value="">Todas as disciplinas</option>'+[...categoriesOf(doc()),{id:'-',name:'Sem categoria'}].map(c=>'<option value="'+esc(c.id)+'"'+(filters.category===c.id?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select><label><input type="checkbox" data-nav-issues'+(filters.issues?' checked':'')+'> Só com pendências</label></div>';
// Pendência: exclamação dentro de um triângulo amarelo, na lista e ao lado da questão na folha.
const issueIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 22.3 21H1.7Z" fill="#ffc915" stroke="#c98a00" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.6v5.2M12 17.9v.1" fill="none" stroke="#3b2a00" stroke-width="2.5" stroke-linecap="round"/></svg>';
export function paintIssueMarks(issues=navIssues()){
 for(const el of pages.querySelectorAll('.issue-mark'))el.remove();
 if(ui.preview){closeIssue();return;}
 for(const [itemId,issue] of issues){
  const art=pages.querySelector('[data-item="'+CSS.escape(itemId)+'"]');
  if(!art)continue;
  // Fora da caixa: à esquerda; na última coluna, à direita, para não cobrir o texto da coluna vizinha.
  const col=art.closest('.paper-column'),cols=col?[...col.parentElement.children].filter(c=>c.classList.contains('paper-column')):[];
  const right=cols.length>1&&col===cols.at(-1);
  art.insertAdjacentHTML('beforeend','<button type="button" class="issue-mark'+(right?' at-right':'')+'" data-issue="'+esc(itemId)+'" contenteditable="false" tabindex="-1" title="Clique para ver o que falta" aria-label="Pendência: '+esc(issue.texts.join(' '))+'">'+issueIcon+'</button>');
 }
}
// Balão com o motivo da pendência, aberto pelo triângulo da folha ou da lista.
let issuePop=null;
export function closeIssue(){if(!issuePop)return false;issuePop.remove();issuePop=null;return true;}
function showIssue(mark){
 const itemId=mark.dataset.issue,again=issuePop?.dataset.for===itemId;
 closeIssue();
 const issue=navIssues().get(itemId);
 if(again||!issue)return;
 const r=mark.getBoundingClientRect(),el=document.createElement('div');
 el.className='issue-pop';el.dataset.for=itemId;el.setAttribute('role','alert');
 el.innerHTML='<b>'+issueIcon+esc(itemLabel(itemId))+': o que falta resolver</b><ul>'+issue.texts.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>';
 document.body.append(el);issuePop=el;
 const below=r.bottom+6,h=el.offsetHeight;
 el.style.left=Math.max(8,Math.min(innerWidth-el.offsetWidth-8,r.left))+'px';
 el.style.top=(below+h<=innerHeight-8?below:Math.max(8,r.top-h-6))+'px';
}
export function navIssues(){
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
const navSearchBox=()=>'<div class="nav-search">'+icon('search')+'<input id="nav-search" type="search" placeholder="Buscar questão" aria-label="Buscar nas questões" value="'+esc(navFilter)+'"></div>'+
 '<div class="nav-group" role="group" aria-label="Agrupar a lista"><button type="button" data-nav-group="category" class="'+(navGroup==='category'?'on':'')+'" aria-pressed="'+(navGroup==='category')+'">Disciplinas</button><button type="button" data-nav-group="page" class="'+(navGroup!=='category'?'on':'')+'" aria-pressed="'+(navGroup!=='category')+'">Páginas</button></div>';
// Grupos recolhidos na lista (só enquanto a página está aberta).
const foldedGroups=new Set();
const groupKey=name=>doc().id+'|'+navGroup+'|'+name;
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
  if(r.top<n.top+130||r.bottom>n.bottom-64)nav.scrollTop+=r.top-n.top-n.height/3;
 }
}
function applyNavFilter(){
 const filter=filtering(),items=doc().items;
 let any=false;
 get('#nav').classList.toggle('searching',Boolean(filter));// na busca, os grupos recolhidos aparecem
 for(const row of get('#nav').querySelectorAll('.outline-row')){
  const q=items.find(x=>x.id===row.dataset.row);
  const ok=!filter||(q&&passes(q));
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
const CARD_GROUP='Capa e cartão-resposta';
// Barra de ícones: biblioteca (avaliações, banco, colaboração, lixeira) e configurações da avaliação.
function paintRail(){
 const entry=(action,ic,name,count=0,attrs='')=>button(action,ic,name,'title="'+name+'" aria-label="'+name+(count?' ('+count+')':'')+'" '+attrs).replace('</button>',count?'<em class="badge">'+count+'</em></button>':'</button>');
 get('#rail').innerHTML=entry('view-left','listTree','Estrutura da avaliação',0,'aria-pressed="'+(view.left&&!view.focus)+'"')+'<hr>'+
  entry('open','folder','Minhas avaliações')+entry('bank','library','Banco de questões',(store.data.bank||[]).length)+entry('requests','users','Solicitar questões',reqReceived().length)+entry('sim-area','table','Matriz de Cobertura (simulados com várias turmas)')+entry('trash','trash','Lixeira',(store.data.trash||[]).length)+
  entry('document','gear','Configurações da avaliação',0,'class="rail-end"');
}
// Situação da questão: pendência, pronta (com gabarito) ou sem a resposta esperada escrita.
export function statusIcon(q,issue){
 if(issue)return '<em class="nav-issue" data-issue="'+esc(q.id)+'" title="'+esc(issue.texts.join('\n'))+'" aria-label="'+esc(issue.texts.join('. '))+'">'+issueIcon+'</em>';
 if(q.kind!=='question')return '';
 const key=objective(q)?q.options.flatMap((o,i)=>q.answer.correctOptionIds.includes(o.id)?[q.type==='true_false'?['Verdadeiro','Falso'][i]:letters(i)]:[]).join(', '):'';
 const done=key||plainOf(q.answer?.explanation).trim(),text=key?'Sem pendências. Gabarito: '+key:done?'Sem pendências. Resposta esperada preenchida':'Sem pendências, mas a resposta esperada ainda não foi escrita';
 return '<em class="nav-ok'+(done?'':' empty')+'" title="'+esc(text)+'" aria-label="'+esc(text)+'">'+icon(done?'circleCheck':'circle')+'</em>';
}
export function paintNav(){
 paintRail();prunePicks();lastIssues=navIssues();
 get('#nav').classList.toggle('picking',picked.size>0);
 get('#nav').innerHTML='<div class="nav-top"><div class="nav-title"><h2>Estrutura da avaliação</h2>'+(doc().items.length?'<button type="button" data-nav-filter aria-expanded="'+filters.open+'" class="'+(filters.category||filters.issues?'on':'')+'" aria-label="Filtrar a lista" title="Filtrar por disciplina ou pendência">'+icon('funnel')+'</button>':'')+button('view-left','panelLeft','','aria-label="Esconder este painel" title="Esconder este painel"')+'</div>'+(doc().items.length?navSearchBox()+filterBox()+'<label class="nav-switch"><span>Exibir conteúdo das questões</span><input type="checkbox" role="switch" data-nav-content'+(showContent?' checked':'')+'></label>':'')+'</div>'+
  button('document','gear','Configurações da avaliação','class="outline nav-doc '+(!ui.selected?'active':'')+'"')+(doc().items.length?'<div class="outline-items">'+(()=>{
  const issues=lastIssues,filter=filtering();
  let lastPage=null,html='',folded=false;
  const showPoints=doc().showScore!==false||doc().showQuestionPoints!==false;
  // Agrupamento: pela página onde cada item começa, ou pela categoria da questão.
  const byCat=navGroup==='category';
  const cats=categoriesOf(doc());
  // Por categoria: o cartão-resposta fica no topo; os outros blocos (texto, quebra…) entram na categoria
  // da questão que vem logo depois deles na prova (ou da anterior, se forem os últimos).
  const all=doc().items,qCat=q=>categoryById(doc(),q.categoryId)?.name||'Sem categoria';
  const groupOf=q=>{
   if(q.kind==='question')return qCat(q);
   if(['answer-card','cover'].includes(q.type)||(q.type==='break'&&['answer-card','cover'].includes(all[all.indexOf(q)-1]?.type)))return CARD_GROUP;
   const i=all.indexOf(q);
   const next=all.slice(i+1).find(x=>x.kind==='question')||all.slice(0,i).reverse().find(x=>x.kind==='question');
   return next?qCat(next):'Sem categoria';
  };
  // Grupos na ordem em que aparecem na prova (o cartão-resposta primeiro); dentro deles, a ordem da prova.
  const order=byCat?[...new Set([CARD_GROUP,...all.map(groupOf)])]:[];
  const items=byCat?[...doc().items].sort((a,b)=>order.indexOf(groupOf(a))-order.indexOf(groupOf(b))):doc().items;
  for(const q of items){
   const name=itemLabel(q.id),page=byCat?groupOf(q):navPages.get(q.id);
   if(page&&page!==lastPage){
    const cat=byCat&&cats.find(c=>c.name===page);
    const n=items.filter(x=>x.kind==='question'&&(byCat?groupOf(x):navPages.get(x.id))===page).length;
    folded=foldedGroups.has(groupKey(page));
    html+='<button type="button" class="outline-page'+(byCat?' by-cat':'')+'" data-page-label="'+esc(page)+'" aria-expanded="'+!folded+'">'+icon('chevron')+(cat?categoryDot(cat):'')+'<span>'+esc(page)+'</span>'+(n?'<small>'+n+(n===1?' questão':' questões')+'</small>':'')+'</button>';lastPage=page;
   }
   const hidden=filter&&!passes(q),mark=picked.has(q.id),content=showContent?contentSummary(q):q.navTitle||'';
   const issue=issues.get(q.id);
   html+='<div class="outline-row'+(q.id===ui.selected?' active':'')+(q.id===navInView?' in-view':'')+(hidden?' filtered-out':'')+(folded?' folded':'')+(mark?' picked':'')+'" data-row="'+esc(q.id)+'">'+(['answer-card','cover'].includes(q.type)?'':'<input type="checkbox" class="nav-check" data-nav-pick tabindex="-1" aria-label="Marcar '+esc(name)+'"'+(mark?' checked':'')+'>')+'<button class="outline '+(q.id===ui.selected?'active':'')+'" draggable="true" data-select="'+esc(q.id)+'">'+icon('grip')+(q.kind==='question'?categoryDot(categoryById(doc(),q.categoryId)):'')+'<span class="nav-name">'+esc(name)+(content?'<small title="'+esc(content)+'">'+esc(content)+'</small>':'')+'</span>'+navBadges(q)+(q.kind==='question'&&showPoints?'<span class="nav-points">'+format(score(q))+' pt'+(score(q)===100?'':'s')+'</span>':'')+statusIcon(q,issue)+'</button>'+button('delete-item','close','','class="outline-delete" data-id="'+esc(q.id)+'" aria-label="Excluir '+esc(name)+'" title="Excluir '+esc(name)+'"')+'</div>';
  }
  return html+(filter?'<p class="outline-empty"'+(doc().items.some(passes)?' hidden':'')+'>Nada encontrado.</p>':'');
 })()+'</div>':'<p class="nav-empty">Esta avaliação ainda não tem questões.</p>')+'<div class="nav-foot">'+pickBar()+button('add-question','plus','Nova questão','class="primary"')+'</div>';
 paintIssueMarks();
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initOutline(){
 // Antes dos outros cliques: o triângulo só mostra o motivo, sem selecionar nem mudar a questão em edição.
 document.addEventListener('mousedown',e=>{
  if(e.target.closest?.('[data-issue]')){e.preventDefault();e.stopImmediatePropagation();return;}
  if(!e.target.closest?.('.issue-pop'))closeIssue();
  // Marcar questões não muda a questão selecionada nem a edição em andamento.
  if(e.target.closest?.('#nav .nav-check')||(e.target.closest?.('#nav [data-select]')&&(e.ctrlKey||e.metaKey||e.shiftKey))){ui.lastDown={};if(e.shiftKey)e.preventDefault();e.stopImmediatePropagation();}
 },true);
 document.addEventListener('click',e=>{
  const mark=e.target.closest?.('[data-issue]');
  if(!mark)return;
  e.preventDefault();e.stopImmediatePropagation();showIssue(mark);
 },true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&closeIssue()){e.preventDefault();e.stopImmediatePropagation();}},true);
 get('#canvas').addEventListener('scroll',closeIssue,{passive:true});
 get('#nav').addEventListener('click',e=>{
  const row=e.target.closest('.outline-row'),box=e.target.closest('.nav-check');
  if(row&&(box||((e.ctrlKey||e.metaKey||e.shiftKey)&&e.target.closest('[data-select]')))){
   e.stopPropagation();
   const order=[...get('#nav').querySelectorAll('.outline-row:not(.filtered-out)')].map(r=>r.dataset.row);
   // Ctrl+clique com nada marcado: a questão já selecionada entra no grupo.
   if(!box&&!picked.size&&ui.selected&&ui.selected!==row.dataset.row)pick(ui.selected,{order});
   pick(row.dataset.row,{range:e.shiftKey,order});
   return;
  }
  if(e.target.closest('[data-nav-filter]')){filters.open=!filters.open;if(!filters.open){filters.category='';filters.issues=false;}paintOutline();return;}
  const head=e.target.closest('.outline-page');
  if(head){const k=groupKey(head.dataset.pageLabel);if(!foldedGroups.delete(k))foldedGroups.add(k);paintOutline();return;}
  const b=e.target.closest('[data-nav-group]');
  if(!b)return;
  navGroup=b.dataset.navGroup;
  try{localStorage.setItem('prancheta.navGroup',navGroup);}catch{}
  paintOutline();
 });
 get('#canvas').addEventListener('scroll',()=>{if(!spyFrame)spyFrame=requestAnimationFrame(spyInView);},{passive:true});
 get('#nav').addEventListener('change',e=>{
  if(e.target.matches('[data-nav-category]')){filters.category=e.target.value;paintOutline();}
  if(e.target.matches('[data-nav-issues]')){filters.issues=e.target.checked;paintOutline();}
  if(e.target.matches('[data-nav-content]')){showContent=e.target.checked;try{localStorage.setItem('prancheta.navContent',showContent?'1':'0');}catch{}paintOutline();}
 });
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
