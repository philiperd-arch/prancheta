// Área de simulados com várias turmas (Matriz de Cobertura): dados, filtros e ajudantes que as telas dividem.
// Tudo vem do servidor (sim_load) e toda conta sai de linking.js, então as telas mostram sempre os mesmos números.
import {byName} from '../class-order.js';
import {listClosed,listOpen} from '../select-menu.js';
import {ZONE,dayOf} from '../clock.js';
import {client,store,ui} from './core.js';
import {esc} from '../render.js';
import {icon} from '../icons.js';
import {classOrder} from '../simulado.js';
import {inviteLink,newToken,dateBR} from '../requests.js';
import {CELL_STATUS,QUESTION_STATUS,buildMatrix,examReady,overdue,percent,questionCode,sameQuestion} from '../linking.js';
import {catalog} from './exam-plan.js';
import {loadRequests,reqCache} from './requests-dialog.js';
import {showInviteCard} from './invite-view.js';

export const NO_FILTER={course:'',year:'',shift:'',className:'',discipline:'',modality:'',status:'',teacher:'',due:'',quick:'all'};
export const S={open:false,view:'home',list:null,simId:'',data:null,m:null,filters:{...NO_FILTER},group:'shift',tab:'class',more:false,sel:null,drawer:null,notice:{text:'',kind:''},busy:false,error:'',setup:null,folds:new Map(),examTab:'',legend:false,bank:null,bankFilter:{q:'',discipline:'',level:'',type:'',use:''}};
// sim-area.js diz aqui como redesenhar.
export const paint={all:()=>{},main:()=>{},drawer:()=>{},notice:()=>{}};
export const api=(name,args)=>client.rpc(name,args);
export const act=(name,symbol,text,attrs='')=>'<button type="button" data-sa="'+name+'" '+attrs+'>'+(symbol?icon(symbol):'')+(text?'<span>'+text+'</span>':'')+'</button>';
export const opt=(v,text,cur)=>'<option value="'+esc(v)+'"'+(String(v)===String(cur??'')?' selected':'')+'>'+esc(text)+'</option>';
export const ICONS={none:'minus',pending:'close',draft:'pencil',sent:'history',changes:'undo',approved:'circleCheck',conflict:'warning'};
// Botão só com ícone: o nome aparece ao passar o mouse ou segurar o dedo (tips.js). tip: descrição mais longa.
export const actIcon=(name,symbol,text,attrs='',tip=text,tone='')=>act(name,symbol,text,'class="icon-only'+(tone?' '+tone:'')+'" data-tip="'+esc(tip)+'" '+attrs);
// Abas com a quantidade de cada uma. list: [chave, nome, quantidade, cor do número, descrição].
export const countTabs=(name,list,on,label)=>'<div class="ic-tabs" role="tablist" aria-label="'+label+'">'+list.map(([k,n,count,tone='plain',tip=''])=>'<button type="button" role="tab" data-sa="'+name+'" data-k="'+k+'" aria-selected="'+(k===on)+'"'+(tip?' data-tip="'+esc(tip)+'"':'')+'><span>'+n+'</span>'+(count==null?'':'<b class="'+(count?tone:'plain')+'">'+count+'</b>')+'</button>').join('')+'</div>';
export const chip=s=>'<span class="st '+s+'">'+icon(ICONS[s])+(CELL_STATUS[s]||QUESTION_STATUS[s])+'</span>';
export const meter=(value,text=percent(value))=>'<span class="sa-meter"><i><b style="width:'+Math.min(100,value)+'%"></b></i><em>'+text+'</em></span>';
export const when=iso=>iso?new Date(iso).toLocaleString('pt-BR',{timeZone:ZONE,dateStyle:'short',timeStyle:'short'}):'';
export {dateBR};
export function say(text,kind='ok'){S.notice={text,kind};paint.notice();}

export function adopt(data){
 S.data=data;
 if(!data){S.m=null;return;}
 for(const q of data.questions)q.code=questionCode(q.seq);
 S.m=buildMatrix(data);
 if(S.sel&&!data.requests.some(r=>r.id===S.sel.requestId)&&S.sel.requestId)S.sel=null;
}
export async function loadList(){S.list=await api('sim_list');if(!S.list.some(s=>s.id===S.simId))S.simId=S.list[0]?.id||'';}
export async function loadData(){const id=S.simId,d=id?await api('sim_load',{p_simulado:id}):null;if(id===S.simId)adopt(d);}
export async function change(job,ok=''){
 if(S.busy)return false;
 S.busy=true;paint.notice();
 let error=null;
 try{await job();}catch(e){error=e;}
 try{await loadData();}catch{}
 S.busy=false;S.notice=error?{text:error.message,kind:'error'}:{text:ok,kind:'ok'};
 if(listOpen()){paint.notice();await listClosed();}
 if(!S.busy)paint.all();
 return error?(S.lastError=error,false):true;
}
// ---------- Filtros ----------
const uses=q=>(S.m.ix.byQuestion.get(q.id)||[]).length;
export const shared=c=>c.links.some(x=>uses(x.question)>1);
export const doubtsOf=id=>(S.data?.doubts||[]).filter(d=>d.a===id||d.b===id);
const QUICK={all:()=>true,todo:c=>c.status!=='approved'||c.missing>0,sent:c=>c.links.some(x=>x.question.status==='sent'),changes:c=>c.links.some(x=>x.question.status==='changes'),conflict:c=>c.status==='conflict'||c.links.some(x=>doubtsOf(x.question.id).length)};
export const ready=examId=>S.m.ix.exams.get(examId)?.status==='final'||examReady(S.m.examCells(examId));
export function visible(){
 const f=S.filters,ix=S.m.ix;
 const examOk=e=>(!f.course||e.course===f.course)&&(!f.year||e.year===f.year)&&(!f.shift||e.shift===f.shift)&&(!f.className||e.className===f.className)&&(!f.modality||e.modality===f.modality);
 const week=dayOf(Date.now()+7*864e5);
 const byCell=Boolean(f.status||f.teacher||f.due||f.quick!=='all');
 const cellOk=c=>(!f.discipline||c.request.disciplineId===f.discipline)&&(!f.status||c.status===f.status)&&(!f.teacher||(c.request.invite||'none')===f.teacher)&&
  (!f.due||(f.due==='late'?overdue(c.request.due)&&c.assigned<c.wanted:f.due==='week'?c.request.due&&!overdue(c.request.due)&&c.request.due<=week:!c.request.due))&&(QUICK[f.quick]||QUICK.all)(c);
 let exams=S.data.exams.filter(examOk).sort(byClass());
 const ids=new Set(exams.map(e=>e.id)),cells=S.m.cells.filter(c=>ids.has(c.request.examId)&&cellOk(c));
 if(byCell||f.discipline)exams=exams.filter(e=>cells.some(c=>c.request.examId===e.id));
 const order=catalog().disciplines.map(d=>d.id),pos=id=>{const i=order.indexOf(id);return i<0?999:i;};
 const names=new Map((byCell||f.discipline?cells:S.m.cells.filter(c=>ids.has(c.request.examId))).map(c=>[c.request.disciplineId,c.request.discipline]));
 return {exams,cells,hit:new Set(cells.map(c=>c.request.id)),byCell,disciplines:[...names].map(([id,name])=>({id,name})).sort((a,b)=>pos(a.id)-pos(b.id)||a.name.localeCompare(b.name,'pt-BR')),ix};
}
// Avaliações na ordem alfabética das turmas; a prova regular antes da recuperação.
export const byClass=()=>(a,b)=>classOrder(a,b)||(a.modality===b.modality?0:a.modality<b.modality?1:-1);
export const quickCount=k=>S.m.cells.filter(QUICK[k]).length;
// Células que usam a questão escolhida (ou uma cópia idêntica) e células em conflito com ela.
export function marks(){
 const same=new Set(),clash=new Set(),q=S.sel?.questionId&&S.m.ix.questions.get(S.sel.questionId);
 if(q)for(const l of S.data.links)if(sameQuestion(q,S.m.ix.questions.get(l.questionId)))same.add(l.requestId);
 const cell=S.sel&&S.m.cells.find(c=>c.request.id===S.sel.requestId);
 const links=new Map(S.data.links.map(l=>[l.id,l]));
 for(const x of cell?.links||[])for(const k of x.conflicts)for(const id of k.links)clash.add(links.get(id)?.requestId);
 return {same,clash};
}
// ---------- Professores e convites ----------
export function people(){
 const out=reqCache.invites.map(i=>({value:i.token,name:i.name,email:i.email,invite:i})),known=new Set(out.map(p=>p.email.toLowerCase()));
 for(const t of catalog().teachers)if(!known.has((t.email||'').toLowerCase()))out.push({value:'t:'+t.id,name:t.name+(t.email?'':' (sem e-mail)'),email:t.email||'',teacher:t});
 return out.filter(p=>p.name).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
}
export const personOf=t=>{const i=reqCache.invites.find(x=>x.email.toLowerCase()===(t?.email||'').toLowerCase());return i?i.token:t?'t:'+t.id:'';};
// Garante o convite (link pessoal) de quem foi escolhido e devolve a chave dele.
export async function ensureInvite(value){
 if(!value)return '';
 if(value.startsWith('t:')){
  const t=catalog().teachers.find(x=>'t:'+x.id===value),email=(t?.email||'').trim().toLowerCase();
  if(!/^\S+@\S+\.\S+$/.test(email))throw Error('Cadastre o e-mail de '+(t?.name||'todos os professores')+' em Cadastros → Professores.');
  const old=reqCache.invites.find(i=>i.email.toLowerCase()===email);
  if(old)return ensureInvite(old.token);
  const inv=await client.saveInvite({token:newToken(),name:t.name,email,created_by:client.user});
  reqCache.invites.push(inv);return inv.token;
 }
 const inv=reqCache.invites.find(i=>i.token===value);
 if(inv?.active!==false)return value;
 // Acesso revogado antes: ganha um link novo (o antigo continua sem funcionar).
 const u=await client.updateInvite(value,{token:newToken(),active:true,sent_at:null});
 if(!u)throw Error('Convite não encontrado.');
 reqCache.invites=reqCache.invites.map(i=>i.token===value?u:i);
 return u.token;
}
export const refreshPeople=()=>loadRequests();
// Mensagem com o link pessoal: convite na primeira vez, lembrete depois. Nada é enviado sem a pessoa clicar.
export function showTeacherMail(token){
 const inv=reqCache.invites.find(i=>i.token===token);if(!inv)return say('Escolha um professor para esta solicitação.','error');
 const cells=S.m.cells.filter(c=>c.request.invite===token),todo=cells.filter(c=>c.missing>0||c.links.some(x=>['draft','changes'].includes(x.question.status)));
 const by=new Map();for(const c of todo.length?todo:cells){const k=c.request.discipline;if(!by.has(k))by.set(k,[]);by.get(k).push(c);}
 const lines=['Olá, '+inv.name.split(/\s+/)[0]+'!','',todo.length?'Estas questões do '+S.data.simulado.title+' ainda estão pendentes:':'Suas questões do '+S.data.simulado.title+' foram recebidas. Obrigado!',''];
 if(todo.length)for(const [name,list] of by){
  lines.push('• '+name);
  for(const c of list){const e=S.m.ix.exams.get(c.request.examId);lines.push('   – '+e.className+' '+(e.modality==='recovery'?'Recuperação':'Regular')+': '+(c.missing?c.missing+(c.missing===1?' questão':' questões')+' a fazer':'em elaboração ou com ajuste pedido')+(c.request.due?' (até '+dateBR(c.request.due)+')':''));}
 }
 lines.push('','Pelo link abaixo você escreve as questões, vê a prévia e escolhe em quais turmas usar. Uma mesma questão pode atender várias turmas. O link é individual e não exige senha:','',inviteLink(location.href.split('#')[0],token),'','Por favor, não repasse o link.');
 // No cartão, um bloco por curso, ano e disciplina, com uma linha por turma.
 const rows=new Map(),list=todo.length?todo:cells,one=new Set(list.map(c=>c.request.due||'')).size<2;
 for(const c of list){const e=S.m.ix.exams.get(c.request.examId),k=[e.course,e.year,c.request.discipline].join('|'),count=todo.length?c.missing:c.wanted;if(!rows.has(k))rows.set(k,{discipline:c.request.discipline,where:[e.course,e.year].filter(Boolean).join(' · '),count:0,lines:[]});const r=rows.get(k);r.count+=count;r.lines.push({classes:[{name:e.className,shift:e.shift}],recovery:e.modality==='recovery',count,label:count?'':'em ajuste',due:one?'':c.request.due||''});}
 for(const r of rows.values())r.lines.sort((a,b)=>a.recovery-b.recovery||byName(a.classes[0].name,b.classes[0].name));
 const total=[...rows.values()].reduce((n,r)=>n+r.count,0),title=S.data.simulado.title,link=inviteLink(location.href.split('#')[0],token);
 const data={name:inv.name,title,total,done:!todo.length,reminder:Boolean(inv.sent_at),dues:list.map(c=>c.request.due),cards:[{title,note:list.length>1&&todo.length?'Uma mesma questão pode servir para mais de uma turma. O link mostra em quais.':'',rows:[...rows.values()]}]};
 const body=lines.join('\n'),subject=title+' – questões',enc=encodeURIComponent;
 showInviteCard({title:(inv.sent_at?'Lembrete':'Convite')+' para '+inv.name,view:'sim-mail',to:inv.email,link,token,data,m:{subject,body,mailto:'mailto:'+enc(inv.email)+'?subject='+enc(subject)+'&body='+enc(body)}});
}
export {catalog,reqCache,store,ui,client,esc,icon};
