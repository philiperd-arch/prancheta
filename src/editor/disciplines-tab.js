// Cadastros → Disciplinas: escolhe o curso e o ano e põe ali as disciplinas.
// A mesma disciplina pode estar em vários cursos e anos: nome e cor valem para todos.
import {button,dialog,ui} from './core.js';
import {esc} from '../render.js';
import {addDiscipline,byId,disciplinesAt,looseDisciplines,nameOf,newId,offersOf,offersText,setOffer,usage} from '../simulado.js';
import {catalog,changeCatalog,showCatalog} from './exam-plan.js';

const place=cat=>({c:byId(cat.courses,ui.catCourse),y:byId(cat.years,ui.catYear)});
const chooser=(label,kind,list,cur,count)=>'<div class="dc-pick" role="group" aria-label="'+label+'"><span>'+label+'</span><div class="cat-tabs">'+list.map(x=>'<button type="button" data-action="cg-place" data-kind="'+kind+'" data-id="'+esc(x.id)+'" aria-pressed="'+(x.id===cur)+'">'+esc(x.name)+(count?' <small>'+count(x)+'</small>':'')+'</button>').join('')+'</div></div>';
// Uma disciplina: cor, nome, em uso e, embaixo, os outros lugares em que ela também está.
function row(cat,d,note,tail){
 const n=usage(cat,'disciplines',d.id);
 return '<div class="link-row simple with-color" data-kind="disciplines" data-id="'+esc(d.id)+'"><input type="color" data-cat-field="color" value="'+esc(d.color||'#1f6fd1')+'" aria-label="Cor"><input data-cat-field="name" value="'+esc(d.name)+'" aria-label="Nome">'+
  (n?'<small class="ic-pill info">'+n+' em uso</small>':'<small></small>')+tail+(note?'<p class="dc-note">'+note+'</p>':'')+'</div>';
}
const others=(cat,d,c,y)=>offersText(cat,{...d,offers:offersOf(cat,d).filter(o=>o.courseId!==c.id||o.yearId!==y.id)});
export function disciplinesBody(cat){
 if(!cat.courses.length||!cat.years.length)return '<p class="hint">Cadastre primeiro os cursos e os anos, nas abas ao lado.</p>';
 const {c,y}=place(cat),loose=looseDisciplines(cat),here=c&&y?disciplinesAt(cat,c.id,y.id):[],where=c&&y?esc(c.name)+' · '+esc(y.name):'';
 const rest=c&&y?cat.disciplines.filter(d=>d.name&&!here.includes(d)&&!loose.includes(d)).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')):[];
 return '<div class="dc-place">'+chooser('Curso','course',cat.courses,c?.id)+chooser('Ano','year',cat.years,y?.id,c&&(x=>disciplinesAt(cat,c.id,x.id).length))+'</div>'+
  (where?'<section class="cat-simple dc-here"><div class="ic-head"><h3>'+where+' <span>'+here.length+'</span></h3></div>'+
   (here.length?here.map(d=>{const o=others(cat,d,c,y);return row(cat,d,o&&'Também em '+esc(o),button('cg-place-off','close','','class="mini req-del" aria-label="Tirar '+esc(d.name)+' deste curso e ano" title="Tirar deste curso e ano"'));}).join(''):'<p class="hint">Nenhuma disciplina neste curso e ano.</p>')+
   '<form id="dc-add"><input name="name" placeholder="Nome da disciplina" aria-label="Nova disciplina para '+where+'" autocomplete="off" maxlength="80"><button class="primary">Adicionar</button></form>'+
   (rest.length?'<div class="dc-known"><span>Já cadastradas em outro curso ou ano. Toque para pôr aqui também:</span><div>'+rest.map(d=>button('cg-place-on','plus',esc(d.name),'class="mini" data-id="'+esc(d.id)+'"')).join('')+'</div></div>':'')+'</section>':
   '<p class="dc-wait">Escolha '+(c?'o ano':y?'o curso':'o curso e o ano')+' para ver e adicionar as disciplinas.</p>')+
  (loose.length?'<section class="cat-simple"><div class="ic-head todo"><h3>Sem curso e ano <span>'+loose.length+'</span></h3><p>Por enquanto aparecem em todos. '+(where?'Toque em “Pôr aqui” para levar a '+where+'.':'Escolha o curso e o ano acima para colocá-las no lugar.')+'</p></div>'+
   loose.map(d=>row(cat,d,where&&button('cg-place-on','plus','Pôr aqui','class="mini" data-id="'+esc(d.id)+'"'),button('cg-remove','close','','class="mini req-del" data-kind="disciplines" data-id="'+esc(d.id)+'" data-used="'+usage(cat,'disciplines',d.id)+'" aria-label="Excluir '+esc(d.name)+'" title="Excluir"'))).join('')+'</section>':'');
}
export function disciplinesAction(action,control){
 const cat=catalog(),{c,y}=place(cat);
 if(action==='cg-place'){
  const kind=control.dataset.kind,id=control.dataset.id;ui[kind==='course'?'catCourse':'catYear']=id;showCatalog();
  dialog.querySelector('[data-action=cg-place][data-kind='+kind+'][data-id="'+CSS.escape(id)+'"]')?.focus();return;
 }
 if(!c||!y)return;
 if(action==='cg-place-on'){changeCatalog(k=>{const d=byId(k.disciplines,control.dataset.id);if(d)setOffer(d,c.id,y.id,true);});showCatalog();return;}
 const id=control.closest('[data-id]').dataset.id,d=byId(cat.disciplines,id);if(!d)return;
 // Só era dada aqui: sem nenhum curso e ano ela apareceria em todos, então sai do cadastro.
 if(!others(cat,d,c,y)){
  const n=usage(cat,'disciplines',id);
  if(!confirm('“'+d.name+'” só está em '+c.name+', '+y.name+'. Excluir do cadastro?'+(n?'\n\nEla está em uso ('+n+'): os vínculos ficam sem disciplina.':'')+'\n\nAs provas e os pedidos já feitos continuam.'))return;
  changeCatalog(k=>{k.disciplines=k.disciplines.filter(x=>x.id!==id);});
 }else changeCatalog(k=>setOffer(byId(k.disciplines,id),c.id,y.id,false));
 showCatalog();
}
export function initDisciplines(){
 dialog.addEventListener('submit',e=>{
  if(e.target.id!=='dc-add')return;e.preventDefault();
  const name=e.target.elements.name.value,{c,y}=place(catalog());
  if(name.trim()&&c&&y){changeCatalog(k=>addDiscipline(k,name,c.id,y.id,newId('d')));showCatalog();}
  dialog.querySelector('#dc-add input')?.focus();// pronto para a próxima
 });
}
