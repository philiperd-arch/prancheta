import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMatrix,byTeacher,compatible,coverage,examReady,indexData,linkProblem,overdue,questionCode,summary} from '../src/linking.js';

const E=(id,shift,modality,extra={})=>({id,simuladoId:'s',className:id,shift,modality,status:'open',...extra});
const R=(id,examId,extra={})=>({id,simuladoId:'s',examId,disciplineId:'ca',discipline:'Controle Automático',count:1,invite:'p1',teacher:'Ana',...extra});
const Q=(id,extra={})=>({id,disciplineId:'ca',hash:'h-'+id,status:'approved',...extra});
const L=(questionId,requestId,examId)=>({id:questionId+'>'+requestId,simuladoId:'s',questionId,requestId,examId});

test('tabela de combinações: regular e recuperação, mesmo turno e turnos diferentes',()=>{
 const x=(s1,m1,s2,m2)=>compatible({shift:s1,modality:m1},{shift:s2,modality:m2});
 assert.equal(x('M','regular','M','regular'),true);
 assert.equal(x('M','recovery','M','recovery'),true);
 assert.equal(x('M','regular','V','recovery'),true);
 assert.equal(x('M','recovery','V','regular'),true);
 assert.equal(x('M','regular','V','regular'),false);
 assert.equal(x('M','recovery','V','recovery'),false);
 assert.equal(x('M','regular','M','recovery'),false);
});

// Exemplo 1: duas questões atendem quatro solicitações.
const four=()=>({exams:[E('3M1AID','M','regular'),E('3M1AID-R','M','recovery'),E('3V1AID','V','regular'),E('3V1AID-R','V','recovery')],
 requests:[R('r1','3M1AID'),R('r2','3M1AID-R'),R('r3','3V1AID'),R('r4','3V1AID-R')],questions:[Q('A'),Q('B')],links:[]});
test('exemplo 1: Questão A e Questão B cobrem as quatro solicitações',()=>{
 const d=four(),can=(q,r)=>linkProblem(indexData(d),d.questions.find(x=>x.id===q),d.requests.find(x=>x.id===r));
 d.links.push(L('A','r1','3M1AID'));
 assert.equal(can('A','r4'),'');
 assert.match(can('A','r2'),/regular e na recuperação do mesmo turno/);
 assert.match(can('A','r3'),/regulares de turnos diferentes/);
 assert.match(can('A','r1'),/já está nesta avaliação/);
 d.links.push(L('A','r4','3V1AID-R'),L('B','r3','3V1AID'),L('B','r2','3M1AID-R'));
 const m=buildMatrix(d),s=summary(m);
 assert.equal(m.conflicts.size,0);
 assert.deepEqual([s.unique,s.wanted,s.assigned,s.coverage,s.approval,s.ready],[2,4,4,100,100,4]);
});
test('exemplo 2: a mesma questão em três turmas do matutino e na recuperação do vespertino',()=>{
 const d={exams:[E('1M1ELT','M','regular',{course:'ELT'}),E('1M1AID','M','regular',{course:'AID'}),E('1M1SER','M','regular',{course:'SER'}),E('1V1ELT','V','regular'),E('1V1ELT-R','V','recovery')],
  requests:['1M1ELT','1M1AID','1M1SER','1V1ELT','1V1ELT-R'].map(e=>R('r-'+e,e)),questions:[Q('A')],links:[]};
 for(const e of ['1M1ELT','1M1AID','1M1SER','1V1ELT-R']){assert.equal(linkProblem(indexData(d),d.questions[0],d.requests.find(r=>r.examId===e)),'');d.links.push(L('A','r-'+e,e));}
 assert.notEqual(linkProblem(indexData(d),d.questions[0],d.requests.find(r=>r.examId==='1V1ELT')),'');
});
test('outra disciplina, vaga cheia, avaliação finalizada e cópia idêntica são recusadas',()=>{
 const d=four();
 d.questions.push(Q('X',{disciplineId:'sd'}),Q('A2',{hash:'h-A'}));
 const can=(q,r)=>linkProblem(indexData(d),d.questions.find(x=>x.id===q),d.requests.find(x=>x.id===r));
 assert.match(can('X','r1'),/outra disciplina/);
 d.links.push(L('A','r1','3M1AID'));
 assert.match(can('B','r1'),/já tem todas/);
 assert.match(can('A2','r3'),/turnos diferentes.*cópia/);
 d.requests[0].count=2;
 assert.match(can('A2','r1'),/Uma cópia/);
 assert.equal(can('B','r1'),'');
 d.exams[3].status='final';
 assert.match(can('B','r4'),/finalizada/);
});
test('conteúdo que volta a ser igual ao da original vira conflito e sai da cobertura',()=>{
 const d=four();
 d.questions=[Q('A'),Q('C',{hash:'h-C'})];d.links=[L('A','r1','3M1AID'),L('C','r3','3V1AID')];
 assert.equal(summary(buildMatrix(d)).coverage,50);
 d.questions[1].hash='h-A';
 const m=buildMatrix(d);
 assert.equal(m.conflicts.size,2);
 assert.deepEqual([summary(m).coverage,summary(m).approval,summary(m).conflicts],[0,0,2]);
 assert.equal(examReady(m.examCells('3M1AID')),false);
});
test('várias questões por disciplina: 3 pedidas, 2 atribuídas, 1 aprovada',()=>{
 const d={exams:[E('3M1AID','M','regular')],requests:[R('r1','3M1AID',{count:3})],questions:[Q('A'),Q('B',{status:'sent'})],links:[L('A','r1','3M1AID'),L('B','r1','3M1AID')]};
 const [c]=buildMatrix(d).cells;
 assert.deepEqual([c.wanted,c.assigned,c.approved,c.missing,c.coverage,c.approval,c.status],[3,2,1,1,66.7,33.3,'sent']);
});
test('uma questão em três avaliações é uma questão e três solicitações atendidas',()=>{
 const d={exams:['a','b','c'].map(x=>E(x,'M','regular')),requests:['a','b','c'].map(x=>R('r'+x,x)).concat(R('rz','a',{disciplineId:'sd',invite:'p2',teacher:'Beto',due:'2026-01-10'})),questions:[Q('A',{status:'sent'})],links:['a','b','c'].map(x=>L('A','r'+x,x))};
 const [beto,ana]=byTeacher(buildMatrix(d).cells);
 assert.deepEqual([ana.name,ana.unique,ana.assigned,ana.pending,ana.sent],['Ana',1,3,0,1]);
 assert.deepEqual([beto.name,beto.pending,beto.due],['Beto',1,'2026-01-10']);
});
test('situação da célula e avaliação finalizada',()=>{
 const st=(status,extra={})=>buildMatrix({exams:[E('a','M','regular',extra)],requests:[R('r','a')],questions:[Q('A',{status})],links:[L('A','r','a')]}).cells[0].status;
 assert.deepEqual(['draft','sent','changes','approved'].map(s=>st(s)),['draft','sent','changes','approved']);
 assert.equal(st('draft',{status:'final'}),'approved');
 assert.equal(coverage([]).coverage,0);
});
test('nomes das questões e prazo',()=>{
 assert.deepEqual([1,26,27,53].map(questionCode),['Q-A','Q-Z','Q-AA','Q-BA']);
 assert.equal(overdue('2026-01-10','2026-01-11'),true);assert.equal(overdue('2026-01-11','2026-01-11'),false);assert.equal(overdue(null),false);
});
