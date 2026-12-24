// Central do simulado: etapas, convites, sugestão de vínculos, conferência de gabaritos e contas dos resultados.
// Só contas (nada de tela): tests/central.test.js.
import {coverage,indexData,linkProblem} from './linking.js';
import {docVersions} from './assembly.js';
import {standardize,toEditorQuestion} from './question-text.js';

const share=(n,total)=>total?Math.round(n/total*100):0;

// ---------- Convites ----------
// Situação de cada professor neste simulado. since: quando o simulado foi criado (um envio anterior não conta).
export const INVITE_STATUS={none:'Sem professor',revoked:'Acesso revogado',unsent:'Convite não enviado',sent:'Ainda não abriu',opened:'Abriu, não começou',started:'Em andamento',done:'Entregou tudo'};
export function inviteStatus(teacher,invite,questions,since=''){
 if(!teacher.invite)return 'none';
 if(invite?.active===false)return 'revoked';
 const after=iso=>Boolean(iso)&&(!since||Date.parse(iso)>=Date.parse(since));
 if(teacher.cells.every(c=>!c.missing&&c.links.every(x=>['sent','approved'].includes(x.question.status))))return 'done';
 if(teacher.cells.some(c=>c.links.length)||questions.some(q=>q.owner===teacher.invite))return 'started';
 return after(invite?.last_access_at)?'opened':after(invite?.sent_at)?'sent':'unsent';
}

// ---------- Passos e próximo passo ----------
const count=(n,one,many)=>n+' '+(n===1?one:many);
// states: Map da avaliação → situação da prova no editor (examStage); ready: avaliações com tudo aprovado; printed: já impressas.
export function steps({data,matrix,teachers,states,printed}){
 const c=coverage(matrix.cells),exams=data.exams.length,open=data.requests.filter(r=>!r.invite).length,unsent=teachers.filter(t=>t.invite&&t.state==='unsent').length;
 const sent=new Set(matrix.cells.flatMap(x=>x.links.filter(l=>l.question.status==='sent').map(l=>l.question.id))).size;
 const built=data.exams.filter(e=>['ok','final'].includes(states.get(e.id))).length,out=data.exams.filter(e=>printed.has(e.id)).length;
 return [
  ['setup','Planejar',data.requests.length>0&&!open,open?count(open,'pedido sem professor','pedidos sem professor'):count(exams,'prova','provas')+' · '+count(c.wanted,'questão pedida','questões pedidas')],
  ['team','Convidar professores',c.wanted>0&&c.assigned>=c.wanted,(unsent?'Falta convidar '+unsent+' · ':'')+c.assigned+' de '+c.wanted+' questões entregues'],
  ['review','Revisar questões',c.wanted>0&&c.approved>=c.wanted,(sent?count(sent,'questão para revisar','questões para revisar')+' · ':'')+c.approved+' de '+c.wanted+' aprovadas'],
  ['exams','Montar as provas',exams>0&&built===exams,built+' de '+exams+' montadas'],
  ['print','Imprimir',exams>0&&out===exams,out+' de '+exams+' impressas ou em PDF']
 ].map(([view,name,done,text],i)=>({n:i+1,view,name,done,text}));
}
// O que depende do organizador agora, em ordem: o primeiro é o "próximo passo" da tela inicial.
export function tasks({data,matrix,teachers,states,printed,ready,late=0}){
 const c=coverage(matrix.cells),out=[],add=(id,view,title,text,button,more={})=>out.push({id,view,title,text,button,...more});
 const open=data.requests.filter(r=>!r.invite).length,unsent=teachers.filter(t=>t.invite&&t.state==='unsent');
 const sent=new Set(matrix.cells.flatMap(x=>x.links.filter(l=>l.question.status==='sent').map(l=>l.question.id))).size;
 const bad=matrix.cells.filter(x=>x.status==='conflict').length+(data.doubts||[]).length;
 const build=data.exams.filter(e=>ready.has(e.id)&&['none','stale'].includes(states.get(e.id))).length;
 const print=data.exams.filter(e=>['ok','final'].includes(states.get(e.id))&&!printed.has(e.id)).length;
 if(!data.requests.length)add('plan','setup','Planeje o simulado','Escolha as turmas, as disciplinas e quantas questões cada uma terá.','Planejar');
 if(open)add('people','setup','Escolha os professores',count(open,'pedido ainda está','pedidos ainda estão')+' sem professor.','Escolher professores');
 if(unsent.length)add('invite','team',unsent.length===1?'Convide '+unsent[0].name:'Convide os professores',(unsent.length===1?'O convite ainda não foi enviado.':unsent.length+' professores ainda não receberam o convite.')+' Cada um recebe um link próprio para escrever as questões.',unsent.length===1?'Preparar convite':'Convidar '+unsent[0].name,{teacher:unsent[0].invite});
 if(bad)add('conflict','matrix','Resolva as questões repetidas ou parecidas',count(bad,'caso','casos')+' em provas que não podem repetir questão.','Ver os casos',{quick:'conflict'});
 if(sent)add('review','review','Revise as questões que chegaram',count(sent,'questão espera','questões esperam')+' a sua aprovação.','Revisar');
 if(build)add('build','exams','Monte as provas',count(build,'prova está pronta','provas estão prontas')+' para montar ou atualizar.','Montar');
 if(print)add('print','print','Imprima ou gere o PDF',count(print,'prova montada ainda não foi impressa','provas montadas ainda não foram impressas')+'.','Imprimir');
 if(late)add('late','team','Lembre quem está atrasado',count(late,'pedido passou','pedidos passaram')+' do prazo.','Ver professores');
 if(!out.length){
  if(c.approved<c.wanted)add('wait','team','Aguarde os professores',(c.wanted-c.assigned?count(c.wanted-c.assigned,'questão ainda não chegou','questões ainda não chegaram'):'Há questões em ajuste')+'. Não há nada para você fazer agora.','Ver quem falta');
  else add('done','','Tudo pronto','As provas foram montadas e impressas. Depois da aplicação, corrija os cartões com a câmera do celular.','Corrigir pelo celular');
 }
 return out;
}
// Marca de impressão: vale enquanto as questões da prova forem as mesmas.
export const printKey=doc=>JSON.stringify(docVersions(doc));
export const printedOk=doc=>Boolean(doc?.simExam?.printed)&&doc.simExam.printed.key===printKey(doc);

// ---------- Sugestão de vínculos ----------
// Questões já enviadas ou aprovadas que cabem em vagas de outras provas do mesmo ano, sem quebrar nenhuma regra.
// Cada sugestão conta com as anteriores, então todas podem ser aceitas juntas.
export function suggestLinks(matrix){
 const data=matrix.ix.data,links=[...data.links],out=[];
 let ix=indexData({...data,links});
 const use=q=>(ix.byQuestion.get(q.id)||[]).length;
 for(const q of [...data.questions].filter(q=>['approved','sent'].includes(q.status)).sort((a,b)=>(a.status==='approved'?0:1)-(b.status==='approved'?0:1)||(a.seq||0)-(b.seq||0))){
  const years=new Set((ix.byQuestion.get(q.id)||[]).map(l=>ix.exams.get(l.examId)?.year));
  if(!use(q)||matrix.cells.some(c=>c.links.some(x=>x.question.id===q.id&&x.conflicts.length)))continue;
  for(const r of data.requests){
   if(!years.has(ix.exams.get(r.examId)?.year)||linkProblem(ix,q,r))continue;
   out.push({question:q,request:r});
   links.push({id:'s'+links.length,simuladoId:r.simuladoId,questionId:q.id,requestId:r.id,examId:r.examId});
   ix=indexData({...data,links});
  }
 }
 return out;
}

// ---------- Gabarito ----------
const LETTERS='ABCDEFGH';
// Uma linha por questão da prova, na ordem em que ela é impressa. answer: 'B', 'AC', 'V' ou '' (discursiva ou sem gabarito).
export function answerSheet(doc){
 let number=0;
 return doc.items.filter(i=>i.kind==='question').map(q=>{
  number++;
  const objective=Boolean(q.options?.length)&&q.type!=='matching'&&q.type!=='essay',tf=q.type==='true_false',names=tf?['V','F']:LETTERS.split('').slice(0,q.options?.length||0);
  const right=objective?q.options.flatMap((o,i)=>q.answer?.correctOptionIds?.includes(o.id)?[names[i]]:[]):[];
  return {number,item:q,objective,names:objective?names:[],answer:right.join(''),categoryId:q.categoryId||'',questionId:q.simRef?.questionId||'',version:q.simRef?.version||0};
 });
}
const said=o=>JSON.stringify((o?.content||[]).map(b=>b.type==='image'?'[imagem]':String(b.content||'').replace(/<[^>]*>|&nbsp;/g,' ').replace(/\s+/g,'').replace(/[.;]$/,'')).filter(Boolean));
// Erros de gabarito que dão para achar antes de imprimir. questions: Map id → questão do simulado (com code e content).
export function keyProblems(doc,questions=new Map()){
 const rows=answerSheet(doc).filter(r=>r.objective),out=[];
 for(const r of rows){
  if(!r.answer){out.push({level:'error',number:r.number,text:'Questão '+r.number+' sem resposta marcada.'});continue;}
  const q=questions.get(r.questionId);
  if(!q||q.version!==r.version)continue;
  const want=toEditorQuestion(standardize(q.content)).question,right=x=>x.options.filter(o=>x.answer.correctOptionIds.includes(o.id)).map(said).sort().join();
  if(right(want)!==right(r.item))out.push({level:'error',number:r.number,text:'Questão '+r.number+' ('+q.code+'): a resposta marcada na prova é diferente da questão aprovada.'});
 }
 const single=rows.filter(r=>r.item.type==='multiple_choice'&&r.answer.length===1),count=new Map();
 for(const r of single)count.set(r.answer,(count.get(r.answer)||0)+1);
 for(const [l,n] of count)if(single.length>=8&&n/single.length>.4)out.push({level:'warn',text:'A letra '+l+' é a resposta de '+n+' das '+single.length+' questões.'});
 let run=1;
 single.forEach((r,i)=>{run=i&&single[i-1].answer===r.answer&&single[i-1].number===r.number-1?run+1:1;if(run===4)out.push({level:'warn',text:'Quatro respostas '+r.answer+' seguidas, até a questão '+r.number+'.'});});
 return out;
}

// ---------- Resultados ----------
// list: [{id,name,doc,record}], record = prova do corretor {numbers, results:{aluno:{name,classId,answers,grade,hits,count}}}.
// classes: Map id → nome da turma. A mesma questão usada em várias provas é somada numa linha só.
export function analyse(list,{classes=new Map()}={}){
 const students=[],items=new Map(),skipped=[];
 for(const {id,name,doc,record} of list){
  const sheet=new Map(answerSheet(doc).filter(r=>r.objective).map(r=>[r.number,r])),numbers=record?.numbers||[],marks=Object.entries(record?.results||{});
  if(!marks.length)continue;
  // Sem os mesmos números, a prova mudou depois de impressa: as notas valem, a análise por questão não.
  const same=numbers.length===sheet.size&&numbers.every(n=>sheet.has(n));
  if(!same)skipped.push(name);
  const cats=new Map((doc.categories||[]).map(c=>[c.id,c.name]));
  for(const [sid,r] of marks){
   const s={id:id+'|'+sid,exam:name,name:r.name||'Aluno',className:classes.get(r.classId)||'',hits:Number(r.hits)||0,count:Number(r.count)||0,grade:Number(r.grade)||0,max:Number(record.total??record.max)||0,answers:new Map()};
   s.rate=share(s.hits,s.count);students.push(s);
   if(same)numbers.forEach((n,k)=>{
    const row=sheet.get(n),mark=String(r.answers?.[k]??''),key=row.questionId?row.questionId+'|'+row.answer+'|'+row.names.length:id+'|'+n;
    let it=items.get(key);
    if(!it)items.set(key,it={key,questionId:row.questionId,number:n,where:[],discipline:cats.get(row.categoryId)||'Sem disciplina',answer:row.answer,names:row.names,item:row.item,n:0,hits:0,blank:0,marks:{},people:[]});
    if(!it.where.some(w=>w.id===id))it.where.push({id,name,number:n});
    const right=Boolean(row.answer)&&mark===row.answer;
    it.n++;if(right)it.hits++;if(!mark)it.blank++;
    for(const l of mark)it.marks[l]=(it.marks[l]||0)+1;
    it.people.push([s,right]);s.answers.set(n,{mark,right,discipline:it.discipline});
   });
  }
 }
 const disciplines=new Map();
 for(const it of items.values()){
  it.rate=share(it.hits,it.n);it.power=power(it.people);it.note=itemNote(it);
  const d=disciplines.get(it.discipline)||{name:it.discipline,questions:0,hits:0,n:0};
  d.questions++;d.hits+=it.hits;d.n+=it.n;disciplines.set(it.discipline,d);delete it.people;
 }
 const mean=(l,k)=>l.length?l.reduce((a,s)=>a+s[k],0)/l.length:0;
 return {students,skipped,mean:mean(students,'grade'),max:Math.max(0,...students.map(s=>s.max)),rate:Math.round(mean(students,'rate')),
  passed:students.filter(s=>s.max>0&&s.grade>=s.max*.6-1e-9).length,
  disciplines:[...disciplines.values()].map(d=>({...d,rate:share(d.hits,d.n)})).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')),
  items:[...items.values()].sort((a,b)=>a.discipline.localeCompare(b.discipline,'pt-BR')||a.number-b.number)};
}
// Discriminação: acertos do terço de cima menos acertos do terço de baixo, em pontos percentuais (a partir de 10 alunos).
function power(people){
 if(people.length<10)return null;
 const l=[...people].sort((a,b)=>b[0].rate-a[0].rate),k=Math.max(3,Math.round(l.length/3)),hit=x=>x.filter(p=>p[1]).length/k*100;
 return Math.round(hit(l.slice(0,k))-hit(l.slice(-k)));
}
function itemNote(it){
 if(it.n<5)return null;
 const other=Object.entries(it.marks).filter(([l])=>!it.answer.includes(l)).sort((a,b)=>b[1]-a[1])[0];
 if(it.answer.length===1&&other&&other[1]>it.hits)return {level:'bad',text:'Mais alunos marcaram '+other[0]+' do que o gabarito ('+it.answer+'). Confira o gabarito.'};
 if(it.power!=null&&it.power<0)return {level:'bad',text:'Quem foi melhor na prova errou mais esta questão. Confira o enunciado e o gabarito.'};
 if(it.rate<30)return {level:'warn',text:'Muito difícil: menos de 30% de acerto.'};
 if(it.blank/it.n>.2)return {level:'warn',text:'Muitos alunos deixaram em branco.'};
 if(it.rate>90)return {level:'info',text:'Muito fácil: mais de 90% de acerto.'};
 return null;
}
