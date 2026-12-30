import test from 'node:test';
import assert from 'node:assert/strict';
import {joinCourses,questionSets} from '../src/convite/question-sets.js';
const q=t=>({type:'essay',statement:t}),card=(name,shift,rec,list=[],count=3)=>({item:{type:'essay',count,classes:[{name,shift}],...(rec?{modality:'recovery'}:{})},list:list.map(q)});
const letters=(s,c)=>c.map(x=>s.of(x).letter+':'+s.of(x).role).join(' ');
test('conjuntos: regular de um turno com a recuperação do outro',()=>{
 const c=[card('3M1','M'),card('3V1','V'),card('3M1','M',1),card('3V1','V',1)],s=questionSets(c);
 assert.equal(letters(s,c),'A:main B:main B:same A:same');
 assert.deepEqual([s.asked,s.make,s.made],[12,6,0]);
 assert.equal(s.of(c[3]).main,c[0]);
 assert.deepEqual(c.map(x=>s.of(x).tone),['M','V','V','M']);
});
test('conjuntos: cópias não contam de novo; questões próprias contam',()=>{
 let c=[card('3M1','M',0,['a','b']),card('3V1','V'),card('3M1','M',1,['z']),card('3V1','V',1,['a','b'])],s=questionSets(c);
 assert.equal(letters(s,c),'A:main B:own C:own A:same');// recuperação com questões próprias, regular ainda vazia
 assert.deepEqual([s.make,s.made],[9,3]);
 c=[card('3M1','M',0,['a','b']),card('3V1','V'),card('3M1','M',1,['z']),card('3V1','V',1,['w'])];s=questionSets(c);
 assert.equal(letters(s,c),'A:own B:own D:own C:own');
 assert.equal(s.make,12);
 c=[card('3M1','M',0,['a','b','c']),card('3V1','V'),card('3M1','M',1),card('3V1','V',1,['x'])];s=questionSets(c);
 assert.equal(letters(s,c),'A:own B:main B:same C:own');
 assert.equal(s.make,9);
 assert.equal(s.of(c[3]).tone,'x0');
 c=[card('3M1','M',0,['a']),card('3V1','V',1,['x','y'])];s=questionSets(c);// a regular fica com a letra e a cor do turno
 assert.deepEqual(c.map(x=>s.of(x).letter+s.of(x).tone),['AM','Bx0']);
 c=[card('3M1','M',0,['a','b','c']),card('3V1','V',1,['a','x'])];s=questionSets(c);
 assert.equal(letters(s,c),'A:main A:part');
 assert.equal(s.make,4);
});
test('conjuntos: sem turno, sem par ou com tipos diferentes não há o que mostrar',()=>{
 assert.equal(questionSets([card('3M1','M'),card('3M1','M',1)]),null);
 assert.equal(questionSets([card('3M1',''),card('3V1','V',1)]),null);
 const x=card('3V1','V',1);x.item.type='multiple_choice';assert.equal(questionSets([card('3M1','M'),x]),null);
});
test('conjuntos: turma que já enviou tem letra, mas não conta no que falta',()=>{
 const sent={...card('3V1','V',0,['a','b','c']),locked:true},c=[card('3M1','M'),sent,card('3M1','M',1),card('3V1','V',1)];let s=questionSets(c);
 assert.equal(letters(s,c),'A:main B:main B:same A:same');assert.deepEqual([s.asked,s.make,s.made],[9,3,0]);
 c[2]=card('3M1','M',1,['a','b','c']);s=questionSets(c);assert.deepEqual([letters(s,c),s.make,s.made],['A:main B:main B:same A:same',3,0]);
 c[2]=card('3M1','M',1,[],5);assert.equal(questionSets(c).make,5);
});
test('conjuntos: turma com enviadas e uma a repor',()=>{
 const more={...card('3V1','V',0,[],1),ready:['a','b'].map(q)},c=[card('3M1','M'),more,card('3M1','M',1),card('3V1','V',1)];let s=questionSets(c);
 assert.deepEqual([s.asked,s.make,s.made],[10,4,0]);
 c[2]=card('3M1','M',1,['a','b']);s=questionSets(c);assert.deepEqual([letters(s,c),s.make,s.made],['A:main B:main B:same A:same',4,0]);
});
test('cursos diferentes com a mesma disciplina, ano e prova: um quadro só',()=>{
 const r={docTitle:'P'},g=(course,name,x={})=>{const it={discipline:'CC',course,year:'1º ano',type:'multiple_choice',classes:[{name,shift:name[1]}],...x};return {r,g:it,list:[{r,it}]};};
 let l=joinCourses([g('Eletrotécnica','1M1ELT'),g('Automação','1M1AID'),g('Eletrotécnica','1M1ELT',{modality:'recovery'})]);
 assert.deepEqual(l.map(x=>[x.g.course,x.list.map(m=>m.it.classes[0].name).join()]),[['Automação e Eletrotécnica','1M1AID,1M1ELT'],['Eletrotécnica','1M1ELT']]);
 assert.equal(l[0].list[0].it.course,'Automação');
 for(const x of [{year:'2º ano'},{type:'essay'},{notes:'só série'},{discipline:'CA'},{classes:[]},{extraOf:'a/b'}])assert.equal(joinCourses([g('Eletrotécnica','1M1ELT'),g('Automação','1M1AID',x)]).length,2,JSON.stringify(x));
 l=joinCourses([g('A','1M1A',{year:''}),g('B','1M1B',{year:''})]);assert.equal(l.length,2);
});
test('quatro turmas, dois turnos: dois conjuntos de questões',()=>{
 const c=[card('1M1A','M'),card('1M1E','M'),card('1V1A','V'),card('1V1E','V'),card('1M1A','M',1),card('1M1E','M',1),card('1V1A','V',1),card('1V1E','V',1)],s=questionSets(c);
 assert.equal(letters(s,c),'A:main A:main B:main B:main B:same B:same A:same A:same');assert.deepEqual([s.asked,s.make],[24,6]);
 c[1].list=['a'].map(q);assert.equal(letters(questionSets(c),c),'A:same A:main B:main B:main B:same B:same A:same A:same');
});
