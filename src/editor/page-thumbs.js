// Modo páginas: miniaturas de todas as folhas, para conferir e mudar a ordem.
import {button,doc,get,pages,ui} from './core.js';
import {mode,setMode} from './view.js';
import {goToSheet,mutate,waitPages} from './sheet.js';
import {paintStatus} from './account.js';
import {swapRanges} from '../util.js';

// Itens que começam em cada folha. As quebras de página do fim ficam à parte: são elas que separam as folhas.
function pageRanges(){
 const items=doc().items,seen=new Set(),starts=[];
 [...pages.querySelectorAll('.sheet-wrap')].forEach((wrap,page)=>{
  const first=[...wrap.querySelectorAll('[data-item]')].map(el=>el.dataset.item).filter(id=>!seen.has(id)&&seen.add(id));
  const at=first.length?Math.min(...first.map(id=>items.findIndex(i=>i.id===id))):-1;
  if(at>=0)starts.push({page,at,fixed:Boolean(wrap.querySelector('.answer-card,.cover-box'))});
 });
 return starts.map((s,i)=>({...s,end:starts[i+1]?.at??items.length}));
}
export function paintThumbs(){
 for(const el of pages.querySelectorAll('.thumb-bar'))el.remove();
 if(mode()!=='pages')return;
 const ranges=pageRanges();
 [...pages.querySelectorAll('.sheet-wrap')].forEach((wrap,page)=>{
  const k=ranges.findIndex(r=>r.page===page),r=ranges[k];
  const can=step=>r&&!r.fixed&&ranges[k+step]&&!ranges[k+step].fixed;
  wrap.insertAdjacentHTML('beforeend','<div class="thumb-bar">'+button('thumb-left','chevronLeft','','data-page="'+page+'" title="Trazer esta folha para antes" aria-label="Trazer a folha '+(page+1)+' para antes"'+(can(-1)?'':' disabled'))+
   button('thumb-open',null,'Folha '+(page+1),'data-page="'+page+'" title="Abrir esta folha"')+button('thumb-right','chevronRight','','data-page="'+page+'" title="Levar esta folha para depois" aria-label="Levar a folha '+(page+1)+' para depois"'+(can(1)?'':' disabled'))+'</div>');
 });
}
function movePage(page,step){
 const ranges=pageRanges(),k=ranges.findIndex(r=>r.page===page),pair=step<0?[ranges[k-1],ranges[k]]:[ranges[k],ranges[k+1]];
 if(!pair[0]||!pair[1])return;
 mutate(d=>{d.items=swapRanges(d.items,...pair);});
 ui.notice='Folhas trocadas. As questões foram encaixadas de novo na sequência. Ctrl+Z desfaz.';paintStatus();
}
export function openPage(page){setMode('page');waitPages().then(()=>goToSheet(page));}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initPageThumbs(){
 get('#canvas').addEventListener('click',e=>{
  const b=e.target.closest('[data-action^="thumb-"]');
  if(!b||b.disabled)return;
  e.stopPropagation();
  const page=Number(b.dataset.page);
  if(b.dataset.action==='thumb-open')openPage(page);else movePage(page,b.dataset.action==='thumb-left'?-1:1);
 });
 get('#canvas').addEventListener('dblclick',e=>{
  const wrap=mode()==='pages'&&e.target.closest('.sheet-wrap');
  if(wrap&&!e.target.closest('.thumb-bar'))openPage([...pages.querySelectorAll('.sheet-wrap')].indexOf(wrap));
 });
}
