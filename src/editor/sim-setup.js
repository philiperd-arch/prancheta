// Criar ou alterar um simulado: turmas, modalidades, disciplinas, quantidades, professores e prazo.
import {S,act,api,catalog,change,ensureInvite,esc,loadData,loadList,opt,paint,people,personOf,say} from './sim-state.js';
import {MODALITIES,SHIFTS} from '../linking.js';
import {draftFrom,groupKey,guessShift,planSimulado} from '../assembly.js';
import {byId,disciplinesFor,nameOf,suggestTeachers} from '../simulado.js';

export function startSetup(edit){
 const cat=catalog(),d=draftFrom(edit?S.data:null,'');
 for(const c of cat.classes){
  const course=nameOf(cat.courses,c.courseId),year=nameOf(cat.years,c.yearId);
  if(c.name&&!d.classes.some(x=>x.className===c.name&&x.course===course&&x.year===year))d.classes.push({className:c.name,course,year,shift:c.shift||guessShift(c.name)||'M',regular:false,recovery:false});
 }
 d.classes.sort((a,b)=>groupKey(a).localeCompare(groupKey(b),'pt-BR')||a.className.localeCompare(b.className,'pt-BR',{numeric:true}));
 S.setup=d;S.view='setup';fill();
}
const groups=()=>{const m=new Map();for(const c of S.setup.classes)if(c.regular||c.recovery){const k=groupKey(c);if(!m.has(k))m.set(k,{key:k,course:c.course,year:c.year,modes:new Set(),classes:[]});const g=m.get(k);g.classes.push(c.className);if(c.regular)g.modes.add('regular');if(c.recovery)g.modes.add('recovery');}return [...m.values()];};
const ids=g=>{const cat=catalog();return {courseId:cat.courses.find(c=>c.name===g.course)?.id,yearId:cat.years.find(y=>y.name===g.year)?.id};};
// Disciplinas do curso e ano entram com 1 questão; o professor é sugerido pelo cadastro.
function fill(){
 const cat=catalog(),d=S.setup;
 for(const g of groups()){
  const at=ids(g),own=new Set(disciplinesFor(cat,at.courseId,at.yearId).map(x=>x.id)),any=Object.keys(d.counts).some(k=>k.startsWith(g.key+'|'));
  for(const x of cat.disciplines){
   for(const m of g.modes){const k=g.key+'|'+m+'|'+x.id,twin=d.counts[g.key+'|'+(m==='regular'?'recovery':'regular')+'|'+x.id];if(!(k in d.counts))d.counts[k]=twin!=null&&twin!=='*'?twin:!any&&own.has(x.id)?1:0;}
   const t=g.key+'|'+x.id;if(!(t in d.teachers))d.teachers[t]=personOf(suggestTeachers(cat,{...at,disciplineId:x.id})[0]);
  }
 }
}
export function setupView(){
 const d=S.setup,cat=catalog(),gs=groups(),list=people(),old=S.setup.id;
 const exams=d.classes.reduce((n,c)=>n+(c.regular?1:0)+(c.recovery?1:0),0);
 return '<form class="sa-card sa-setup" data-sa-form="setup"><h2>'+(old?'Alterar simulado':'Novo simulado')+'</h2>'+
  '<div class="sa-fields wide"><label>Nome<input name="title" data-su="title" required maxlength="160" value="'+esc(d.title)+'" placeholder="Ex.: Simulado Técnico – 2º Trimestre"></label><label>Prazo para os professores<input type="date" data-su="due" value="'+(d.due==='*'?'':esc(d.due))+'">'+(d.due==='*'?'<small>Há prazos diferentes. Preencha só para igualar todos.</small>':'')+'</label></div>'+
  '<h3>1. Turmas e modalidades</h3>'+(d.classes.length?'<div class="sa-scroll"><table class="sa-table"><thead><tr><th>Turma</th><th>Curso e ano</th><th>Turno</th><th>'+act('all-mode',null,'Prova regular','data-m="regular" title="Marcar ou desmarcar todas"')+'</th><th>'+act('all-mode',null,'Recuperação','data-m="recovery" title="Marcar ou desmarcar todas"')+'</th></tr></thead><tbody>'+d.classes.map((c,i)=>'<tr><td><b>'+esc(c.className)+'</b></td><td>'+esc([c.course,c.year].filter(Boolean).join(' · ')||'—')+'</td><td><select data-su="shift" data-i="'+i+'" aria-label="Turno de '+esc(c.className)+'">'+Object.entries(SHIFTS).map(([k,n])=>opt(k,n,c.shift)).join('')+'</select></td>'+['regular','recovery'].map(m=>'<td><input type="checkbox" data-su="'+m+'" data-i="'+i+'"'+(c[m]?' checked':'')+' aria-label="'+MODALITIES[m]+' em '+esc(c.className)+'"></td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p class="hint">Nenhuma turma cadastrada ainda.</p>')+
  '<div class="sa-add"><input id="su-name" placeholder="Nova turma. Ex.: 3M1AID" aria-label="Nome da turma" maxlength="40"><select id="su-course" aria-label="Curso">'+cat.courses.map(c=>opt(c.id,c.name)).join('')+'</select><select id="su-year" aria-label="Ano">'+cat.years.map(c=>opt(c.id,c.name)).join('')+'</select>'+act('add-class','plus','Adicionar turma')+act('catalog','gear','Abrir cadastros')+'</div>'+
  '<h3>2. Disciplinas, quantidade e professor</h3>'+(gs.length?gs.map(g=>'<fieldset class="sa-group"><legend>'+esc([g.course,g.year].filter(Boolean).join(' · ')||'Sem curso')+' <small>('+esc(g.classes.join(', '))+')</small></legend><div class="sa-scroll"><table class="sa-table tight"><thead><tr><th>Disciplina</th>'+[...g.modes].map(m=>'<th>Questões – '+MODALITIES[m]+'</th>').join('')+'<th>Professor</th></tr></thead><tbody>'+cat.disciplines.map(x=>{
   const t=d.teachers[g.key+'|'+x.id],off=[...g.modes].every(m=>!Number(d.counts[g.key+'|'+m+'|'+x.id])&&d.counts[g.key+'|'+m+'|'+x.id]!=='*');
   return '<tr class="'+(off?'off':'')+'"><td>'+esc(x.name)+'</td>'+[...g.modes].map(m=>{const v=d.counts[g.key+'|'+m+'|'+x.id];return '<td><input type="number" min="0" max="50" data-su="count" data-k="'+esc(g.key+'|'+m+'|'+x.id)+'" value="'+(v==='*'?'':v)+'"'+(v==='*'?' placeholder="varia" title="Varia entre as turmas. Preencha para igualar."':'')+' aria-label="'+esc(x.name)+', '+MODALITIES[m]+'"></td>';}).join('')+'<td><select data-su="teacher" data-k="'+esc(g.key+'|'+x.id)+'" aria-label="Professor de '+esc(x.name)+'">'+(t==='*'?opt('*','Varia entre as turmas',t):'')+opt('','Escolher depois',t)+list.map(p=>opt(p.value,p.name,t)).join('')+'</select></td></tr>';}).join('')+'</tbody></table></div></fieldset>').join(''):'<p class="hint">Marque ao menos uma turma acima.</p>')+
  '<p class="hint">0 = a disciplina não entra nessa prova. A mesma questão pode atender várias turmas, conforme as regras de turno e modalidade.</p><div class="sa-actions end">'+act('cancel-setup',null,'Cancelar')+'<button class="primary">'+(old?'Salvar alterações':'Criar simulado')+' ('+exams+(exams===1?' avaliação)':' avaliações)')+'</button></div></form>';
}
export function setupInput(t){
 const d=S.setup,k=t.dataset.su;
 if(k==='title')d.title=t.value;
 else if(k==='due')d.due=t.value;
 else if(k==='count'){d.counts[t.dataset.k]=t.value===''?0:Math.max(0,Math.min(50,Math.round(Number(t.value)||0)));t.closest('tr').classList.toggle('off',[...t.closest('tr').querySelectorAll('[data-su=count]')].every(i=>!Number(i.value)));}
 else if(k==='teacher')d.teachers[t.dataset.k]=t.value;
 else if(k==='shift')d.classes[t.dataset.i].shift=t.value;
 else{d.classes[t.dataset.i][k]=t.checked;fill();return true;}
 return false;
}
export function allMode(m){const l=S.setup.classes,on=!l.every(c=>c[m]);for(const c of l)c[m]=on;fill();}
export function addClass(name,courseId,yearId,save){
 const cat=catalog();name=name.trim();
 if(!name)return say('Escreva o nome da turma.','error');
 const course=nameOf(cat.courses,courseId),year=nameOf(cat.years,yearId),shift=guessShift(name)||'M';
 if(S.setup.classes.some(c=>c.className===name&&c.course===course&&c.year===year))return say('Esta turma já está na lista.','error');
 save({name,courseId,yearId,shift});
 S.setup.classes.push({className:name,course,year,shift,regular:true,recovery:false});fill();say('');paint.main();
}
export async function saveSetup(){
 const d=S.setup;
 if(!d.title.trim())return say('Dê um nome ao simulado.','error');
 if(!d.classes.some(c=>c.regular||c.recovery))return say('Marque ao menos uma turma.','error');
 const gone=d.id?planSimulado(d,S.data,catalog().disciplines):null,lost=gone?gone.removedExams.length+gone.removedRequests.length:0;
 if(lost&&!confirm('Esta mudança retira '+(gone.removedExams.length?gone.removedExams.length+(gone.removedExams.length===1?' avaliação':' avaliações'):'')+(gone.removedExams.length&&gone.removedRequests.length?' e ':'')+(gone.removedRequests.length?gone.removedRequests.length+(gone.removedRequests.length===1?' solicitação':' solicitações'):'')+' do simulado. Continuar?'))return;
 let made='';
 const ok=await change(async()=>{
  const used=new Set(planSimulado(d,d.id?S.data:null,catalog().disciplines).requests.map(r=>r.invite)),fresh=new Map();
  for(const v of used)if(v)fresh.set(v,await ensureInvite(v));
  if(d.id)await loadData();// um convite reativado troca de chave
  for(const k of Object.keys(d.teachers))d.teachers[k]=fresh.get(d.teachers[k])??d.teachers[k];
  // Disciplina apagada do cadastro mas ainda usada no simulado continua como está.
  const list=[...catalog().disciplines];for(const r of S.data&&d.id?S.data.requests:[])if(!byId(list,r.disciplineId))list.push({id:r.disciplineId,name:r.discipline});
  const plan=planSimulado(d,d.id?S.data:null,list);
  if(!plan.requests.length)throw Error('Peça ao menos uma questão.');
  made=await api('sim_save',{p:plan});
  S.simId=made;await loadList();S.simId=made;
 },d.id?'Simulado alterado.':'Simulado criado. Agora avise os professores em Gestão de Pendências.');
 if(ok){S.setup=null;S.view='matrix';S.sel=null;paint.all();}
}
