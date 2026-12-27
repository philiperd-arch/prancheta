// Simulado colaborativo: cadastros, montagem, painel e importação em lote.
import {extrasOf,isExtra} from '../extra-requests.js';
import {SHIFTS} from '../linking.js';
import {guessShift} from '../assembly.js';
import {button,client,dialog,doc,get,store,ui} from './core.js';
import {id,freshItem} from '../models.js';
import {esc} from '../render.js';
import {icon} from '../icons.js';
import {classNames,isRecovery,newToken,reviewOf,sentQuestions,statusAfterReview,submissionToEditor,withEdits,orderedItems} from '../requests.js';
import {PART_STATUS,byId,disciplinesFor,groupByTeacher,isOffered,itemCounters,nameOf,newId,normalizeCatalog,offersText,partStatus,placeImported,planTotal,requestsFromPlan,shortYear,suggestTeachers,sumCounters,usage} from '../simulado.js';
import {paintStatus} from './account.js';
import {disciplinesAction,disciplinesBody} from './disciplines-tab.js';
import {paintNav} from './outline.js';
import {categoryById,nextCategoryColor} from './categories.js';
import {render,show} from './sheet.js';
import {finishInline} from './inline-edit.js';
import {markRepeated,splitRepeated,importedInDoc,inviteOf,loadRequests,paintReceived,reqCache,reqForDoc,reqReceived,reqWhen,showInviteMail,showRequests,stateOfItem,stillInDoc,toInvitee} from './requests-dialog.js';

import {fillLink,fitClasses,linkClasses,linkOptions,markedClasses,setLinkClass,settleLink,unusedDisciplines} from '../request-classes.js';
// ---- Simulado colaborativo: cadastros, montagem, painel e importação em lote ----
// O cadastro (cursos, anos, turmas, disciplinas e professores com vínculos) é compartilhado entre os editores
// como as outras partes do espaço de trabalho. O plano do simulado fica na própria avaliação (doc.plan).
export const plural=(n,one,many)=>n+' '+(n===1?one:many);
export const catalog=()=>normalizeCatalog(store.data.catalog,store.data.disciplines||[]);
export function changeCatalog(fn){store.change(s=>{s.catalog=normalizeCatalog(s.catalog,s.disciplines||[]);fn(s.catalog);});}
export let planDraft=null,batchCache=null;
const optionTag=(v,label,cur,extra='')=>'<option value="'+esc(v)+'"'+(String(cur??'')===String(v)?' selected':'')+extra+'>'+esc(label)+'</option>';
export const pendingTeachers=()=>groupByTeacher(reqCache.requests,reqCache.invites);
export function reqTabs(){
 const tell=client?.user?pendingTeachers().length:0,came=client?.user?reqReceived().length:0,n=tell+came;
 return '<nav class="req-tabs" role="tablist">'+[['panel','Painel do simulado'],['list','Pedidos']].map(([k,l])=>
  '<button type="button" role="tab" data-action="req-tab" data-tab="'+k+'" aria-selected="'+(ui.reqTab===k)+'">'+esc(l)+(k==='list'&&n?'<em class="badge alert" title="'+[tell&&plural(tell,'professor para avisar','professores para avisar'),came&&plural(came,'pedido para revisar','pedidos para revisar')].filter(Boolean).join(' e ')+'">'+n+'</em>':'')+'</button>').join('')+'</nav>';
}
export function needLogin(){
 if(client?.user)return false;
 show('Pedidos de questões',reqTabs()+'<p class="hint">Para pedir questões a outros professores, entre na conta online. Os pedidos e as questões enviadas ficam guardados no Supabase. A aba <b>Cadastros</b>, no alto do editor, funciona mesmo sem entrar.</p>');
 dialog.dataset.view='requests-login';
 return true;
}
// ---------- Painel do simulado (acompanhamento e contadores) ----------
function panelRows(d){
 const cat=catalog(),rows=[],linked=new Set();
 for(const p of d.plan?.parts||[]){
  const r=p.requestId?reqCache.requests.find(x=>x.id===p.requestId&&x.status!=='cancelled'):null;
  const it=r?(r.items||[]).find(i=>i.id===p.itemId):null;
  if(r&&it)linked.add(r.id+'/'+it.id);
  const teacher=byId(cat.teachers,p.teacherId);
  rows.push({request:r&&it?r:null,item:it||{id:p.itemId||p.id,count:p.count},name:[nameOf(cat.disciplines,p.disciplineId)||'Disciplina',...classNames(it).map(n=>n.replace(' (recuperação)',''))].join(' · '),who:(r&&inviteOf(r.invite_token)?.name)||teacher?.name||'Sem professor'});
 }
 for(const r of reqForDoc())for(const it of orderedItems(r.items))if(!linked.has(r.id+'/'+it.id))rows.push({request:r,item:it,name:[it.discipline||'Disciplina',...classNames(it).map(n=>n.replace(' (recuperação)',''))].join(' · ')+(isExtra(it)?' (adicionais)':''),who:inviteOf(r.invite_token)?.name||'Pessoa removida'});
 // As adicionais ficam logo abaixo da linha de origem.
 for(const x of rows.filter(x=>isExtra(x.item)).reverse()){
  const from=rows.find(y=>y.request&&y.request.id+'/'+y.item.id===x.item.extraOf);if(!from)continue;
  rows.splice(rows.indexOf(x),1);rows.splice(rows.indexOf(from)+1,0,x);
 }
 return rows.map(x=>{
  const c=x.request?itemCounters(x.request,x.item,k=>stillInDoc(x.request,k)):{requested:Number(x.item.count)||0,drafted:0,received:0,approved:0,imported:0,gone:0};
  const st=partStatus(x.request,x.item,x.request&&inviteOf(x.request.invite_token));
  // As que foram repostas por um pedido adicional contam só nele.
  if(x.request&&c.received){const s=stateOfItem(x.request,x.item),r=extrasOf(reqCache.requests,x.request,x.item).replaces;c.requested=Math.max(s.valid,c.requested-r);if(r)c.received=c.drafted=Math.min(c.received,c.requested);}
  return {...x,c,st:st==='imported'&&c.gone&&c.received<c.requested?'missing':st};
 });
}
// main: a barra do total da prova, em azul; as das disciplinas são verdes e amarelas.
const twoBar=(received,drafted,want,main=false)=>{
 const pct=n=>want?Math.min(100,Math.round(n/want*100)):0;
 return '<div class="sim-bar'+(main?' main':'')+'" role="img" aria-label="'+received+' recebidas e '+drafted+' em elaboração de '+want+'"><i class="got" style="width:'+pct(received)+'%"></i><i class="draft" style="width:'+Math.max(0,pct(received+drafted)-pct(received))+'%"></i></div>';
};
// Total, barra e contadores de um grupo de linhas (a prova regular ou a recuperação), com as linhas embaixo.
function panelGroup(rows){
 const sum=sumCounters(rows.map(x=>x.c)),drafting=Math.max(0,sum.drafted-sum.received);
 return '<div class="sim-total"><b>'+(sum.received+drafting)+'/'+sum.requested+'</b> <span>questões</span><small>'+sum.received+' recebidas'+(drafting?' · '+drafting+' em elaboração (rascunho até o envio)':'')+(sum.gone?' · '+plural(sum.gone,'excluída da prova','excluídas da prova'):'')+'</small></div>'+twoBar(sum.received,drafting,sum.requested,true)+
  '<dl class="sim-counters">'+[['Solicitadas',sum.requested],['Elaboradas',sum.drafted],['Recebidas',sum.received],['Aprovadas',sum.approved],['Importadas',sum.imported]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'+
  rows.map(panelRow).join('');
}
function panelRow(x){
 const ready=x.request&&['submitted','reviewed','correction','imported'].includes(x.request.status);
 return '<div class="sim-row"><div class="sim-row-head"><div><b>'+esc(x.name)+'</b><small>'+esc(x.who)+'</small></div><span class="sim-chip '+esc(x.st)+'">'+esc(PART_STATUS[x.st])+'</span></div>'+
  twoBar(x.c.received,Math.max(0,x.c.drafted-x.c.received),x.c.requested)+
  '<div class="sim-row-foot"><small>'+(x.c.received||x.c.drafted?(x.c.received+Math.max(0,x.c.drafted-x.c.received))+'/'+x.c.requested:'0/'+x.c.requested)+(x.c.approved?' · '+x.c.approved+' aprovadas':'')+(x.c.imported?' · '+x.c.imported+' importadas':'')+(x.c.gone?' · '+plural(x.c.gone,'excluída da prova','excluídas da prova'):'')+'</small>'+
  (ready?'<span class="sim-row-acts">'+button('request-edit','pencil','Editar','class="mini" data-id="'+esc(x.request.id)+'" title="Pedir mais questões"')+button('request-review','check',x.request.status==='submitted'?'Revisar':'Ver questões','class="mini'+(x.request.status==='submitted'?' primary':'')+'" data-id="'+esc(x.request.id)+'"')+'</span>':'')+'</div></div>';
}
export function showPanel(){
 if(needLogin())return;
 if(!reqCache.loaded&&!reqCache.error)loadRequests();
 const d=doc(),cat=catalog(),rows=panelRows(d);
 const sum=sumCounters(rows.map(x=>x.c)),split=rows.some(x=>isRecovery(x.item));// com recuperação, cada prova tem o seu progresso
 const course=nameOf(cat.courses,d.courseId),year=nameOf(cat.years,d.yearId);
 const fresh=reqReceived().length;
 const importable=rows.some(x=>x.c.approved>x.c.imported);
 const body=!rows.length?
  '<div class="sim-empty"><p>Monte o simulado: escolha o curso, o ano e as disciplinas com a quantidade de questões de cada uma. O sistema sugere o professor de cada disciplina pelos vínculos do cadastro e cria os pedidos.</p></div>':
  '<div class="sim-card"><div class="sim-head"><div><h3>'+esc(d.title)+'</h3><small>'+esc([course,year,plural(sum.requested,'questão','questões')].filter(Boolean).join(' · '))+'</small></div>'+(fresh?'<span class="sim-new">'+icon('mail')+' '+plural(fresh,'nova entrega','novas entregas')+'</span>':'')+'</div>'+
  (split?[['Prova regular','',rows.filter(x=>!isRecovery(x.item))],['Recuperação',' rec',rows.filter(x=>isRecovery(x.item))]].filter(g=>g[2].length).map(([n,c,l])=>'<section class="sim-group'+c+'"><h4>'+n+'</h4>'+panelGroup(l)+'</section>').join(''):panelGroup(rows))+'</div>';
 show('Pedidos de questões',reqTabs()+'<div class="sim-panel">'+
  (reqCache.error?'<p class="warning">'+esc(reqCache.error)+'</p>':!reqCache.loaded?'<p class="hint">Carregando os pedidos…</p>':'')+body+
  '<div class="account-actions">'+button('plan-edit','settings',d.plan?.parts?.length?'Editar simulado':'Montar simulado','class="'+(d.plan?.parts?.length?'':'primary')+'"')+
  (importable?button('import-batch','download','Importar contribuições','class="primary"'):'')+button('request-new','plus','Pedido avulso','title="Pedir questões a uma pessoa sem montar o simulado"')+'</div></div>');
 dialog.dataset.view='requests';
}
// ---------- Montar o simulado ----------
export function showPlanForm(){
 const d=doc(),cat=catalog();
 const courseId=d.courseId||cat.courses[0]?.id||'',yearId=d.yearId||cat.years[0]?.id||'';
 const parts=d.plan?.parts?.length?structuredClone(d.plan.parts):disciplinesFor(cat,courseId,yearId).map(x=>({id:newId('p'),disciplineId:x.id,count:5,teacherId:''}));
 planDraft={courseId,yearId,parts};
 suggestAll();paintPlanForm();
}
// Volta dos cadastros sem perder o que já foi escolhido; quem foi cadastrado agora entra nas sugestões.
export function resumePlanForm(){if(!planDraft)return showPlanForm();suggestAll();paintPlanForm();}
// Sugestão automática: disciplina sem professor escolhido recebe o primeiro sugerido.
export function suggestAll(force=false){
 const cat=catalog();
 for(const p of planDraft.parts){
  if(p.requestId)continue;
  if(p.teacherId&&!force&&!p.auto)continue;
  const best=suggestTeachers(cat,{courseId:planDraft.courseId,yearId:planDraft.yearId,disciplineId:p.disciplineId})[0];
  p.teacherId=best?.id||'';p.auto=Boolean(best);
 }
}
export function paintPlanForm(){
 const cat=catalog(),{courseId,yearId,parts}=planDraft;
 const total=planTotal(planDraft);
 const row=(p,i)=>{
  const sug=suggestTeachers(cat,{courseId,yearId,disciplineId:p.disciplineId}),sugIds=new Set(sug.map(t=>t.id));
  const others=cat.teachers.filter(t=>!sugIds.has(t.id));
  const r=p.requestId&&reqCache.requests.find(x=>x.id===p.requestId);
  const locked=Boolean(r&&r.status!=='cancelled');
  const frozen=locked&&r.status!=='open';
  const teacherSel='<select data-plan="teacherId" data-i="'+i+'"'+(locked?' disabled':'')+'>'+optionTag('','— sem professor —',p.teacherId)+
   (sug.length?'<optgroup label="Sugeridos (vínculos do cadastro)">'+sug.map(t=>optionTag(t.id,(t.exact?'★ ':'')+t.name,p.teacherId)).join('')+'</optgroup>':'')+
   (others.length?'<optgroup label="Outros professores">'+others.map(t=>optionTag(t.id,t.name,p.teacherId)).join('')+'</optgroup>':'')+'</select>';
  return '<div class="plan-row" data-i="'+i+'">'+
   '<label>Disciplina<select data-plan="disciplineId" data-i="'+i+'"'+(locked?' disabled':'')+'>'+optionTag('','— escolha —',p.disciplineId)+cat.disciplines.filter(x=>x.id===p.disciplineId||isOffered(cat,x,courseId,yearId)).map(x=>optionTag(x.id,x.name,p.disciplineId)).join('')+'</select></label>'+
   '<label class="narrow">Questões<input type="number" min="1" max="30" data-plan="count" data-i="'+i+'" value="'+esc(p.count||1)+'"'+(frozen?' disabled title="O professor já enviou as questões"':'')+'></label>'+
   '<label>Professor'+teacherSel+'</label>'+
   '<span class="plan-flag">'+(locked?'<span class="sim-chip received">Pedido criado</span>':p.auto&&p.teacherId?'<small class="hint">sugerido</small>':!sug.length&&p.disciplineId?'<small class="hint">ninguém vinculado</small>':'')+'</span>'+
   (locked?'':button('plan-del','close','','class="mini req-del" data-i="'+i+'" aria-label="Tirar esta disciplina" title="Tirar esta disciplina"'))+'</div>';
 };
 show('Montar simulado','<form id="plan-form" class="plan-form">'+
  '<p class="hint">Escolha o curso, o ano e as disciplinas. Cada disciplina vira uma categoria da prova e um pedido para o professor escolhido; o mesmo professor recebe tudo num convite só.</p>'+
  '<div class="plan-top"><label>Curso<select data-plan="courseId">'+cat.courses.map(c=>optionTag(c.id,c.name,courseId)).join('')+'</select></label>'+
  '<label>Ano<select data-plan="yearId">'+cat.years.map(y=>optionTag(y.id,y.name,yearId)).join('')+'</select></label></div>'+
  '<fieldset><legend>Disciplinas participantes</legend><div id="plan-rows">'+(parts.length?parts.map(row).join(''):'<p class="hint">Nenhuma disciplina ainda.</p>')+'</div>'+
  '<div class="plan-tools">'+button('plan-add','plus','Disciplina','class="mini"')+button('plan-linked',null,'Usar as disciplinas deste curso e ano','class="mini"')+button('plan-catalog',null,'Abrir cadastros','class="mini"')+'</div></fieldset>'+
  '<p class="plan-total">Total: <b id="plan-total">'+total+'</b> '+(total===1?'questão':'questões')+'</p>'+
  '<p class="warning" role="status"></p>'+
  '<div class="account-actions">'+button('plan-request','mail','Salvar e criar pedidos','class="primary"')+button('plan-save',null,'Só salvar')+button('requests',null,'Voltar')+'</div></form>');
 dialog.dataset.view='plan';
}
export async function savePlan(withRequests){
 const warn=dialog.querySelector('#plan-form .warning');
 const cat=catalog(),{courseId,yearId}=planDraft;
 const parts=planDraft.parts.filter(p=>p.disciplineId);
 if(!parts.length){warn.textContent='Escolha pelo menos uma disciplina.';return;}
 // Cada disciplina vira uma categoria da prova (a mesma, se já existir com esse nome).
 store.change(s=>{
  const d=s.docs.find(x=>x.id===s.active);
  d.categories??=[];
  for(const p of parts){
   const name=nameOf(cat.disciplines,p.disciplineId);
   let c=d.categories.find(x=>x.name.trim().toLowerCase()===name.trim().toLowerCase());
   if(!c){c={id:id(),name,color:byId(cat.disciplines,p.disciplineId)?.color||nextCategoryColor(d.categories.map(x=>x.color))};d.categories.push(c);}
   p.categoryId=c.id;
  }
  d.courseId=courseId;d.yearId=yearId;
  d.plan={parts:parts.map(p=>{const o={...p};delete o.auto;return o;})};
 });
 render({preserveInspector:false});
 // Quantidade mudada numa disciplina já pedida (e ainda sem envio): o pedido acompanha.
 if(client?.user)try{
  for(const p of doc().plan.parts.filter(p=>p.requestId)){
   const r=reqCache.requests.find(x=>x.id===p.requestId);
   if(r?.status!=='open')continue;
   const it=(r.items||[]).find(x=>x.id===p.itemId);
   if(it&&Number(it.count)!==Number(p.count)){
    const items=r.items.map(x=>x.id===p.itemId?{...x,count:Number(p.count)}:x);
    const u=await client.updateRequest(r.id,{items});if(u)reqCache.requests=reqCache.requests.map(x=>x.id===r.id?{...x,...u}:x);
   }
  }
 }catch(e){warn.textContent='Não foi possível atualizar a quantidade no pedido: '+e.message;return;}
 if(!withRequests){ui.notice='Simulado salvo.';paintStatus();ui.reqTab='panel';showRequests();return;}
 if(!client?.user){warn.textContent='Entre na conta online para criar os pedidos.';return;}
 const d=doc(),plan=d.plan;
 const missing=plan.parts.filter(p=>!p.requestId&&!p.teacherId);
 const groups=requestsFromPlan(plan,cat,{courseId,yearId});
 const noMail=groups.filter(g=>!/^\S+@\S+\.\S+$/.test(g.teacher.email||''));
 if(noMail.length){warn.textContent='Cadastre o e-mail de '+noMail.map(g=>g.teacher.name).join(', ')+' (Cadastros → Professores).';return;}
 warn.textContent='Criando os pedidos…';
 const made=[];
 try{
  for(const g of groups){
   const email=g.teacher.email.trim().toLowerCase();
   let inv=reqCache.invites.find(i=>i.email.toLowerCase()===email);
   if(!inv){inv=await client.saveInvite({token:newToken(),name:g.teacher.name,email,created_by:client.user});reqCache.invites.push(inv);}
   else if(inv.active===false){
    const u=await client.updateInvite(inv.token,{token:newToken(),active:true,sent_at:null});
    if(u){reqCache.invites=reqCache.invites.map(i=>i.token===inv.token?u:i);inv=u;}
   }
   const r=await client.createRequest({invite_token:inv.token,doc_id:d.id,doc_title:d.title||'',items:g.items.map(x=>x.item),message:'',due:null});
   reqCache.requests.unshift(r);
   made.push({g,r});
  }
 }catch(e){warn.textContent=e.message;}
 if(made.length)store.change(s=>{
  const dd=s.docs.find(x=>x.id===d.id);
  for(const {g,r} of made)for(const x of g.items){const p=dd.plan.parts.find(pp=>pp.id===x.partId);if(p){p.requestId=r.id;p.itemId=x.item.id;}}
 });
 ui.centralOff=null;
 ui.notice=made.length?plural(made.length,'pedido criado','pedidos criados')+(missing.length?'. '+plural(missing.length,'disciplina ficou','disciplinas ficaram')+' sem professor.':'. Agora avise os professores.'):'Nenhum pedido novo: as disciplinas já têm pedido ou estão sem professor.';
 paintStatus();ui.reqTab=made.length?'list':'panel';showRequests();
}
// ---------- Cadastros ----------
const CAT_TABS=[['teachers','Professores'],['courses','Cursos'],['years','Anos'],['classes','Turmas'],['disciplines','Disciplinas']];
// Vínculo do professor: cada campo mostra só o que combina com os outros.
// Um valor já escolhido que não esteja na lista continua aparecendo.
function linkFields(cat,l,only=null){
 const c=linkOptions(cat,l),pick=(all,some,cur)=>all.filter(x=>x.id===cur||some.includes(x));
 return [['disciplineId','Disciplina',pick(cat.disciplines,c.disciplines,l.disciplineId)],['yearId','Ano',pick(cat.years,c.years,l.yearId)],['courseId','Curso',pick(cat.courses,c.courses,l.courseId)]].filter(([k])=>!only||only.includes(k)).map(([k,n,list])=>
  '<label class="link-'+k+'">'+n+'<select data-cat-field="'+k+'">'+optionTag('','—',l[k])+list.map(x=>optionTag(x.id,x.name,l[k])).join('')+'</select></label>').join('');
}
// Turmas do vínculo: as do cadastro que combinam com os outros campos. Nenhuma marcada = todas.
function linkClassBox(cat,l){
 const list=linkClasses(cat,l),on=l.classIds||[];
 return '<div class="req-classes" role="group" aria-label="Turmas"><span>Turmas</span>'+(list.length?list.map(c=>'<label><input type="checkbox" data-link-class="'+esc(c.id)+'"'+(on.includes(c.id)?' checked':'')+'> '+esc(c.name)+'</label>').join('')+
  '<small class="req-sum">'+(on.some(x=>list.some(c=>c.id===x))?(l.disciplineId?'':'Agora escolha a disciplina.')+button('cg-link-done','check','Pronto','class="mini primary" title="Guardar as turmas e esconder o ano e o curso"'):l.courseId||l.yearId||l.disciplineId?'Nenhuma marcada: vale para todas estas.':'Marque as turmas em que dá aula. O ano e o curso ajudam a achar as turmas.')+'</small>':
  '<small class="req-sum">'+(cat.classes.length?'Nenhuma turma cadastrada para estas escolhas.':'Nenhuma turma cadastrada.')+' Cadastre na aba Turmas.</small>')+'</div>';
}
// Turmas recém-adicionadas: ficam no fim da lista até terem nome, curso, ano e turno.
const freshClasses=new Set();
const shiftOf=c=>c.shift||guessShift(c.name);
const classReady=(cat,c)=>!!(String(c.name||'').trim()&&byId(cat.courses,c.courseId)&&byId(cat.years,c.yearId)&&shiftOf(c));
const classRows=cat=>[...cat.classes.filter(c=>!freshClasses.has(c.id)),...[...freshClasses].map(id=>byId(cat.classes,id)).filter(Boolean)];
// Turmas em duas colunas, uma por turno. As novas (até ficarem completas) e as sem turno ficam embaixo.
const colOfClass=(cat,c)=>!freshClasses.has(c.id)&&['M','V'].includes(shiftOf(c))?shiftOf(c):'';
const CLASS_COLS=[['M','Matutino'],['V','Vespertino'],['','Para completar']];
// Botões do cartão (professor, turma, curso ou ano).
// Cabeçalho do cartão de curso ou ano.
const itemSummary=(cat,kind,x)=>{const n=usage(cat,kind,x.id);return '<b>'+(esc(x.name)||(kind==='courses'?'Novo curso':'Novo ano'))+'</b>'+(x.name?'':'<span class="ic-pill todo">Falta o nome</span>')+(n?'<span class="ic-pill info">'+n+' em uso</span>':'')+cardTools(kind,x,esc(x.name)||'item novo');};
const cardTools=(kind,x,who)=>'<span class="t-tools"><button type="button" data-action="cg-card-edit" aria-label="Editar '+who+'"><i>Editar</i><i>Concluir</i></button><button type="button" class="t-del" data-action="cg-remove" data-kind="'+kind+'" data-id="'+esc(x.id)+'" aria-label="Excluir '+who+'">Excluir</button></span>';
// Cabeçalho do cartão da turma: nome, curso e ano, turno e o que falta.
function classSummary(cat,c){
 const course=byId(cat.courses,c.courseId),year=byId(cat.years,c.yearId),shift=shiftOf(c),miss=[!String(c.name||'').trim()&&'nome',!course&&'curso',!year&&'ano',!shift&&'turno'].filter(Boolean);
 return '<b>'+(esc(c.name)||'Nova turma')+'</b><small>'+esc([course?.name,year?.name].filter(Boolean).join(' · '))+'</small>'+(shift?'<span class="ic-pill '+esc(shift)+'">'+esc(SHIFTS[shift]||shift)+'</span>':'')+(miss.length?'<span class="ic-pill todo">Falta '+miss.join(', ')+'</span>':'')+cardTools('classes',c,esc(c.name)||'nova turma');
}
// Mudou um campo da turma: com todos preenchidos, a linha vai para a ordem alfabética sem perder o campo em uso.
function placeClass(id){
 const box=dialog.querySelector('#catalog-view .class-list'),cat=catalog(),x=byId(cat.classes,id),at=document.activeElement;if(!box||!x)return;
 const shift=box.querySelector('.class-card[data-id="'+CSS.escape(id)+'"] [data-cat-field=shift]');if(shift){shift.value=shiftOf(x);shift.closest('.class-card').querySelector('summary').innerHTML=classSummary(cat,x);}// turno tirado do nome
 if(!classReady(cat,x))return;
 freshClasses.delete(id);
 const cards=[...box.querySelectorAll('.class-card')],rows=classRows(cat);
 for(const [k] of CLASS_COLS){
  const col=box.querySelector('.class-col[data-shift="'+k+'"]'),want=rows.filter(c=>colOfClass(cat,c)===k).map(c=>cards.find(r=>r.dataset.id===c.id)).filter(Boolean),now=[...col.querySelectorAll('.class-card')];
  if(want.length!==now.length||want.some((r,i)=>r!==now[i]))col.append(...want);
  col.querySelector('h3 span').textContent=want.length;
 }
 for(const col of box.querySelectorAll('.class-col'))col.querySelector('h3 span').textContent=col.querySelectorAll('.class-card').length;
 if(at&&at!==document.activeElement&&box.contains(at))at.focus();
}
// Vínculo em que se está procurando as turmas. Nos outros, se já há turma marcada, ficam só a disciplina e as turmas:
// o ano e o curso já estão no nome delas.
let picking='';
function linkRow(cat,t,l){
 const own=markedClasses(cat,l),remove=button('cg-link-remove','close','','class="mini req-del" data-teacher="'+esc(t.id)+'" data-link="'+esc(l.id)+'" aria-label="Tirar vínculo"');
 if(own.length&&picking!==l.id)return linkFields(cat,l,['disciplineId'])+'<div class="link-chosen"><span>Turmas</span><div>'+own.map(c=>'<b class="'+esc(shiftOf(c))+'">'+esc(c.name)+'</b>').join('')+button('cg-link-pick',null,'Mudar turmas','class="mini"')+'</div></div>'+remove;
 return linkFields(cat,l)+button('cg-link-clear',null,'Limpar','class="mini" title="Limpar as escolhas deste vínculo: mostra de novo todas as opções"')+remove+linkClassBox(cat,l);
}
const rowClass=(cat,l)=>'link-row'+(markedClasses(cat,l).length&&picking!==l.id?' chosen':'');
function paintLink(id){
 const row=id&&dialog.querySelector('.link-row[data-link="'+CSS.escape(id)+'"]'),cat=catalog(),t=cat.teachers.find(x=>x.links.some(l=>l.id===id));if(!row||!t)return null;
 const l=t.links.find(x=>x.id===id);row.className=rowClass(cat,l);row.innerHTML=linkRow(cat,t,l);
 row.closest('.teacher-card').querySelector('summary').innerHTML=teacherSummary(cat,t);return row;
}
// Troca o vínculo em que se procura turma ('' = nenhum); o anterior se recolhe.
function pickLink(id){
 const was=picking;if(was===id)return;
 picking=id;
 if(was){changeCatalog(c=>{const l=c.teachers.flatMap(t=>t.links).find(x=>x.id===was);if(l)settleLink(c,l);});paintLink(was);}
}
// Professores e turmas abertos para editar; os outros mostram só o cabeçalho com o resumo.
const opened=new Set();
// Professor em edição: o último cartão aberto em que se mexeu, com a borda mais escura.
let editing='';
function markEditing(id){editing=id;for(const c of dialog.querySelectorAll('.teacher-card'))c.classList.toggle('editing',c.dataset.id===id);}
// Cabeçalho do cartão: nome, e-mail, o que falta, Editar/Excluir e, embaixo, o que a pessoa leciona.
function teacherSummary(cat,t){
 const links=t.links.filter(l=>l.disciplineId),miss=[!(t.email||'').trim()&&'Falta o e-mail',!links.length&&'Sem vínculos'].filter(Boolean),who=esc(t.name)||'novo professor';
 return '<b>'+(esc(t.name)||'Novo professor')+'</b><small>'+esc(t.email||'')+'</small>'+miss.map(m=>'<span class="ic-pill todo">'+m+'</span>').join('')+
  cardTools('teachers',t,who)+
  (links.length?'<span class="t-links">'+esc(links.map(l=>nameOf(cat.disciplines,l.disciplineId)+(markedClasses(cat,l).length?' ('+markedClasses(cat,l).map(c=>c.name).join(', ')+')':l.yearId?' '+shortYear(nameOf(cat.years,l.yearId)):'')).join(' · '))+'</span>':'');
}
// back: aberto a partir de Montar simulado, com o botão para voltar; sem dizer nada, continua como estava.
let catBack=false;
export function showCatalog(back=catBack){
 if(!dialog.open){pickLink('');opened.clear();editing='';}// abriu de novo: tudo recolhido
 catBack=back;
 const cat=catalog();
 const sel=(field,list,cur,data)=>'<select data-cat-field="'+field+'" '+data+'>'+optionTag('','—',cur)+list.map(x=>optionTag(x.id,x.name,cur)).join('')+'</select>';
 let body='';
 if(ui.catTab==='teachers'){
  body=(cat.teachers.length?cat.teachers.map(t=>'<details class="teacher-card'+(t.id===editing&&opened.has(t.id)?' editing':'')+'" data-kind="teachers" data-id="'+esc(t.id)+'"'+(opened.has(t.id)?' open':'')+'><summary>'+teacherSummary(cat,t)+'</summary><div class="teacher-body">'+
   '<div class="teacher-top"><label>Nome completo<input data-cat-field="name" value="'+esc(t.name)+'" placeholder="Professor(a)"></label><label>E-mail<input type="email" data-cat-field="email" value="'+esc(t.email||'')+'" placeholder="professor@escola.edu.br"></label></div>'+
   '<h4>Vínculos acadêmicos</h4>'+(t.links.length?'<div class="link-table">'+
    t.links.map(l=>'<div class="'+rowClass(cat,l)+'" data-link="'+esc(l.id)+'">'+linkRow(cat,t,l)+'</div>').join('')+'</div>':'<p class="hint">Sem vínculos: este professor não é sugerido automaticamente.</p>')+
   button('cg-link-add','plus','Adicionar vínculo','class="mini link-add" data-teacher="'+esc(t.id)+'"')+'</div></details>').join(''):'<p class="hint">Nenhum professor cadastrado.</p>')+
   '<div class="plan-tools">'+button('cg-add-teacher','plus','Novo professor','class="mini primary"')+
   (reqCache.invites.some(i=>!cat.teachers.some(t=>(t.email||'').toLowerCase()===i.email.toLowerCase()))?button('cg-from-invites',null,'Trazer as pessoas já convidadas','class="mini"'):'')+'</div>';
 }else if(ui.catTab==='classes'){
  const card=c=>'<details class="teacher-card class-card'+(c.id===editing&&opened.has(c.id)?' editing':'')+'" data-kind="classes" data-id="'+esc(c.id)+'"'+(opened.has(c.id)?' open':'')+'><summary>'+classSummary(cat,c)+'</summary><div class="class-body">'+
   '<label>Turma<input data-cat-field="name" value="'+esc(c.name)+'" placeholder="Ex.: 3M1ELT"></label><label>Curso'+sel('courseId',cat.courses,c.courseId,'')+'</label><label>Ano'+sel('yearId',cat.years,c.yearId,'')+'</label><label>Turno'+sel('shift',Object.entries(SHIFTS).map(([id,name])=>({id,name})),shiftOf(c),'')+'</label></div></details>';
  body=(cat.classes.length?'<div class="class-list">'+CLASS_COLS.map(([k,name])=>{const l=classRows(cat).filter(c=>colOfClass(cat,c)===k);return '<section class="class-col" data-shift="'+k+'"><h3>'+name+' <span>'+l.length+'</span></h3><p class="hint">Nenhuma turma.</p>'+l.map(card).join('')+'</section>';}).join('')+'</div>':'<p class="hint">Nenhuma turma cadastrada.</p>')+
   '<div class="plan-tools">'+button('cg-add','plus','Nova turma','class="mini primary" data-kind="classes"')+'</div>';
 }else if(ui.catTab==='disciplines'){
  const gone=unusedDisciplines(cat).length;
  body=disciplinesBody(cat)+(gone?'<div class="plan-tools">'+button('cg-clean',null,'Excluir as sem turma cadastrada ('+gone+')','class="mini danger" title="Disciplinas dadas só em cursos e anos que não têm nenhuma turma no cadastro"')+'</div>':'');
 }else{
  const list=cat[ui.catTab];
  body=(list.length?'<div class="item-list">'+list.map(x=>'<details class="teacher-card item-card'+(x.id===editing&&opened.has(x.id)?' editing':'')+'" data-kind="'+ui.catTab+'" data-id="'+esc(x.id)+'"'+(opened.has(x.id)?' open':'')+'><summary>'+itemSummary(cat,ui.catTab,x)+'</summary><div class="item-body"><label>Nome<input data-cat-field="name" value="'+esc(x.name)+'" placeholder="'+(ui.catTab==='courses'?'Ex.: Eletrotécnica':'Ex.: 1º ano')+'"></label></div></details>').join('')+'</div>':'<p class="hint">Lista vazia.</p>')+
   '<div class="plan-tools">'+button('cg-add','plus',{courses:'Novo curso',years:'Novo ano'}[ui.catTab],'class="mini primary" data-kind="'+ui.catTab+'"')+'</div>';
 }
 show('Cadastros','<div class="catalog" id="catalog-view">'+(back?'<div>'+button('plan-back','undo','Voltar ao simulado','title="Voltar a Montar simulado, com o que você já escolheu"')+'</div>':'')+
  '<nav class="cat-tabs" aria-label="Cadastros">'+CAT_TABS.map(([k,l])=>'<button type="button" data-action="cg-tab" data-tab="'+k+'" aria-pressed="'+(ui.catTab===k)+'">'+l+' <small>'+cat[k].length+'</small></button>').join('')+'</nav>'+
  '<p class="cat-intro">'+{teachers:'Cadastre cada professor uma vez, com as disciplinas, anos, cursos e turmas em que dá aula. Ao montar um simulado, o professor de cada disciplina já vem sugerido.',courses:'Cursos oferecidos pela escola.',years:'Anos (séries) dos cursos.',classes:'Turmas de cada curso e ano. Aparecem no campo Turma dos dados da avaliação. Cada turno tem a sua coluna, em ordem alfabética; a turma nova fica embaixo até ter todos os campos preenchidos. O turno vale para as regras dos simulados com várias turmas.',disciplines:'Escolha o curso e adicione as disciplinas na coluna de cada ano: ao planejar um simulado, só aparecem as daquele curso e ano. A cor é usada na categoria da prova.'}[ui.catTab]+' O cadastro é compartilhado entre os editores.</p>'+
  body+'</div>');
 dialog.dataset.view='catalog';
}
export function catalogAction(action,control){
 const cat=catalog();
 if(action==='cg-tab'){pickLink('');ui.catTab=control.dataset.tab;showCatalog();dialog.querySelector('.cat-tabs [data-tab='+ui.catTab+']')?.focus();return;}
 if(action==='cg-card-edit'){
  const card=control.closest('.teacher-card');card.open=!card.open;if(!card.open)return;
  opened.add(card.dataset.id);markEditing(card.dataset.id);
  if(matchMedia('(pointer:fine)').matches)card.querySelector('[data-cat-field=name]').focus();// no celular não abre o teclado sozinho
  return;
 }
 if(action.startsWith('cg-place'))return disciplinesAction(action,control);
 if(action==='cg-add-teacher'){const added=newId('t');opened.clear();opened.add(added);changeCatalog(c=>c.teachers.push({id:added,name:'',email:'',links:[{id:newId('l'),courseId:'',yearId:'',disciplineId:''}]}));showCatalog();dialog.querySelector('.teacher-card:last-of-type input')?.focus();return;}
 if(action==='cg-from-invites'){
  const known=new Set(cat.teachers.map(t=>(t.email||'').toLowerCase()));
  const add=reqCache.invites.filter(i=>!known.has(i.email.toLowerCase()));
  changeCatalog(c=>{for(const i of add)c.teachers.push({id:newId('t'),name:i.name,email:i.email.toLowerCase(),links:[]});});
  ui.notice=plural(add.length,'professor trazido','professores trazidos')+' dos convites. Agora marque os vínculos de cada um.';paintStatus();showCatalog();return;
 }
 if(action==='cg-add'){
  const kind=control.dataset.kind;
  const added=newId(kind==='classes'?'k':kind[0]);if(kind==='classes')freshClasses.add(added);opened.clear();opened.add(added);
  changeCatalog(c=>c[kind].push(kind==='classes'?{id:added,name:'',courseId:'',yearId:''}:{id:added,name:''}));
  showCatalog();[...dialog.querySelectorAll('#catalog-view [data-cat-field="name"]')].pop()?.focus();return;
 }
 if(action==='cg-remove'){
  const kind=control.dataset.kind,idv=control.dataset.id,x=byId(cat[kind],idv);
  const used=['courses','years'].includes(kind)?usage(cat,kind,idv):Number(control.dataset.used)||0;
  if(kind==='classes'?!confirm('Excluir a turma '+(x?.name||'sem nome')+' do cadastro?\n\nAs provas e os pedidos já feitos continuam.'):kind==='teachers'?!confirm('Excluir '+(x?.name||'este professor')+' do cadastro?\n\nOs pedidos já feitos a ele continuam.'):kind!=='disciplines'&&!used?!confirm('Excluir '+(kind==='courses'?'o curso ':'o ano ')+(x?.name||'sem nome')+' do cadastro?'):used&&!confirm('“'+(x?.name||'')+'” está em uso ('+used+'). Excluir mesmo assim? Os vínculos e turmas ficam sem esse item.'))return;
  changeCatalog(c=>{c[kind]=c[kind].filter(y=>y.id!==idv);});showCatalog();return;
 }
 if(action==='cg-clean'){
  const gone=unusedDisciplines(cat),ids=new Set(gone.map(d=>d.id));if(!gone.length)return;
  const links=cat.teachers.flatMap(t=>t.links).filter(l=>ids.has(l.disciplineId)).length;
  if(!confirm('Excluir '+plural(gone.length,'disciplina','disciplinas')+' de cursos e anos sem turma cadastrada?\n\n'+gone.map(d=>'• '+d.name+' ('+offersText(cat,d)+')').join('\n')+'\n\n'+(links?plural(links,'vínculo de professor com elas também sai','vínculos de professores com elas também saem')+'. ':'')+'As provas e os pedidos já feitos continuam.'))return;
  changeCatalog(c=>{c.disciplines=c.disciplines.filter(d=>!ids.has(d.id));for(const t of c.teachers)t.links=t.links.filter(l=>!ids.has(l.disciplineId));});
  ui.notice=plural(gone.length,'disciplina excluída','disciplinas excluídas')+'.';paintStatus();showCatalog();return;
 }

 if(action==='cg-link-pick'){const id=control.closest('[data-link]').dataset.link;pickLink(id);paintLink(id)?.querySelector('[data-link-class]')?.focus();return;}
 if(action==='cg-link-done'){const id=control.closest('[data-link]').dataset.link;pickLink('');dialog.querySelector('[data-link="'+CSS.escape(id)+'"] [data-action=cg-link-pick]')?.focus();return;}
 if(action==='cg-link-add'){pickLink('');changeCatalog(c=>{const t=c.teachers.find(y=>y.id===control.dataset.teacher);t?.links.push({id:newId('l'),courseId:'',yearId:'',disciplineId:''});});showCatalog();return;}
 if(action==='cg-link-clear'){const link=control.closest('[data-link]').dataset.link;changeCatalog(c=>{for(const l of c.teachers.flatMap(t=>t.links))if(l.id===link){l.courseId=l.yearId=l.disciplineId='';delete l.classIds;}});showCatalog();dialog.querySelector('[data-link="'+CSS.escape(link)+'"] select')?.focus();return;}
 if(action==='cg-link-remove'){changeCatalog(c=>{const t=c.teachers.find(y=>y.id===control.dataset.teacher);if(t)t.links=t.links.filter(l=>l.id!==control.dataset.link);});showCatalog();return;}
}
// ---------- Importação em lote ----------
export async function showImportBatch(){
 show('Importar contribuições','<p class="hint">Carregando as questões aprovadas…</p>');dialog.dataset.view='import-batch';
 const d=doc();
 try{
  const ids=reqForDoc().filter(r=>['submitted','reviewed','correction','imported'].includes(r.status)).map(r=>r.id);
  const full=(await Promise.all(ids.map(rid=>client.getRequest(rid)))).filter(Boolean);
  batchCache={docId:d.id,requests:full};
  paintImportBatch();
 }catch(e){show('Importar contribuições','<p class="warning">'+esc(e.message)+'</p><div class="account-actions">'+button('requests',null,'Voltar')+'</div>');}
}
function batchGroups(){
 const out=[];
 for(const r of batchCache.requests){
  r.review??={};
  for(const it of orderedItems(r.items)){
   const keys=sentQuestions(r).filter(x=>x.itemId===it.id);
   const ready=keys.filter(x=>reviewOf(r,x.key)==='approved'&&!importedInDoc(r.id,x.key)).map(x=>x.key);
   const waiting=keys.filter(x=>['pending','resubmitted'].includes(reviewOf(r,x.key))).length;
   const done=keys.filter(x=>reviewOf(r,x.key)==='imported'||importedInDoc(r.id,x.key)).length;
   out.push({r,it,ready,waiting,done,want:Number(it.count)||keys.length,who:inviteOf(r.invite_token)?.name||''});
  }
 }
 return out;
}
function paintImportBatch(){
 const groups=batchGroups(),d=doc();
 const want=panelRows(d).reduce((a,x)=>a+x.c.requested,0)||groups.reduce((a,g)=>a+g.want,0);
 const ready=groups.reduce((a,g)=>a+g.ready.length,0);
 const doneAll=groups.reduce((a,g)=>a+g.done,0);
 const mode=store.data.settings.importMode||'group';
 show('Importar contribuições','<form id="batch-form" class="batch">'+
  '<p class="hint">'+esc(d.title)+'. Entram só as questões <b>aprovadas</b>, com autoria, imagens, alternativas, equações e gabarito. Questão já importada não entra de novo.</p>'+
  (groups.length?groups.map((g,i)=>'<label class="batch-row'+(g.ready.length?'':' empty')+'"><input type="checkbox" name="g" value="'+i+'"'+(g.ready.length?' checked':' disabled')+'>'+
   '<div><b>'+esc([g.it.discipline||'Disciplina',...classNames(g.it)].join(' · '))+'</b><small>'+esc(g.who)+' · '+(g.ready.length?plural(g.ready.length,'questão aprovada','questões aprovadas'):'nenhuma aprovada para importar')+(g.waiting?' · '+g.waiting+' para revisar':'')+(g.done?' · '+g.done+' já importadas':'')+'</small></div>'+
   '<span class="count-chip '+(g.ready.length+g.done>=g.want?'ok':'')+'">'+(g.ready.length+g.done)+'/'+g.want+'</span></label>').join(''):'<p class="hint">Nenhuma contribuição recebida ainda.</p>')+
  '<fieldset class="batch-mode"><legend>Organização das questões</legend>'+
  [['group','Agrupar por disciplina','cada questão entra depois das outras da mesma disciplina'],['interleave','Intercalar disciplinas','no fim da prova, alternando as disciplinas'],['manual','Organizar manualmente','no fim da prova, na ordem em que chegaram; depois é só arrastar']].map(([v,l,h])=>'<label><input type="radio" name="mode" value="'+v+'"'+(mode===v?' checked':'')+'> '+l+' <small>('+h+')</small></label>').join('')+'</fieldset>'+
  '<label class="req-bank"><input type="checkbox" name="bank"> Guardar também no banco de questões</label>'+
  '<p class="batch-sum">Questões selecionadas <b id="batch-count">'+(ready+doneAll)+'/'+want+'</b></p>'+
  '<div class="account-actions"><button class="primary"'+(ready?'':' disabled')+'>'+icon('download')+'<span>Importar para o simulado</span></button>'+button('requests',null,'Voltar')+'</div></form>');
 dialog.dataset.view='import-batch';
}
export async function importBatch(form){
 const groups=batchGroups(),picked=[...form.querySelectorAll('input[name="g"]:checked')].map(c=>groups[Number(c.value)]).filter(g=>g.ready.length);
 if(!picked.length)return;
 const mode=new FormData(form).get('mode')||'group',toBank=form.elements.bank.checked;
 const byReq=new Map();
 for(const g of picked){if(!byReq.has(g.r.id))byReq.set(g.r.id,{r:g.r,keys:[]});byReq.get(g.r.id).keys.push(...g.ready);}
 const fresh=[],allAssets=[],per=[];
 for(const {r,keys:all} of byReq.values()){
  const {keep:keys,same}=splitRepeated(r,all);
  const inv=inviteOf(r.invite_token)||{};
  const {questions,assets}=submissionToEditor({...toInvitee(r),inviteName:inv.name,inviteEmail:inv.email,submittedAt:r.submitted_at},withEdits(r),{only:keys});
  fresh.push(...questions);allAssets.push(...assets);per.push({r,questions,same});
 }
 if(ui.inline)finishInline({silent:true});
 store.change(s=>{
  s.settings.importMode=mode;
  const d=s.docs.find(x=>x.id===s.active);
  s.assets??=[];
  const used=new Set(fresh.flatMap(q=>[...q.statement,...q.options.flatMap(o=>o.content)]).filter(b=>b.type==='image').map(b=>b.assetId));
  s.assets.push(...allAssets.filter(a=>used.has(a.id)));
  d.items=placeImported(d.items,fresh,mode);
  if(toBank){
   s.bank??=[];
   for(const q of fresh){
    const copy=freshItem(q),cat=q.categoryId?categoryById(d,q.categoryId):null;
    delete copy.categoryId;delete copy.requestInfo;
    copy.bankMeta={savedAt:new Date().toISOString(),from:d.title,by:q.author?.name||'',category:cat?{name:cat.name,color:cat.color}:null};
    s.bank.unshift(copy);
   }
  }
 });
 ui.selected=fresh[0]?.id||ui.selected;render();
 const at=new Date().toISOString();
 let failed='';
 for(const {r,questions,same} of per){
  for(const q of questions)r.review[q.requestInfo.key]={...(r.review[q.requestInfo.key]||{}),status:'imported',at,questionId:q.id,docId:r.doc_id,itemId:q.requestInfo.itemId};
  markRepeated(r,r.review,same,at);
  const status=statusAfterReview(r);
  try{const u=await client.updateRequest(r.id,{review:r.review,status});r.status=status;if(u)reqCache.requests=reqCache.requests.map(x=>x.id===r.id?{...x,...u}:x);}
  catch(e){failed=e.message;}
 }
 ui.notice=plural(fresh.length,'questão importada','questões importadas')+' para o simulado.'+(failed?' Atenção: a revisão não foi salva no servidor ('+failed+').':'');
 paintStatus();paintNav();paintReceived();
 ui.reqTab='panel';showRequests();
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initExamPlan(){
 get('#dialog').addEventListener('change',e=>{
  const k=e.target.dataset?.plan;if(!k||!planDraft)return;
  const i=Number(e.target.dataset.i),v=e.target.value;
  if(k==='courseId'||k==='yearId'){planDraft[k]=v;suggestAll();paintPlanForm();return;}
  const p=planDraft.parts[i];if(!p)return;
  if(k==='count')p.count=Math.max(1,Math.min(30,Number(v)||1));
  else if(k==='disciplineId'){p.disciplineId=v;if(p.auto||!p.teacherId){p.teacherId='';p.auto=true;}suggestAll();paintPlanForm();return;}
  else if(k==='teacherId'){p.teacherId=v;p.auto=false;paintPlanForm();return;}
 });
 get('#dialog').addEventListener('input',e=>{
  if(e.target.dataset?.plan!=='count'||!planDraft)return;
  const p=planDraft.parts[Number(e.target.dataset.i)];if(p)p.count=Math.max(0,Math.min(30,Number(e.target.value)||0));
  const out=get('#plan-total');if(out)out.textContent=planTotal(planDraft);
 });
 get('#dialog').addEventListener('change',e=>{
  const field=e.target.dataset?.catField;if(!field||!e.target.closest('#catalog-view'))return;
  const host=e.target.closest('[data-kind][data-id]'),link=e.target.closest('[data-link]')?.dataset.link;
  const kind=host.dataset.kind,idv=host.dataset.id,value=field==='email'?e.target.value.trim().toLowerCase():field==='name'?e.target.value.trim():e.target.value;
  changeCatalog(c=>{
   const x=c[kind].find(y=>y.id===idv);if(!x)return;
   if(link){const l=x.links.find(y=>y.id===link);if(l){l[field]=value;if(field==='disciplineId')fillLink(c,l);fitClasses(c,l);}}
   else x[field]=value;
  });
  if(kind==='classes'){host.querySelector('summary').innerHTML=classSummary(catalog(),byId(catalog().classes,idv));setTimeout(placeClass,0,idv);}
  if(kind==='courses'||kind==='years')host.querySelector('summary').innerHTML=itemSummary(catalog(),kind,byId(catalog()[kind],idv));
  if(kind!=='teachers')return;
  const cat=catalog(),t=byId(cat.teachers,idv),l=t?.links.find(y=>y.id===link);
  if(t)host.querySelector('summary').innerHTML=teacherSummary(cat,t);
  // Mudou um campo do vínculo: as outras listas acompanham.
  if(l){const row=e.target.closest('[data-link]');row.className=rowClass(cat,l);row.innerHTML=linkRow(cat,t,l);row.querySelector('[data-cat-field='+field+']').focus();}
 });
 get('#dialog').addEventListener('change',e=>{
  const id=e.target.dataset?.linkClass;if(!id||!e.target.closest('#catalog-view'))return;
  const row=e.target.closest('[data-link]'),host=row.closest('.teacher-card'),on=e.target.checked;
  pickLink(row.dataset.link);
  changeCatalog(c=>{const l=byId(c.teachers,host.dataset.id)?.links.find(y=>y.id===row.dataset.link);if(l)setLinkClass(c,l,id,on);});
  paintLink(row.dataset.link)?.querySelector('[data-link-class="'+CSS.escape(id)+'"]')?.focus();
 });
 dialog.addEventListener('toggle',e=>{if(!e.target.matches?.('.teacher-card'))return;const id=e.target.dataset.id;if(e.target.open)opened.add(id);else{opened.delete(id);if(editing===id)markEditing('');}},true);
 for(const ev of ['focusin','click'])dialog.addEventListener(ev,e=>{const c=e.target.closest?.('.teacher-card');if(c&&c.dataset.id!==editing&&c.open===!(ev==='click'&&e.target.closest('summary')))markEditing(c.dataset.id);});

 get('#dialog').addEventListener('change',e=>{
  const form=e.target.closest('#batch-form');if(!form||!batchCache)return;
  const groups=batchGroups(),picked=[...form.querySelectorAll('input[name="g"]:checked')].map(c=>groups[Number(c.value)]);
  const n=picked.reduce((a,g)=>a+g.ready.length,0)+groups.reduce((a,g)=>a+g.done,0);
  const out=form.querySelector('#batch-count');if(out)out.textContent=n+'/'+out.textContent.split('/')[1];
  form.querySelector('button.primary').disabled=!picked.some(g=>g.ready.length);
 });
}
