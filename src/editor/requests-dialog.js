// Pedidos de questões a outros professores: convites, revisão e importação.
import {classTags} from './class-tags.js';
import {ZONE} from '../clock.js';
import {disciplinesNamed,itemCounters} from '../simulado.js';
import {extraTitle,deliveredState,extraItems,forgetMissing,isExtra,keepExtra,goneReview,splitExtra} from '../extra-requests.js';
import {attachClasses,classesOf,splitItem,splitModes,requestOptions} from '../request-classes.js';
import {commonValue,itemsPatch,joinRequests,placeRows,sameItems} from '../request-group.js';
import {deliveredList} from './request-cancel.js';
import {byClassName} from '../class-order.js';
import {SHIFTS} from '../linking.js';
import {guessShift} from '../assembly.js';
import {freshItem} from '../models.js';
import {insertAt,oneColumn} from '../document-models.js';
import {button,client,dialog,doc,get,item,store,ui} from './core.js';
import {esc,renderBlock,rich} from '../render.js';
import {icon} from '../icons.js';
import {classNames,isRecovery,Q_STATUS,REQUEST_TYPES,correctionMail,dateBR,inviteData,inviteLink,inviteMail,itemLabel as reqItemLabel,newToken,orderedItems,previousVersion,repeatedIn,reviewOf,sentQuestionText,sentQuestions,statusAfterReview,submissionToEditor,withEdits} from '../requests.js';
import {loadMailer} from './auto-mail.js';
import {autoButton,setMail,showInviteCard} from './invite-view.js';
import {paintStatus} from './account.js';
import {paintNav} from './outline.js';
import {categoriesOf,categoryById} from './categories.js';
import {render,show,TO_REQUESTS} from './sheet.js';
import {finishInline} from './inline-edit.js';
import {refreshCentral,showCentral} from './invite-center.js';
import {catalog,changeCatalog} from './exam-plan.js';
import {askedAgain,forgetAgain,unmetBox} from './unmet.js';

// ---- Pedidos de questões a outros professores ----
// O pedido fica no Supabase (question_requests); a pessoa recebe um link pessoal (convite.html#chave)
// que mostra todos os pedidos dela. Quando ela envia, a prova mostra o aviso e as questões podem ser importadas.
export let reqCache={invites:[],requests:[],loaded:false,error:''},reviewCache=null;
const REQ_SEEN='prancheta.requestsSeen';
export const reqForDoc=()=>{const d=doc();return d?reqCache.requests.filter(r=>r&&r.doc_id===d.id&&r.status!=='cancelled'):[];};
export const reqReceived=()=>reqForDoc().filter(r=>r.status==='submitted');
export const inviteOf=t=>reqCache.invites.find(i=>i.token===t);
export const toInvitee=r=>({id:r.id,docTitle:r.doc_title,items:r.items||[],message:r.message,due:r.due,status:r.status,created_at:r.created_at});
export const reqWhen=iso=>iso?new Date(iso).toLocaleString('pt-BR',{timeZone:ZONE,dateStyle:'short',timeStyle:'short'}):'';
export const receivedPill=()=>{const n=reqReceived().length;return n?button('requests','mail',n===1?'Questões recebidas':n+' pedidos com questões recebidas','class="received-pill" title="Revisar e importar as questões enviadas"'):'';};
export function paintReceived(){const slot=get('#received-slot');if(slot)slot.innerHTML=receivedPill();}
// Pedidos avulsos em aberto feitos antes de existirem turmas: passam a valer para todas as turmas do curso.
// Só depois de sincronizar (o cadastro daqui precisa ser o mais novo) e só enquanto a pessoa não enviou.
let filling=false,extraClasses=null,classError='';
// Turmas que aparecem em provas e simulados, para cursos sem turma no cadastro. Lidas uma vez, só se fizerem falta.
async function readExtra(){
 const cat=catalog(),name=(l,id)=>l.find(x=>x.id===id)?.name||'';
 const out=(store.data.docs||[]).filter(d=>d.className).map(d=>({name:d.className,course:name(cat.courses,d.courseId),year:name(cat.years,d.yearId)}));
 try{for(const s of (await client.rpc('sim_list')||[]).slice(0,8))for(const e of (await client.rpc('sim_load',{p_simulado:s.id}))?.exams||[])out.push({name:e.className,course:e.course,year:e.year,shift:e.shift});}catch{}
 extraClasses=out;
}
const lacking=r=>r.status==='open'&&(r.items||[]).some(it=>it.course&&!it.classes?.length);
export async function fillClasses(){
 if(filling||!client?.user||ui.cloudState!=='synced'||!reqCache.loaded)return;
 const planned=new Set((store.data.docs||[]).flatMap(d=>(d.plan?.parts||[]).filter(p=>p.requestId).map(p=>p.requestId+'/'+p.itemId)));
 if(!reqCache.requests.some(lacking))return;
 filling=true;
 try{
  if(!extraClasses&&reqCache.requests.some(r=>lacking(r)&&r.items.some(it=>it.course&&!it.classes?.length&&!classesOf(catalog(),it.course,it.year).length)))await readExtra();
  const todo=reqCache.requests.filter(r=>r.status==='open').map(r=>[r,attachClasses(r.items,catalog(),it=>planned.has(r.id+'/'+it.id),extraClasses||[])]).filter(x=>x[1]);
  let n=0;
  for(const [r,items] of todo){const u=await client.updateOpenRequest(r.id,{items});if(u){n++;reqCache.requests=reqCache.requests.map(x=>x.id===r.id?{...x,...u}:x);}}
  if(n){ui.notice=(n===1?'1 pedido em aberto passou':n+' pedidos em aberto passaram')+' a valer para todas as turmas do curso.';paintStatus();redraw();}
 classError='';
 }catch(e){classError=e.message;}
 filling=false;
}
export async function loadRequests(){
 if(!client?.user)return;
 try{
  const [invites,requests]=await Promise.all([client.listInvites(),client.listRequests()]);
  const before=reqReceived().map(r=>r.id+r.status).join();
  reqCache={invites,requests,loaded:true,error:''};
  fillClasses();
  const now=reqReceived();
  if(now.map(r=>r.id+r.status).join()!==before){paintNav();paintReceived();}
  // Aviso uma vez por envio (reenvios contam de novo).
  let seen=[];try{seen=JSON.parse(localStorage.getItem(REQ_SEEN)||'[]');}catch{}
  const fresh=now.filter(r=>!seen.includes(r.id+'@'+r.submitted_at));
  if(fresh.length){
   const who=[...new Set(fresh.map(r=>inviteOf(r.invite_token)?.name||'Um professor'))].join(', ');
   ui.notice=who+(fresh.length>1?' enviaram':' enviou')+' questões para esta prova. Clique em “Questões recebidas”, no topo, para revisar e importar.';
   paintStatus();
   try{localStorage.setItem(REQ_SEEN,JSON.stringify([...seen,...fresh.map(r=>r.id+'@'+r.submitted_at)].slice(-300)));}catch{}
  }
 }catch(e){
  reqCache.error=e.code==='PGRST205'||e.code==='42P01'||(e.status===404&&e.code)?'As tabelas de pedidos ainda não existem no Supabase. Rode o arquivo supabase.sql de novo no SQL Editor do Supabase.':e.message;
 }
 redraw();loadMailer();shareGone();
}
// Questão importada que foi excluída desta prova: fica anotada no pedido, e a página da pessoa mostra. Só com a prova
// sincronizada: numa cópia antiga a questão pode só não ter chegado.
let sharing=false;
async function shareGone(){
 const s=ui.sync;if(sharing||reqCache.error||!s?.lastSync||s.busy||s.lastError)return;
 sharing=true;
 try{for(const r of reqForDoc()){
  const review=['reviewed','correction','imported'].includes(r.status)&&goneReview(r,k=>stillInDoc(r,k));if(!review)continue;
  const u=await client.updateRequest(r.id,{review});if(u)reqCache.requests=reqCache.requests.map(x=>x.id===r.id?{...x,...u}:x);
 }}catch{}finally{sharing=false;}// fica para a próxima atualização
}
// A questão importada continua na prova? Em outra prova, vale o que está anotado no pedido.
export const inExam=(r,k)=>r.doc_id===doc().id?stillInDoc(r,k):!r.review?.[k]?.gone;
// Chegou novidade do servidor: a janela aberta se atualiza.
function redraw(){
 if(!dialog.open)return;
 if(dialog.dataset.view==='central')refreshCentral();
}
export const showRequests=()=>showCentral();
// Pedido sem turmas: o que falta para ele se completar.
export const requestWarning=r=>!lacking(r)?'':classError?'Não foi possível gravar as turmas neste pedido: '+classError:'Pedido sem turmas: não há turma cadastrada para este curso e ano. Cadastre em Cadastros → Turmas e o pedido se atualiza sozinho.';
const itemLabelFor=reqItemLabel;
// Resumo da revisão: "3 importadas · 1 correção pedida".
export function reviewSummary(r){
 const n={};for(const [k,v] of Object.entries(r.review||{})){const s=v.status==='imported'&&!inExam(r,k)?'out':v.status;n[s]=(n[s]||0)+1;}
 const parts=[['imported','importada','importadas'],['out','excluída da prova','excluídas da prova'],['approved','aprovada','aprovadas'],['rejected','rejeitada','rejeitadas'],['correction','correção pedida','correções pedidas'],['resubmitted','corrigida','corrigidas']].filter(([k])=>n[k]).map(([k,a,b])=>n[k]+' '+(n[k]===1?a:b));
 return parts.length?' · '+parts.join(' · '):'';
}
// Disciplina: lista com as do curso e ano escolhidos e as categorias próprias da prova; "Outra…" troca a lista por um
// campo de digitar. keep: mantém a escolhida mesmo que não seja dada naquele curso e ano (pedido já feito).
const OTHER='__other';
function disciplineSelect(d,{course='',year='',cur='',names=[],keep=false}={}){
 const cat=catalog(),known=new Set(cat.disciplines.map(x=>x.name)),o=requestOptions(cat,{course,year,names});
 const list=[...new Set([...(o?o.disciplines:disciplinesNamed(cat,course,year).map(x=>x.name)),...categoriesOf(d).map(c=>c.name).filter(n=>!known.has(n)),...(keep?[cur]:[])].map(n=>String(n||'').trim()).filter(Boolean))];
 return '<select name="discipline" required><option value="">— escolha —</option>'+list.map(n=>'<option value="'+esc(n)+'"'+(n===String(cur).trim()?' selected':'')+'>'+esc(n)+'</option>').join('')+'<option value="'+OTHER+'">Outra (digitar)…</option></select>';
}
const val=(row,n)=>row.querySelector('[name="'+n+'"]')?.value||'';
const ticked=row=>[...row.querySelectorAll('[name="cls"]:checked')].map(b=>({name:b.value,shift:b.dataset.shift,course:b.dataset.course,year:b.dataset.year}));
const rowList=(row,cur='')=>disciplineSelect(rowDoc(row),{course:val(row,'course'),year:val(row,'year'),cur,names:row.dataset.pick?ticked(row).map(c=>c.name):[]});
const rowDoc=row=>store.data.docs.find(x=>x.id===(row.querySelector('[name="docId"]')?.value||row.closest('form').dataset.docId))||doc();
// Curso ou ano: só os que combinam com o resto da linha; o já escolhido continua na lista.
function choices(kind,{course='',year='',discipline=''}={}){
 const o=requestOptions(catalog(),{course,year,discipline}),cur=kind==='courses'?course:year,list=o?o[kind]:catalog()[kind].map(x=>x.name);
 return '<option value="">—</option>'+[...new Set([...list,...(cur?[cur]:[])])].map(n=>'<option value="'+esc(n)+'"'+(n===cur?' selected':'')+'>'+esc(n)+'</option>').join('');
}
// Turmas cadastradas que combinam com a linha. on: as marcadas; sem dizer quais, todas as do curso (sem curso, nenhuma).
function classBox({course='',year='',discipline=''}={},on=null){
 const o=requestOptions(catalog(),{course,year,discipline}),list=o?o.classes:classesOf(catalog(),course,year,extraClasses||[]);
 // A marcada fica com o curso e o ano do pedido dela, mesmo que o cadastro diga outra coisa ou não diga.
 for(const c of on||[]){const i=list.findIndex(x=>x.name===c.name);if(i>=0)list[i]={...list[i],course:c.course||list[i].course,year:c.year||list[i].year};}
 const more=(on||[]).filter(c=>!list.some(x=>x.name===c.name));if(more.length){list.push(...more);list.sort(byClassName);}
 const clear=course||year||discipline?button('request-clear-row',null,'Limpar escolhas','class="mini req-clear" title="Mostra de novo todos os cursos, anos, disciplinas e turmas"'):'';
 if(!list.length)return '<div class="req-classes"><span class="hint">'+(course||o?'Nenhuma turma cadastrada para estas escolhas. O pedido vai sem turma; para incluir, cadastre em Cadastros → Turmas.':'Nenhuma turma cadastrada. Cadastre em Cadastros → Turmas.')+'</span>'+clear+'</div>';
 return '<div class="req-classes" role="group" aria-label="Turmas"><span>Turmas</span>'+list.map(c=>'<label><input type="checkbox" name="cls" value="'+esc(c.name)+'" data-shift="'+esc(c.shift||'')+'" data-course="'+esc(c.course||'')+'" data-year="'+esc(c.year||'')+'"'+((on?on.some(x=>x.name===c.name):course)?' checked':'')+'> '+esc(c.name)+(SHIFTS[c.shift]?' <small class="'+esc(c.shift)+'">'+SHIFTS[c.shift]+'</small>':'')+'</label>').join('')+clear+'<small class="req-sum" role="status"></small></div>';
}
// Mudou um campo da linha: os outros passam a mostrar só o que combina com ele. Marcar uma turma não mexe no curso nem no ano:
// as turmas dos outros cursos continuam à vista, e cada turma leva o seu curso e o seu ano para o pedido (readRows).
function refitRow(row,from=''){
 const on=ticked(row);
 if(from==='cls')row.dataset.pick='1';
 if(!from)row.classList.remove('known');
 const now=()=>({course:val(row,'course'),year:val(row,'year'),discipline:val(row,'discipline')});
 const dis=row.querySelector('select[name="discipline"]');if(dis)dis.outerHTML=rowList(row,dis.value);
 // As marcadas uma a uma continuam mesmo com a busca em outro curso ou ano; só a disciplina as tira.
 const f=now(),fit=requestOptions(catalog(),row.dataset.pick&&!row.dataset.shared?{discipline:f.discipline}:f)?.classes.map(c=>c.name)||on.map(c=>c.name),left=on.filter(c=>fit.includes(c.name));
 row.querySelector('[name="course"]').innerHTML=choices('courses',f);
 row.querySelector('[name="year"]').innerHTML=choices('years',f);
 // As marcadas uma a uma continuam, se ainda combinam; senão, valem todas as do curso.
 const keep=row.dataset.pick&&(from==='cls'||left.length);if(!keep)delete row.dataset.pick;
 const focus=from==='cls'&&document.activeElement?.name==='cls'?document.activeElement.value:'';
 row.querySelector('.req-classes').outerHTML=classBox(f,keep?left:null);
 if(focus)[...row.querySelectorAll('[name="cls"]')].find(b=>b.value===focus)?.focus();
 paintSum(row);
}
export function clearRow(row){
 for(const n of ['course','year'])row.querySelector('[name="'+n+'"]').value='';
 delete row.dataset.pick;const d=row.querySelector('[name="discipline"]');d.value='';
 if(d.tagName==='INPUT')d.outerHTML=rowList(row);
 refitRow(row);row.querySelector('[name="course"]').focus();
}
// Ao abrir um pedido já feito, as turmas dizem o curso e o ano: no celular, os dois campos ficam escondidos até "Limpar escolhas".
// Durante a escolha eles não somem nem voltam: os botões mudariam de lugar no meio do toque.
function paintKnown(row){
 const on=ticked(row),fits=(row,k,c)=>c[k]&&(!val(row,k)||val(row,k)===c[k]);
 row.classList.toggle('known',Boolean(row.dataset.pick&&on.length)&&on.every(c=>fits(row,'course',c)&&fits(row,'year',c)));
}
// No celular cada linha é um cartão: fechado, mostra o resumo; aberto, os campos. No computador ficam todas abertas (request-rows.css).
function paintTop(row){
 const out=row.querySelector('.rq-top');if(!out)return;
 const dis=val(row,'discipline'),mode=val(row,'modality'),on=ticked(row),n=Number(val(row,'count'))||0,each=n+(n===1?' questão':' questões'),shared=row.dataset.shared||on.length<2&&mode!=='both';
 const where=[val(row,'course'),val(row,'year')].filter(Boolean).join(' · '),doc=row.querySelector('[name="docId"]')?.selectedOptions[0]?.text;
 out.querySelector('.rq-text').innerHTML='<b>'+esc(dis&&dis!==OTHER?dis:'Nova disciplina')+(mode==='recovery'?' <em class="ic-rec">Recuperação</em>':mode==='both'?' <em class="ic-rec">Regular e recuperação</em>':'')+'</b>'+(doc?'<small>'+esc(doc)+'</small>':'')+(where&&!(on.length&&on.every(c=>c.course&&c.year))?'<small>'+esc(where)+'</small>':'')+
  '<span class="rq-line">'+classTags(on)+'<small>'+(!on.length&&val(row,'course')?'Nenhuma turma marcada':!n?'Quantas questões?':each+(shared?'':' por turma'))+'</small></span>';
}
// Abre um cartão e fecha os outros. null: fecha todos.
export function openRow(row,{scroll=true}={}){
 for(const r of dialog.querySelectorAll('.req-item-row')){r.classList.toggle('closed',r!==row);r.querySelector('.rq-top').setAttribute('aria-expanded',String(r===row));}
 if(row&&scroll&&row.querySelector('.rq-top').offsetHeight)row.scrollIntoView({block:'start'});
}
export function stepRow(control){
 const i=control.closest('label').querySelector('input'),was=i.value;
 if(!was&&control.dataset.step!=='1')return;
 control.dataset.step==='1'?i.stepUp():i.stepDown();if(i.value!==was)for(const type of ['input','change'])i.dispatchEvent(new Event(type,{bubbles:true}));
}
const steps='<button type="button" class="rq-step less" data-action="request-step" data-step="-1" aria-label="Uma questão a menos" title="Uma a menos">−</button><button type="button" class="rq-step" data-action="request-step" data-step="1" aria-label="Uma questão a mais" title="Uma a mais">+</button>';
// A prova da linha: avisa quando ela é de um ano e as turmas são de outro e, ao editar, oferece passar as outras linhas junto.
const docSelect=row=>row.querySelector('[name="docId"]');
const alongRows=row=>row.dataset.along?[...row.closest('form').querySelectorAll('.req-item-row')].filter(x=>x!==row&&docSelect(x)&&!docSelect(x).disabled&&docSelect(x).value===row.dataset.along):[];
function paintDoc(row){
 const out=row.querySelector('.req-docnote');if(!out)return;
 const sel=docSelect(row),id=sel?.value||row.closest('form').dataset.docId,year=catalog().years.find(y=>y.id===store.data.docs.find(d=>d.id===id)?.yearId)?.name||'',plain=s=>String(s||'').trim().toLowerCase();
 const on=ticked(row),odd=year?(on.length?on:[{year:val(row,'year')}]).filter(c=>c.year&&plain(c.year)!==plain(year)):[],along=alongRows(row).length;
 const join=l=>l.join(', ').replace(/, ([^,]*)$/,' e $1'),years=join([...new Set(odd.map(c=>c.year))].sort()),names=odd.length<on.length?join(odd.map(c=>c.name)):'';
 const html=(odd.length?'<p>Esta prova é do <b>'+esc(year)+'</b>, e '+(!on.length?'o pedido é':names?esc(names)+(odd.length>1?' são':' é'):on.length>1?'as turmas marcadas são':'a turma marcada é')+' do <b>'+esc(years)+'</b>.'+(sel&&!sel.disabled?' Confira o campo Prova.':'')+'</p>':'')+
  (along?button('request-doc-all',null,along>1?'Passar também as outras '+along+' linhas para esta prova':'Passar também a outra linha para esta prova','class="mini"'):'');
 if(out.innerHTML!==html)out.innerHTML=html;out.hidden=!html;out.classList.toggle('odd',odd.length>0);
}
export function moveAllRows(control){
 const row=control.closest('.req-item-row'),to=docSelect(row).value;
 for(const x of alongRows(row)){docSelect(x).value=to;docSelect(x).dispatchEvent(new Event('change',{bubbles:true}));}
 for(const x of row.closest('form').querySelectorAll('.req-item-row')){delete x.dataset.along;paintDoc(x);}
 docSelect(row).focus();
}
export function paintSum(row){
 paintDoc(row);
 // Linha com questões que faltam e adicionais: a quantidade é a soma dos dois campos.
 const lack=row.querySelector('[name="lack"]'),count=row.querySelector('[name="count"]');
 if(lack)count.value=whole(lack)+whole(row.querySelector('[name="more"]'));
 paintTop(row);
 const out=row.querySelector('.req-sum');if(!out)return;
 const n=row.querySelectorAll('[name="cls"]:checked').length,each=Number(count.value)||0,both=val(row,'modality')==='both';
 out.textContent=!n?(val(row,'course')?'Marque ao menos uma turma.':'Marque uma a uma ou escolha o curso.'):!each&&!lack?'Falta dizer quantas questões.':row.dataset.shared?each+' no total, para a prova inteira':each+' por turma'+(both?' em cada prova':'')+' · '+each*n*(both?2:1)+' no total';
 const off=lack?Number(lack.max)-whole(lack):0;
 if(off&&n)out.textContent+='. '+(off===1?'1 que falta foi dispensada':off+' que faltam foram dispensadas')+(n>1?' em cada turma':'')+': deixa'+(off===1?'':'m')+' de contar como falta.';
}
const whole=i=>Math.min(Number(i.max),Math.max(0,Math.floor(Number(i.value)||0)));
// A quantidade começa vazia (0 em cinza), para ninguém pedir 1 questão sem querer.
// Uma linha do pedido. Num pedido novo cada linha escolhe a prova (um convite pode juntar várias provas).
export function requestRow(it={},{withDoc=true}={}){
 const docId=it.docId||doc().id,d=store.data.docs.find(x=>x.id===docId)||doc();
 const cats=categoriesOf(d),lack=splitExtra(it.items?.[0]||it).lack;
 const opt=(v,label,cur)=>'<option value="'+esc(v)+'"'+(String(cur??'')===String(v)?' selected':'')+'>'+esc(label)+'</option>';
 return '<div class="req-item-row'+(withDoc?' with-doc':'')+(lack?' has-lack':'')+'" data-item-id="'+esc(it.id||'')+'" data-doc="'+esc(docId)+'"'+(it.items?' data-ids="'+esc(JSON.stringify(Object.fromEntries(it.items.filter(x=>x.classes?.length===1).map(x=>[x.classes[0].name,x.id]))))+'"':'')+(it.items?.length===1&&it.classes?.length>1?' data-shared="1"':'')+(it.classes?.length?' data-pick="1"':'')+(it.id?' data-mode="'+(it.modality==='recovery'?'recovery':'regular')+'"':'')+'>'+
  '<button type="button" class="rq-top" data-action="request-row-open" aria-expanded="true"><span class="rq-text"></span></button>'+
  (withDoc?'<label class="req-doc">Prova<select name="docId"'+(isExtra(it.items?.[0]||it)?' disabled title="Questões adicionais ficam na mesma prova do primeiro pedido"':'')+'>'+(it.docTitle&&!store.data.docs.some(x=>x.id===docId)?opt(docId,it.docTitle,docId):'')+store.data.docs.map(x=>opt(x.id,x.title||'Sem título',docId)).join('')+'</select></label>':'')+
  '<div class="req-docnote" role="status" hidden></div>'+
  '<label class="req-course">Curso<select name="course">'+choices('courses',it)+'</select></label>'+
  '<label class="req-year">Ano<select name="year">'+choices('years',it)+'</select></label>'+
  '<label class="req-dis">Disciplina'+disciplineSelect(d,{course:it.course,year:it.year,cur:it.discipline||'',names:it.items&&it.items.length===it.classes?.length?it.classes.map(c=>c.name):[],keep:true})+'</label>'+
  // Pedido adicional que também repõe questões: um campo para cada, para dispensar só as que faltam ou só as adicionais.
  (lack?'<label class="narrow">Que faltam<span class="rq-num"><input name="lack" type="number" min="0" max="'+lack+'" value="'+lack+'" required>'+steps+'</span></label><label class="narrow">Adicionais<span class="rq-num"><input name="more" type="number" min="0" max="30" value="'+(Number(it.count)-lack)+'" required>'+steps+'</span></label><input name="count" type="hidden" value="'+esc(it.count)+'">':
  '<label class="narrow">Questões<span class="rq-num"><input name="count" type="number" min="1" max="30" value="'+esc(it.count||'')+'" placeholder="0" required>'+steps+'</span></label>')+
  '<label class="req-type">Tipo<select name="type">'+Object.entries(REQUEST_TYPES).filter(([k])=>k!=='any'||it.type==='any').map(([k,v])=>opt(k,v,it.type||'multiple_choice')).join('')+'</select></label>'+
  classBox(it,it.classes?.length?it.classes:null)+
  '<label class="req-mode">Avaliação<select name="modality">'+[['regular','Prova regular'],['recovery','Recuperação'],['both','Regular e recuperação']].map(([k,v])=>opt(k,v,it.modality||'regular')).join('')+'</select></label>'+
  '<label class="req-cat"'+(cats.length?'':' hidden')+'>Categoria na prova<select name="categoryId">'+opt('','—',it.categoryId)+cats.map(c=>opt(c.id,c.name,it.categoryId)).join('')+'</select></label>'+
  '<label class="wide">Observações<input name="notes" placeholder="assunto, nível…" value="'+esc(it.notes||'')+'"></label>'+
  button('request-del-row','close','Tirar do pedido','class="mini req-del" aria-label="Tirar esta linha" title="Tirar esta linha"')+'</div>';
}
// Para quem: os professores de Cadastros e, depois, quem tem link sem estar no cadastro. A mesma pessoa (mesmo e-mail) aparece uma vez.
const mailOf=x=>String(x?.email||'').trim().toLowerCase(),TEACHER='t:';
const teacherOf=v=>String(v).startsWith(TEACHER)?catalog().teachers.find(t=>t.id===v.slice(TEACHER.length)):null;
function peopleList(){
 const own=reqCache.invites.filter(i=>i.active!==false),sort=l=>l.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')),used=new Set();
 const teachers=catalog().teachers.filter(t=>String(t.name||'').trim()).map(t=>{const inv=mailOf(t)&&own.find(i=>mailOf(i)===mailOf(t));if(inv)used.add(inv);return {value:inv?inv.token:TEACHER+t.id,name:t.name,email:mailOf(t)};});
 return {teachers:sort(teachers),others:sort(own.filter(i=>!used.has(i)&&!teachers.some(t=>t.email&&t.email===mailOf(i))).map(i=>({value:i.token,name:i.name,email:mailOf(i)})))};
}
// Só os nomes na lista; o e-mail aparece embaixo. Nomes iguais levam o e-mail junto, para não confundir.
function peopleOptions({teachers,others}){
 const all=[...teachers,...others],twice=p=>all.filter(x=>x.name.trim().toLowerCase()===p.name.trim().toLowerCase()).length>1;
 const list=l=>l.map(p=>'<option value="'+esc(p.value)+'" data-mail="'+esc(p.email)+'">'+esc(p.name)+(twice(p)&&p.email?' – '+esc(p.email):'')+'</option>').join('');
 return (all.length>1?'<option value="">— escolha —</option>':'')+list(all)+'<option value="__new"'+(all.length?'':' selected')+'>Nova pessoa…</option>';
}
// Pessoa nova, ou professor cadastrado sem e-mail: mostra os campos para completar.
function paintPerson(form){
 const who=form.elements.who.value,t=teacherOf(who),box=form.querySelector('.new-person'),mail=form.querySelector('.who-mail');
 mail.textContent=form.elements.who.selectedOptions[0]?.dataset.mail||'';mail.hidden=!mail.textContent;
 box.hidden=who!=='__new'&&!(t&&!mailOf(t));if(box.hidden)return;
 form.elements.name.value=t?t.name:'';form.elements.email.value='';
}
// asked: pedidos para editar juntos (os em aberto viram linhas; os entregues, uma lista no fim). Nada: pedido novo.
export function showRequestForm(asked=null){
 const open=(asked||[]).filter(r=>r.status==='open'),edit=asked?open[0]||asked[0]:null,done=asked?.length>1?deliveredList(asked):'';
 const due=commonValue(open,r=>String(r.due||'').slice(0,10)),message=commonValue(open,r=>r.message),each=x=>x.mixed?' data-mixed="1"':'';
 const inv=edit&&inviteOf(edit.invite_token);
 const docOf=edit&&store.data.docs.find(x=>x.id===edit.doc_id);
 // Pedidos de provas diferentes: as linhas de cada prova juntas; o campo Prova diz qual é.
 const docs=[...new Map(open.map(r=>[r.doc_id,r.doc_title||'Avaliação sem título']))].sort((a,b)=>a[1].localeCompare(b[1],'pt-BR',{numeric:true}));
 const lines=docs.map(([id,title])=>joinRequests(open.filter(r=>r.doc_id===id)).map(it=>requestRow({...it,docId:id,docTitle:title})).join('')).join('');
 show(edit?'Editar pedido':'Novo pedido de questões','<form id="request-form" class="request-form"'+(edit?' data-edit="'+esc(open.map(r=>r.id).join())+'" data-doc-id="'+esc(edit.doc_id)+'"':'')+'>'+
  (edit?'<p class="hint">Para <b>'+esc(inv?.name||'')+'</b></p>':
  '<fieldset class="req-who"><legend>Para quem</legend><label>Pessoa<select name="who" required>'+peopleOptions(peopleList())+'</select></label><small class="who-mail" role="status" hidden></small>'+
  '<div class="new-person"><label>Nome<input name="name" autocomplete="off"></label><label>E-mail<input name="email" type="email" autocomplete="off"></label></div></fieldset>')+
  '<fieldset><legend>Questões pedidas</legend><div id="req-rows">'+(edit?lines:requestRow())+'</div>'+
  button('request-add-row','plus','Outra linha (disciplina, curso ou prova)','class="mini"')+
  '<details class="rq-help"><summary>Como funciona</summary>'+(edit?'<p class="hint">Dá para mudar o pedido enquanto a pessoa ainda não enviou; o link continua o mesmo. Em <b>Prova</b>, você passa as questões para outra prova sem precisar avisar de novo.</p>':'<p class="hint">Cada linha pode ser de uma prova diferente: a pessoa recebe tudo no mesmo link e cada prova recebe só as suas questões.</p>')+'<p class="hint">Na recuperação, o link deixa aproveitar questões da prova regular do outro turno e avisa se repetir as do mesmo turno.</p>'+'<p class="hint">A pessoa não pode mudar o tipo pedido. Os pontos são definidos na prova, depois que as questões são aprovadas.</p></details></fieldset>'+
  '<label>Mensagem (opcional)<textarea name="message" rows="2"'+each(message)+' placeholder="'+(message.mixed?'Em branco, cada pedido fica com a sua.':'Ex.: nível médio, conteúdo do 2º trimestre.')+'">'+esc(message.value)+'</textarea></label>'+
  '<label class="narrow-field">'+(due.mixed?'Prazo (em branco, cada turma fica com o seu)':'Prazo (opcional)')+'<input name="due" type="date" value="'+esc(due.value)+'"'+each(due)+'></label>'+
  '<p class="warning" role="status"></p>'+
  '<div class="account-actions"><button class="primary">'+(edit?'Salvar alterações':'Criar pedido')+'</button></div></form>',TO_REQUESTS);
 dialog.dataset.view='request-new';
 if(!asked||open.length)dialog.querySelector('#request-form .account-actions').insertAdjacentHTML('beforebegin',done);
 else dialog.querySelector('.modal-body').innerHTML='<p class="hint">Para <b>'+esc(inv?.name||'')+'</b> · '+esc(edit.doc_title)+'</p>'+done;
 const rows=[...dialog.querySelectorAll('.req-item-row')];rows.forEach(r=>{if(r.dataset.itemId)paintKnown(r);paintSum(r);});if(rows.length)openRow(rows.length===1?rows[0]:null,{scroll:false});
 if(!edit)paintPerson(dialog.querySelector('#request-form'));dialog.scrollTop=0;
 if(open.length&&!docOf)dialog.querySelector('#request-form>.warning').textContent='A avaliação deste pedido não está aberta neste navegador; as categorias não aparecem.';
}
// Escolheu o curso ou mexeu nas turmas, e nenhuma ficou marcada.
const noClass=row=>Boolean(row.querySelector('[name="cls"]')&&!ticked(row).length&&(val(row,'course')||row.dataset.pick));
// Linhas preenchidas do formulário. null: falta marcar turma.
function readRows(form){
 const rows=[...form.querySelectorAll('.req-item-row')].map(row=>{
  const v=n=>row.querySelector('[name="'+n+'"]')?.value??'';
  const lack=row.querySelector('[name="lack"]');paintSum(row);
  const item={id:row.dataset.itemId||crypto.randomUUID().slice(0,8),discipline:v('discipline').trim(),course:v('course').trim(),year:v('year').trim(),count:Math.max(1,Math.min(30,Number(v('count'))||1)),type:v('type')||'multiple_choice',categoryId:v('categoryId')||null,notes:v('notes').trim(),...(lack?{replaces:whole(lack)}:{})};
  const boxes=[...row.querySelectorAll('[name="cls"]')],on=boxes.filter(b=>b.checked).map(b=>({name:b.value,shift:b.dataset.shift,course:b.dataset.course,year:b.dataset.year}));
  return {row,docId:v('docId'),item,empty:Boolean(lack)&&!Number(v('count')),missing:noClass(row),items:splitModes(item,v('modality'),row.dataset.mode,(x,same)=>row.dataset.shared?[{...x,classes:on.map(({name,shift})=>({name,shift}))}]:splitItem(x,on,same?JSON.parse(row.dataset.ids||'{}'):{}),()=>crypto.randomUUID().slice(0,8))};
 }).filter(x=>x.item.discipline);
 return rows.some(x=>x.missing)?null:rows;
}
const shortId=()=>crypto.randomUUID().slice(0,8);
// ---- Pedido já entregue: pedir questões a mais (extra-requests.js) ----
const DELIVERED=['submitted','reviewed','correction','imported'];
export const isDelivered=r=>DELIVERED.includes(r?.status);
export const stateOfItem=(r,it)=>deliveredState(reqCache.requests,r,it,itemCounters(r,it,k=>inExam(r,k)));
// missing: já vem com a quantidade que falta em cada linha.
// rid: um pedido ou vários, separados por vírgula (os de um quadro de Aguardando).
export function editRequest(rid,missing=false){
 if(String(rid).includes(',')){showRequestForm(String(rid).split(',').map(id=>reqCache.requests.find(x=>x.id===id)).filter(Boolean));return;}
 const r=reqCache.requests.find(x=>x.id===rid);
 if(isDelivered(r)){showMoreForm(r);if(missing)for(const it of r.items||[]){const row=dialog.querySelector('.more-row[data-item="'+CSS.escape(it.id)+'"]'),n=stateOfItem(r,it).missing;if(row&&n){row.querySelector('[name="more"]').value=n;paintMore(row);}}}
 else if(r)showRequestForm([r]);
}
export const missingOf=r=>isDelivered(r)?(r.items||[]).reduce((n,it)=>n+stateOfItem(r,it).missing,0):0;
export const missingButton=(r,cls='mini')=>{const n=missingOf(r);return n?button('request-missing','plus',n===1?'Pedir a que falta':'Pedir as '+n+' que faltam','class="'+cls+'" data-id="'+esc(r.id)+'"'):'';};
// Turmas para escolher na linha entregue: as da disciplina, de qualquer curso, a da prova e as que o pedido já tem.
// Linha de um plano (várias turmas numa quantidade só): só as do curso e ano dela.
function moreClasses(r,it){
 const d=store.data.docs.find(x=>x.id===r.doc_id),cat=catalog(),name=(l,id)=>l.find(x=>x.id===id)?.name||'',course=it.course||name(cat.courses,d?.courseId),year=it.year||name(cat.years,d?.yearId);
 const list=[...(requestOptions(cat,it.classes?.length>1?{course,year,discipline:it.discipline}:{discipline:it.discipline})?.classes||[])];
 for(const c of [...(it.classes||[]),...(d?.className?[{name:d.className,shift:guessShift(d.className)||'',course,year}]:[])])if(!list.some(x=>x.name===c.name))list.push(c);
 return {list:list.sort(byClassName),here:list.filter(c=>(!course||!c.course||c.course===course)&&(!year||!c.year||c.year===year)),exam:d?.className||''};
}
function paintMore(row){
 const each=Number(row.querySelector('[name="more"]').value)||0,n=row.querySelectorAll('[name="mcls"]:checked').length,any=row.querySelector('[name="mcls"]'),both=row.querySelector('[name="mmode"]').value==='both',lines=(row.dataset.shared||!any?1:n)*(both?2:1);
 row.classList.toggle('on',each>0);
 row.querySelector('.req-sum').textContent=!each?'':any&&!n?'Marque ao menos uma turma.':row.dataset.shared||lines===1?each+' no total'+(both?' em cada prova':''):each+' por turma'+(both?' em cada prova':'')+' · '+each*lines+' no total';
}
function showMoreForm(r){
 const name=inviteOf(r.invite_token)?.name||'a pessoa',n=(k,one,many)=>k+' '+(k===1?one:many);
 show('Editar pedido','<form id="request-form" class="request-form" data-more="'+esc(r.id)+'" data-doc-id="'+esc(r.doc_id)+'">'+
  '<p class="hint"><b>'+esc(name)+'</b> já entregou · '+esc(r.doc_title)+'</p>'+
  '<fieldset><legend>Pedir mais questões</legend>'+orderedItems(r.items).map(it=>{
   const s=stateOfItem(r,it),{list,here,exam}=moreClasses(r,it),own=(it.classes||[]).map(c=>c.name),on=own.length?own:exam?[exam]:[],mode=it.modality==='recovery'?'recovery':'regular';
   return '<div class="more-row" data-item="'+esc(it.id)+'"'+(own.length>1?' data-shared="1"':'')+'><div><span class="sim-name"><b>'+esc(it.discipline||'Disciplina')+(it.modality==='recovery'?' <em class="ic-rec">Recuperação</em>':'')+'</b>'+classTags(it.classes)+'</span><small>'+
    [n(Number(it.count)||1,'pedida','pedidas'),s.gone?n(s.gone,'excluída da prova','excluídas da prova'):'',s.rejected?n(s.rejected,'rejeitada','rejeitadas'):'',s.extra?'mais '+n(s.extra,'adicional já pedida','adicionais já pedidas'):''].filter(Boolean).join(' · ')+'</small></div>'+
    '<label class="narrow">Pedir mais<span class="rq-num"><input name="more" type="number" min="0" max="30" value="0" aria-label="Pedir mais questões de '+esc(it.discipline||'Disciplina')+'">'+steps+'</span></label>'+
    (s.missing&&s.valid?'<label class="more-less"><input type="checkbox" name="less"> '+(s.missing===1?'Não repor a que falta':'Não repor as '+s.missing+' que faltam')+' (o pedido cai para '+n(Number(it.count)-s.missing,'questão','questões')+')</label>':'')+
    (!own.length&&here.length?'<label class="more-own">Turma das questões já entregues<select name="own"><option value="">— sem turma —</option>'+here.map(c=>'<option value="'+esc(c.name)+'"'+(on.includes(c.name)?' selected':'')+'>'+esc(c.name)+(SHIFTS[c.shift]?' · '+SHIFTS[c.shift]:'')+'</option>').join('')+'</select></label>':'')+
    '<div class="more-new">'+(list.length?'<div class="req-classes" role="group" aria-label="Turmas das questões a mais"><span>As questões a mais são para</span>'+list.map(c=>'<label><input type="checkbox" name="mcls" value="'+esc(c.name)+'"'+(on.includes(c.name)?' checked':'')+'> '+esc(c.name)+(SHIFTS[c.shift]?' <small class="'+esc(c.shift)+'">'+SHIFTS[c.shift]+'</small>':'')+'</label>').join('')+'</div>':'')+
     '<label>Avaliação<select name="mmode">'+[['regular','Prova regular'],['recovery','Recuperação'],['both','Regular e recuperação']].map(([k,v])=>'<option value="'+k+'"'+(k===mode?' selected':'')+'>'+v+'</option>').join('')+'</select></label><small class="req-sum" role="status"></small></div></div>';
  }).join('')+'<div id="req-rows"></div>'+button('request-add-row','plus','Outra disciplina ou turma','class="mini" data-doc="'+esc(r.doc_id)+'"')+
  '<details class="rq-help"><summary>Como funciona</summary><p class="hint">As questões já entregues não mudam. As que você pedir a mais vão para o mesmo link, e você avisa a pessoa em seguida.</p></details></fieldset>'+
  '<label>Mensagem (opcional)<textarea name="message" rows="2" placeholder="Ex.: preciso de mais uma, de nível fácil."></textarea></label>'+
  '<label class="narrow-field">Prazo (opcional)<input name="due" type="date"></label>'+
  '<p class="warning" role="status"></p><div class="account-actions"><button class="primary">Salvar</button></div></form>',TO_REQUESTS);
 dialog.dataset.view='request-new';
}
async function saveMore(form){
 const warn=form.querySelector('.warning'),btn=form.querySelector('button.primary'),data=new FormData(form);
 const r=reqCache.requests.find(x=>x.id===form.dataset.more),rows=readRows(form);if(!r)return;
 if(!rows){warn.textContent='Marque ao menos uma turma em cada linha.';openRow([...form.querySelectorAll('.req-item-row')].find(noClass));return;}
 let unmarked=false;
 const extras=[],items=(r.items||[]).map(it=>{
  const row=form.querySelector('.more-row[data-item="'+CSS.escape(it.id)+'"]'),s=stateOfItem(r,it),less=row.querySelector('[name="less"]')?.checked;
  const more=Math.min(30,Math.max(0,Math.floor(Number(row.querySelector('[name="more"]').value)||0)));
  const {list}=moreClasses(r,it),own=list.find(c=>c.name===row.querySelector('[name="own"]')?.value),picked=[...row.querySelectorAll('[name="mcls"]:checked')].map(b=>list.find(c=>c.name===b.value));
  const base=own?{...it,course:it.course||own.course||'',year:it.year||own.year||'',classes:[{name:own.name,shift:own.shift||''}]}:it;
  if(more&&list.length&&!picked.length)unmarked=true;
  if(more)extras.push(...extraItems(r,base,{count:more,classes:picked,mode:row.querySelector('[name="mmode"]').value,missing:less?0:s.missing},shortId));
  return less?{...base,count:Number(it.count)-s.missing}:base;
 });
 if(unmarked){warn.textContent='Marque ao menos uma turma para as questões a mais.';return;}
 const changed=items.some((it,i)=>it!==r.items[i]);
 extras.push(...rows.flatMap(x=>x.items).map(x=>({...x,extraOf:r.id})));
 if(!extras.length&&!changed){warn.textContent='Nada mudou. Diga quantas questões a mais você quer ou acrescente uma disciplina.';return;}
 btn.disabled=true;warn.textContent='Salvando…';
 try{
  // Primeiro o pedido adicional: se falhar, nada mudou no que já foi entregue.
  if(extras.length){
   const made=await client.createRequest({invite_token:r.invite_token,doc_id:r.doc_id,doc_title:r.doc_title||'',items:extras,message:String(data.get('message')||'').trim(),due:data.get('due')||null});
   reqCache.requests.unshift(made);
   form.querySelectorAll('[name="more"]').forEach(i=>{i.value=0;});form.querySelector('#req-rows').innerHTML='';
  }
  if(changed){const u=await client.updateRequest(r.id,{items});if(u)reqCache.requests=reqCache.requests.map(x=>x.id===r.id?{...x,...u}:x);}
  const inv=inviteOf(r.invite_token);
  if(!extras.length){ui.notice='Pedido atualizado.';paintStatus();showRequests();return;}
  if(!inv||inv.active===false){ui.centralMsg=extraTitle(extras)+': pedido feito.'+(inv?' O acesso de '+inv.name+' está cancelado: gere um link novo na aba “Links”.':'');showRequests();return;}
  ui.centralOff?.delete(inv.token);
  showInviteMail(inv.token,extraTitle(extras)+': pedido feito. Agora avise '+inv.name.split(/\s+/)[0]+':');
 }catch(e){warn.textContent=e.message;btn.disabled=false;}
}
// Pedido novo só com a prova regular: antes de criar, pergunta se a recuperação vai junto. A pergunta ocupa o lugar do botão.
const onlyRegular=rows=>{const k=x=>x.docId+'|'+x.item.discipline.toLowerCase(),rec=new Set(rows.filter(x=>x.items.some(isRecovery)).map(k));return rows.filter(x=>!rec.has(k(x)));};
function askRecovery(form,list){
 const names=[...new Set(list.map(x=>x.item.discipline))];
 form.querySelector('.rec-ask')?.remove();
 form.querySelector('.account-actions').insertAdjacentHTML('beforeend','<div class="rec-ask" role="group" aria-label="Recuperação"><p><b>Pedir também a recuperação?</b><small>'+esc(names.join(', '))+': só a prova regular foi pedida. A recuperação vai com as mesmas turmas e a mesma quantidade.</small></p>'+
  button('request-rec',null,'Não, só a regular','data-rec="0"')+button('request-rec',null,'Sim, pedir também','class="primary" data-rec="1"')+'</div>');
 form.querySelector('.rec-ask .primary').focus();
}
export function answerRecovery(control){
 const form=control.closest('form');
 if(control.dataset.rec==='1')for(const x of onlyRegular(readRows(form)||[])){x.row.querySelector('[name="modality"]').value='both';paintSum(x.row);}
 form.querySelector('.rec-ask').remove();form.dataset.rec='1';form.requestSubmit(form.querySelector('.account-actions>.primary'));
}
export async function createRequestFrom(form){
 if(form.dataset.more)return saveMore(form);
 const data=new FormData(form),warn=form.querySelector('.warning'),btn=form.querySelector('.account-actions>.primary');
 const rows=readRows(form);
 if(!rows){warn.textContent='Marque ao menos uma turma em cada linha.';openRow([...form.querySelectorAll('.req-item-row')].find(noClass));return;}
 if(!rows.length){warn.textContent='Preencha pelo menos uma disciplina.';return;}
 if(!form.dataset.edit&&!form.dataset.rec){const l=onlyRegular(rows);if(l.length){warn.textContent='';askRecovery(form,l);return;}}
 const message=String(data.get('message')||'').trim(),due=data.get('due')||null;
 btn.disabled=true;warn.textContent='Salvando…';
 try{
  if(form.dataset.edit){
   const asked=form.dataset.edit.split(',').map(id=>reqCache.requests.find(x=>x.id===id)).filter(r=>r&&r.status!=='cancelled');
   if(!asked.length||asked.some(r=>r.status!=='open')){warn.textContent='A pessoa acabou de enviar as questões. Volte e clique em Editar de novo para pedir mais.';btn.disabled=false;return;}
   if(rows.some(x=>x.empty)){warn.textContent='Uma linha ficou sem nenhuma questão. Para tirar só ela, use Tirar do pedido; para desistir de tudo, volte e use Cancelar pedido.';btn.disabled=false;return;}
   // Prazo ou mensagem diferentes em cada pedido: em branco, cada um fica com o seu.
   const keeps=n=>form.elements[n].dataset.mixed&&!data.get(n),rest={...(keeps('message')?{}:{message}),...(keeps('due')?{}:{due})};
   const {stay,split}=placeRows(rows.map(x=>({id:x.item.id,doc:x.docId,items:x.items})),asked),moved=[],titleOf=(id,r)=>store.data.docs.find(d=>d.id===id)?.title||(r?.doc_id===id?r.doc_title:'')||'';
   // Só parte do pedido vai para outra prova: ela vira outro pedido, e o rascunho não iria junto.
   const begun=split.find(x=>x.request&&x.items.some(it=>itemCounters(x.request,it).drafted));
   if(begun){warn.textContent='A pessoa já começou a escrever '+(begun.items[0].discipline||'essas questões')+'. Para não perder o que ela fez, passe todas as linhas deste pedido para a mesma prova.';btn.disabled=false;return;}
   for(const {request:r,doc:to,items} of split){
    const made=await client.createRequest({invite_token:(r||asked[0]).invite_token,doc_id:to,doc_title:titleOf(to,r),items:r?keepExtra(items,r.items):items,message:rest.message??r?.message??'',due:'due' in rest?rest.due:r?.due||null,...(r?{created_at:r.created_at}:{})});
    reqCache.requests.unshift(made);if(r)moved.push({id:r.id,to,items});
   }
   for(const {request,doc:to,items:mine} of stay){
    const items=keepExtra(mine,request.items);
    if(to!==request.doc_id){
     // Grava só se ainda está em aberto: entregue, as questões já são da prova antiga.
     const u=await client.updateOpenRequest(request.id,{items,...rest,doc_id:to,doc_title:titleOf(to,request)});
     if(!u)throw new Error('A pessoa acabou de enviar as questões, e este pedido não mudou de prova.');
     reqCache.requests=reqCache.requests.map(r=>r.id===request.id?{...r,...u}:r);moved.push({id:request.id,to,items});continue;
    }
    // Pedido que não mudou não é gravado: a pessoa pode estar enviando as questões dele agora.
    if(sameItems(items,request.items)&&Object.entries(rest).every(([k,v])=>(request[k]||'')===(v||'')))continue;
    await patchRequest(request.id,itemsPatch(items,rest));
    if(items.length)for(const x of forgetMissing(reqCache.requests,request.items,[...items,...split.filter(x=>x.request===request).flatMap(x=>x.items)]))await patchRequest(x.id,{items:x.items});
   }
   // Montado pelo simulado: a prova antiga deixa de contar as linhas que saíram dela.
   const left=(d,p)=>moved.some(m=>m.to!==d.id&&m.id===p.requestId&&m.items.some(it=>it.id===p.itemId));
   if(store.data.docs.some(d=>d.plan?.parts?.some(p=>left(d,p))))store.change(s=>{for(const d of s.docs)if(d.plan?.parts)d.plan.parts=d.plan.parts.filter(p=>!left(d,p));});
   ui.notice='Pedido atualizado. A pessoa vê a mudança no mesmo link.';paintStatus();showRequests();return;
  }
  let token=data.get('who');
  const teacher=teacherOf(token),known=teacher&&mailOf(teacher)?teacher:null;
  if(token==='__new'||teacher){
   const name=(known?known.name:String(data.get('name')||'')).trim(),email=known?mailOf(known):String(data.get('email')||'').trim().toLowerCase();
   if(!name||!/^\S+@\S+\.\S+$/.test(email)){warn.textContent='Preencha o nome e um e-mail válido.';btn.disabled=false;return;}
   if(teacher&&!known)changeCatalog(c=>{const t=c.teachers.find(x=>x.id===teacher.id);if(t)t.email=email;});// o e-mail que faltava fica no cadastro
   const existing=reqCache.invites.find(i=>i.email.toLowerCase()===email);
   if(existing)token=existing.token;
   else{const inv=await client.saveInvite({token:newToken(),name,email,created_by:client.user});reqCache.invites.push(inv);token=inv.token;}
  }
  // Um pedido por prova, todos no mesmo link da pessoa.
  const byDoc=new Map();
  for(const x of rows){const id=x.docId||doc().id;if(!byDoc.has(id))byDoc.set(id,[]);byDoc.get(id).push(...x.items);}
  for(const [docId,items] of byDoc){
   const d=store.data.docs.find(x=>x.id===docId);
   const r=await client.createRequest({invite_token:token,doc_id:docId,doc_title:d?.title||'',items,message,due});
   reqCache.requests.unshift(r);
  }
  // O pedido novo já aparece em "Falta avisar".
  const inv=inviteOf(token);
  ui.centralMsg=(byDoc.size>1?'Pedidos criados para '+byDoc.size+' provas.':'Pedido criado.')+(inv?.active===false?' O acesso de '+inv.name+' está cancelado: gere um link novo na aba “Links”.':' Agora é só avisar '+(inv?.name||'o professor')+'.');
  ui.centralOff?.delete(token);ui.centralGo='warn';showRequests();
 }catch(e){warn.textContent=e.status===409?'Já existe uma pessoa com este e-mail. Escolha-a na lista.':e.message;btn.disabled=false;}
}
// Mensagem do convite: só o que a pessoa ainda não sabe (ou, no lembrete, tudo o que falta entregar).
export function inviteMessage(token){
 const inv=inviteOf(token),link=inviteLink(location.href,token),mine=reqCache.requests.filter(r=>r.invite_token===token).map(toInvitee);
 return {inv,link,m:inviteMail(inv,mine,link,'',askedAgain),data:inviteData(inv,mine,askedAgain)};
}
let leadOf={};// a janela se redesenha ao decidir sobre um pedido não atendido: a linha de cima continua
export function showInviteMail(token,lead){
 if(!inviteOf(token))return;
 const redo=lead===undefined&&dialog.open&&dialog.dataset.view==='invite'&&leadOf.token===token;
 lead=redo?leadOf.lead:lead||'';leadOf={token,lead};
 const {inv,link,m,data}=inviteMessage(token);
 showInviteCard({title:'Convite para '+inv.name,view:'invite',to:inv.email,m,link,token,data,
  lead:(ui.sendQueue?'<p class="queue-step">Convite '+(ui.sendQueue.i+1)+' de '+ui.sendQueue.tokens.length+'</p>':'')+(lead?'<p class="req-ok">'+esc(lead)+'</p>':'')+unmetBox(token),
  hint:'O link é pessoal: mostra a '+esc(inv.name.split(/\s+/)[0])+' todos os pedidos em aberto, de todas as provas. Um pedido novo para a mesma pessoa usa o mesmo link, então basta avisá-la.'+(inv.expires_at?' Vale até '+dateBR(String(inv.expires_at).slice(0,10))+'.':''),
  tail:ui.sendQueue?button('send-next',null,ui.sendQueue.i+1<ui.sendQueue.tokens.length?'Próximo convite ('+(ui.sendQueue.i+2)+' de '+ui.sendQueue.tokens.length+')':'Concluir','class="primary"'):'',back:TO_REQUESTS});
}
// O editor abriu o e-mail ou copiou o link: o convite passa a "Enviado".
export async function markInviteSent(token){
 const inv=inviteOf(token);
 if(!inv)return;// cada envio atualiza a data: a central mostra quem já foi avisado neste simulado
 try{const u=await client.updateInvite(token,{sent_at:new Date().toISOString()});if(u){reqCache.invites=reqCache.invites.map(i=>i.token===token?u:i);forgetAgain(token);}}catch{}
}
export async function inviteRevoke(token){
 const inv=inviteOf(token);
 if(!confirm('Cancelar o acesso de '+(inv?.name||'esta pessoa')+'?\n\nO link para de funcionar na hora. As questões já enviadas continuam aqui.'))return;
 try{const u=await client.updateInvite(token,{active:false});if(u)reqCache.invites=reqCache.invites.map(i=>i.token===token?u:i);ui.notice='Acesso cancelado.';paintStatus();showRequests();}
 catch(e){alert(e.message);}
}
export async function inviteRenew(token){
 const inv=inviteOf(token);
 if(!confirm('Gerar um link novo para '+(inv?.name||'esta pessoa')+'?\n\nO link antigo para de funcionar; os pedidos continuam os mesmos.'))return;
 try{
  const fresh=newToken();
  const u=await client.updateInvite(token,{token:fresh,active:true,sent_at:null});
  if(!u)throw new Error('Pessoa não encontrada.');
  reqCache.invites=reqCache.invites.map(i=>i.token===token?u:i);
  reqCache.requests=reqCache.requests.map(r=>r.invite_token===token?{...r,invite_token:fresh}:r);
  showInviteMail(fresh,'Link novo criado: o antigo não funciona mais. Envie o novo:');
 }catch(e){alert(e.message);}
}
export function copyToClipboard(text,ok){
 navigator.clipboard?.writeText(text).then(()=>{ui.notice=ok;paintStatus();},()=>{prompt('Copie o texto:',text);});
}
export async function showRequestReview(rid){
 show('Questões recebidas','<p class="hint">Carregando as questões…</p>',TO_REQUESTS);dialog.dataset.view='request-review';
 try{
  const r=await client.getRequest(rid);
  if(!r?.submission){show('Questões recebidas','<p class="hint">Este pedido ainda não tem questões enviadas.</p>',TO_REQUESTS);return;}
  r.review??={};
  reviewCache={r,inv:inviteOf(r.invite_token)||{},mail:false};
  paintReview();
 }catch(e){show('Questões recebidas','<p class="warning">'+esc(e.message)+'</p>',TO_REQUESTS);}
}
// Questão já importada para esta prova (mesmo pedido e mesma questão): não importa de novo.
export const importedInDoc=(rid,key)=>doc().items.find(i=>i.requestInfo?.requestId===rid&&i.requestInfo?.key===key);
// A questão importada continua na prova? A repetida de outra turma vale pela que entrou no lugar dela.
export function stillInDoc(r,key){
 const v=r.review?.[key]||{};
 return Boolean(importedInDoc(r.id,key)||v.sameAs&&importedInDoc(r.id,v.sameAs)||v.questionId&&doc().items.some(i=>i.id===v.questionId));
}
const removed=(r,key)=>reviewOf(r,key)==='imported'&&r.doc_id===doc().id&&!stillInDoc(r,key);
// Separa as questões iguais pedidas em mais de uma turma: na prova a questão entra uma vez só.
// same: {chave repetida: chave da que entra (ou já entrou)}.
export function splitRepeated(r,keys){
 const rep=repeatedIn(r,withEdits(r)),same={};
 const keep=keys.filter(k=>{const o=rep[k]?.key;if(o&&(keys.includes(o)||importedInDoc(r.id,o))){same[k]=o;return false;}return true;});
 return {keep,same};
}
// Marca as repetidas como importadas, apontando para a questão que entrou.
export function markRepeated(r,rv,same,at){
 for(const [k,o] of Object.entries(same))rv[k]={...(rv[k]||{}),status:'imported',at,questionId:rv[o]?.questionId||importedInDoc(r.id,o)?.id,docId:r.doc_id,sameAs:o};
}
const canImport=(r,key)=>['pending','resubmitted','approved'].includes(reviewOf(r,key))&&!importedInDoc(r.id,key)&&r.doc_id===doc().id;
export function paintReview(){
 const {r,inv}=reviewCache;
 const keep=dialog.querySelector('.req-review')?.scrollTop||0;
 const checked=new Set([...dialog.querySelectorAll('.rq-pick:checked')].map(c=>c.value));
 const {questions,assets}=submissionToEditor({...toInvitee(r),inviteName:inv.name},withEdits(r));
 const blocks=(list,pics)=>list.map(b=>renderBlock(b,{assets:pics,diagrams:[]})).join('');
 const body=(q,pics)=>'<div class="paste-stmt">'+blocks(q.statement,pics)+'</div>'+
  (q.options.length?'<ol class="paste-opts">'+q.options.map((o,k)=>'<li class="'+(q.answer.correctOptionIds.includes(o.id)?'is-right':'')+'"><span class="letter">'+'ABCDEFGH'[k]+'</span><span>'+blocks(o.content,pics)+'</span></li>').join('')+'</ol>':'')+
  (q.answer.explanation?'<p class="hint">'+(q.type==='essay'?'Resposta esperada: ':'Resolução: ')+rich(q.answer.explanation)+'</p>':'');
 const rep=repeatedIn(r,withEdits(r));
 const card=(q,i)=>{
  const key=q.requestInfo.key,st=reviewOf(r,key),info=r.review[key]||{},inDoc=importedInDoc(r.id,key);
  const prev=previousVersion(r,key);
  let old='';
  if(prev){const it=(r.items||[]).find(x=>x.id===q.requestInfo.itemId);const o=submissionToEditor({...toInvitee(r),items:[it]},{items:[{itemId:it.id,questions:[prev.q]}],images:prev.images});if(o.questions[0])old='<details class="rq-old"><summary>Versão anterior ('+reqWhen(prev.at)+')</summary>'+body(o.questions[0],o.assets)+'</details>';}
  const btn=(a,label,cls='')=>button(a,null,label,'class="mini '+cls+'" data-key="'+esc(key)+'"');
  return '<div class="rq-card '+esc(st)+'" data-key="'+esc(key)+'">'+
   '<div class="paste-q-head">'+(canImport(r,key)?'<input type="checkbox" class="rq-pick" value="'+esc(key)+'"'+(checked.has(key)?' checked':'')+' aria-label="Selecionar para importar">':'')+
   '<b>Questão '+(i+1)+'</b><small>'+(q.type==='essay'?'discursiva':'múltipla escolha')+'</small>'+(removed(r,key)?btn('rq-import-again','Importar de novo','rq-again'):'<span class="rq-chip '+esc(st)+'">'+esc(Q_STATUS[st]||st)+'</span>')+(info.edited?'<span class="rq-chip edited" title="Editada por você em '+esc(reqWhen(info.editedAt))+'. O original continua guardado.">Editada</span>':'')+(rep[key]?'<span class="rq-chip" title="O professor usou a mesma questão nas duas turmas. Na prova ela entra uma vez só.">Igual à da '+esc(classNames(rep[key].item).join(', ')||'outra linha')+'</span>':'')+'</div>'+
   body(q,assets)+
   (info.note&&(st==='correction'||st==='resubmitted')?'<p class="rq-note"><b>Sua observação:</b> '+esc(info.note)+'</p>':'')+old+
   '<div class="rq-actions">'+
    (st==='imported'||inDoc?(inDoc?button('go-item',null,'Ir para a questão na prova','class="mini" data-id="'+esc(inDoc.id)+'"'):removed(r,key)?'<small class="hint">Excluída da prova. Também dá para restaurar pela Lixeira.</small>':'<small class="hint">Importada em '+reqWhen(info.at)+'</small>'):
     (canImport(r,key)?btn('rq-import','Importar','primary'):'')+
     (st!=='approved'&&st!=='correction'?btn('rq-approve','Aprovar'):'')+
     (st!=='rejected'&&st!=='correction'?btn('rq-reject','Rejeitar','danger'):'')+
     (st!=='correction'?btn('rq-fix','Pedir correção'):btn('rq-unfix','Desfazer pedido de correção'))+
     (st!=='correction'?btn('rq-edit','Editar'):'')+(info.edited?btn('rq-edit-undo','Voltar ao original'):''))+
   '</div>'+
   '<div class="rq-edit" hidden><label>Editar a questão (alternativas a) b) c)…, com * depois da correta; **negrito**, $equação$)<textarea rows="8" spellcheck="true">'+esc(sentQuestionText(info.edited||sentQuestions(r).find(x=>x.key===key)?.q||{}))+'</textarea></label><p class="hint">As imagens e a resposta esperada continuam as da questão enviada.</p><div class="account-actions">'+btn('rq-edit-save','Salvar edição','primary')+'</div></div>'+
   '<div class="rq-fix" hidden><label>O que precisa mudar (a pessoa vê esta observação)<textarea rows="2"></textarea></label><div class="account-actions">'+btn('rq-fix-send','Devolver para correção','primary')+'</div></div>'+
   '</div>';
 };
 const groups=orderedItems(r.items).map(it=>{
  const qs=questions.filter(q=>q.requestInfo.itemId===it.id);
  const open=qs.filter(q=>['pending','resubmitted'].includes(reviewOf(r,q.requestInfo.key))).length;
  return qs.length?'<div class="req-item-title"><h3>'+esc(itemLabelFor(it))+'</h3>'+(open>1?button('rq-approve-item','check','Aprovar todas desta disciplina','class="mini" data-item="'+esc(it.id)+'"'):'')+'</div>'+qs.map(card).join(''):'';
 }).join('');
 const fixing=sentQuestions(r).filter(x=>reviewOf(r,x.key)==='correction').length;
 const importable=sentQuestions(r).filter(x=>canImport(r,x.key)).length;
 show('Questões de '+(inv.name||'convidado'),'<div class="req-review"><p class="hint">Enviadas em '+reqWhen(r.submitted_at)+' para “'+esc(r.doc_title)+'”. Aprove, rejeite ou peça correção de cada questão. Importar coloca a questão depois da questão selecionada (ou no fim), com os pontos e a categoria do pedido; a contribuição original fica guardada.</p>'+
  (sentQuestions(r).filter(x=>['pending','resubmitted'].includes(reviewOf(r,x.key))).length>1?'<div class="rq-bulk">'+button('rq-approve-all','check','Aprovar todas as pendentes','class="mini primary"')+'<small class="hint">Revisão coletiva: aprova de uma vez as questões que ainda não foram revisadas.</small></div>':'')+
  (fixing?'<div class="rq-mail"><span>'+fixing+(fixing===1?' questão devolvida':' questões devolvidas')+' para correção. Avise '+esc((inv.name||'a pessoa').split(/\s+/)[0])+':</span>'+button('rq-mail','mail','Escrever e-mail','class="mini primary"')+'</div>':'')+
  groups+
  (r.doc_id!==doc().id?'<p class="warning">Este pedido é da avaliação “'+esc(r.doc_title)+'”. Abra essa avaliação para importar.</p>':'')+
  '</div>'+
  '<div class="rq-footer"><label class="req-bank"><input type="checkbox" id="req-bank"'+(reviewCache.bank?' checked':'')+'> Guardar também no banco de questões</label>'+
  (importable?'<div class="account-actions">'+button('rq-import-selected','download','Importar selecionadas','class="primary"')+'</div>':'')+'</div>',TO_REQUESTS);
 dialog.dataset.view='request-review';
 const box=dialog.querySelector('.req-review');if(box)box.scrollTop=keep;
}
export async function saveReview(change,message){
 const {r}=reviewCache;
 const before=structuredClone(r.review);
 change(r.review);
 for(const x of sentQuestions(r))if(r.review[x.key])r.review[x.key].itemId=x.itemId;
 const status=statusAfterReview(r);
 try{
  const u=await client.updateRequest(r.id,{review:r.review,status});
  r.status=status;
  if(u)reqCache.requests=reqCache.requests.map(x=>x.id===r.id?{...x,...u}:x);
  if(message){ui.notice=message;paintStatus();}
 }catch(e){r.review=before;alert('Não foi possível salvar a revisão: '+e.message);}
 paintNav();paintReceived();paintReview();
}
// again: volta com uma questão importada que foi excluída da prova.
export function importKeys(keys,again=false){
 const {r,inv}=reviewCache;
 keys=keys.filter(k=>canImport(r,k)||again&&removed(r,k));
 if(!keys.length)return;
 const {keep,same}=splitRepeated(r,keys),nSame=Object.keys(same).length;
 if(!keep.length){saveReview(rv=>markRepeated(r,rv,same,new Date().toISOString()),'Esta questão já está na prova: veio igual de outra turma e não entrou de novo.');return;}
 const {questions,assets}=submissionToEditor({...toInvitee(r),inviteName:inv.name,inviteEmail:inv.email,submittedAt:r.submitted_at},withEdits(r),{only:keep});
 const toBank=dialog.querySelector('#req-bank')?.checked;
 reviewCache.bank=toBank;
 const current=item();
 if(ui.inline)finishInline({silent:true});
 store.change(s=>{
  const d=s.docs.find(x=>x.id===s.active);
  s.assets??=[];
  const used=new Set(questions.flatMap(q=>[...q.statement,...q.options.flatMap(o=>o.content)]).filter(b=>b.type==='image').map(b=>b.assetId));
  s.assets.push(...assets.filter(a=>used.has(a.id)));
  d.items.splice(insertAt(d.items,current?.id),0,...oneColumn(d,questions));
  if(toBank){
   s.bank??=[];
   for(const q of questions){
    const copy=freshItem(q),cat=q.categoryId?categoryById(d,q.categoryId):null;
    delete copy.categoryId;delete copy.requestInfo;
    copy.bankMeta={savedAt:new Date().toISOString(),from:d.title,by:inv.name||'',category:cat?{name:cat.name,color:cat.color}:null};
    s.bank.unshift(copy);
   }
  }
 });
 ui.selected=questions[0].id;
 render();
 const at=new Date().toISOString();
 saveReview(rv=>{for(const q of questions)rv[q.requestInfo.key]={...(rv[q.requestInfo.key]||{}),status:'imported',at,questionId:q.id,docId:r.doc_id};markRepeated(r,rv,same,at);},
  questions.length+(questions.length===1?' questão importada':' questões importadas')+' de '+(inv.name||'convidado')+'.'+(nSame?' '+nSame+(nSame===1?' era igual à de outra turma e não entrou de novo.':' eram iguais às de outra turma e não entraram de novo.'):''));
}
export function showCorrectionMail(){
 const {r,inv}=reviewCache;
 const link=inviteLink(location.href,r.invite_token);
 const m=correctionMail(inv,{...r,docTitle:r.doc_title},link);
 const gmail='https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(inv.email||'')+'&su='+encodeURIComponent(m.subject)+'&body='+encodeURIComponent(m.body);
 setMail({token:r.invite_token,m,to:inv.email||'',html:'',mark:false});
 show('Avisar sobre a correção','<div class="invite-mail">'+autoButton()+'<label>Para<input readonly value="'+esc(inv.email||'')+'"></label><label>Assunto<input readonly value="'+esc(m.subject)+'"></label><label>Mensagem<textarea readonly rows="11" id="invite-body">'+esc(m.body)+'</textarea></label>'+
  '<div class="account-actions"><a class="button primary" href="'+esc(gmail)+'" target="_blank" rel="noopener">'+icon('mail')+'<span>Abrir no Gmail</span></a><a class="button" href="'+esc(m.mailto)+'">Outro programa de e-mail</a>'+button('copy-invite',null,'Copiar mensagem')+'</div></div>',['rq-back','Voltar às questões recebidas']);
 dialog.dataset.view='invite';
}
// Grava num pedido e guarda aqui o que o servidor devolveu.
export async function patchRequest(id,change){
 const u=await client.updateRequest(id,change);
 if(u)reqCache.requests=reqCache.requests.map(r=>r.id===id?{...r,...u}:r);
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initRequestsDialog(){
 // Ordem automática ligada: as setas ficam apagadas (a ordem é escolhida ao organizar).
 get('#dialog').addEventListener('change',e=>{if(e.target.name==='autoOrder')e.target.closest('form').querySelector('.cat-order')?.classList.toggle('auto',e.target.checked);});
 // Mexeu no pedido: a pergunta da recuperação sai e volta a ser feita ao criar.
 get('#dialog').addEventListener('input',e=>{const form=e.target.closest('#request-form');if(form){delete form.dataset.rec;form.querySelector('.rec-ask')?.remove();}});
 get('#dialog').addEventListener('change',e=>{
  const form=e.target.closest('#request-form');if(!form)return;
  if(e.target.name==='who')paintPerson(form);
  const row=e.target.closest('.req-item-row');
  // Trocou a prova da linha: as categorias passam a ser as daquela prova.
  if(e.target.name==='docId'&&row){
   if(form.dataset.edit)row.dataset.along=row.dataset.doc;
   row.dataset.doc=e.target.value;
   const d=store.data.docs.find(x=>x.id===e.target.value),cats=categoriesOf(d||{});
   const box=row.querySelector('.req-cat');box.hidden=!cats.length;
   box.querySelector('select').innerHTML='<option value="">—</option>'+cats.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('');
  }
  if(row)paintSum(row);
  const more=e.target.closest('.more-row');
  if(more){
   // A turma das entregues também vale para as novas, até a pessoa marcar outras.
   if(e.target.name==='own'&&!more.dataset.pick)for(const b of more.querySelectorAll('[name="mcls"]'))b.checked=b.value===e.target.value;
   if(e.target.name==='mcls')more.dataset.pick='1';
   paintMore(more);return;
  }
  if(e.target.name==='discipline'&&e.target.value===OTHER){
   const box=document.createElement('input');box.name='discipline';box.required=true;box.maxLength=80;box.placeholder='Nome da disciplina';
   e.target.replaceWith(box);box.focus();return;
  }
  // Disciplina com o mesmo nome de uma categoria da prova: já escolhe a categoria.
  if(e.target.name==='discipline'&&row){
   const d=rowDoc(row),sel=row.querySelector('[name="categoryId"]');
   const cat=categoriesOf(d).find(c=>c.name.trim().toLowerCase()===e.target.value.trim().toLowerCase());
   if(sel&&cat&&!sel.value)sel.value=cat.id;
  }
  // Prova, curso, ano, disciplina ou turma: as listas dos outros campos acompanham.
  if(row&&['docId','course','year','discipline','cls'].includes(e.target.name)){
   const n=e.target.name;refitRow(row,n);if(n==='discipline')row.querySelector('select[name="discipline"]')?.focus();
  }
 });
 // Desistiu de digitar outra disciplina (campo vazio): a lista volta.
 // Campo com erro dentro de um cartão fechado: abre o cartão, senão o aviso não teria onde aparecer.
 get('#dialog').addEventListener('invalid',e=>{const row=e.target.closest('.req-item-row.closed');if(row&&!dialog.querySelector('.req-item-row:not(.closed) :invalid'))openRow(row);},true);
 get('#dialog').addEventListener('focusout',e=>{const t=e.target;if(t.matches?.('#request-form input[name="discipline"]')&&!t.value.trim()&&t.isConnected)setTimeout(()=>{if(t.isConnected&&document.activeElement!==t){const row=t.closest('.req-item-row');t.outerHTML=rowList(row);refitRow(row);}});});
}
