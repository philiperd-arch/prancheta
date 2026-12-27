// Cadastros → Disciplinas: os cursos ficam sempre no alto e cada ano é uma coluna, onde se adicionam as disciplinas.
// A mesma disciplina pode estar em vários cursos e anos: nome e cor valem para todos.
import {button,dialog,ui} from './core.js';
import {esc} from '../render.js';
import {addDiscipline,byId,disciplinesAt,looseDisciplines,newId,offersOf,offersText,setOffer,usage} from '../simulado.js';
import {catalog,changeCatalog,showCatalog} from './exam-plan.js';

const courseOf=cat=>byId(cat.courses,ui.catCourse)||cat.courses[0];
const elsewhere=(cat,d,here)=>offersText(cat,{...d,offers:offersOf(cat,d).filter(o=>!here(o))});
const row=(cat,d,note,tail)=>'<div class="dc-item" data-kind="disciplines" data-id="'+esc(d.id)+'"><input type="color" data-cat-field="color" value="'+esc(d.color||'#1f6fd1')+'" aria-label="Cor de '+esc(d.name)+'" title="Cor"><input data-cat-field="name" value="'+esc(d.name)+'" title="'+esc(d.name)+'" aria-label="Nome">'+tail+(note?'<p class="dc-note">'+note+'</p>':'')+'</div>';
// Um ano do curso: as disciplinas, o campo para escrever uma nova e a lista das já cadastradas.
function column(cat,c,y,loose){
 const here=disciplinesAt(cat,c.id,y.id),rest=cat.disciplines.filter(d=>d.name&&!here.includes(d)&&!loose.includes(d)).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')),where=esc(c.name+', '+y.name);
 return '<section class="dc-col" data-year="'+esc(y.id)+'" aria-label="'+where+'"><h3>'+esc(y.name)+' <span>'+here.length+'</span></h3>'+
  (here.length?here.map(d=>{const o=elsewhere(cat,d,o=>o.courseId===c.id);return row(cat,d,o&&'Também em '+esc(o),button('cg-place-off','close','','class="mini req-del" aria-label="Tirar '+esc(d.name)+' do '+esc(y.name)+'" title="Tirar do '+esc(y.name)+'"'));}).join(''):'<p class="hint">Nenhuma disciplina.</p>')+
  '<div class="dc-new"><form class="dc-add"><input name="name" placeholder="Nova disciplina" aria-label="Nova disciplina para '+where+'" autocomplete="off" maxlength="80">'+'<button class="primary" aria-label="Adicionar ao '+esc(y.name)+'" title="Adicionar">+</button></form>'+
  (rest.length?'<select class="dc-known" aria-label="Pôr no '+esc(y.name)+' uma disciplina já cadastrada"><option value="">Escolher já cadastrada…</option>'+rest.map(d=>'<option value="'+esc(d.id)+'">'+esc(d.name)+'</option>').join('')+'</select>':'')+'</div></section>';
}
export function disciplinesBody(cat){
 if(!cat.courses.length||!cat.years.length)return '<p class="hint">Cadastre primeiro os cursos e os anos, nas abas ao lado.</p>';
 const c=courseOf(cat),loose=looseDisciplines(cat),count=x=>cat.disciplines.filter(d=>offersOf(cat,d).some(o=>o.courseId===x.id)).length;
 return '<div class="dc-courses" role="group" aria-label="Curso"><div class="cat-tabs">'+cat.courses.map(x=>'<button type="button" data-action="cg-place" data-id="'+esc(x.id)+'" aria-pressed="'+(x===c)+'">'+(esc(x.name)||'Curso sem nome')+' <small>'+count(x)+'</small></button>').join('')+'</div></div>'+
  '<div class="dc-cols">'+cat.years.map(y=>column(cat,c,y,loose)).join('')+'</div>'+
  (loose.length?'<section class="cat-simple"><div class="ic-head todo"><h3>Sem curso e ano <span>'+loose.length+'</span></h3><p>Por enquanto aparecem em todos. Escolha o ano para levar a disciplina a '+esc(c.name)+'.</p></div>'+
   loose.map(d=>row(cat,d,'',button('cg-remove','close','','class="mini req-del" data-kind="disciplines" data-id="'+esc(d.id)+'" data-used="'+usage(cat,'disciplines',d.id)+'" aria-label="Excluir '+esc(d.name)+'" title="Excluir"')+
    '<div class="dc-put">'+cat.years.map(y=>button('cg-place-on','plus',esc(y.name),'class="mini" data-year="'+esc(y.id)+'" aria-label="Pôr '+esc(d.name)+' no '+esc(y.name)+'"')).join('')+'</div>')).join('')+'</section>':'');
}
const put=(id,yearId)=>{const c=courseOf(catalog());changeCatalog(k=>{const d=byId(k.disciplines,id);if(d)setOffer(d,c.id,yearId,true);});showCatalog();};
const colOf=id=>dialog.querySelector('.dc-col[data-year="'+CSS.escape(id)+'"]');
export function disciplinesAction(action,control){
 const cat=catalog(),c=courseOf(cat);
 if(action==='cg-place'){const id=control.dataset.id;ui.catCourse=id;showCatalog();dialog.querySelector('[data-action=cg-place][data-id="'+CSS.escape(id)+'"]')?.focus();return;}
 const id=control.closest('.dc-item').dataset.id,d=byId(cat.disciplines,id);if(!d)return;
 if(action==='cg-place-on'){put(id,control.dataset.year);return;}
 const y=byId(cat.years,control.closest('.dc-col').dataset.year);
 // Só era dada aqui: sem nenhum curso e ano ela apareceria em todos, então sai do cadastro.
 if(!elsewhere(cat,d,o=>o.courseId===c.id&&o.yearId===y.id)){
  const n=usage(cat,'disciplines',id);
  if(!confirm('“'+d.name+'” só está em '+c.name+', '+y.name+'. Excluir do cadastro?'+(n?'\n\nEla está em uso ('+n+'): os vínculos ficam sem disciplina.':'')+'\n\nAs provas e os pedidos já feitos continuam.'))return;
  changeCatalog(k=>{k.disciplines=k.disciplines.filter(x=>x.id!==id);});
 }else changeCatalog(k=>setOffer(byId(k.disciplines,id),c.id,y.id,false));
 showCatalog();
}
export function initDisciplines(){
 dialog.addEventListener('submit',e=>{
  if(!e.target.matches('.dc-add'))return;e.preventDefault();
  const name=e.target.elements.name.value,year=e.target.closest('.dc-col').dataset.year,c=courseOf(catalog());
  if(name.trim()&&c){changeCatalog(k=>addDiscipline(k,name,c.id,year,newId('d')));showCatalog();}
  colOf(year)?.querySelector('.dc-add input').focus();// pronto para a próxima
 });
 dialog.addEventListener('change',e=>{
  if(e.target.matches('.dc-known')&&e.target.value){const year=e.target.closest('.dc-col').dataset.year;put(e.target.value,year);colOf(year)?.querySelector('.dc-known,.dc-add input')?.focus();return;}
  // A mesma disciplina em outra coluna acompanha o nome e a cor.
  const item=e.target.closest('.dc-item'),field=e.target.dataset.catField;if(!item||!field)return;
  for(const x of dialog.querySelectorAll('.dc-item[data-id="'+CSS.escape(item.dataset.id)+'"] [data-cat-field='+field+']'))if(x!==e.target)x.value=e.target.value;
 });
}
