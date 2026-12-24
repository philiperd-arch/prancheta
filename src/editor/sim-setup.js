// Criar ou alterar um simulado: turmas, modalidades, disciplinas, quantidades, professores e prazo.
import {S,act,api,catalog,change,ensureInvite,esc,loadData,loadList,opt,paint,people,personOf,say} from './sim-state.js';
import {MODALITIES,SHIFTS} from '../linking.js';
import {cloneDraft,clonePlan,draftFrom,groupKey,guessShift,planSimulado} from '../assembly.js';
import {byId,disciplinesFor,nameOf,suggestTeachers} from '../simulado.js';
import {distributeBy} from './sim-hub.js';

let saved='';
const shot=()=>{const {source,...d}=S.setup;return JSON.stringify(d);};
export const setupDirty=()=>Boolean(S.setup)&&shot()!==saved;
export const leaveSetup=()=>!setupDirty()||confirm('Sair sem salvar as mudanças do simulado?');
// source: dados de um simulado anterior, para aproveitar as configurações.
export function startSetup(edit,source=null,title=''){
 const cat=catalog(),d=source?cloneDraft(source,S.setup?.title||''):draftFrom(edit?S.data:null,'');
 if(title)d.title=title;
 for(const c of cat.classes){
  const course=nameOf(cat.courses,c.courseId),year=nameOf(cat.years,c.yearId);
  if(c.name&&!d.classes.some(x=>x.className===c.name&&x.course===course&&x.year===year))d.classes.push({className:c.name,course,year,shift:c.shift||guessShift(c.name)||'M',regular:false,recovery:false});
 }
 d.classes.sort((a,b)=>groupKey(a).localeCompare(groupKey(b),'pt-BR')||a.className.localeCompare(b.className,'pt-BR',{numeric:true}));
 S.setup=d;S.view='setup';fill();saved=source?'':shot();
}
export async function reuseSetup(id){
 try{const data=await api('sim_load',{p_simulado:id});if(data)startSetup(false,data);}catch(e){say(e.message,'error');}
 paint.all();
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
  (!old&&S.list?.length?'<div class="sa-fields wide"><label>Aproveitar as configurações de<select data-su="source">'+opt('','Começar do zero',d.source?.simulado.id)+S.list.map(s=>opt(s.id,s.title,d.source?.simulado.id)).join('')+'</select><small>Traz turmas, disciplinas, quantidades, valores e professores. Questões e prazo não vêm junto.</small></label></div>':'')+
  '<h3>1. Turmas e modalidades</h3>'+(d.classes.length?'<div class="sa-scroll"><table class="sa-table"><thead><tr><th>Turma</th><th>Curso e ano</th><th>Turno</th><th>'+act('all-mode',null,'Prova regular','data-m="regular" title="Marcar ou desmarcar todas"')+'</th><th>'+act('all-mode',null,'Recuperação','data-m="recovery" title="Marcar ou desmarcar todas"')+'</th></tr></thead><tbody>'+d.classes.map((c,i)=>'<tr><td><b>'+esc(c.className)+'</b></td><td>'+esc([c.course,c.year].filter(Boolean).join(' · ')||'—')+'</td><td><select data-su="shift" data-i="'+i+'" aria-label="Turno de '+esc(c.className)+'">'+Object.entries(SHIFTS).map(([k,n])=>opt(k,n,c.shift)).join('')+'</select></td>'+['regular','recovery'].map(m=>'<td><input type="checkbox" data-su="'+m+'" data-i="'+i+'"'+(c[m]?' checked':'')+' aria-label="'+MODALITIES[m]+' em '+esc(c.className)+'"></td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p class="hint">Nenhuma turma cadastrada ainda.</p>')+
  '<div class="sa-add"><input id="su-name" placeholder="Nova turma. Ex.: 3M1AID" aria-label="Nome da turma" maxlength="40"><select id="su-course" aria-label="Curso">'+cat.courses.map(c=>opt(c.id,c.name)).join('')+'</select><select id="su-year" aria-label="Ano">'+cat.years.map(c=>opt(c.id,c.name)).join('')+'</select>'+act('add-class','plus','Adicionar turma')+act('catalog','gear','Abrir cadastros','data-tab="classes"')+'</div>'+
  '<div class="sa-card-head"><h3>2. Disciplinas, quantidade, valor e professor</h3>'+(gs.length?act('distribute','wand','Distribuir professores pelo cadastro','title="Preenche só as disciplinas que estão sem professor"'):'')+'</div>'+(gs.length?gs.map(g=>'<fieldset class="sa-group"><legend>'+esc([g.course,g.year].filter(Boolean).join(' · ')||'Sem curso')+' <small>('+esc(g.classes.join(', '))+')</small></legend><div class="sa-scroll"><table class="sa-table tight"><thead><tr><th>Disciplina</th>'+[...g.modes].map(m=>'<th>Questões – '+MODALITIES[m]+'</th>').join('')+'<th>Valor de cada questão</th><th>Professor</th></tr></thead><tbody>'+cat.disciplines.map(x=>{
   const t=d.teachers[g.key+'|'+x.id],pt=d.points[g.key+'|'+x.id],off=[...g.modes].every(m=>!Number(d.counts[g.key+'|'+m+'|'+x.id])&&d.counts[g.key+'|'+m+'|'+x.id]!=='*');
   return '<tr class="'+(off?'off':'')+'"><td>'+esc(x.name)+'</td>'+[...g.modes].map(m=>{const v=d.counts[g.key+'|'+m+'|'+x.id];return '<td><input type="number" min="0" max="50" data-su="count" data-k="'+esc(g.key+'|'+m+'|'+x.id)+'" value="'+(v==='*'?'':v)+'"'+(v==='*'?' placeholder="varia" title="Varia entre as turmas. Preencha para igualar."':'')+' aria-label="'+esc(x.name)+', '+MODALITIES[m]+'"></td>';}).join('')+'<td><input type="number" min="0" max="100" step="0.01" data-su="points" data-k="'+esc(g.key+'|'+x.id)+'" value="'+(pt==="*"?'':esc(pt??''))+'" placeholder="'+(pt==='*'?'varia':'igual')+'" aria-label="Valor de cada questão de '+esc(x.name)+'"></td><td><select data-su="teacher" data-k="'+esc(g.key+'|'+x.id)+'" aria-label="Professor de '+esc(x.name)+'">'+(t==='*'?opt('*','Varia entre as turmas',t):'')+opt('','Escolher depois',t)+list.map(p=>opt(p.value,p.name,t)).join('')+'</select></td></tr>';}).join('')+'</tbody><tfoot><tr><th>Total por prova</th>'+[...g.modes].map(m=>'<td data-total="'+esc(g.key+'|'+m)+'"></td>').join('')+'<td colspan="2"></td></tr></tfoot></table></div></fieldset>').join('')+'<p class="sa-load" data-total="load"></p>':'<p class="hint">Marque ao menos uma turma acima.</p>')+
  '<p class="hint">0 = a disciplina não entra nessa prova. As questões sem valor preenchido dividem por igual o que sobra da nota. A mesma questão pode atender várias turmas, conforme as regras de turno e modalidade.</p><div class="sa-actions end">'+act('cancel-setup',null,'Cancelar')+'<button class="primary">'+(old?'Salvar alterações':'Criar simulado')+' ('+exams+(exams===1?' avaliação)':' avaliações)')+'</button></div></form>';
}
export function setupInput(t){
 const d=S.setup,k=t.dataset.su;
 if(k==='title')d.title=t.value;
 else if(k==='due')d.due=t.value;
 else if(k==='count'){d.counts[t.dataset.k]=t.value===''?0:Math.max(0,Math.min(50,Math.round(Number(t.value)||0)));t.closest('tr').classList.toggle('off',[...t.closest('tr').querySelectorAll('[data-su=count]')].every(i=>!Number(i.value)));}
 else if(k==='points')d.points[t.dataset.k]=t.value===''?'':Math.max(0,Math.min(100,Number(t.value)||0));
 else if(k==='teacher')d.teachers[t.dataset.k]=t.value;
 else if(k==='shift')d.classes[t.dataset.i].shift=t.value;
 else{d.classes[t.dataset.i][k]=t.checked;fill();return true;}
 paintTotals();
 return false;
}
// Somas ao pé de cada quadro e quanto cada professor vai receber.
export function paintTotals(){
 const d=S.setup,root=document.querySelector('.sa-setup');if(!root||!d)return;
 const dis=catalog().disciplines,gs=groups(),load=new Map(),names=new Map(people().map(p=>[p.value,p.name])),dec=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:2});
 for(const g of gs)for(const m of g.modes){
  let n=0,pts=0,vary=false,open=0;
  for(const x of dis){const v=d.counts[g.key+'|'+m+'|'+x.id],c=Number(v)||0,p=d.points[g.key+'|'+x.id];if(v==='*'||(p==='*'&&c))vary=true;n+=c;pts+=c*(Number(p)||0);if(c&&!(Number(p)>0))open+=c;
   if(c){const t=d.teachers[g.key+'|'+x.id]||'',k=t==='*'?'varia':t,l=d.classes.filter(y=>y[m]&&groupKey(y)===g.key).length;load.set(k,(load.get(k)||0)+c*l);}}
  const el=root.querySelector('[data-total="'+CSS.escape(g.key+'|'+m)+'"]');
  if(el)el.textContent=n+(n===1?' questão':' questões')+(vary?' (varia)':'')+(pts?' · '+dec(pts)+(pts===1?' ponto':' pontos')+(open?' + '+open+' sem valor':''):'');
 }
 const el=root.querySelector('[data-total=load]');
 if(el)el.innerHTML=load.size?'<b>Questões por professor:</b> '+[...load].sort((a,b)=>b[1]-a[1]).map(([k,n])=>'<span class="'+(k?'':'late')+'">'+esc(k==='varia'?'Varia entre as turmas':names.get(k)||(k?'Professor':'Sem professor'))+' '+n+'</span>').join(' '):'';
}
export function distribute(){
 const r=distributeBy(S.setup,groups(),catalog().disciplines);
 say(r.set||r.none.length?[r.set&&(r.set===1?'1 disciplina recebeu professor.':r.set+' disciplinas receberam professor.'),r.none.length&&'Sem professor vinculado no cadastro: '+r.none.join(', ')+'.'].filter(Boolean).join(' '):'Todas as disciplinas já têm professor.',r.none.length?'error':'ok');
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
 // Disciplina apagada do cadastro mas ainda usada no simulado (ou no que serviu de base) continua como está.
 const all=()=>{const list=[...catalog().disciplines];for(const r of d.source?d.source.requests:d.id?S.data.requests:[])if(!byId(list,r.disciplineId))list.push({id:r.disciplineId,name:r.discipline});return list;};
 if(!d.title.trim())return say('Dê um nome ao simulado.','error');
 if(!d.classes.some(c=>c.regular||c.recovery))return say('Marque ao menos uma turma.','error');
 const gone=d.id?planSimulado(d,S.data,catalog().disciplines):null,lost=gone?gone.removedExams.length+gone.removedRequests.length:0;
 if(lost&&!confirm('Esta mudança retira '+(gone.removedExams.length?gone.removedExams.length+(gone.removedExams.length===1?' avaliação':' avaliações'):'')+(gone.removedExams.length&&gone.removedRequests.length?' e ':'')+(gone.removedRequests.length?gone.removedRequests.length+(gone.removedRequests.length===1?' solicitação':' solicitações'):'')+' do simulado. Continuar?'))return;
 let made='';
 const ok=await change(async()=>{
  const used=new Set((d.source?clonePlan(d,all()):planSimulado(d,d.id?S.data:null,all())).requests.map(r=>r.invite)),fresh=new Map();
  for(const v of used)if(v)fresh.set(v,await ensureInvite(v));
  if(d.id)await loadData();// um convite reativado troca de chave
  for(const k of Object.keys(d.teachers))d.teachers[k]=fresh.get(d.teachers[k])??d.teachers[k];
  if(d.source)for(const r of d.source.requests)if(fresh.has(r.invite))r.invite=fresh.get(r.invite);
  const plan=d.source?clonePlan(d,all()):planSimulado(d,d.id?S.data:null,all());
  if(!plan.requests.length)throw Error('Peça ao menos uma questão.');
  made=await api('sim_save',{p:plan});
  S.simId=made;await loadList();S.simId=made;
 },d.id?'Simulado alterado.':'Simulado criado. Agora avise os professores em Colaboradores e convites.');
 if(ok){S.setup=null;S.view='home';S.sel=null;paint.all();}
}
