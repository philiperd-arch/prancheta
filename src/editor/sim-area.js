// Área de simulados com várias turmas: cabeçalho, menu e ações. Abre por cima do editor (que continua carregado),
// para montar e abrir as provas sem trocar de página. As telas ficam em sim-matrix, sim-setup, sim-views e sim-question.
import '../question-editor.css';
import './sim-area.css';
import {app,client,dialog,store,ui} from './core.js';
import {render,waitPages} from './sheet.js';
import {showAccount} from './account.js';
import {showCatalog,changeCatalog} from './exam-plan.js';
import {newId} from '../simulado.js';
import {MODALITIES} from '../linking.js';
import {S,NO_FILTER,act,api,catalog,change,ensureInvite,esc,icon,loadData,loadList,opt,paint,refreshPeople,reqCache,say,showTeacherMail} from './sim-state.js';
import {matrixView,paintPreviews} from './sim-matrix.js';
import {addClass,allMode,distribute,leaveSetup,paintTotals,reuseSetup,saveSetup,setupDirty,setupInput,setupView,startSetup} from './sim-setup.js';
import {historyView,hubView,swapTeacher,teamView} from './sim-hub.js';
import {linkTips,reviewView} from './sim-review.js';
import {printAll,printGo,printInput,printIssues,printView,unmark} from './sim-print.js';
import {resultsCsv,resultsView} from './sim-results.js';
import {SHOW} from '../features.js';
import {copyToClipboard} from './requests-dialog.js';
import {inviteLink} from '../requests.js';
import {closeDrawer,drawerDirty,drawerFilter,drawerInput,editQuestion,newQuestion,openDrawer,ownContent,paintDrawer,pickQuestion,saveQuestion,useOwn,useQuestion,viewQuestion} from './sim-question.js';
import {bankList,bankView,buildExams,docOf,downloadReport,examStage,examsView,finalizeExam,listView,ownView,pendingView,reportsView,topicsView} from './sim-views.js';

// Menu em cinco módulos. Itens: [tela ou ação, ícone, nome, atributos].
const NAV=[
 ['Avaliações',[['tool:open','files','Minhas avaliações'],['leave','pencil','Editor de avaliações'],['tool:new','bookmark','Modelos']]],
 ['Simulados',[['list','folder','Todos os simulados'],['home','listTree','Central do simulado'],['setup','clipboardCheck','Planejamento'],['team','users','Colaboradores e convites'],['pending','warning','Gestão de pendências'],['matrix','table','Matriz de cobertura'],['review','shield','Revisão de questões'],['exams','layout','Montagem'],['print','printer','Impressão'],...(SHOW.simHistory?[['history','history','Histórico']]:[])]],
 ['Banco de questões',[['own','notebook','Minhas questões'],['bank','library','Questões compartilhadas'],...(SHOW.simTopics?[['topics','tags','Categorias e conteúdos']]:[])]],
 ['Cadastros',[['cat:classes','gear','Turmas'],['cat:courses','book','Cursos'],['cat:disciplines','tags','Disciplinas'],['cat:teachers','users','Professores e atribuições']]],
 [SHOW.stats?'Correção e resultados':SHOW.simReports?'Correção e relatórios':'Correção',[['phone','phone','Correção pelo celular'],...(SHOW.stats?[['results','chart','Notas e estatísticas']]:[]),...(SHOW.simReports?[['reports','download','Relatórios']]:[])]]
];
const TITLES={home:['Central do simulado',SHOW.simQuick?'Etapas, acessos rápidos e o que falta':'Etapas e o que falta'],list:['Simulados','Crie, abra e altere os simulados'],setup:['Planejamento','Turmas, disciplinas, quantidades, valores, professores e prazo'],team:['Colaboradores e convites','Links individuais e acompanhamento'],matrix:['Matriz de Cobertura','Disciplinas por turma e modalidade'],pending:['Gestão de Pendências','O que falta entregar e os conflitos'],review:['Revisão de Questões',SHOW.simTips?'Aprovar, devolver e aproveitar em outras turmas':'Aprovar ou devolver as questões'],exams:['Montagem das Avaliações','Montar, verificar e finalizar as provas'],print:['Central de Impressão','PDFs, cartões-resposta e gabaritos em lote'],history:['Histórico','Quem mudou o quê'],bank:['Banco de Questões','Compartilhado com os professores'],own:['Minhas Questões','Guardadas no editor de avaliações'],topics:['Categorias e Conteúdos','Assuntos do banco compartilhado'],results:['Notas e Estatísticas','Resultados do corretor pelo celular'],reports:['Relatórios','Planilhas do simulado']};
const VIEWS={home:hubView,list:listView,setup:setupView,team:teamView,matrix:matrixView,pending:pendingView,review:reviewView,exams:examsView,print:printView,history:historyView,bank:bankView,own:ownView,topics:topicsView,results:resultsView,reports:reportsView};
const FREE=['setup','list','bank','own','topics','results'];// abrem mesmo sem simulado
const navButton=([k,ic,n],sent)=>{const [a,v]=k.split(':'),view=VIEWS[k];return '<button type="button" data-sa="'+(view?'go':a==='cat'?'catalog':a)+'" '+(view?'data-v="'+k+'"':a==='cat'?'data-tab="'+v+'"':v?'data-k="'+v+'"':'')+' title="'+n+'"'+(S.view===k?' aria-current="page"':'')+'>'+icon(ic)+'<span>'+n+'</span>'+(k==='review'&&sent?'<em title="Aguardando revisão">'+sent+'</em>':'')+'</button>';};
let root=null,timer=0;
const $=s=>root.querySelector(s);

function shell(){
 const [t,sub]=TITLES[S.view],sent=S.m?new Set(S.m.cells.flatMap(c=>c.links.filter(x=>x.question.status==='sent').map(x=>x.question.id))).size:0;
 root.innerHTML='<header class="sa-top"><div class="sa-brand">'+icon('logo')+'<div><b>Prancheta</b><small>Central de simulados</small></div></div><div class="sa-title"><h1 tabindex="-1">'+t+'</h1><small>'+sub+'</small></div>'+
  (S.list?.length?'<label class="sa-sim">'+icon('quote')+'<select data-sa-sim aria-label="Simulado">'+S.list.map(s=>opt(s.id,s.title,S.simId)).join('')+'</select></label>':'')+act('refresh','redo','','title="Atualizar" aria-label="Atualizar"')+act('leave','chevronLeft','Voltar ao editor')+'</header>'+
  '<div class="sa-body"><nav class="sa-nav" data-keep="nav" aria-label="Seções">'+NAV.map(([name,items],i)=>'<div role="group" aria-labelledby="sa-nav-'+i+'"><h2 id="sa-nav-'+i+'">'+name+'</h2>'+items.map(x=>navButton(x,sent)).join('')+'</div>').join('')+'</nav><main class="sa-main" data-keep="main"></main></div><section class="sa-drawer" role="region" aria-label="Questão" hidden></section>';
}
function noticeHtml(){return '<p class="sa-notice '+(S.busy?'busy':S.notice.kind)+'" role="status"'+(S.busy||S.notice.text?'':' hidden')+'>'+esc(S.busy?S.progress||'Um instante…':S.notice.text)+'</p>';}
function content(){
 if(S.error)return '<section class="sa-card"><h2>Não foi possível abrir</h2><p>'+esc(S.error)+'</p>'+(client?.user?act('refresh','redo','Tentar de novo'):act('login','users','Entrar na conta','class="primary"'))+'</section>';
 if(!S.list)return '<p class="sa-empty">Carregando…</p>';
 if(FREE.includes(S.view))return VIEWS[S.view]();
 if(!S.list.length)return listView();
 return S.m?VIEWS[S.view]():'<p class="sa-empty">Carregando…</p>';
}
function main(){
 const keep=new Map([...root.querySelectorAll('[data-keep]')].map(e=>[e.dataset.keep,[e.scrollLeft,e.scrollTop]])),box=$('.sa-main'),id=document.activeElement?.closest?.('[data-sa-filter],[data-sa-set]');
 const focus=id&&(id.dataset.saFilter?'[data-sa-filter="'+id.dataset.saFilter+'"]':'[data-sa-set="'+id.dataset.saSet+'"]');
 box.className='sa-main '+S.view;box.innerHTML=noticeHtml()+content();
 for(const e of root.querySelectorAll('[data-keep]')){const k=keep.get(e.dataset.keep);if(k){e.scrollLeft=k[0];e.scrollTop=k[1];}}
 paintPreviews(box);if(S.view==='setup')paintTotals();if(focus)box.querySelector(focus)?.focus();
}
paint.main=()=>{if(S.open)main();};
paint.notice=()=>{const n=root&&$('.sa-notice');if(n)n.outerHTML=noticeHtml();root?.classList.toggle('busy',S.busy);};
paint.drawer=()=>paintDrawer($('.sa-drawer'));
paint.all=()=>{
 if(!S.open)return;
 // Uma questão em edição na gaveta não pode se perder quando a tela se atualiza.
 const drawer=S.drawer?$('.sa-drawer'):null,old=[...root.querySelectorAll('[data-keep]')].map(e=>[e.dataset.keep,e.scrollLeft,e.scrollTop]);
 shell();root.classList.toggle('busy',S.busy);main();
 for(const [k,x,y] of old){const e=root.querySelector('[data-keep="'+k+'"]');if(e){e.scrollLeft=x;e.scrollTop=y;}}
 if(drawer)$('.sa-drawer').replaceWith(drawer);
};
export async function reload(){
 S.error='';
 if(!client)S.error='A sincronização online não está configurada neste site.';
 else if(!client.user)S.error='Entre na sua conta para ver os simulados com várias turmas.';
 else try{if(!reqCache.loaded)await refreshPeople();await loadList();await loadData();}catch(e){S.error=e.message;}
 paint.all();
}
// title: nome dado em Nova avaliação; abre direto no planejamento de um simulado novo.
export async function openArea(title=''){
 if(!root){
  root=document.createElement('div');root.id='sim-area';root.hidden=true;document.body.append(root);listen();
 }
 if(dialog.open)dialog.close();
 S.open=true;root.hidden=false;app.classList.add('sim-open');history.replaceState(null,'','#matriz');
 S.notice={text:'',kind:''};paint.all();$('h1').focus();
 await reload();
 if(title&&!S.error){S.sel=null;startSetup(false,null,title);paint.all();}
 else if(!S.list?.length&&!S.error){S.view='list';paint.all();}
 clearInterval(timer);timer=setInterval(poll,30000);
}
export function closeArea(){
 if(drawerDirty()&&!confirm('Descartar as alterações da questão aberta?'))return false;
 if(!leaveSetup())return false;
 if(S.setup){S.setup=null;S.view='home';}
 S.drawer=null;S.open=false;root.hidden=true;app.classList.remove('sim-open');clearInterval(timer);history.replaceState(null,'',location.pathname+location.search);
 render();return true;
}
// Outra pessoa mudou algo: busca de novo, sem interromper quem está digitando.
async function poll(){
 if(!S.open||S.busy||S.error||!S.data||document.visibilityState!=='visible'||S.view==='setup')return;
 try{
  const rev=await api('sim_rev',{p_simulado:S.simId});
  if(rev===S.data.simulado.rev)return;
  if(root.contains(document.activeElement)&&document.activeElement.matches('textarea,input:not([type=checkbox])')&&!document.activeElement.closest('.sa-drawer'))return;
  await loadData();paint.all();
 }catch{}
}
async function openDoc(e){
 const d=docOf(e);if(!d||!closeArea())return;
 store.change(s=>{s.active=d.id;});ui.selected=null;ui.propTab='doc';render();await waitPages();
}
// Clica no comando que já existe no editor (verificar, gerar PDF).
const editorAction=a=>{const b=document.createElement('button');b.dataset.action=a;b.hidden=true;app.append(b);b.click();b.remove();};

function go(v,el){
 if(S.view==='setup'&&!(v==='setup'?!setupDirty():leaveSetup()))return;
 S.setup=null;S.view=v;if(v==='setup')startSetup(Boolean(S.data));S.asking='';S.notice={text:'',kind:''};
 if(el?.dataset.due||el?.dataset.quick)S.filters={...NO_FILTER,due:el.dataset.due||'',quick:el.dataset.quick||'all'};
 if(el?.dataset.due)S.more=true;
 paint.all();$('.sa-main').scrollTop=0;
}
async function onAct(el){
 const a=el.dataset.sa,q=el.dataset.q,r=el.dataset.r,exam=el.dataset.e&&S.m?.ix.exams.get(el.dataset.e);
 if(S.busy&&!['leave','close-drawer'].includes(a))return;
 if(a==='leave')closeArea();
 else if(a==='login'){closeArea();showAccount();}
 else if(a==='refresh'){S.bank=S.res=null;if(client?.user)await refreshPeople();reload();}
 else if(a==='go')go(el.dataset.v,el);
 else if(a==='tool'){if(closeArea())editorAction(el.dataset.k);}
 else if(a==='phone')editorAction('phone-grader');
 else if(a==='catalog'){ui.catTab=el.dataset.tab||'classes';ui.reqTab='catalog';showCatalog();}
 // matriz
 else if(a==='quick'){S.filters.quick=el.dataset.k;main();}
 else if(a==='more-filters'){S.more=!S.more;main();}
 else if(a==='clear-filters'){S.filters={...NO_FILTER};main();}
 else if(a==='tab'){S.tab=el.dataset.k;main();}
 else if(a==='cell'||a==='jump'){
  const c=S.m.cells.find(x=>x.request.id===r);S.asking='';
  S.sel={requestId:r,examId:c.request.examId,disciplineId:c.request.disciplineId,questionId:q||c.links[0]?.question.id||''};
  if(a==='jump'){S.view='matrix';S.tab='class';S.filters={...NO_FILTER};paint.all();}else main();
  root.querySelector('.sa-cell.sel')?.scrollIntoView({block:'nearest',inline:'nearest'});if(a==='cell')root.querySelector('.sa-cell.sel')?.focus({preventScroll:true});
 }
 else if(a==='none'||a==='exam'){S.sel={requestId:'',examId:el.dataset.e,disciplineId:el.dataset.d||'',questionId:''};main();}
 else if(a==='pick-q'){S.sel.questionId=q;S.asking='';main();}
 else if(a==='close-panel'){S.sel=null;main();}
 // questão
 else if(a==='view')viewQuestion(q);
 else if(a==='edit')editQuestion(q);
 else if(a==='version'){S.drawer.at=Number(el.dataset.i);paint.drawer();}
 else if(a==='compare')openDrawer({kind:'compare',a:el.dataset.a,b:el.dataset.b});
 else if(a==='replace')pickQuestion(r,q);
 else if(a==='pick')pickQuestion(r);
 else if(a==='pick-open'){S.drawer.pick=S.drawer.pick===q?'':q;drawerFilter({dataset:{pf:'q'},value:S.drawer.q});}
 else if(a==='use')useQuestion(q);
 else if(a==='use-own')useOwn(el.dataset.id);
 else if(a==='new-question')newQuestion(S.m.ix.requests.get(r).disciplineId,r);
 else if(a==='close-drawer')closeDrawer();
 else if(a==='save-question')saveQuestion();
 else if(a==='unlink'){const x=S.m.ix.questions.get(q);if(confirm('Desvincular '+x.code+' desta avaliação?\n\nA questão continua guardada e nas outras avaliações.'))change(()=>api('sim_unlink',{p_question:q,p_request:r}),x.code+' desvinculada.');}
 else if(a==='approve'||a==='distinct'){
  if(await change(()=>api('sim_review',{p_question:q,p_status:'approved',p_note:'',p_confirm:a==='distinct'}),a==='distinct'?'Mantidas como questões diferentes.':'Questão aprovada.')){if(a==='distinct'){S.drawer=null;paint.drawer();}}
  else if(S.lastError?.status===422){const d=(S.data.doubts||[]).find(x=>x.a===q||x.b===q);if(d)openDrawer({kind:'compare',a:d.a,b:d.b});}
 }
 else if(a==='ask-changes'){S.asking=S.asking===q?'':q;main();root.querySelector('.sa-ask textarea')?.focus();}
 else if(a==='ask-cancel'){S.asking='';main();}
 else if(a==='remind')showTeacherMail(el.dataset.t);
 else if(a==='drop-request'){if(confirm('Retirar esta solicitação? A disciplina deixa de fazer parte desta avaliação.'))change(()=>api('sim_save',{p:{id:S.simId,title:S.data.simulado.title,removedRequests:[r]}}),'Solicitação retirada.');}
 else if(a==='teacher'){S.teacher=S.teacher===el.dataset.t?null:el.dataset.t;main();}
 // colaboradores, revisão, impressão e resultados
 else if(a==='team-pick'){S.teamPick=el.dataset.k;main();}
 else if(a==='swap'){S.swap=S.swap===el.dataset.t?'':el.dataset.t;main();root.querySelector('.sa-swap select')?.focus();}
 else if(a==='copy-invite-link'){copyToClipboard(inviteLink(location.href.split('#')[0],el.dataset.t),'Link copiado.');say('Link copiado. Ele é individual: envie só para esta pessoa.');}
 else if(a==='review-tab'){S.reviewTab=el.dataset.k;main();}
 else if(a==='link-one')linkTips(q,r);
 else if(a==='link-all'){if(confirm('Vincular todas as questões sugeridas?\n\nDá para desvincular depois, uma a uma, na matriz.'))linkTips();}
 else if(a==='print-all')printAll();
 else if(a==='print-issues')printIssues(exam.id);
 else if(a==='print-unmark')unmark(exam);
 else if(a==='print-go')printGo();
 else if(a==='res-tab'){S.resTab=el.dataset.k;main();}
 else if(a==='res-csv')resultsCsv();
 else if(a==='topic'){S.bankFilter={q:el.dataset.k,discipline:el.dataset.d,level:'',type:'',use:''};go('bank');}
 // simulados
 else if(a==='distribute'){distribute();main();}
 else if(a==='clone-sim'){S.sel=null;S.setup=null;reuseSetup(el.dataset.id);}
 else if(a==='new-sim'){S.sel=null;startSetup(false);paint.all();}
 else if(a==='open-sim'||a==='edit-sim'){if(el.dataset.id!==S.simId||!S.data){S.simId=el.dataset.id;S.sel=null;await loadData().catch(e=>say(e.message,'error'));}if(!S.data)return;if(a==='edit-sim')startSetup(true);else S.view='home';paint.all();}
 else if(a==='delete-sim'){const s=S.list.find(x=>x.id===el.dataset.id);if(prompt('Excluir “'+s.title+'” apaga as solicitações, os vínculos e o histórico deste simulado, para todos. Não dá para desfazer. As questões continuam guardadas no banco e as provas já montadas continuam no editor.\n\nPara confirmar, escreva EXCLUIR:')?.trim().toUpperCase()==='EXCLUIR')change(async()=>{await api('sim_delete',{p_simulado:s.id});await loadList();},'Simulado excluído.');}
 else if(a==='cancel-setup'){S.setup=null;S.view=S.data?'home':'list';paint.all();}
 else if(a==='all-mode'){allMode(el.dataset.m);main();}
 else if(a==='add-class')addClass($('#su-name').value,$('#su-course').value,$('#su-year').value,c=>changeCatalog(x=>x.classes.push({id:newId('k'),...c})));
 // avaliações
 else if(a==='pick-ready'){const v=S.data.exams.filter(e=>e.status!=='final'&&examStage(e).ready);S.picked=new Set(v.map(e=>e.id));main();}
 else if(a==='build')buildExams([exam.id]);
 else if(a==='build-many')buildExams([...S.picked]);
 else if(a==='open-doc')openDoc(exam);
 else if(a==='check-doc'||a==='pdf'){await openDoc(exam);if(!S.open)editorAction(a==='pdf'?'print':'check-doc');}
 else if(a==='finalize'){if(confirm('Finalizar '+exam.className+' – '+MODALITIES[exam.modality]+'?\n\nA versão de cada questão fica guardada e os vínculos desta avaliação não mudam mais.'))finalizeExam(exam);}
 else if(a==='reopen-exam'){if(confirm('Reabrir esta avaliação?\n\nOs vínculos voltam a poder mudar.'))change(()=>api('sim_reopen_exam',{p_exam:exam.id}),'Avaliação reaberta.');}
 // banco e relatórios
 else if(a==='bank-open'){S.bankPick=S.bankPick===q?'':q;$('#sa-bank').innerHTML=bankList();paintPreviews($('#sa-bank'));}
 else if(a==='bank-new')newQuestion($('#sa-bank-discipline').value);
 else if(a==='publish-own'){
  const d=el.closest('li').querySelector('[data-own-discipline]').value,own=store.data.bank.find(x=>x.id===el.dataset.id),name=catalog().disciplines.find(x=>x.id===d)?.name;
  if(!name)return say('Escolha a disciplina da questão.','error');
  if(await change(()=>api('sim_bank_add',{p_discipline_id:d,p_discipline:name,p_author:own.author||'',p_content:ownContent(own)}),'Questão publicada no banco compartilhado.')){S.bank=null;main();}
 }
 else if(a==='report')downloadReport(el.dataset.k);
}
async function onChange(t){
 if(t.dataset.saSim!==undefined){if(!leaveSetup()){t.value=S.simId;return;}if(S.setup){S.setup=null;S.view='home';}S.simId=t.value;S.sel=null;S.picked.clear();S.filters={...NO_FILTER};S.m=S.data=null;paint.all();try{await loadData();}catch(e){S.error=e.message;}paint.all();}
 else if(t.dataset.saFilter){S.filters[t.dataset.saFilter]=t.value;main();}
 else if(t.dataset.saGroup!==undefined){S.group=t.value;main();}
 else if(t.dataset.saSet){
  const k=t.dataset.saSet,id=S.sel.requestId,r=S.m.ix.requests.get(id);
  if(k==='count')change(()=>api('sim_save',{p:{id:S.simId,title:S.data.simulado.title,requests:[{...r,count:Math.max(1,Math.min(50,Math.round(Number(t.value)||1)))}]}}),'Quantidade alterada.');
  else change(async()=>{const v=k==='invite'?await ensureInvite(t.value):t.value;await api('sim_request_set',{p_request:id,p_patch:{[k]:v}});},k==='invite'?'Professor alterado.':'Prazo alterado.');
 }
 else if(t.dataset.su==='source'){if(t.value)reuseSetup(t.value);else{S.setup=null;startSetup(false);paint.all();}}
 else if(t.dataset.saPrint||t.dataset.saPrintPick||t.dataset.saPrintGroup)printInput(t);
 else if(t.dataset.saHist!==undefined){S.hist=t.value;main();}
 else if(t.dataset.saRes!==undefined){S.resPick=t.value;main();}
 else if(t.dataset.su){if(setupInput(t)||t.dataset.su==='shift'){const top=$('.sa-main').scrollTop;main();$('.sa-main').scrollTop=top;}}
 else if(t.dataset.saPick){t.checked?S.picked.add(t.dataset.saPick):S.picked.delete(t.dataset.saPick);main();}
 else if(t.dataset.saBank){const on=t.checked;if(await change(()=>api('sim_bank_set',{p_question:t.dataset.saBank,p_on:on}),on?'Questão liberada aos professores.':'Questão retirada da busca dos professores.')){const q=S.bank?.list?.find(x=>x.id===t.dataset.saBank);if(q)q.inBank=on;main();}else main();}
 else if(t.dataset.bf&&t.dataset.bf!=='q'){S.bankFilter[t.dataset.bf]=t.value;$('#sa-bank').innerHTML=bankList();paintPreviews($('#sa-bank'));}
 else if(t.dataset.pf&&t.dataset.pf!=='q')drawerFilter(t);
 else if(t.dataset.qm)drawerInput(t);
}
function listen(){
 root.addEventListener('click',e=>{const b=e.target.closest('button[data-sa]');if(b)onAct(b);});
 root.addEventListener('change',e=>onChange(e.target));
 root.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.bf==='q'){S.bankFilter.q=t.value;$('#sa-bank').innerHTML=bankList();paintPreviews($('#sa-bank'));}
  else if(t.dataset.pf==='q')drawerFilter(t);
  else if(t.dataset.su==='title')setupInput(t);
 });
 root.addEventListener('toggle',e=>{if(!e.target.isConnected)return;if(e.target.closest('.sa-panel'))S.logOpen=e.target.open;else if(e.target.closest('.sa-drawer')&&S.drawer)S.drawer.ownOpen=e.target.open;},true);
 root.addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,k=f.dataset.saForm,data=new FormData(f);
  if(k==='setup')saveSetup();
  else if(k==='swap')swapTeacher(f.dataset.t,data.get('who'));
  else if(k==='changes'){const q=f.dataset.q;if(await change(()=>api('sim_review',{p_question:q,p_status:'changes',p_note:data.get('note')}),'Questão devolvida. O professor vê a observação no link dele.')){S.asking='';main();}}
  else if(k==='request'){
   const s=S.sel,d=S.data.requests.find(r=>r.disciplineId===s.disciplineId),id=crypto.randomUUID();
   if(await change(async()=>{const invite=await ensureInvite(data.get('who'));await api('sim_save',{p:{id:S.simId,title:S.data.simulado.title,requests:[{id,examId:s.examId,disciplineId:s.disciplineId,discipline:d.discipline,count:Number(data.get('count'))||1,invite,due:d.due||''}]}});},'Solicitação criada.')){S.sel={...s,requestId:id};main();}
  }
 });
 // Enquanto a área está aberta, teclas e colagens não chegam à prova que está por baixo.
 const guard=e=>{
  if(!S.open||dialog.open)return;
  if(e.type==='keydown'&&e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();if(S.drawer)closeDrawer();else if(S.sel&&S.view==='matrix'){S.sel=null;main();}}
  if(!root.contains(e.target))e.stopImmediatePropagation();
 };
 for(const t of ['keydown','paste','copy','cut'])addEventListener(t,guard,true);
 for(const t of ['keydown','paste','copy','cut','dragover','drop'])root.addEventListener(t,e=>e.stopPropagation());
 addEventListener('focus',()=>{poll();});
 // Cadastro alterado ou convite enviado numa janela por cima: a tela de baixo acompanha.
 dialog.addEventListener('close',()=>{if(S.open)setTimeout(main,60);});
 addEventListener('beforeunload',e=>{if(S.open&&(drawerDirty()||setupDirty()))e.preventDefault();});
}
