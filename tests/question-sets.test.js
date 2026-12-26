import test from 'node:test';
import assert from 'node:assert/strict';
import {questionSets} from '../src/convite/question-sets.js';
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
