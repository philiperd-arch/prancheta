// As outras páginas da área: simulados, pendências, montagem, banco e relatórios.
import {S,act,actIcon,api,catalog,change,countTabs,dateBR,esc,icon,meter,opt,paint,ready,say,store,ui,visible,when} from './sim-state.js';
import {infoTip} from './tips.js';
import {disciplineTable,filterBar,filterButton} from './sim-matrix.js';
import {matches,ownContent} from './sim-question.js';
import {saveCsv} from './csv.js';
import {CELL_STATUS,MODALITIES,SHIFTS,byTeacher,coverage,examName,percent,shortExam} from '../linking.js';
import {SHOW} from '../features.js';
import {DIFFICULTY,KINDS,levelName,shortText} from '../question-text.js';
import {docState,docVersions,examDocument,examEntries,updateExamDocument} from '../assembly.js';

const empty=t=>'<p class="sa-empty">'+t+'</p>';
const examsLine=q=>(S.m.ix.byQuestion.get(q.id)||[]).map(l=>shortExam(S.m.ix.exams.get(l.examId))).join(', ');
// ---------- Simulados ----------
export function listView(){
 return '<section class="sa-card"><div class="sa-card-head"><h2>Simulados</h2>'+act('new-sim','plus','Novo simulado','class="primary"')+'</div><table class="sa-table"><thead><tr><th>Simulado</th><th>Criado em</th><th>Última mudança</th><th></th></tr></thead><tbody>'+S.list.map(s=>'<tr'+(s.id===S.simId?' class="on"':'')+'><td><b>'+esc(s.title)+'</b></td><td>'+when(s.createdAt)+'</td><td>'+when(s.updatedAt)+'</td><td class="sa-actions">'+act('open-sim','folder','Abrir','data-id="'+s.id+'"')+actIcon('clone-sim','copy','Copiar para um novo','data-id="'+s.id+'"','Copiar para um novo: mesmas turmas, disciplinas e professores')+actIcon('delete-sim','trash','Excluir','data-id="'+s.id+'"','Excluir o simulado','danger')+'</td></tr>').join('')+'</tbody></table></section>';
}
// ---------- Avaliações e montagem ----------
export const docOf=e=>e.docId?store.data.docs.find(d=>d.id===e.docId):null;
const entriesOf=e=>examEntries(S.m,e.id,catalog());
export const examStage=e=>{const d=docOf(e);return {doc:d,state:e.status==='final'?'final':e.docId&&!d?'missing':docState(d,entriesOf(e)),ready:ready(e.id)};};
// Provas com tudo aprovado que ainda não foram montadas ou têm questão para atualizar.
export const readyToBuild=list=>list.filter(e=>{const s=examStage(e);return e.status!=='final'&&s.ready&&['none','stale'].includes(s.state);});
export function examsView(){
 const every=visible().exams,full=readyToBuild(every),built=e=>['ok','final'].includes(examStage(e).state),done=every.filter(built),todo=every.filter(e=>!built(e)),tab=(S.examTab==='done'?done:todo).length?S.examTab||'todo':done.length?'done':'todo',rows=tab==='done'?done:todo,DOC={none:'Não montada',ok:'Montada',stale:'Desatualizada',missing:'Montada em outro computador',final:'Finalizada'};
 return filterBar()+'<section class="sa-card"><div class="sa-card-head">'+countTabs('exam-tab',[['todo','Para montar',todo.length,'todo'],['done','Montadas',done.length,'ok']],tab,'Situação das provas')+'<div class="sa-actions">'+infoTip('Cada prova recebe o cartão-resposta e as questões aprovadas. Atualizar troca só o que mudou e mantém a sua diagramação. “Montar as prontas” aparece quando há prova com todas as questões aprovadas.')+filterButton()+(full.length?act('build-many','layout','Montar as prontas ('+full.length+')','class="primary"'):'')+'</div></div>'+
  (rows.length?'<div class="sa-scroll"><table class="sa-table"><thead><tr><th>Prova</th><th>Questões aprovadas</th><th>Situação</th><th></th></tr></thead><tbody>'+rows.map(e=>{
   const c=coverage(S.m.examCells(e.id)),s=examStage(e),d='data-e="'+e.id+'"',fin=e.status==='final';
   return '<tr><td><b>'+esc(examName(e))+'</b><small>'+esc([e.course,e.year,SHIFTS[e.shift]].filter(Boolean).join(' · '))+'</small></td><td>'+meter(c.approval,c.approved+' de '+c.wanted)+'</td><td><span class="st '+({ok:'approved',final:'approved',stale:'changes',missing:'changes'}[s.state]||'')+'">'+DOC[s.state]+'</span></td><td class="sa-actions">'+
    (fin?'':s.state==='none'?(c.approved?act('build','layout',s.ready?'Montar':'Montar incompleta',d):''):s.state==='missing'?act('build','layout','Montar de novo',d):s.state==='stale'?act('build','redo','Atualizar','class="primary" '+d):'')+
    (s.doc?actIcon('open-doc','folder','Abrir no editor',d):'')+(fin?actIcon('reopen-exam','undo','Reabrir',d,'Reabrir: os vínculos voltam a poder mudar'):s.doc?actIcon('finalize','shield','Finalizar',d+(s.ready&&s.state==='ok'?'':' disabled'),s.ready&&s.state==='ok'?'Finalizar: trava a prova, e as questões dela não mudam mais':'Para finalizar: '+(s.ready?'atualize a prova antes':'faltam questões aprovadas ou há repetição indevida')):'')+'</td></tr>';}).join('')+'</tbody></table></div>':empty(every.length?'Nenhuma prova nesta situação.':'Nenhuma prova com estes filtros.'))+'</section>';
}
// Cria ou atualiza as provas. Uma alteração só no editor: Desfazer volta todas.
export async function buildExams(ids){
 const total={made:0,updated:0,added:0,removed:0},links=[];
 const ok=await change(async()=>{
  if(ui.sync)await Promise.resolve(ui.sync.run()).catch(()=>{});
  const cat=catalog(),list=ids.map(id=>S.m.ix.exams.get(id)).filter(e=>e&&e.status!=='final').map(e=>({e,entries:entriesOf(e)}));
  if(list.some(x=>!x.entries.length))throw Error('Ainda não há questão aprovada nesta avaliação.');
  store.change(s=>{
   for(const {e,entries} of list){
    const old=e.docId&&s.docs.find(d=>d.id===e.docId);
    if(old){const n=updateExamDocument(old,entries,{catalog:cat,state:s});s.assets.push(...n.assets);for(const k of ['updated','added','removed'])total[k]+=n[k];}
    else{const n=examDocument({exam:e,simulado:S.data.simulado,entries,catalog:cat,state:s});s.docs.push(n.doc);s.assets.push(...n.assets);links.push([e.id,n.doc.id]);total.made++;}
   }
  });
  for(const [exam,d] of links)await api('sim_exam_doc',{p_exam:exam,p_doc:d});
 });
 if(!ok)return;
 say([total.made&&total.made+(total.made===1?' prova montada':' provas montadas'),total.updated&&total.updated+(total.updated===1?' questão atualizada':' questões atualizadas'),total.added&&total.added+(total.added===1?' questão incluída':' questões incluídas'),total.removed&&total.removed+(total.removed===1?' questão retirada':' questões retiradas')].filter(Boolean).join(', ')+(total.made||total.updated||total.added||total.removed?'.':'As provas já estavam em dia.'));paint.main();
}
export const finalizeExam=e=>change(()=>api('sim_finalize',{p_exam:e.id,p_versions:docVersions(docOf(e))}),'Avaliação finalizada. A versão de cada questão foi guardada.');
// ---------- Banco compartilhado ----------
export function loadBank(){
 if(S.bank)return;
 const b=S.bank={list:null};
 api('sim_bank',{p_discipline:null}).then(l=>{b.list=l;},e=>{b.list=[];b.error=e.message;}).then(()=>{if(S.bank===b&&['bank','topics'].includes(S.view))paint.main();});
}
export function bankList(){
 const f=S.bankFilter,list=(S.bank?.list||[]).filter(q=>matches(q,f)&&(!f.discipline||q.disciplineId===f.discipline)&&(!f.use||(f.use==='new'?!q.usage.length:f.use==='used'?q.usage.length:q.inBank)));
 if(!S.bank?.list)return '<p class="hint">Carregando…</p>';
 if(S.bank.error)return '<p class="sa-alert bad">'+esc(S.bank.error)+'</p>';
 return list.length?'<ul class="sa-picks">'+list.slice(0,100).map(q=>{const on=S.bankPick===q.id;return '<li class="'+(on?'on':'')+'"><button type="button" class="sa-pick" data-sa="bank-open" data-q="'+q.id+'" aria-expanded="'+on+'"><b>'+esc(shortText(q.content,130))+'</b><small>'+esc([q.discipline,KINDS[q.content.type],q.content.topic,levelName(q.content),q.author].filter(Boolean).join(' · '))+' · '+(q.usage.length?'usada '+q.usage.length+'×':'nunca usada')+'</small></button><label class="sa-check"><input type="checkbox" data-sa-bank="'+q.id+'"'+(q.inBank?' checked':'')+'> Liberada aos professores</label>'+(on?'<div class="sa-paper" data-preview="'+q.id+'" data-zoom="70"></div>'+(q.usage.length?'<ul class="sa-list">'+q.usage.slice(0,10).map(u=>'<li>'+esc(u.simulado)+' · '+esc(u.exam)+' · '+when(u.at)+'</li>').join('')+'</ul>':'')+'<div class="sa-actions">'+actIcon('edit','pencil','Editar','data-q="'+q.id+'"','Editar a questão')+actIcon('view','history','Versões','data-q="'+q.id+'"','Ver e comparar versões')+'</div>':'')+'</li>';}).join('')+'</ul>':empty('Nenhuma questão encontrada.');
}
const bankTabs=()=>countTabs('bank-tab',[['shared','Compartilhadas',S.bank?.list?.length,'plain','Questões aprovadas dos simulados. As liberadas aparecem na busca dos professores daquela disciplina.'],['own','Minhas questões',(store.data.bank||[]).length,'plain','Suas questões guardadas no editor de provas. Publique as que os professores podem reutilizar.']],S.bankTab||'shared','Banco de questões');
export const bankView=()=>bankTabs()+(S.bankTab==='own'?ownView():sharedView());
function sharedView(){
 loadBank();
 const f=S.bankFilter,cat=catalog();
 return '<section class="sa-card"><div class="sa-card-head"><div class="sa-actions"><select id="sa-bank-discipline" aria-label="Disciplina da nova questão">'+cat.disciplines.map(d=>opt(d.id,d.name,f.discipline)).join('')+'</select>'+act('bank-new','plus','Nova questão','class="primary"')+'</div></div><div class="sa-filter-row"><label class="grow">Buscar<input type="search" data-bf="q" value="'+esc(f.q)+'"></label><label>Disciplina<select data-bf="discipline">'+opt('','Todas',f.discipline)+cat.disciplines.map(d=>opt(d.id,d.name,f.discipline)).join('')+'</select></label>'+(SHOW.level?'<label>Dificuldade<select data-bf="level">'+opt('','Todas',f.level)+DIFFICULTY.map((n,i)=>opt(i+1,n,f.level)).join('')+'</select></label>':'')+'<label>Tipo<select data-bf="type">'+opt('','Todos',f.type)+Object.entries(KINDS).map(([k,n])=>opt(k,n,f.type)).join('')+'</select></label><label>Utilização<select data-bf="use">'+opt('','Todas',f.use)+opt('new','Nunca usada',f.use)+opt('used','Já usada',f.use)+opt('open','Liberada aos professores',f.use)+'</select></label></div><div id="sa-bank">'+bankList()+'</div></section>';
}
function ownView(){
 const cat=catalog(),own=store.data.bank||[];
 return '<section class="sa-card">'+(own.length?'<ul class="sa-picks">'+own.slice(0,80).map(q=>{const c=ownContent(q),guess=cat.disciplines.find(d=>d.name===(q.bankMeta?.category?.name||''))?.id;return '<li><div class="sa-pick"><b>'+esc(c?shortText(c,120):'(questão com elementos que só existem no editor)')+'</b></div>'+(c?'<select data-own-discipline aria-label="Disciplina">'+opt('','Disciplina…')+cat.disciplines.map(d=>opt(d.id,d.name,guess)).join('')+'</select>'+act('publish-own','upload','Publicar','data-id="'+esc(q.id)+'"'):'')+'</li>';}).join('')+'</ul>':'<p class="hint">Vazio.</p>')+'</section>';
}
// Conteúdos do banco compartilhado: quantas questões há de cada assunto.
export function topicsView(){
 loadBank();
 if(!S.bank.list)return '<p class="sa-empty">Carregando…</p>';
 const m=new Map();for(const q of S.bank.list){const t=(q.content.topic||'').trim(),k=q.disciplineId+'|'+t.toLowerCase();if(!m.has(k))m.set(k,{id:q.disciplineId,discipline:q.discipline,topic:t,n:0,used:0,open:0,level:0});const x=m.get(k);x.n++;x.used+=q.usage.length?1:0;x.open+=q.inBank?1:0;x.level+=q.content.difficulty||3;}
 const rows=[...m.values()].sort((a,b)=>a.discipline.localeCompare(b.discipline,'pt-BR')||a.topic.localeCompare(b.topic,'pt-BR'));
 return '<section class="sa-card"><div class="sa-card-head"><h2>Categorias e conteúdos</h2>'+act('catalog','gear','Editar disciplinas','data-tab="disciplines"')+'</div>'+(rows.length?'<table class="sa-table"><thead><tr><th>Disciplina</th><th>Conteúdo</th><th>Questões</th><th>Já usadas</th><th>Liberadas</th>'+(SHOW.level?'<th>Dificuldade média</th>':'')+'<th></th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.discipline)+'</td><td><b>'+esc(x.topic||'Sem conteúdo informado')+'</b></td><td>'+x.n+'</td><td>'+x.used+'</td><td>'+x.open+'</td>'+(SHOW.level?'<td>'+DIFFICULTY[Math.round(x.level/x.n)-1]+'</td>':'')+'<td class="sa-actions">'+act('topic','search','Ver questões','data-d="'+esc(x.id)+'" data-k="'+esc(x.topic)+'"')+'</td></tr>').join('')+'</tbody></table>':empty('O banco compartilhado ainda está vazio.'))+'</section>';
}
// ---------- Relatórios ----------
const REPORTS={
 requests:['Solicitações','Uma linha por disciplina e avaliação',()=>[['Disciplina','Turma','Curso','Ano','Turno','Modalidade','Professor','Prazo','Solicitadas','Atribuídas','Aprovadas','Questões','Situação'],...visible().cells.map(c=>{const e=S.m.ix.exams.get(c.request.examId);return [c.request.discipline,e.className,e.course,e.year,SHIFTS[e.shift],MODALITIES[e.modality],c.request.teacher||'',c.request.due?dateBR(c.request.due):'',c.wanted,c.assigned,c.approved,c.links.map(x=>x.question.code).join(' '),CELL_STATUS[c.status]];})]],
 exams:['Avaliações','Cobertura de cada prova',()=>[['Avaliação','Curso','Ano','Turno','Solicitadas','Atribuídas','Aprovadas','Elaboração','Aprovação','Situação'],...visible().exams.map(e=>{const c=coverage(S.m.examCells(e.id));return [examName(e),e.course,e.year,SHIFTS[e.shift],c.wanted,c.assigned,c.approved,percent(c.coverage),percent(c.approval),e.status==='final'?'Finalizada':ready(e.id)?'Pronta':'Em andamento'];})]],
 teachers:['Professores','Andamento de cada professor',()=>[['Professor','Solicitadas','Atendidas','Pendentes','Questões únicas','Em revisão','Aprovadas','Ajustes','Andamento'],...byTeacher(visible().cells).map(t=>[t.name,t.wanted,t.assigned,t.pending,t.unique,t.sent,t.approved,t.changes,percent(t.coverage)])]],
 questions:['Questões','Onde cada questão é usada',()=>[['Questão','Disciplina','Autor','Conteúdo',...(SHOW.level?['Dificuldade']:[]),'Situação','Versão','Usada em','Enunciado'],...S.data.questions.map(q=>[q.code,q.discipline,q.author,q.content.topic,...(SHOW.level?[levelName(q.content)]:[]),CELL_STATUS[q.status],q.version,examsLine(q),shortText(q.content,200)])]]
};
export function reportsView(){return filterBar()+'<section class="sa-card"><div class="sa-card-head"><h2>Relatórios</h2>'+filterButton()+'</div><p class="hint">Planilhas (.csv, abrem no Excel e no Google Planilhas) com os filtros escolhidos.</p><ul class="sa-todo">'+Object.entries(REPORTS).map(([k,[n,t]])=>'<li>'+icon('table')+'<b>'+n+'</b><span>'+t+'</span>'+act('report','download','Baixar','data-k="'+k+'"')+'</li>').join('')+'</ul></section><section class="sa-card"><h2>Resumo por disciplina</h2>'+disciplineTable(visible())+'</section>';}
export const downloadReport=k=>saveCsv(S.data.simulado.title+' - '+REPORTS[k][0],REPORTS[k][2]());
