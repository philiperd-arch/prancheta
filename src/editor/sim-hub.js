// Central do simulado (página inicial: etapas e acessos rápidos), colaboradores e convites, e histórico.
import {S,act,api,catalog,change,dateBR,ensureInvite,esc,icon,meter,opt,paint,people,personOf,reqCache,when} from './sim-state.js';
import {EVENTS,uniq} from './sim-matrix.js';
import {attention,examStage} from './sim-views.js';
import {examRecord,resultsReady} from './sim-results.js';
import {SHIFTS,byTeacher,overdue,shortExam} from '../linking.js';
import {INVITE_STATUS,inviteStatus,printedOk,stages} from '../central.js';
import {suggestTeachers} from '../simulado.js';
import {SHOW} from '../features.js';

export function team(){
 const since=S.list.find(s=>s.id===S.simId)?.createdAt||'';
 return byTeacher(S.m.cells).map(t=>{const invite=reqCache.invites.find(i=>i.token===t.invite);return {...t,mail:invite?.email||'',seen:invite?.last_access_at,sentAt:invite?.sent_at,state:inviteStatus(t,invite,S.data.questions,since)};});
}
const plural=(n,one,many)=>n+' '+(n===1?one:many);
const joinAnd=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l.at(-1);
const STAGE_ICON={plan:'clipboardCheck',people:'users',invites:'mail',writing:'pencil',review:'shield',build:'layout',print:'printer',results:'chart'};
const QUICK=[['setup','clipboardCheck','Planejamento'],['team','users','Colaboradores'],['pending','warning','Pendências'],['matrix','table','Matriz de cobertura'],['review','shield','Revisar questões'],['exams','layout','Montar avaliações'],['print','printer','Imprimir'],...(SHOW.stats?[['results','chart','Resultados']]:[])];
export function hubView(){
 const e=S.data.exams,l=team(),states=new Map(),printed=new Set(),corrected=new Set();
 for(const x of e){const s=examStage(x);states.set(x.id,s.state);if(printedOk(s.doc))printed.add(x.id);if(s.doc&&examRecord(s.doc))corrected.add(x.id);}
 if(SHOW.stats)resultsReady();
 const list=stages({data:S.data,matrix:S.m,teachers:l,states,printed,corrected}).filter(s=>SHOW.stats||s.id!=='results'),fig=(ic,name,n)=>'<div class="sa-fig">'+icon(ic)+'<div><small>'+name+'</small><b>'+n+'</b></div></div>';
 return '<header class="sa-hub-head"><h2>'+esc(S.data.simulado.title)+'</h2><p>'+esc([joinAnd(uniq(e.map(x=>x.year))),joinAnd(uniq(e.map(x=>x.shift)).sort((a,b)=>'MVNI'.indexOf(a)-'MVNI'.indexOf(b)).map((x,i)=>i?SHIFTS[x].toLowerCase():SHIFTS[x]))].filter(Boolean).join(' · '))+'</p></header>'+
  '<div class="sa-figs">'+fig('file','Avaliações',e.length)+fig('users','Professores',l.filter(t=>t.invite).length)+fig('clipboardCheck','Questões pedidas',S.m.cells.reduce((n,c)=>n+c.wanted,0))+'</div>'+
  '<div class="sa-hub"><section class="sa-card"><h2>Etapas do simulado</h2><ol class="sa-stages">'+list.map(s=>'<li><button type="button" data-sa="go" data-v="'+s.view+'" class="'+s.state+'">'+icon(STAGE_ICON[s.id])+'<span><b>'+s.name+'</b><small>'+(s.state==='done'?'Concluído · ':s.state==='todo'?'Não iniciado · ':'')+s.done+' de '+s.total+' '+s.unit+'</small></span><i class="sa-bar"><b style="width:'+s.value+'%"></b></i><em>'+s.value+'%</em></button></li>').join('')+'</ol></section>'+
  '<div class="sa-hub-side">'+(SHOW.simQuick?'<section class="sa-card"><h2>Acessos rápidos</h2><div class="sa-links">'+QUICK.map(([v,ic,n])=>act('go',ic,n,'data-v="'+v+'"')).join('')+'</div></section>':'')+attention()+'</div></div>';
}
// ---------- Colaboradores e convites ----------
const GROUPS=[['all','Todos'],['unsent','Falta convidar'],['sent','Ainda não abriram'],['opened','Não começaram'],['started','Em andamento'],['done','Entregaram tudo']];
export const unsent=()=>team().filter(t=>t.invite&&t.state==='unsent');
export function teamView(){
 const all=team(),pick=S.teamPick||'all',list=pick==='all'?all:all.filter(t=>t.state===pick),wait=unsent();
 return '<section class="sa-card"><div class="sa-card-head"><h2>Colaboradores e convites</h2><div class="sa-actions">'+(wait.length?act('remind','mail','Convidar o próximo ('+wait.length+')','class="primary" data-t="'+esc(wait[0].invite)+'"'):'')+act('catalog','gear','Professores e disciplinas','data-tab="teachers"')+'</div></div>'+
  '<p class="hint">Cada professor tem um link só dele, sem senha. A mensagem abre pronta no seu e-mail; nada é enviado sem você clicar.</p>'+
  '<div class="sa-quick" role="group" aria-label="Situação">'+GROUPS.map(([k,n])=>act('team-pick',null,n+' ('+(k==='all'?all.length:all.filter(t=>t.state===k).length)+')','data-k="'+k+'" aria-pressed="'+(pick===k)+'"')).join('')+'</div>'+
  (list.length?'<div class="sa-scroll"><table class="sa-table"><thead><tr><th>Professor</th><th>Situação</th><th>Último acesso</th><th>Entregues</th><th>Prazo</th><th>Andamento</th><th></th></tr></thead><tbody>'+list.map(t=>{
   const key=esc(t.invite||'none'),open=S.swap===(t.invite||'none');
   return '<tr class="'+(open?'on':'')+'"><td><b>'+esc(t.name)+'</b><small>'+esc(uniq(t.cells.map(c=>c.request.discipline)).join(', '))+'</small></td><td><span class="st inv-'+t.state+'">'+INVITE_STATUS[t.state]+'</span></td><td>'+(t.seen?when(t.seen):'—')+'</td><td>'+t.assigned+' de '+t.wanted+'</td><td class="'+(overdue(t.due)?'late':'')+'">'+(t.due?dateBR(t.due):'—')+'</td><td>'+meter(t.coverage)+'</td><td class="sa-actions">'+
    (t.invite?act('remind','mail',t.state==='unsent'?'Convidar':'Lembrar','data-t="'+key+'"')+act('copy-invite-link','copy','Copiar link','data-t="'+key+'"'):'')+(t.pending?act('swap','users',t.invite?'Substituir':'Escolher professor','data-t="'+key+'" aria-expanded="'+open+'"'):'')+'</td></tr>'+
    (open?'<tr class="sub"><td colspan="7"><form class="sa-swap" data-sa-form="swap" data-t="'+key+'"><label>'+(t.invite?'Passar o que falta para':'Professor')+'<select name="who" required>'+opt('','Escolher…','')+people().filter(p=>p.value!==t.invite).map(p=>opt(p.value,p.name)).join('')+'</select></label><button class="primary">'+(t.invite?'Substituir':'Atribuir')+' ('+plural(open_(t).length,'solicitação','solicitações')+')</button>'+act('swap',null,'Cancelar','data-t="'+key+'"')+'<p class="hint">Só mudam as solicitações com questão faltando. As questões já entregues continuam onde estão.</p></form></td></tr>':'');}).join('')+'</tbody></table></div>':'<p class="sa-empty">Ninguém nesta situação.</p>')+'</section>';
}
const open_=t=>t.cells.filter(c=>c.missing>0&&S.m.ix.exams.get(c.request.examId)?.status!=='final');
export async function swapTeacher(token,who){
 const t=team().find(x=>(x.invite||'none')===token),list=t?open_(t):[];
 if(!who||!list.length)return;
 if(await change(async()=>{const invite=await ensureInvite(who);for(const c of list)await api('sim_request_set',{p_request:c.request.id,p_patch:{invite}});},plural(list.length,'solicitação passou','solicitações passaram')+' para o novo professor. Agora envie o convite.')){S.swap='';paint.main();}
}
// Distribui as disciplinas sem professor pelos vínculos do cadastro; entre iguais, quem tem menos questões.
export function distributeBy(d,groups,disciplines){
 const cat=catalog(),load=new Map(),want=(g,x)=>[...g.modes].reduce((n,m)=>n+(Number(d.counts[g.key+'|'+m+'|'+x.id])||0),0)*g.classes.length,add=(k,n)=>load.set(k,(load.get(k)||0)+n),empty=[],out={set:0,none:[]};
 for(const g of groups)for(const x of disciplines){const n=want(g,x),t=d.teachers[g.key+'|'+x.id];if(!n)continue;if(t&&t!=='*')add(t,n);else if(!t)empty.push([g,x,n]);}
 for(const [g,x,n] of empty.sort((a,b)=>b[2]-a[2])){
  const at={courseId:cat.courses.find(c=>c.name===g.course)?.id,yearId:cat.years.find(y=>y.name===g.year)?.id,disciplineId:x.id},l=suggestTeachers(cat,at),fit=t=>t.links.some(k=>k.disciplineId===x.id&&k.courseId===at.courseId&&k.yearId===at.yearId)?2:t.links.some(k=>k.disciplineId===x.id&&k.courseId===at.courseId)?1:0;
  const best=l.filter(t=>fit(t)===Math.max(...l.map(fit))).map(personOf).sort((a,b)=>(load.get(a)||0)-(load.get(b)||0))[0];
  if(best){d.teachers[g.key+'|'+x.id]=best;add(best,n);out.set++;}else if(!out.none.includes(x.name))out.none.push(x.name);
 }
 return out;
}
// ---------- Histórico ----------
const KIND={question:['create','link','unlink','sent','approved','changes','edit','reopen','duplicate','delete'],plan:['teacher','due','setup','doc','final','reopen-exam']};
export function historyView(){
 const f=S.hist||'',list=(S.data.events||[]).filter(x=>!f||KIND[f]?.includes(x.kind)),ix=S.m.ix;
 return '<section class="sa-card"><div class="sa-card-head"><h2>Histórico de alterações</h2><label class="sa-inline">Mostrar <select data-sa-hist>'+opt('','Tudo',f)+opt('question','Questões',f)+opt('plan','Organização',f)+'</select></label></div><p class="hint">As últimas 400 mudanças deste simulado. Em “Versões” dá para ver e comparar o que mudou no texto de cada questão.</p>'+
  (list.length?'<div class="sa-scroll"><table class="sa-table"><thead><tr><th>Quando</th><th>Quem</th><th>O que aconteceu</th><th>Onde</th><th></th></tr></thead><tbody>'+list.map(x=>{const q=ix.questions.get(x.questionId),r=ix.requests.get(x.requestId);return '<tr><td>'+when(x.at)+'</td><td>'+esc(x.by||'—')+'</td><td><b>'+esc(EVENTS[x.kind]||x.kind)+'</b>'+(x.note?'<small>'+esc(x.note)+'</small>':'')+'</td><td>'+esc([q&&q.code+' · '+q.discipline,r&&(q?'':r.discipline+' · ')+shortExam(ix.exams.get(r.examId))].filter(Boolean).join(' · ')||'—')+'</td><td class="sa-actions">'+(q?act('view','history','Versões','data-q="'+q.id+'"'):'')+'</td></tr>';}).join('')+'</tbody></table></div>':'<p class="sa-empty">Nada por aqui ainda.</p>')+'</section>';
}
