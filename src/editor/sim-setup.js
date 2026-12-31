// Criar ou alterar um simulado: turmas, modalidades, disciplinas, quantidades, professores e prazo.
import {actIcon,S,act,api,catalog,change,ensureInvite,esc,loadData,loadList,opt,paint,people,personOf,say} from './sim-state.js';
import {infoTip} from './tips.js';
import {MODALITIES,SHIFTS} from '../linking.js';
import {cloneDraft,clonePlan,draftFrom,groupKey,guessShift,planSimulado} from '../assembly.js';
import {KINDS} from '../question-text.js';
import {byId,classOrder,disciplinesFor,isOffered,nameOf,suggestTeachers} from '../simulado.js';
import {distributeBy} from './sim-hub.js';

let saved='',filter={course:'',shift:''},bar=false;// bar: os filtros já apareceram e não somem no meio do preenchimento
const shot=()=>{const {source,...d}=S.setup;return JSON.stringify(d);};
export const setupDirty=()=>Boolean(S.setup)&&shot()!==saved;
export const leaveSetup=()=>!setupDirty()||confirm('Sair sem salvar as mudanças do simulado?');
// source: dados de um simulado anterior, para aproveitar as configurações.
export function startSetup(edit,source=null,title=''){
 const cat=catalog(),d=source?cloneDraft(source,S.setup?.title||''):draftFrom(edit?S.data:null,'');
 if(title)d.title=title;
 S.setup=d;S.view='setup';filter={course:'',shift:''};bar=false;syncClasses();fill();saved=source?'':shot();
}
// Turmas do cadastro, em ordem alfabética. As que saíram dele e não estão marcadas saem da lista.
function syncClasses(){
 const cat=catalog(),d=S.setup,all=cat.classes.filter(c=>c.name).map(c=>({className:c.name,course:nameOf(cat.courses,c.courseId),year:nameOf(cat.years,c.yearId),shift:c.shift||guessShift(c.name)||'M'}));
 const same=(a,b)=>a.className===b.className&&a.course===b.course&&a.year===b.year;
 d.classes=d.classes.filter(c=>!c.listed||c.regular||c.recovery||all.some(x=>same(x,c)));
 for(const c of all)if(!d.classes.some(x=>same(x,c)))d.classes.push({...c,regular:false,recovery:false,listed:true});
 d.classes.sort(classOrder);
}
const passes=c=>(!filter.course||c.course===filter.course)&&(!filter.shift||c.shift===filter.shift);
// Filtros da lista de turmas: só escondem linhas; o que já estava marcado continua no simulado.
function filterBar(){
 const l=S.setup.classes,courses=[...new Set(l.map(c=>c.course).filter(Boolean))],shifts=Object.entries(SHIFTS).filter(([k])=>l.some(c=>c.shift===k));
 if(filter.course&&!courses.includes(filter.course))filter.course='';
 if(filter.shift&&!shifts.some(([k])=>k===filter.shift))filter.shift='';
 bar||=courses.length>1||shifts.length>1;if(!bar)return '';
 const out=l.filter(c=>!passes(c)&&(c.regular||c.recovery)).length;
 return '<div class="sa-class-filter"><label>Curso<select data-su="f-course">'+opt('','Todos',filter.course)+courses.map(c=>opt(c,c,filter.course)).join('')+'</select></label><label>Turno<select data-su="f-shift">'+opt('','Todos',filter.shift)+shifts.map(([k,n])=>opt(k,n,filter.shift)).join('')+'</select></label>'+
  (filter.course||filter.shift?'<span role="status">'+l.filter(passes).length+' de '+l.length+' turmas'+(out?' · '+(out===1?'1 turma marcada está escondida pelo filtro e continua':out+' turmas marcadas estão escondidas pelo filtro e continuam')+' no simulado':'')+'</span>':'')+'</div>';
}
export async function reuseSetup(id){
 try{const data=await api('sim_load',{p_simulado:id});if(data)startSetup(false,data);}catch(e){say(e.message,'error');}
 paint.all();
}
const groups=()=>{const m=new Map();for(const c of S.setup.classes)if(c.regular||c.recovery){const k=groupKey(c);if(!m.has(k))m.set(k,{key:k,course:c.course,year:c.year,modes:new Set(),classes:[]});const g=m.get(k);g.classes.push(c.className);if(c.regular)g.modes.add('regular');if(c.recovery)g.modes.add('recovery');}return [...m.values()];};
const ids=g=>{const cat=catalog();return {courseId:cat.courses.find(c=>c.name===g.course)?.id,yearId:cat.years.find(y=>y.name===g.year)?.id};};
// As disciplinas de cada quadro: as daquele curso e ano, mais as que já têm questões pedidas ali.
const asked=(g,x)=>[...g.modes].some(m=>{const v=S.setup.counts[g.key+'|'+m+'|'+x.id];return v==='*'||Number(v)>0;});
const rows=g=>{const cat=catalog(),at=ids(g);return cat.disciplines.map(x=>({x,here:isOffered(cat,x,at.courseId,at.yearId)})).filter(r=>r.here||asked(g,r.x));};
// Disciplinas do curso e ano entram com 1 questão; o professor é sugerido pelo cadastro.
function fill(){
 const cat=catalog(),d=S.setup;
 for(const g of groups()){
  const at=ids(g),own=new Set(disciplinesFor(cat,at.courseId,at.yearId).map(x=>x.id)),any=Object.keys(d.counts).some(k=>k.startsWith(g.key+'|'));
  for(const {x} of rows(g)){
   for(const m of g.modes){const k=g.key+'|'+m+'|'+x.id,twin=d.counts[g.key+'|'+(m==='regular'?'recovery':'regular')+'|'+x.id];if(!(k in d.counts))d.counts[k]=twin!=null&&twin!=='*'?twin:!any&&own.has(x.id)?1:0;}
   const t=g.key+'|'+x.id;if(!(t in d.teachers))d.teachers[t]=personOf(suggestTeachers(cat,{...at,disciplineId:x.id,classNames:g.classes})[0]);
  }
 }
}
// Parte do formulário que recolhe; fica como a pessoa deixou enquanto a tela estiver aberta.
const foldOpen=(key,open,cls='sa-part')=>'<details class="sa-fold '+cls+'" data-sa-fold="'+esc(key)+'"'+(S.folds?.get(key)??open?' open':'')+'><summary>';
export function setupView(){
 syncClasses();fill();// o cadastro pode ter mudado com o formulário aberto
 const d=S.setup,cat=catalog(),gs=groups(),list=people(),old=S.setup.id;
 const exams=d.classes.reduce((n,c)=>n+(c.regular?1:0)+(c.recovery?1:0),0);
 return '<form class="sa-card sa-setup" data-sa-form="setup"><h2>'+(old?'Simulado':'Novo simulado')+'</h2>'+
  '<div class="sa-fields wide"><label>Nome<input name="title" data-su="title" required maxlength="160" value="'+esc(d.title)+'" placeholder="Ex.: Simulado Técnico – 2º Trimestre"></label><label>Prazo para os professores<input type="date" data-su="due" value="'+(d.due==='*'?'':esc(d.due))+'">'+(d.due==='*'?'<small>Há prazos diferentes. Preencha só para igualar todos.</small>':'')+'</label></div>'+
  (!old&&S.list?.length?'<div class="sa-fields wide"><label><span>Copiar de um simulado anterior '+infoTip('Traz turmas, disciplinas, quantidades, tipos e professores. Questões e prazo não vêm junto.')+'</span><select data-su="source">'+opt('','Começar do zero',d.source?.simulado.id)+S.list.map(s=>opt(s.id,s.title,d.source?.simulado.id)).join('')+'</select></label></div>':'')+
  foldOpen('classes',!old)+'<h3>Quais turmas farão a prova?</h3><em>'+d.classes.filter(c=>c.regular||c.recovery).length+' de '+d.classes.length+(d.classes.length===1?' turma':' turmas')+' · '+exams+(exams===1?' prova':' provas')+'</em></summary>'+filterBar()+(d.classes.length?'<div class="sa-scroll"><table class="sa-table"><thead><tr><th>Turma</th><th>Curso e ano</th><th>Turno</th><th>'+act('all-mode',null,'Prova regular','data-m="regular" title="Marcar ou desmarcar todas"')+'</th><th>'+act('all-mode',null,'Recuperação','data-m="recovery" title="Marcar ou desmarcar todas"')+'</th></tr></thead><tbody>'+(d.classes.map((c,i)=>!passes(c)?'':'<tr><td><b>'+esc(c.className)+'</b></td><td>'+esc([c.course,c.year].filter(Boolean).join(' · ')||'—')+'</td><td><select data-su="shift" data-i="'+i+'" aria-label="Turno de '+esc(c.className)+'">'+Object.entries(SHIFTS).map(([k,n])=>opt(k,n,c.shift)).join('')+'</select></td>'+['regular','recovery'].map(m=>'<td><input type="checkbox" data-su="'+m+'" data-i="'+i+'"'+(c[m]?' checked':'')+' aria-label="'+MODALITIES[m]+' em '+esc(c.className)+'"></td>').join('')+'</tr>').join('')||'<tr><td colspan="5">Nenhuma turma com este curso e turno.</td></tr>')+'</tbody></table></div>':'<p class="hint">Nenhuma turma cadastrada ainda.</p>')+
  '<div class="sa-add"><input id="su-name" placeholder="Nova turma. Ex.: 3M1AID" aria-label="Nome da turma" maxlength="40"><select id="su-course" aria-label="Curso">'+cat.courses.map(c=>opt(c.id,c.name)).join('')+'</select><select id="su-year" aria-label="Ano">'+cat.years.map(c=>opt(c.id,c.name)).join('')+'</select>'+act('add-class','plus','Adicionar turma')+actIcon('catalog','gear','Cadastro de turmas','data-tab="classes"')+'</div></details>'+
  '<div class="sa-card-head"><h3>Quantas questões e quem escreve? '+infoTip('0 = a disciplina não entra nessa prova. O professor não pode mudar o tipo pedido. Os pontos são definidos na prova, no editor, depois que as questões são aprovadas. A mesma questão pode atender várias turmas, conforme as regras de turno e modalidade.')+'</h3>'+(gs.length?'<div class="sa-actions">'+actIcon('catalog','gear','Disciplinas de cada curso','data-tab="disciplines"','Disciplinas de cada curso: escolher em quais cursos e anos cada uma é dada')+actIcon('distribute','wand','Preencher professores automaticamente','','Preencher professores automaticamente: usa o cadastro e só mexe nas disciplinas sem professor')+'</div>':'')+'</div>'+(gs.length?gs.map(g=>foldOpen(g.key,true,'sa-group')+'<b>'+esc([g.course,g.year].filter(Boolean).join(' · ')||'Sem curso')+'</b> <small>'+esc(g.classes.join(', '))+'</small><em data-group-total="'+esc(g.key)+'"></em></summary><div class="sa-scroll"><table class="sa-table tight"><thead><tr><th>Disciplina</th>'+[...g.modes].map(m=>'<th>Questões – '+MODALITIES[m]+'</th>').join('')+'<th>Tipo de questão</th><th>Professor</th></tr></thead><tbody>'+(rows(g).map(({x,here})=>{
   const t=d.teachers[g.key+'|'+x.id],kind=d.types[g.key+'|'+x.id]??'multiple_choice',off=[...g.modes].every(m=>!Number(d.counts[g.key+'|'+m+'|'+x.id])&&d.counts[g.key+'|'+m+'|'+x.id]!=='*');
   return '<tr class="'+(off?'off':'')+'"><td>'+esc(x.name)+(here?'':' <small>(não é deste curso e ano no cadastro)</small>')+'</td>'+[...g.modes].map(m=>{const v=d.counts[g.key+'|'+m+'|'+x.id];return '<td><input type="number" min="0" max="50" data-su="count" data-k="'+esc(g.key+'|'+m+'|'+x.id)+'" value="'+(v==='*'?'':v)+'"'+(v==='*'?' placeholder="varia" title="Varia entre as turmas. Preencha para igualar."':'')+' aria-label="'+esc(x.name)+', '+MODALITIES[m]+'"></td>';}).join('')+'<td><select data-su="type" data-k="'+esc(g.key+'|'+x.id)+'" aria-label="Tipo de questão de '+esc(x.name)+'">'+(kind==='*'?opt('*','Varia entre as turmas',kind):kind?'':opt('','Não definido',kind))+Object.entries(KINDS).map(([k,n])=>opt(k,n,kind)).join('')+'</select></td><td><select data-su="teacher" data-k="'+esc(g.key+'|'+x.id)+'" aria-label="Professor de '+esc(x.name)+'">'+(t==='*'?opt('*','Varia entre as turmas',t):'')+opt('','Escolher depois',t)+list.map(p=>opt(p.value,p.name,t)).join('')+'</select></td></tr>';}).join('')||'<tr><td colspan="'+(g.modes.size+3)+'">Nenhuma disciplina marcada para este curso e ano. Escolha em <b>Disciplinas de cada curso</b>.</td></tr>')+'</tbody><tfoot><tr><th>Total por prova</th>'+[...g.modes].map(m=>'<td data-total="'+esc(g.key+'|'+m)+'"></td>').join('')+'<td colspan="2"></td></tr></tfoot></table></div></details>').join('')+'<p class="sa-load" data-total="load"></p>':'<p class="hint">Marque ao menos uma turma acima.</p>')+
  '<div class="sa-actions end">'+act('cancel-setup',null,'Cancelar')+'<button class="primary">'+(old?'Salvar alterações':'Criar simulado')+' ('+exams+(exams===1?' prova)':' provas)')+'</button></div></form>';
}
export function setupInput(t){
 const d=S.setup,k=t.dataset.su;
 if(k==='title')d.title=t.value;
 else if(k==='due')d.due=t.value;
 else if(k==='count'){d.counts[t.dataset.k]=t.value===''?0:Math.max(0,Math.min(50,Math.round(Number(t.value)||0)));t.closest('tr').classList.toggle('off',[...t.closest('tr').querySelectorAll('[data-su=count]')].every(i=>!Number(i.value)));}
 else if(k==='type')d.types[t.dataset.k]=t.value;
 else if(k==='teacher')d.teachers[t.dataset.k]=t.value;
 else if(k==='f-course'||k==='f-shift'){filter[k.slice(2)]=t.value;return true;}
 else if(k==='shift')d.classes[t.dataset.i].shift=t.value;
 else{d.classes[t.dataset.i][k]=t.checked;fill();return true;}
 paintTotals();
 return false;
}
// Somas ao pé de cada quadro e quanto cada professor vai receber.
export function paintTotals(){
 const d=S.setup,root=document.querySelector('.sa-setup');if(!root||!d)return;
 const dis=catalog().disciplines,gs=groups(),load=new Map(),names=new Map(people().map(p=>[p.value,p.name]));
 for(const g of gs)for(const m of g.modes){
  let n=0,vary=false;
  for(const x of dis){const v=d.counts[g.key+'|'+m+'|'+x.id],c=Number(v)||0;if(v==='*')vary=true;n+=c;
   if(c){const t=d.teachers[g.key+'|'+x.id]||'',k=t==='*'?'varia':t,l=d.classes.filter(y=>y[m]&&groupKey(y)===g.key).length;load.set(k,(load.get(k)||0)+c*l);}}
  const el=root.querySelector('[data-total="'+CSS.escape(g.key+'|'+m)+'"]');
  if(el)el.textContent=n+(n===1?' questão':' questões')+(vary?' (varia)':'');
 }
 for(const e of root.querySelectorAll('[data-group-total]')){const n=[...e.closest('details').querySelectorAll('[data-total]')].map(x=>x.textContent);e.textContent=n.length>1?n.map((t,i)=>t.replace(/ quest(ão|ões)/,'')+[' na regular',' na recuperação'][i]).join(' · '):n[0]||'';}
 const el=root.querySelector('[data-total=load]');
 if(el)el.innerHTML=load.size?'<b>Questões por professor:</b> '+[...load].sort((a,b)=>b[1]-a[1]).map(([k,n])=>'<span class="'+(k?'':'late')+'">'+esc(k==='varia'?'Varia entre as turmas':names.get(k)||(k?'Professor':'Sem professor'))+' '+n+'</span>').join(' '):'';
}
export function distribute(){
 const r=distributeBy(S.setup,groups(),catalog().disciplines);
 say(r.set||r.none.length?[r.set&&(r.set===1?'1 disciplina recebeu professor.':r.set+' disciplinas receberam professor.'),r.none.length&&'Sem professor vinculado no cadastro: '+r.none.join(', ')+'.'].filter(Boolean).join(' '):'Todas as disciplinas já têm professor.',r.none.length?'error':'ok');
}
export function allMode(m){const l=S.setup.classes.filter(passes),on=!l.every(c=>c[m]);for(const c of l)c[m]=on;fill();}
export function addClass(name,courseId,yearId,save){
 const cat=catalog();name=name.trim();
 if(!name)return say('Escreva o nome da turma.','error');
 const course=nameOf(cat.courses,courseId),year=nameOf(cat.years,yearId),shift=guessShift(name)||'M';
 if(S.setup.classes.some(c=>c.className===name&&c.course===course&&c.year===year))return say('Esta turma já está na lista.','error');
 save({name,courseId,yearId,shift});
 S.setup.classes.push({className:name,course,year,shift,regular:true,recovery:false,listed:true});if(!passes(S.setup.classes.at(-1)))filter={course:'',shift:''};fill();S.notice={text:'Turma '+name+' adicionada à lista.',kind:'ok'};paint.main();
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
 },d.id?'Simulado alterado.':'Simulado criado. Veja abaixo o próximo passo.');
 if(ok){S.setup=null;S.view='home';S.sel=null;paint.all();}
}
