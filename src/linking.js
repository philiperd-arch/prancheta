// Regras de vinculação e contas de cobertura dos simulados com várias turmas.
// É o único lugar da interface com estas regras: o portal do professor, a Matriz de Cobertura, a Gestão de
// Pendências e a montagem das provas usam as funções daqui. O servidor confere de novo, com as mesmas regras
// (funções sim__compat e sim__link do supabase.sql); tests/simulados-sql.test.js compara as duas.
//
// Dados (formato que o servidor devolve em sim_load e collab_get):
//   exams:[{id,simuladoId,className,course,year,shift,modality,status,docId}]      uma prova de uma turma
//   requests:[{id,simuladoId,examId,disciplineId,discipline,count,invite,teacher,due}]  o que foi pedido
//   questions:[{id,code,disciplineId,status,hash,content,…}]                        a questão, uma vez só
//   links:[{id,simuladoId,questionId,requestId,examId}]                             onde ela é usada

import {dayOf} from './clock.js';
import {KINDS} from './question-text.js';
// Turnos da escola: só estes dois aparecem para escolher. N e I ficam só como nome, para algum registro antigo não sair sem turno.
export const SHIFTS=Object.assign(Object.create({N:'Noturno',I:'Integral'}),{M:'Matutino',V:'Vespertino'});
export const MODALITIES={regular:'Regular',recovery:'Recuperação'};
export const SHORT_MODALITY={regular:'Reg.',recovery:'Rec.'};
// Situação da questão.
export const QUESTION_STATUS={draft:'Em elaboração',sent:'Aguardando revisão',changes:'Ajustes solicitados',approved:'Aprovada'};
// Situação de uma célula da matriz (disciplina × avaliação).
export const CELL_STATUS={none:'Não se aplica',pending:'Pendente',draft:'Em elaboração',sent:'Aguardando revisão',changes:'Ajustes solicitados',approved:'Aprovada',conflict:'Repetição indevida'};

// Regra única: turno igual pede modalidade igual; turno diferente pede modalidade diferente.
export const compatible=(a,b)=>(a.shift===b.shift)===(a.modality===b.modality);
export function incompatibility(a,b){
 if(compatible(a,b))return '';
 if(a.shift===b.shift)return 'A mesma questão não pode estar na prova regular e na recuperação do mesmo turno.';
 return a.modality==='regular'?'A mesma questão não pode estar em provas regulares de turnos diferentes.':'A mesma questão não pode estar em recuperações de turnos diferentes.';
}
export const examName=e=>e?e.className+' – '+(e.modality==='recovery'?'Recuperação':'Prova (Regular)'):'';
export const shortExam=e=>e?e.className+' '+SHORT_MODALITY[e.modality]:'';
// Nome da questão no simulado: 1 → Q-A, 26 → Q-Z, 27 → Q-AA.
export function questionCode(n){
 let s='';for(let k=Number(n)||0;k>0;k=Math.floor((k-1)/26))s=String.fromCharCode(65+(k-1)%26)+s;
 return s?'Q-'+s:'Q-?';
}

// Índices para não procurar nas listas a cada célula.
export function indexData(data){
 const map=list=>new Map((list||[]).map(x=>[x.id,x]));
 const by=(list,key)=>{const m=new Map();for(const x of list||[]){if(!m.has(x[key]))m.set(x[key],[]);m.get(x[key]).push(x);}return m;};
 return {data,exams:map(data.exams),requests:map(data.requests),questions:map(data.questions),byRequest:by(data.links,'requestId'),byQuestion:by(data.links,'questionId'),byExam:by(data.links,'examId')};
}
// Mesma questão: a própria ou uma cópia com o mesmo conteúdo (a assinatura vem do servidor).
export const sameQuestion=(a,b)=>Boolean(a&&b&&(a.id===b.id||(a.hash&&a.hash===b.hash)));

// Tipo de questão pedido. Fica nas observações da solicitação, numa linha "Tipo: Dissertativa"; '' = quem pediu não definiu.
const TYPE_LINE=/^Tipo: (.+)$/m;
export const requestType=r=>{const name=String(r?.notes||'').match(TYPE_LINE)?.[1]?.trim();return Object.keys(KINDS).find(k=>KINDS[k]===name)||'';};
export const notesWithType=(notes,type)=>[KINDS[type]&&'Tipo: '+KINDS[type],String(notes||'').replace(TYPE_LINE,'').trim()].filter(Boolean).join('\n');

// Pode atribuir esta questão a esta solicitação? Devolve o motivo do impedimento ou ''.
export function linkProblem(ix,question,request){
 const exam=ix.exams.get(request.examId);
 if(!exam)return 'Avaliação não encontrada.';
 if(exam.status==='final')return 'Esta avaliação já foi finalizada.';
 if(question.disciplineId!==request.disciplineId)return 'A questão é de outra disciplina.';
 const type=requestType(request);
 if(type&&question.content?.type&&question.content.type!==type)return 'O pedido é de questão do tipo '+KINDS[type]+'.';
 const here=ix.byExam.get(exam.id)||[];
 if(here.some(l=>l.questionId===question.id))return 'A questão já está nesta avaliação.';
 if(here.some(l=>sameQuestion(question,ix.questions.get(l.questionId))))return 'Uma cópia desta questão já está nesta avaliação.';
 if((ix.byRequest.get(request.id)||[]).length>=request.count)return 'Esta solicitação já tem todas as questões pedidas.';
 for(const l of ix.data.links){
  if(l.simuladoId!==request.simuladoId)continue;
  const other=ix.questions.get(l.questionId);
  if(!sameQuestion(question,other))continue;
  const at=ix.exams.get(l.examId),why=at&&incompatibility(at,exam);
  if(why)return why+' Já usada em '+examName(at)+(other.id===question.id?'':' (cópia '+(other.code||'')+')')+'.';
 }
 return '';
}

// Vínculos em conflito (por mudança de conteúdo, de turno etc.): Map do id do vínculo → [{reason, links}].
export function findConflicts(ix){
 const out=new Map(),add=(l,reason,with_)=>{if(!out.has(l.id))out.set(l.id,[]);out.get(l.id).push({reason,links:[l.id,...(with_?[with_.id]:[])]});};
 const groups=new Map();
 for(const l of ix.data.links){
  const q=ix.questions.get(l.questionId),r=ix.requests.get(l.requestId);
  if(q&&r&&q.disciplineId!==r.disciplineId)add(l,'A questão é de outra disciplina.');
  const key=l.simuladoId+'|'+(q?.hash||l.questionId);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(l);
 }
 for(const list of groups.values())for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
  const a=ix.exams.get(list[i].examId),b=ix.exams.get(list[j].examId);
  if(!a||!b)continue;
  const why=a.id===b.id?'A mesma questão ocupa duas vagas nesta avaliação.':incompatibility(a,b);
  if(why){add(list[i],why+' Também em '+examName(b)+'.',list[j]);add(list[j],why+' Também em '+examName(a)+'.',list[i]);}
 }
 return out;
}

// ---------- Cobertura ----------
const pct=(n,total)=>total?Math.round(n/total*1000)/10:0;
export const percent=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%';
// Uma solicitação: quantas questões pedidas, atribuídas (válidas) e aprovadas, e a situação da célula.
export function requestCell(ix,request,conflicts){
 // Avaliação finalizada: vale a versão guardada na finalização, mesmo que a questão volte a ser editada depois.
 const final=ix.exams.get(request.examId)?.status==='final';
 const links=(ix.byRequest.get(request.id)||[]).map(l=>({link:l,question:ix.questions.get(l.questionId),conflicts:final?[]:conflicts.get(l.id)||[]})).filter(x=>x.question);
 const valid=links.filter(x=>!x.conflicts.length),approved=final?valid.length:valid.filter(x=>x.question.status==='approved').length;
 const has=s=>links.some(x=>x.question.status===s);
 const status=final&&links.length?'approved':valid.length<links.length?'conflict':!links.length?'pending':has('changes')?'changes':has('draft')?'draft':has('sent')?'sent':valid.length<request.count?'pending':'approved';
 return {request,links,wanted:request.count,assigned:Math.min(valid.length,request.count),approved:Math.min(approved,request.count),missing:Math.max(0,request.count-links.length),status,coverage:pct(valid.length,request.count),approval:pct(approved,request.count)};
}
const sum=(cells,k)=>cells.reduce((n,c)=>n+c[k],0);
export function coverage(cells){
 const wanted=sum(cells,'wanted'),assigned=sum(cells,'assigned'),approved=sum(cells,'approved');
 return {wanted,assigned,approved,pending:wanted-assigned,coverage:pct(assigned,wanted),approval:pct(approved,wanted),conflicts:cells.filter(c=>c.status==='conflict').length};
}
// Pronta: tudo aprovado e nenhum conflito.
export const examReady=cells=>{const c=coverage(cells);return c.wanted>0&&c.approved===c.wanted&&!c.conflicts;};
export function buildMatrix(data){
 const ix=indexData(data),conflicts=findConflicts(ix),cells=new Map();
 for(const r of data.requests)cells.set(r.id,requestCell(ix,r,conflicts));
 const at=new Map();for(const c of cells.values())at.set(c.request.disciplineId+'|'+c.request.examId,c);
 return {ix,conflicts,cells:[...cells.values()],cellOf:(disciplineId,examId)=>at.get(disciplineId+'|'+examId)||null,examCells:examId=>[...cells.values()].filter(c=>c.request.examId===examId)};
}
// Números do topo, só com as solicitações que passaram pelos filtros.
export function summary(matrix,cells=matrix.cells){
 const exams=[...new Set(cells.map(c=>c.request.examId))].map(id=>({exam:matrix.ix.exams.get(id),cells:cells.filter(c=>c.request.examId===id)})).filter(x=>x.exam);
 const questions=new Map(cells.flatMap(c=>c.links.map(x=>[x.question.id,x.question]))),qs=[...questions.values()];
 const count=s=>qs.filter(q=>q.status===s).length,ready=exams.filter(x=>x.exam.status==='final'||examReady(x.cells)).length,none=exams.filter(x=>x.exam.status!=='final'&&!coverage(x.cells).assigned).length;
 return {...coverage(cells),exams:exams.length,regular:exams.filter(x=>x.exam.modality==='regular').length,recovery:exams.filter(x=>x.exam.modality==='recovery').length,ready,empty:none,ongoing:exams.length-ready-none,unique:qs.length,draft:count('draft'),sent:count('sent'),changes:count('changes'),approvedQuestions:count('approved')};
}
// Pendências por professor: a mesma conta da matriz, agrupada por quem entrega.
export function byTeacher(cells){
 const m=new Map();
 for(const c of cells){const k=c.request.invite||'';if(!m.has(k))m.set(k,{invite:k,name:c.request.teacher||'Sem professor',cells:[]});m.get(k).cells.push(c);}
 return [...m.values()].map(t=>{
  const qs=new Map(t.cells.flatMap(c=>c.links.map(x=>[x.question.id,x.question])));
  return {...t,...coverage(t.cells),unique:qs.size,sent:[...qs.values()].filter(q=>q.status==='sent').length,changes:[...qs.values()].filter(q=>q.status==='changes').length,due:t.cells.filter(c=>c.assigned<c.wanted).map(c=>c.request.due).filter(Boolean).sort()[0]||''};
 }).sort((a,b)=>a.coverage-b.coverage||a.name.localeCompare(b.name,'pt-BR'));
}
export const overdue=(due,today=dayOf())=>Boolean(due)&&String(due).slice(0,10)<today;
