// Início (próximo passo e os cinco passos), convite e acompanhamento dos professores, e histórico.
import {S,act,actIcon,api,catalog,change,chip,countTabs,dateBR,ensureInvite,esc,icon,meter,opt,paint,people,personOf,reqCache,when} from './sim-state.js';
import {EVENTS,uniq} from './sim-matrix.js';
import {classTags} from './class-tags.js';
import {infoTip} from './tips.js';
import {examStage} from './sim-views.js';
import {byTeacher,overdue,shortExam} from '../linking.js';
import {INVITE_STATUS,inviteStatus,printedOk,steps,tasks} from '../central.js';
import {suggestTeachers} from '../simulado.js';

export function team(){
 const since=S.list.find(s=>s.id===S.simId)?.createdAt||'';
 return byTeacher(S.m.cells).map(t=>{const invite=reqCache.invites.find(i=>i.token===t.invite);return {...t,mail:invite?.email||'',seen:invite?.last_access_at,sentAt:invite?.sent_at,state:inviteStatus(t,invite,S.data.questions,since)};});
}
const plural=(n,one,many)=>n+' '+(n===1?one:many);
const joinAnd=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l.at(-1);
// Situação do simulado aberto: usada pela tela inicial e pelo menu.
export function progress(){
 const e=S.data.exams,states=new Map(),printed=new Set(),done=new Set();
 for(const x of e){const s=examStage(x);states.set(x.id,s.state);if(s.ready)done.add(x.id);if(printedOk(s.doc))printed.add(x.id);}
 const at={data:S.data,matrix:S.m,teachers:team(),states,printed,ready:done,late:S.m.cells.filter(c=>c.assigned<c.wanted&&overdue(c.request.due)).length};
 return {steps:steps(at),tasks:tasks(at),teachers:at.teachers};
}
const TASK_ICON={plan:'clipboardCheck',people:'users',invite:'mail',conflict:'warning',review:'shield',build:'layout',print:'printer',late:'warning',wait:'history',done:'circleCheck'};
const taskButton=(t,main)=>t.id==='done'?act('phone','phone',t.button):t.teacher?act('remind',main?'mail':null,esc(t.button),(main?'class="primary" ':'')+'data-t="'+esc(t.teacher)+'"'):act('go',null,t.button,(main?'class="primary" ':'')+'data-v="'+t.view+'"'+(t.quick?' data-quick="'+t.quick+'"':''));
export function hubView(){
 const e=S.data.exams,{steps:list,tasks:[first,...rest],teachers}=progress(),now=first.view;
 const where=[joinAnd(uniq(e.map(x=>x.year))),plural(e.length,'prova','provas'),plural(teachers.filter(t=>t.invite).length,'professor','professores')].filter(Boolean).join(' · ');
 return '<div class="sa-home"><header class="sa-hub-head"><h2>'+esc(S.data.simulado.title)+'</h2><p>'+esc(where)+'</p></header>'+
  // Os cinco passos numa linha só; a situação de cada um aparece ao passar o mouse.
  '<ol class="sa-stages sa-line">'+list.map(s=>{const st=s.done?'done':s.view===now?'now':'';return '<li><button type="button" data-sa="go" data-v="'+s.view+'" class="'+st+'" data-tip="'+esc((s.done?'Feito · ':st?'Agora · ':'')+s.text)+'"><i class="sa-n '+(s.done?'done':'')+'">'+(s.done?icon('check'):s.n)+'</i><b>'+s.name+'</b><small class="sr-only">'+esc((s.done?'Feito · ':'')+s.text)+'</small></button></li>';}).join('')+'</ol>'+
  '<section class="sa-now '+first.id+'" aria-label="Próximo passo">'+icon(TASK_ICON[first.id])+'<div><small>'+(first.id==='wait'||first.id==='done'?'Situação':'Faça agora')+'</small><h2>'+esc(first.title)+'</h2><p>'+esc(first.text)+'</p></div>'+taskButton(first,true)+'</section>'+
  (rest.length?'<section class="sa-card"><h2>Também dá para adiantar</h2><ul class="sa-todo">'+rest.map(t=>'<li>'+icon(TASK_ICON[t.id])+'<span><b>'+esc(t.title)+'</b><small>'+esc(t.text)+'</small></span>'+taskButton(t)+'</li>').join('')+'</ul></section>':'')+'</div>';
}
// Primeira visita: o caminho inteiro e um botão só.
const HOW=[['Planejar','Escolha as turmas, as disciplinas e quem vai escrever.'],['Convidar professores','Cada um recebe um link próprio, sem senha.'],['Revisar questões','Aprove ou devolva o que chegou.'],['Montar as provas','Uma prova por turma, com cartão-resposta.'],['Imprimir','Um PDF só, com as provas e os gabaritos.']];
export const welcome=()=>'<div class="sa-home"><section class="sa-now plan">'+icon('listTree')+'<div><small>Comece aqui</small><h2>Crie o seu primeiro simulado</h2><p>Você monta as provas de várias turmas com questões escritas pelos professores. São cinco passos, e a tela inicial sempre mostra qual é o próximo.</p></div>'+act('new-sim','plus','Criar simulado','class="primary"')+'</section><section class="sa-card"><h2>Como funciona</h2><ol class="sa-stages plain">'+HOW.map(([n,t],i)=>'<li><div><i class="sa-n">'+(i+1)+'</i><span><b>'+n+'</b><small>'+t+'</small></span></div></li>').join('')+'</ol></section></div>';
// ---------- Colaboradores e convites ----------
const GROUPS=[['all','Todos',()=>true],['unsent','Falta convidar',t=>t.state==='unsent'],['open','Falta entregar',t=>['sent','opened','started'].includes(t.state)],['done','Entregaram tudo',t=>t.state==='done']];
// Para quais provas são os pedidos do professor: as turmas na cor do turno, primeiro as regulares, depois as recuperações.
function examsOf(t){
 const list=uniq(t.cells.map(c=>c.request.examId)).map(id=>S.m.ix.exams.get(id)).filter(Boolean).sort((a,b)=>a.className.localeCompare(b.className,'pt-BR',{numeric:true}));
 return [['regular','Prova regular'],['recovery','Recuperação']].map(([m,name])=>{const l=list.filter(e=>e.modality===m);return l.length?'<span class="sa-for '+m+'"><b>'+name+'</b>'+classTags(l.map(e=>({name:e.className,shift:e.shift})))+'</span>':'';}).join('');
}
// Os pedidos do professor: cada disciplina uma vez (só quando há mais de uma), primeiro as provas regulares, em ordem de turma.
function cellsOf(t){
 const at=c=>S.m.ix.exams.get(c.request.examId),key=c=>(at(c)?.modality==='recovery'?'1':'0')+(at(c)?.className||''),names=uniq(t.cells.map(c=>c.request.discipline)).sort((a,b)=>a.localeCompare(b,'pt-BR'));
 return names.map(n=>(names.length>1?'<b class="sa-cells-of">'+esc(n)+'</b>':'')+'<ul class="sa-cells">'+t.cells.filter(c=>c.request.discipline===n).sort((a,b)=>key(a).localeCompare(key(b),'pt-BR',{numeric:true})).map(c=>'<li>'+act('jump',null,esc(shortExam(at(c))),'data-r="'+c.request.id+'" title="Abrir no quadro geral"')+chip(c.status)+'<span>'+c.assigned+' de '+c.wanted+'</span></li>').join('')+'</ul>').join('');
}
export function teamView(){
 const all=team(),pick=GROUPS.find(g=>g[0]===S.teamPick)||GROUPS[0],list=all.filter(pick[2]),wait=all.filter(t=>t.invite&&t.state==='unsent');
 return '<section class="sa-card"><div class="sa-card-head">'+countTabs('team-pick',GROUPS.map(([k,n,f])=>[k,n,all.filter(f).length,{unsent:'todo',done:'ok'}[k]]).filter(x=>x[2]||x[0]==='all'||x[0]===pick[0]),pick[0],'Situação')+'<div class="sa-actions">'+infoTip('Cada professor tem um link só dele, sem senha. O convite abre pronto no seu e-mail; nada é enviado sem você clicar.')+(wait.length?act('remind','mail','Convidar o próximo ('+wait.length+')','class="primary" data-t="'+esc(wait[0].invite)+'"'):'')+'</div></div>'+
  (list.length?'<div class="sa-scroll"><table class="sa-table"><thead><tr><th>Professor</th><th>Situação</th><th>Questões entregues</th><th>Prazo</th><th></th></tr></thead><tbody>'+list.map(t=>{
   const key=esc(t.invite||'none'),open=S.swap===(t.invite||'none'),seen=S.teacher===(t.invite||'none');
   return '<tr class="'+(open||seen?'on':'')+'"><td><button type="button" class="linkish" data-sa="teacher" data-t="'+key+'" aria-expanded="'+seen+'" title="Ver os pedidos deste professor">'+esc(t.name)+'</button><small>'+esc(uniq(t.cells.map(c=>c.request.discipline)).join(', '))+'</small>'+examsOf(t)+'</td><td><span class="st inv-'+t.state+'">'+INVITE_STATUS[t.state]+'</span>'+(t.seen&&t.state!=='done'?'<small>Último acesso: '+when(t.seen)+'</small>':'')+'</td><td>'+meter(t.coverage,t.assigned+' de '+t.wanted)+(t.changes?'<small>'+plural(t.changes,'devolvida para ajuste','devolvidas para ajuste')+'</small>':'')+'</td><td class="'+(overdue(t.due)&&t.pending?'late':'')+'">'+(t.due?dateBR(t.due):'—')+'</td><td class="sa-actions">'+
    (t.invite&&t.state!=='done'?(t.state==='unsent'?act('remind','mail','Convidar','data-t="'+key+'"'):actIcon('remind','mail','Lembrar','data-t="'+key+'"','Mandar um lembrete')):'')+(t.pending?(t.invite?actIcon('swap','users','Trocar professor','data-t="'+key+'" aria-expanded="'+open+'"','Passar o que falta para outro professor'):act('swap','users','Escolher professor','data-t="'+key+'" aria-expanded="'+open+'"')):'')+'</td></tr>'+
    (open?'<tr class="sub"><td colspan="5"><form class="sa-swap" data-sa-form="swap" data-t="'+key+'"><label>'+(t.invite?'Passar o que falta para':'Professor')+'<select name="who" required>'+opt('','Escolher…','')+people().filter(p=>p.value!==t.invite).map(p=>opt(p.value,p.name)).join('')+'</select></label><button class="primary">'+(t.invite?'Trocar':'Escolher')+' ('+plural(open_(t).length,'pedido','pedidos')+')</button>'+act('swap',null,'Cancelar','data-t="'+key+'"')+'<p class="hint">Só mudam os pedidos com questão faltando. As questões já entregues continuam onde estão.</p></form></td></tr>':'')+
    (seen?'<tr class="sub"><td colspan="5">'+cellsOf(t)+'</td></tr>':'');}).join('')+'</tbody></table></div>':'<p class="sa-empty">Ninguém nesta situação.</p>')+'</section>';
}
const open_=t=>t.cells.filter(c=>c.missing>0&&S.m.ix.exams.get(c.request.examId)?.status!=='final');
export async function swapTeacher(token,who){
 const t=team().find(x=>(x.invite||'none')===token),list=t?open_(t):[];
 if(!who||!list.length)return;
 if(await change(async()=>{const invite=await ensureInvite(who);for(const c of list)await api('sim_request_set',{p_request:c.request.id,p_patch:{invite}});},plural(list.length,'pedido passou','pedidos passaram')+' para o novo professor. Agora envie o convite.')){S.swap='';paint.main();}
}
// Distribui as disciplinas sem professor pelos vínculos do cadastro; entre iguais, quem tem menos questões.
export function distributeBy(d,groups,disciplines){
 const cat=catalog(),load=new Map(),want=(g,x)=>[...g.modes].reduce((n,m)=>n+(Number(d.counts[g.key+'|'+m+'|'+x.id])||0),0)*g.classes.length,add=(k,n)=>load.set(k,(load.get(k)||0)+n),empty=[],out={set:0,none:[]};
 for(const g of groups)for(const x of disciplines){const n=want(g,x),t=d.teachers[g.key+'|'+x.id];if(!n)continue;if(t&&t!=='*')add(t,n);else if(!t)empty.push([g,x,n]);}
 for(const [g,x,n] of empty.sort((a,b)=>b[2]-a[2])){
  const at={courseId:cat.courses.find(c=>c.name===g.course)?.id,yearId:cat.years.find(y=>y.name===g.year)?.id,disciplineId:x.id,classNames:g.classes},l=suggestTeachers(cat,at);
  const best=l.filter(t=>t.score===l[0].score).map(personOf).sort((a,b)=>(load.get(a)||0)-(load.get(b)||0))[0];
  if(best){d.teachers[g.key+'|'+x.id]=best;add(best,n);out.set++;}else if(!out.none.includes(x.name))out.none.push(x.name);
 }
 return out;
}
// ---------- Histórico ----------
const KIND={question:['create','link','unlink','sent','approved','changes','edit','reopen','duplicate','delete'],plan:['teacher','due','setup','doc','final','reopen-exam']};
export function historyView(){
 const f=S.hist||'',list=(S.data.events||[]).filter(x=>!f||KIND[f]?.includes(x.kind)),ix=S.m.ix;
 return '<section class="sa-card"><div class="sa-card-head"><h2>Histórico de alterações</h2><label class="sa-inline">Mostrar <select data-sa-hist>'+opt('','Tudo',f)+opt('question','Questões',f)+opt('plan','Organização',f)+'</select></label></div><p class="hint">As últimas 400 mudanças deste simulado. Em “Versões” dá para ver e comparar o que mudou no texto de cada questão.</p>'+
  (list.length?'<div class="sa-scroll"><table class="sa-table"><thead><tr><th>Quando</th><th>Quem</th><th>O que aconteceu</th><th>Onde</th><th></th></tr></thead><tbody>'+list.map(x=>{const q=ix.questions.get(x.questionId),r=ix.requests.get(x.requestId);return '<tr><td>'+when(x.at)+'</td><td>'+esc(x.by||'—')+'</td><td><b>'+esc(EVENTS[x.kind]||x.kind)+'</b>'+(x.note?'<small>'+esc(x.note)+'</small>':'')+'</td><td>'+esc([q&&q.code+' · '+q.discipline,r&&(q?'':r.discipline+' · ')+shortExam(ix.exams.get(r.examId))].filter(Boolean).join(' · ')||'—')+'</td><td class="sa-actions">'+(q?actIcon('view','history','Versões','data-q="'+q.id+'"'):'')+'</td></tr>';}).join('')+'</tbody></table></div>':'<p class="sa-empty">Nada por aqui ainda.</p>')+'</section>';
}
