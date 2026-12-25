import test from 'node:test';
import assert from 'node:assert/strict';
import {cloneDraft,clonePlan,docState,docVersions,draftFrom,examDocument,examEntries,guessShift,planSimulado,updateExamDocument} from '../src/assembly.js';
import {buildMatrix,indexData,linkProblem,requestType} from '../src/linking.js';
import {readContent,blankContent} from '../src/question-text.js';

const dis=[{id:'d-a',name:'Comandos',color:'#111111'},{id:'d-b',name:'Controle',color:'#222222'}];
const catalog={disciplines:dis,courses:[{id:'c1',name:'Automação'}],years:[{id:'y3',name:'3º ano'}]};
const cls=(className,shift,regular,recovery)=>({className,course:'Automação',year:'3º ano',shift,regular,recovery});
const g='Automação|3º ano|';
const content=(t,over={})=>readContent(blankContent({type:'multiple_choice',...over}),t+'\nA) um\nB) dois\nGabarito: B');

test('turno pelo nome da turma',()=>{assert.deepEqual(['3M1AID','3V2SER','3º N1X','3º A','2M','Turma V1'].map(guessShift),['M','V','N','','','']);});

test('formulário do simulado: cria, mantém e retira sem recriar o que existe',()=>{
 const draft={id:null,title:'S',due:'2027-05-10',classes:[cls('3M1','M',true,true),cls('3V1','V',true,false)],counts:{[g+'regular|d-a']:2,[g+'recovery|d-a']:1,[g+'regular|d-b']:0},teachers:{[g+'d-a']:'ana'}};
 const p=planSimulado(draft,null,dis);
 assert.equal(p.exams.length,3);assert.deepEqual(p.requests.map(r=>r.count),[2,1,2]);assert.ok(p.requests.every(r=>r.invite==='ana'&&r.due==='2027-05-10'));
 const data={simulado:{id:p.id,title:'S'},exams:p.exams,requests:p.requests};
 data.requests[2]={...data.requests[2],count:5,invite:'beto',due:'2027-06-01'};
 const d2=draftFrom(data);
 assert.equal(d2.counts[g+'regular|d-a'],'*');assert.equal(d2.teachers[g+'d-a'],'*');assert.equal(d2.due,'*');
 const same=planSimulado(d2,data,dis);
 assert.deepEqual(same.exams.map(e=>e.id),p.exams.map(e=>e.id));
 assert.deepEqual(same.requests.map(r=>[r.id,r.count,r.invite,r.due]),data.requests.map(r=>[r.id,r.count,r.invite,r.due]));
 assert.deepEqual([same.removedExams,same.removedRequests],[[],[]]);
 d2.classes[1].regular=false;d2.counts[g+'recovery|d-a']=0;
 const less=planSimulado(d2,data,dis);
 assert.deepEqual(less.removedExams,[p.exams[2].id]);assert.deepEqual(less.removedRequests,[p.requests[1].id]);
});

function scene(status='approved'){
 const url='data:image/png;base64,AAAA',q1={id:'q1',seq:1,disciplineId:'d-a',status:'approved',hash:'1',version:3,content:{...content('Um ![fig]'),images:{fig:{url,width:10,height:5,size:50}}}},q2={id:'q2',seq:2,disciplineId:'d-b',status,hash:'2',version:1,content:content('Dois')};
 const exams=[{id:'e1',simuladoId:'s',className:'3M1',course:'Automação',year:'3º ano',shift:'M',modality:'regular',status:'open'},{id:'e2',simuladoId:'s',className:'3M2',course:'Automação',year:'3º ano',shift:'M',modality:'regular',status:'open'}];
 const requests=exams.flatMap(e=>dis.map(d=>({id:e.id+d.id,simuladoId:'s',examId:e.id,disciplineId:d.id,discipline:d.name,count:1})));
 const links=exams.flatMap(e=>[q1,q2].map(q=>({id:e.id+q.id,simuladoId:'s',questionId:q.id,requestId:e.id+q.disciplineId,examId:e.id})));
 return {exams,requests,links,questions:[q1,q2]};
}
test('monta a prova só com o que está aprovado',()=>{
 const data=scene('sent'),m=buildMatrix(data),state={templates:[],assets:[]};
 const entries=examEntries(m,'e1',catalog);assert.deepEqual(entries.map(e=>e.question.id),['q1']);
 const {doc,assets}=examDocument({exam:data.exams[0],simulado:{id:'s',title:'Simulado'},entries,catalog,state});
 assert.equal(doc.className,'3M1');assert.equal(doc.courseId,'c1');assert.equal(assets.length,1);
 assert.deepEqual(docVersions(doc),{q1:3});assert.equal(doc.categories[0].color,'#111111');
 assert.ok(doc.items.some(i=>i.type==='answer-card'));
});
test('imagem compartilhada é guardada uma vez; pontos somam o valor da prova',()=>{
 const data=scene(),m=buildMatrix(data),state={templates:[],assets:[]};
 const made=data.exams.map(exam=>{const r=examDocument({exam,simulado:{id:'s',title:'S'},entries:examEntries(m,exam.id,catalog),catalog,state});state.assets.push(...r.assets);return r.doc;});
 assert.equal(state.assets.length,1);
 for(const d of made){const qs=d.items.filter(i=>i.kind==='question');assert.ok(JSON.stringify(qs[0]).includes(state.assets[0].id));assert.equal(qs.reduce((a,q)=>a+q.points,0),10);}
});
test('atualizar troca só o que mudou e preserva a ordem e a diagramação',()=>{
 const data=scene(),state={templates:[],assets:[]};let m=buildMatrix(data);
 const {doc}=examDocument({exam:data.exams[0],simulado:{id:'s',title:'S'},entries:examEntries(m,'e1',catalog),catalog,state});
 assert.equal(docState(doc,examEntries(m,'e1',catalog)),'ok');
 const [a,b]=doc.items.filter(i=>i.kind==='question');a.layout={span:true};b.mine=true;
 data.questions[0]={...data.questions[0],version:4,content:content('Um corrigido')};m=buildMatrix(data);
 let e=examEntries(m,'e1',catalog);assert.equal(docState(doc,e),'stale');
 let n=updateExamDocument(doc,e,{catalog,state});
 assert.deepEqual([n.updated,n.added,n.removed],[1,0,0]);
 const q=doc.items.filter(i=>i.kind==='question');
 assert.equal(q[0].id,a.id);assert.deepEqual(q[0].layout,{span:true});assert.match(JSON.stringify(q[0].statement),/corrigido/);assert.equal(q[1].mine,true);assert.equal(docState(doc,e),'ok');
 data.links=data.links.filter(l=>l.id!=='e1q2');m=buildMatrix(data);e=examEntries(m,'e1',catalog);
 n=updateExamDocument(doc,e,{catalog,state});assert.deepEqual([n.updated,n.added,n.removed],[0,0,1]);assert.equal(docState(doc,e),'ok');
});
test('pontos do pedido e da questão não entram na prova; quem define é o editor',()=>{
 const data=scene();data.requests[0].points=4;data.questions[0].content.points=3;const entries=()=>examEntries(buildMatrix(data),'e1',catalog),{doc}=examDocument({exam:data.exams[0],simulado:{id:'s',title:'S'},entries:entries(),catalog,state:{templates:[],assets:[]}});
 const points=()=>doc.items.filter(i=>i.kind==='question').map(q=>q.points);
 assert.equal(doc.showQuestionPoints,false);assert.deepEqual(points(),[5,5]);
});
test('tipo pedido no simulado: guardado, copiado e exigido ao atribuir',()=>{
 const draft={id:null,title:'S',due:'',classes:[cls('3M1','M',true,false),cls('3M2','M',true,false)],counts:{[g+'regular|d-a']:1,[g+'regular|d-b']:1},teachers:{},types:{[g+'d-a']:'essay'}};
 const p=planSimulado(draft,null,dis),data={simulado:{id:p.id,title:'S'},exams:p.exams,requests:p.requests,links:[],questions:[]};
 assert.deepEqual(p.requests.map(requestType),['essay','multiple_choice','essay','multiple_choice']);
 assert.equal(draftFrom(data).types[g+'d-a'],'essay');assert.deepEqual(clonePlan(cloneDraft(data,'T'),dis).requests.map(requestType),p.requests.map(requestType));
 const q=type=>({id:'q',disciplineId:'d-a',content:{type}}),r={...p.requests[0],simuladoId:p.id};
 const ix=indexData({...data,questions:[q('essay')]});
 assert.equal(linkProblem(ix,q('essay'),r),'');assert.match(linkProblem(ix,q('multiple_choice'),r),/Dissertativa/);
 // pedido antigo, sem tipo: aceita qualquer um e continua sem tipo ao salvar o simulado
 data.requests[0].notes='assunto X';assert.equal(linkProblem(ix,q('multiple_choice'),{...r,notes:'assunto X'}),'');
 const d2=draftFrom(data);assert.equal(d2.types[g+'d-a'],'*');assert.equal(planSimulado(d2,data,dis).requests[0].notes,'assunto X');
 d2.types[g+'d-a']='true_false';const n=planSimulado(d2,data,dis).requests[0].notes;assert.equal(n,'Tipo: V ou F\nassunto X');
});
