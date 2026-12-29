// Modo tabela: todas as questões em linhas, para mudar disciplina, pontuação e gabarito rapidamente.
import {doc,get,ui} from './core.js';
import {format,score,types} from '../models.js';
import {categoryDot,esc} from '../render.js';
import {evenPoints,letters} from '../services.js';
import {mutate,objective} from './sheet.js';
import {categoriesOf,categoryById} from './categories.js';
import {contentSummary,navIssues,statusIcon} from './outline.js';
import {pick,pickAll,pickBar,picked} from './multi-select.js';
import {selectItem} from './selection.js';
import {goToItem} from './check-find.js';
import {editMode,mode,setMode} from './view.js';

const questions=()=>doc().items.filter(i=>i.kind==='question');
const keyOf=el=>{const row=el?.closest?.('#table-view tr[data-q]');return row&&el.dataset.f?[row.dataset.q,el.dataset.f,el.dataset.option||'']:null;};
export function paintTable(){
 const box=get('#table-view');
 if(!box)return;
 const on=mode()==='table';
 box.hidden=!on;
 if(!on){box.innerHTML='';return;}
 const d=doc(),list=questions(),cats=categoriesOf(d),issues=navIssues(),even=evenPoints(d);
 const focus=keyOf(document.activeElement);
 const row=(q,i)=>{
  const locked=q.subitems?.length?'Soma dos subitens':even?'Todas as questões valem o mesmo nesta avaliação':'',cat=categoryById(d,q.categoryId);
  const key=objective(q)?q.options.map((o,k)=>{const right=q.answer.correctOptionIds.includes(o.id),name=q.type==='true_false'?['V','F'][k]:letters(k);
   return '<button type="button" data-f="key" data-option="'+esc(o.id)+'" aria-pressed="'+right+'" title="'+(right?'Correta: ':'Marcar como correta: ')+name+'">'+name+'</button>';}).join(''):'<span class="tv-open">Discursiva</span>';
  return '<tr data-q="'+esc(q.id)+'" class="'+(q.id===ui.selected?'active':'')+(picked.has(q.id)?' picked':'')+'"><td><input type="checkbox" data-f="pick"'+(picked.has(q.id)?' checked':'')+' aria-label="Marcar a questão '+(i+1)+'"></td><th scope="row">'+(i+1)+'</th>'+
   '<td class="tv-text"><button type="button" data-f="open" title="Abrir na folha">'+esc(contentSummary(q)||'Sem enunciado')+'</button><small>'+esc(types[q.type]||'')+'</small></td>'+
   '<td class="tv-disc">'+(cats.length?'<span class="tv-cat">'+(cat?categoryDot(cat):'')+'<select data-f="category" aria-label="Disciplina da questão '+(i+1)+'"><option value="">Sem categoria</option>'+cats.map(c=>'<option value="'+esc(c.id)+'"'+(c.id===q.categoryId?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></span>':'<span class="tv-open">—</span>')+'</td>'+
   '<td class="tv-points"><input data-f="points" aria-label="Pontuação da questão '+(i+1)+'" type="'+(locked?'text':'number')+'" min="0" step="0.1" value="'+(locked?format(score(q)):esc(q.points))+'"'+(locked?' disabled title="'+locked+'"':'')+'></td>'+
   '<td class="tv-key">'+key+'</td><td class="tv-status">'+statusIcon(q,issues.get(q.id))+'</td></tr>';
 };
 box.innerHTML='<div class="tv-tools">'+(pickBar({withPoints:true})||'<p>Marque as questões para mudar várias de uma vez.'+(cats.length?'':' Para separar por matéria, cadastre as <button type="button" class="link" data-action="categories">disciplinas</button>.')+'</p>')+'</div>'+
  (list.length?'<table><thead><tr><th><input type="checkbox" data-f="all" aria-label="Marcar todas"'+(list.every(q=>picked.has(q.id))?' checked':'')+'></th><th>Nº</th><th>Questão</th><th>Disciplina</th><th>Pontos</th><th>Gabarito</th><th>Situação</th></tr></thead><tbody>'+list.map(row).join('')+'</tbody></table>':'<p class="tv-empty">Esta avaliação ainda não tem questões.</p>');
 if(focus){
  const el=box.querySelector('tr[data-q="'+CSS.escape(focus[0])+'"] [data-f="'+focus[1]+'"]'+(focus[2]?'[data-option="'+CSS.escape(focus[2])+'"]':''));
  el?.focus({preventScroll:true});if(el?.type==='number')el.select();
 }
}
// Só destaca a linha, sem redesenhar (o campo em uso não perde o foco).
export function markTableRow(){for(const tr of get('#table-view')?.querySelectorAll('tr[data-q]')||[])tr.classList.toggle('active',tr.dataset.q===ui.selected);}
const change=(itemId,edit)=>mutate(d=>{const q=d.items.find(i=>i.id===itemId);if(q){edit(q);q.updatedAt=new Date().toISOString();}});

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initTableView(){
 const box=get('#table-view');
 box.addEventListener('focusin',e=>{const id=e.target.closest('tr[data-q]')?.dataset.q;if(id&&id!==ui.selected)selectItem(id);});
 box.addEventListener('click',e=>{
  const el=e.target.closest('[data-f]'),id=e.target.closest('tr[data-q]')?.dataset.q;
  if(!el){if(id&&id!==ui.selected&&!e.target.closest('[data-issue]'))selectItem(id);return;}
  if(el.dataset.f==='all')pickAll(questions().map(q=>q.id));
  if(el.dataset.f==='pick')pick(id,{range:e.shiftKey,order:questions().map(q=>q.id)});
  if(el.dataset.f==='open'){setMode(editMode());goToItem(id);}
  if(el.dataset.f==='key')change(id,q=>{const x=el.dataset.option,right=q.answer.correctOptionIds,on=right.includes(x);q.answer.correctOptionIds=on?right.filter(y=>y!==x):q.type==='multiple_response'?[...right,x]:[x];});
 });
 box.addEventListener('change',e=>{
  const id=e.target.closest('tr[data-q]')?.dataset.q,f=e.target.dataset.f,v=e.target.value;
  if(!id||!['category','points'].includes(f))return;
  // Espera o foco passar para o próximo campo antes de redesenhar.
  setTimeout(()=>change(id,q=>{if(f==='points')q.points=Math.max(0,Number(v)||0);else if(v)q.categoryId=v;else delete q.categoryId;}));
 });
 // Enter e as setas descem e sobem pela coluna dos pontos.
 box.addEventListener('keydown',e=>{
  if(e.target.dataset.f!=='points'||!['Enter','ArrowDown','ArrowUp'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  const all=[...box.querySelectorAll('[data-f="points"]:not(:disabled)')],next=all[all.indexOf(e.target)+(e.key==='ArrowUp'?-1:1)];
  if(next){next.focus();next.select();}else e.target.blur();
 });
}
