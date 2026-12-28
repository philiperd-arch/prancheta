import test from 'node:test';
import assert from 'node:assert/strict';
import {questionSets,regularLeft} from '../src/convite/question-sets.js';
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
test('recuperação: liberada só com a prova regular da disciplina pronta em todas as turmas',()=>{
 const p=(rec,done,want,discipline='CLP')=>({item:{discipline,course:'E',year:'3',modality:rec?'recovery':'regular'},done,want}),r=p(1,0,3);
 assert.equal(regularLeft([p(0,3,3),p(0,1,3),r],r.item),2);
 assert.equal(regularLeft([p(0,3,3),p(0,3,3),r],r.item),0);
 assert.equal(regularLeft([p(0,0,3,'Outra'),r],r.item),0);// só recuperação desta disciplina
 assert.equal(regularLeft([p(0,0,3),r],p(0,0,3).item),0);// a regular nunca trava
});
