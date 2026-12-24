import test from 'node:test';
import assert from 'node:assert/strict';
import {analyse,answerSheet,inviteStatus,keyProblems,printKey,printedOk,steps,tasks,suggestLinks} from '../src/central.js';
import {buildMatrix,byTeacher} from '../src/linking.js';
import {cloneDraft,clonePlan,draftFrom,examDocument,examEntries,planSimulado} from '../src/assembly.js';
import {blankContent,readContent,standardize,tidyText} from '../src/question-text.js';

const catalog={disciplines:[{id:'d',name:'Comandos',color:'#111111'}],courses:[],years:[]};
const content=(t,k='B')=>readContent(blankContent(),t+'\nA) um\nB) dois\nC) três\nGabarito: '+k);
const exam=(id,className,shift,modality,year='3º ano')=>({id,simuladoId:'s',className,course:'Automação',year,shift,modality,status:'open',docId:null});
const req=(id,examId,count=1,over={})=>({id,simuladoId:'s',examId,disciplineId:'d',discipline:'Comandos',count,invite:'t1',teacher:'Ana',due:'',points:null,notes:'',...over});
const quest=(id,seq,status='approved',c=content('Questão '+id))=>({id,seq,code:'Q-'+seq,disciplineId:'d',discipline:'Comandos',status,hash:id,content:c,owner:'t1',author:'Ana',version:1});
const link=(q,r,e)=>({id:q+r,simuladoId:'s',questionId:q,requestId:r,examId:e});
const world=()=>({simulado:{id:'s',title:'Simulado'},exams:[exam('a','3M1','M','regular'),exam('b','3M2','M','regular'),exam('c','3V1','V','regular'),exam('e','3V1','V','recovery'),exam('f','1M1','M','regular','1º ano')],
 requests:[req('ra','a',2),req('rb','b'),req('rc','c'),req('re','e'),req('rf','f',1,{invite:'',teacher:''})],questions:[quest('q1',1),quest('q2',2,'sent'),quest('q3',3,'draft')],links:[link('q1','ra','a'),link('q2','ra','a')]});

test('sugestões respeitam turno, modalidade, ano, vagas e umas às outras',()=>{
 const s=suggestLinks(buildMatrix(world())).map(x=>x.question.id+'>'+x.request.id);
 assert.deepEqual(s,['q1>rb','q1>re']);// 3V1 regular é proibida, 1º ano não entra, a vaga usada não se repete
});
const state=(data,states,printed=[],ready=[])=>{const matrix=buildMatrix(data);return {data,matrix,teachers:byTeacher(matrix.cells).map(t=>({...t,state:inviteStatus(t,{active:true},data.questions,'2026-01-01')})),states:new Map(states),printed:new Set(printed),ready:new Set(ready)};};
test('passos: contas e o que já foi feito',()=>{
 const l=steps(state(world(),[['a','ok'],['b','stale']],['a']));
 assert.deepEqual(l.map(x=>x.view),['setup','team','review','exams','print']);
 assert.match(l[0].text,/1 pedido sem professor/);assert.match(l[1].text,/2 de 6/);assert.match(l[2].text,/1 questão para revisar · 1 de 6/);assert.match(l[3].text,/1 de 5/);
 assert.ok(l.every(x=>!x.done));
});
test('próximo passo: na ordem, um de cada vez',()=>{
 const data=world(),ids=s=>tasks(s).map(x=>x.id);
 assert.deepEqual(ids(state(data,[['a','ok'],['b','stale']],[],['b'])),['people','review','build','print']);
 data.requests=data.requests.filter(r=>r.invite);data.questions[1].status='approved';
 assert.deepEqual(ids(state(data,[])),['wait']);
 const one={...data,exams:data.exams.slice(0,1),requests:data.requests.slice(0,1)};
 assert.deepEqual(ids(state(one,[['a','ok']],['a'],['a'])),['done']);
 assert.deepEqual(ids({...state(one,[['a','ok']],['a'],['a']),teachers:[{invite:'t1',name:'Ana',state:'unsent'}]}),['invite']);
 assert.equal(tasks({...state({...data,requests:[]},[])})[0].id,'plan');
});
test('situação do convite conta a partir da criação do simulado',()=>{
 const t={invite:'t9',cells:[{missing:1,links:[]}]},since='2026-06-01T00:00:00Z',st=(inv,q=[])=>inviteStatus(t,inv,q,since);
 assert.equal(st({active:true,sent_at:'2026-05-01T00:00:00Z',last_access_at:'2026-05-02T00:00:00Z'}),'unsent');
 assert.equal(st({active:true,sent_at:'2026-06-02T00:00:00Z'}),'sent');
 assert.equal(st({active:true,last_access_at:'2026-06-03T00:00:00Z'}),'opened');
 assert.equal(st({active:true},[{owner:'t9'}]),'started');
 assert.equal(st({active:false}),'revoked');
 assert.equal(inviteStatus({invite:'',cells:[]},null,[]),'none');
});
test('clonar leva turmas, quantidades, valores e professores, com identificadores novos e sem prazo',()=>{
 const data=world();data.requests[0].points=0.5;data.requests[1].points=1;data.requests[1].invite='t2';data.requests[0].due='2026-10-10';
 const plan=clonePlan(cloneDraft(data,'Novo'),catalog.disciplines);
 assert.equal(plan.title,'Novo');assert.equal(plan.exams.length,5);assert.deepEqual([plan.removedExams,plan.removedRequests],[[],[]]);
 const of=n=>plan.requests.find(r=>r.examId===plan.exams.find(e=>e.className===n&&e.modality==='regular').id);
 assert.deepEqual([of('3M1').count,of('3M1').points,of('3M1').invite,of('3M1').due],[2,0.5,'t1','']);
 assert.deepEqual([of('3M2').count,of('3M2').points,of('3M2').invite],[1,1,'t2']);// o que variava entre as turmas continua igual
 const old=new Set([...data.exams,...data.requests].map(x=>x.id));
 assert.ok([...plan.exams,...plan.requests].every(x=>!old.has(x.id)));assert.notEqual(plan.id,'s');
});
test('valor por disciplina entra no plano e o vazio limpa',()=>{
 const data=world(),d=draftFrom(data),k='Automação|3º ano|d';data.requests.forEach(r=>{r.points=2;});
 assert.equal(planSimulado({...d,points:undefined},data,catalog.disciplines).requests[0].points,2);
 d.points[k]=0.25;assert.equal(planSimulado(d,data,catalog.disciplines).requests[0].points,0.25);
 d.points[k]='';assert.equal(planSimulado(d,data,catalog.disciplines).requests[0].points,'');
});
const build=(data,id='a')=>examDocument({exam:data.exams.find(e=>e.id===id),simulado:data.simulado,entries:examEntries(buildMatrix(data),id,catalog),catalog,state:{docs:[],assets:[],templates:[],settings:{}}}).doc;
test('gabarito: linhas, resposta faltando e resposta trocada depois da aprovação',()=>{
 const data=world();data.questions[1].status='approved';
 const d=build(data),qs=new Map(data.questions.map(q=>[q.id,q]));
 assert.deepEqual(answerSheet(d).map(r=>[r.number,r.answer,r.questionId]),[[1,'B','q1'],[2,'B','q2']]);
 assert.deepEqual(keyProblems(d,qs),[]);
 const items=d.items.filter(i=>i.kind==='question');
 items[0].options.reverse();assert.deepEqual(keyProblems(d,qs),[]);// embaralhar não é erro
 items[0].answer.correctOptionIds=[items[0].options[0].id];items[1].answer.correctOptionIds=[];
 assert.deepEqual(keyProblems(d,qs).map(p=>[p.level,p.number]),[['error',1],['error',2]]);
});
test('impressão vale enquanto as questões forem as mesmas',()=>{
 const data=world(),d=build(data);assert.equal(printedOk(d),false);
 d.simExam.printed={at:'x',key:printKey(d)};assert.equal(printedOk(d),true);
 d.items.find(i=>i.kind==='question').simRef.version=2;assert.equal(printedOk(d),false);
});
test('resultados: acerto, disciplina, marcações, gabarito suspeito e prova alterada',()=>{
 const data=world();data.questions[1].status='approved';data.links.push(link('q1','rb','b'));
 const a=build(data),b=build(data,'b'),r=(answers,grade)=>({name:'Aluno',classId:'k',answers,grade,hits:answers.filter(x=>x==='B').length,count:answers.length});
 const res=Object.fromEntries(['BA','BA','BA','BB','CA','B'].map((s,i)=>['s'+i,r([s[0],s[1]||''],s==='BB'?10:5)]));
 const x=analyse([{id:'a',name:'A',doc:a,record:{numbers:[1,2],total:10,results:res}},{id:'b',name:'B',doc:b,record:{numbers:[1],total:10,results:{z:r(['B'],10)}}},{id:'c',name:'C',doc:b,record:{numbers:[1,2],total:10,results:{z:r(['B','B'],10)}}}],{classes:new Map([['k','3M1']])});
 const q1=x.items.find(i=>i.questionId==='q1'),q2=x.items.find(i=>i.questionId==='q2');
 assert.deepEqual([q1.n,q1.hits,q1.where.length],[7,6,2]);
 assert.deepEqual([q2.n,q2.hits,q2.blank,q2.marks],[6,1,1,{A:4,B:1}]);
 assert.match(q2.note.text,/Mais alunos marcaram A/);
 assert.deepEqual(x.skipped,['C']);assert.equal(x.students.length,8);assert.equal(x.students[0].className,'3M1');
 assert.equal(x.disciplines[0].rate,Math.round(7/13*100));assert.equal(x.passed,3);
});
test('discriminação: só com 10 alunos ou mais, e avisa quando quem vai bem erra',()=>{
 const data=world();data.questions[1].status='approved';const d=build(data),results={};
 for(let i=0;i<12;i++)results['s'+i]={answers:[i<6?'A':'B','B'],hits:12-i,count:12,grade:12-i};
 const x=analyse([{id:'a',name:'A',doc:d,record:{numbers:[1,2],total:12,results}}]);
 assert.equal(x.items[0].power,-100);assert.equal(x.items[0].note.level,'bad');assert.equal(x.items[1].power,0);
});
test('padronização só mexe na digitação',()=>{
 assert.equal(tidyText('Qual  o valor , em volts ?\n\n\n\nfim'),'Qual o valor, em volts?\n\nfim');
 for(const t of ['(  ) verdadeiro','x ____ y','| a  |  b |','$a  =  b , c$','razão 1 : 2','espere...'])assert.equal(tidyText(t),t);
 const opt=l=>standardize({statement:'x',options:l.map(text=>({text}))}).options.map(o=>o.text);
 assert.deepEqual(opt(['um.','dois','três;']),['um','dois','três']);
 assert.deepEqual(opt(['um.','dois.']),['um.','dois.']);
 assert.deepEqual(opt(['fios, cabos etc.','dois']),['fios, cabos etc.','dois']);
});
