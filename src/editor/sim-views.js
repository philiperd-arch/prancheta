// As outras páginas da área: simulados, pendências, montagem, banco e relatórios.
import {S,act,api,catalog,change,chip,dateBR,esc,icon,meter,opt,paint,ready,say,store,ui,visible,when} from './sim-state.js';
import {disciplineTable,filterBar,statCards} from './sim-matrix.js';
import {matches,ownContent} from './sim-question.js';
import {saveCsv} from './csv.js';
import {CELL_STATUS,MODALITIES,SHIFTS,byTeacher,coverage,examName,overdue,percent,shortExam,summary} from '../linking.js';
import {SHOW} from '../features.js';
import {DIFFICULTY,KINDS,levelName,shortText} from '../question-text.js';
import {docState,docVersions,examDocument,examEntries,updateExamDocument} from '../assembly.js';

const empty=t=>'<p class="sa-empty">'+t+'</p>';
const examsLine=q=>(S.m.ix.byQuestion.get(q.id)||[]).map(l=>shortExam(S.m.ix.exams.get(l.examId))).join(', ');
// ---------- O que precisa de atenção (na central) ----------
export function attention(){
 const s=summary(S.m),late=S.m.cells.filter(c=>c.assigned<c.wanted&&overdue(c.request.due));
 const todo=[[s.sent,'','shield','questão aguardando a sua revisão|questões aguardando a sua revisão','review'],[late.length,'late','warning','solicitação com prazo vencido|solicitações com prazo vencido','matrix'],[s.conflicts,'conflict','warning','célula com incompatibilidade|células com incompatibilidade','matrix'],[(S.data.doubts||[]).length,'','eye','par de questões muito parecidas|pares de questões muito parecidas','pending'],[S.data.exams.filter(e=>ready(e.id)&&['none','stale'].includes(examStage(e).state)).length,'','layout','avaliação pronta para montar ou atualizar|avaliações prontas para montar ou atualizar','exams']].filter(x=>x[0]);
 return '<section class="sa-card"><h2>Precisa de atenção</h2>'+(todo.length?'<ul class="sa-todo">'+todo.map(([n,k,ic,t,v])=>'<li>'+icon(ic)+'<b>'+n+'</b><span>'+t.split('|')[n===1?0:1]+'</span>'+act('go',null,'Abrir','data-v="'+v+'"'+(k==='late'?' data-due="late"':k?' data-quick="'+k+'"':''))+'</li>').join('')+'</ul>':'<p class="hint">Nada pendente do seu lado.</p>')+'</section>';
}
// ---------- Simulados ----------
export function listView(){
 return '<section class="sa-card"><div class="sa-card-head"><h2>Simulados</h2>'+act('new-sim','plus','Novo simulado','class="primary"')+'</div>'+(S.list?.length?'<table class="sa-table"><thead><tr><th>Simulado</th><th>Criado em</th><th>Última mudança</th><th></th></tr></thead><tbody>'+S.list.map(s=>'<tr'+(s.id===S.simId?' class="on"':'')+'><td><b>'+esc(s.title)+'</b></td><td>'+when(s.createdAt)+'</td><td>'+when(s.updatedAt)+'</td><td class="sa-actions">'+act('open-sim','folder','Abrir','data-id="'+s.id+'"')+act('edit-sim','gear','Alterar','data-id="'+s.id+'"')+act('clone-sim','copy','Reaproveitar','data-id="'+s.id+'" title="Criar outro simulado com as mesmas turmas, disciplinas e professores"')+act('delete-sim','trash','Excluir','class="danger" data-id="'+s.id+'"')+'</td></tr>').join('')+'</tbody></table>':'<p>Crie o primeiro simulado: escolha as turmas, as disciplinas, quantas questões cada uma precisa e quem vai escrever. Cada professor recebe um link pessoal para escrever as questões.</p>')+'</section>';
}
// ---------- Pendências ----------
export function pendingView(){
 const v=visible(),teachers=byTeacher(v.cells),qs=[...new Map(v.cells.flatMap(c=>c.links.map(x=>[x.question.id,x.question]))).values()],sent=qs.filter(q=>q.status==='sent');
 const conflicts=v.cells.filter(c=>c.status==='conflict'),doubts=(S.data.doubts||[]).filter(d=>qs.some(q=>q.id===d.a||q.id===d.b));
 return statCards(summary(S.m,v.cells))+filterBar()+
  '<section class="sa-card"><h2>Professores</h2>'+(teachers.length?'<div class="sa-scroll"><table class="sa-table"><thead><tr><th>Professor</th><th>Solicitadas</th><th>Atendidas</th><th>Em revisão</th><th>Aprovadas</th><th>Ajustes</th><th>Prazo</th><th>Andamento</th><th></th></tr></thead><tbody>'+teachers.map(t=>{const open=S.teacher===t.invite;return '<tr class="'+(open?'on':'')+'"><td><button type="button" class="linkish" data-sa="teacher" data-t="'+esc(t.invite)+'" aria-expanded="'+open+'">'+esc(t.name)+'</button><small>'+t.unique+(t.unique===1?' questão única':' questões únicas')+'</small></td><td>'+t.wanted+'</td><td>'+t.assigned+'</td><td>'+t.sent+'</td><td>'+t.approved+'</td><td>'+(t.changes||'—')+'</td><td class="'+(overdue(t.due)?'late':'')+'">'+(t.due?dateBR(t.due):'—')+'</td><td>'+meter(t.coverage)+'</td><td class="sa-actions">'+(t.invite?act('remind','mail',t.pending?'Enviar lembrete':'Mensagem','data-t="'+esc(t.invite)+'"'):'')+'</td></tr>'+
   (open?'<tr class="sub"><td colspan="9"><ul class="sa-cells">'+t.cells.map(c=>'<li>'+act('jump',null,esc(c.request.discipline)+' · '+esc(shortExam(S.m.ix.exams.get(c.request.examId))),'data-r="'+c.request.id+'"')+chip(c.status)+'<span>'+c.assigned+'/'+c.wanted+' '+c.links.map(x=>x.question.code).join(' ')+'</span></li>').join('')+'</ul></td></tr>':'');}).join('')+'</tbody></table></div>':empty('Nenhuma solicitação com estes filtros.'))+'</section>'+
  (conflicts.length||doubts.length?'<section class="sa-card"><h2>Conflitos e semelhanças</h2>'+conflicts.map(c=>'<p class="sa-alert bad">'+icon('warning')+'<span><b>'+esc(c.request.discipline)+' · '+esc(shortExam(S.m.ix.exams.get(c.request.examId)))+':</b> '+esc(c.links.find(x=>x.conflicts.length)?.conflicts[0].reason||'')+'</span>'+act('jump',null,'Ver na matriz','data-r="'+c.request.id+'"')+'</p>').join('')+doubts.map(d=>{const a=S.m.ix.questions.get(d.a),b=S.m.ix.questions.get(d.b);return '<p class="sa-alert">'+icon('eye')+'<span>'+a.code+' e '+b.code+' são '+Math.round(d.score*100)+'% parecidas e estão em avaliações que não podem repetir questões.</span>'+act('compare','eye','Comparar','data-a="'+a.id+'" data-b="'+b.id+'"')+'</p>';}).join('')+'</section>':'')+
  (sent.length?'<section class="sa-card"><div class="sa-card-head"><h2>Aguardando a sua revisão ('+sent.length+')</h2>'+act('go','shield','Revisar questões','class="primary" data-v="review"')+'</div></section>':'');
}
// ---------- Avaliações e montagem ----------
export const docOf=e=>e.docId?store.data.docs.find(d=>d.id===e.docId):null;
const entriesOf=e=>examEntries(S.m,e.id,catalog());
export const examStage=e=>{const d=docOf(e);return {doc:d,state:e.status==='final'?'final':e.docId&&!d?'missing':docState(d,entriesOf(e)),ready:ready(e.id)};};
export function examsView(){
 const v=visible(),rows=v.exams,open=rows.filter(e=>e.status!=='final'),stages=new Map(rows.map(e=>[e.id,examStage(e)])),full=open.filter(e=>stages.get(e.id).ready);
 for(const k of [...S.picked])if(!rows.some(e=>e.id===k))S.picked.delete(k);
 const DOC={none:'Não montada',ok:'Montada',stale:'Desatualizada',missing:'Montada em outro computador',final:'Finalizada'};
 return filterBar()+'<section class="sa-card"><div class="sa-card-head"><h2>Avaliações</h2><div class="sa-actions">'+act('pick-ready',null,'Marcar as completas ('+full.length+')',full.length?'':'disabled')+act('go','printer','Imprimir em lote','data-v="print"')+act('build-many','layout','Montar ou atualizar marcadas ('+S.picked.size+')','class="primary"'+(S.picked.size?'':' disabled'))+'</div></div><p class="hint">A montagem cria a prova no editor com capa, cartão-resposta e só as questões aprovadas, vinculadas e sem conflito. Atualizar mantém a diagramação e troca apenas o que mudou.</p>'+
  (rows.length?'<div class="sa-scroll"><table class="sa-table"><thead><tr><th></th><th>Avaliação</th><th>Turno</th><th>Questões</th><th>Elaboração</th><th>Aprovação</th><th>Prova no editor</th><th></th></tr></thead><tbody>'+rows.map(e=>{
   const c=coverage(S.m.examCells(e.id)),s=stages.get(e.id),d='data-e="'+e.id+'"',fin=e.status==='final';
   return '<tr><td><input type="checkbox" data-sa-pick="'+e.id+'"'+(S.picked.has(e.id)?' checked':'')+(fin||!c.approved?' disabled':'')+' aria-label="Marcar '+esc(examName(e))+'"></td><td><b>'+esc(examName(e))+'</b><small>'+esc([e.course,e.year].filter(Boolean).join(' · '))+'</small></td><td>'+SHIFTS[e.shift]+'</td><td>'+c.approved+'/'+c.wanted+' aprovadas'+'</td><td>'+meter(c.coverage)+'</td><td>'+meter(c.approval)+'</td><td><span class="st '+({ok:'approved',final:'approved',stale:'changes',missing:'changes'}[s.state]||'')+'">'+DOC[s.state]+'</span></td><td class="sa-actions">'+
    (fin?'':s.state==='none'?act('build','layout',s.ready?'Montar':'Montar parcial',d+(c.approved?'':' disabled title="Ainda não há questão aprovada"')):s.state==='missing'?act('build','layout','Montar de novo',d):s.state==='stale'?act('build','redo','Atualizar questões','class="primary" '+d):'')+
    (s.doc?act('open-doc','folder','Abrir',d)+act('check-doc','clipboardCheck','Verificar',d)+act('pdf','printer','Gerar PDF',d):'')+(fin?act('reopen-exam','undo','Reabrir',d):s.doc?act('finalize','shield','Finalizar',d+(s.ready&&s.state==='ok'?'':' disabled title="'+(s.ready?'Atualize as questões da prova antes':'Faltam questões aprovadas ou há conflito')+'"')):'')+'</td></tr>';}).join('')+'</tbody></table></div>':empty('Nenhuma avaliação com estes filtros.'))+'</section>';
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
 S.picked.clear();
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
 return list.length?'<ul class="sa-picks">'+list.slice(0,100).map(q=>{const on=S.bankPick===q.id;return '<li class="'+(on?'on':'')+'"><button type="button" class="sa-pick" data-sa="bank-open" data-q="'+q.id+'" aria-expanded="'+on+'"><b>'+esc(shortText(q.content,130))+'</b><small>'+esc([q.discipline,KINDS[q.content.type],q.content.topic,levelName(q.content),q.author].filter(Boolean).join(' · '))+' · '+(q.usage.length?'usada '+q.usage.length+'×':'nunca usada')+'</small></button><label class="sa-check"><input type="checkbox" data-sa-bank="'+q.id+'"'+(q.inBank?' checked':'')+'> Liberada aos professores</label>'+(on?'<div class="sa-paper" data-preview="'+q.id+'" data-zoom="70"></div>'+(q.usage.length?'<ul class="sa-list">'+q.usage.slice(0,10).map(u=>'<li>'+esc(u.simulado)+' · '+esc(u.exam)+' · '+when(u.at)+'</li>').join('')+'</ul>':'')+'<div class="sa-actions">'+act('edit','pencil','Editar','data-q="'+q.id+'"')+act('view','history','Versões','data-q="'+q.id+'"')+'</div>':'')+'</li>';}).join('')+'</ul>':empty('Nenhuma questão encontrada.');
}
export function bankView(){
 loadBank();
 const f=S.bankFilter,cat=catalog();
 return '<section class="sa-card"><div class="sa-card-head"><h2>Questões compartilhadas</h2><div class="sa-actions"><select id="sa-bank-discipline" aria-label="Disciplina da nova questão">'+cat.disciplines.map(d=>opt(d.id,d.name,f.discipline)).join('')+'</select>'+act('bank-new','plus','Nova questão','class="primary"')+'</div></div><p class="hint">Questões aprovadas dos simulados. As liberadas aparecem na busca dos professores daquela disciplina.</p><div class="sa-filter-row"><label class="grow">Buscar<input type="search" data-bf="q" value="'+esc(f.q)+'"></label><label>Disciplina<select data-bf="discipline">'+opt('','Todas',f.discipline)+cat.disciplines.map(d=>opt(d.id,d.name,f.discipline)).join('')+'</select></label>'+(SHOW.level?'<label>Dificuldade<select data-bf="level">'+opt('','Todas',f.level)+DIFFICULTY.map((n,i)=>opt(i+1,n,f.level)).join('')+'</select></label>':'')+'<label>Tipo<select data-bf="type">'+opt('','Todos',f.type)+Object.entries(KINDS).map(([k,n])=>opt(k,n,f.type)).join('')+'</select></label><label>Utilização<select data-bf="use">'+opt('','Todas',f.use)+opt('new','Nunca usada',f.use)+opt('used','Já usada',f.use)+opt('open','Liberada aos professores',f.use)+'</select></label></div><div id="sa-bank">'+bankList()+'</div></section>';
}
export function ownView(){
 const cat=catalog(),own=store.data.bank||[];
 return '<section class="sa-card"><h2>Minhas questões</h2><p class="hint">Suas questões guardadas no editor de provas. Publique aqui as que os professores podem reutilizar.</p>'+(own.length?'<ul class="sa-picks">'+own.slice(0,80).map(q=>{const c=ownContent(q),guess=cat.disciplines.find(d=>d.name===(q.bankMeta?.category?.name||''))?.id;return '<li><div class="sa-pick"><b>'+esc(c?shortText(c,120):'(questão com elementos que só existem no editor)')+'</b></div>'+(c?'<select data-own-discipline aria-label="Disciplina">'+opt('','Disciplina…')+cat.disciplines.map(d=>opt(d.id,d.name,guess)).join('')+'</select>'+act('publish-own','upload','Publicar','data-id="'+esc(q.id)+'"'):'')+'</li>';}).join('')+'</ul>':'<p class="hint">Vazio.</p>')+'</section>';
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
export function reportsView(){return filterBar()+'<section class="sa-card"><h2>Relatórios</h2><p class="hint">Planilhas (.csv, abrem no Excel e no Google Planilhas) com os filtros acima.</p><ul class="sa-todo">'+Object.entries(REPORTS).map(([k,[n,t]])=>'<li>'+icon('table')+'<b>'+n+'</b><span>'+t+'</span>'+act('report','download','Baixar','data-k="'+k+'"')+'</li>').join('')+'</ul></section><section class="sa-card"><h2>Resumo por disciplina</h2>'+disciplineTable(visible())+'</section>';}
export const downloadReport=k=>saveCsv(S.data.simulado.title+' - '+REPORTS[k][0],REPORTS[k][2]());
