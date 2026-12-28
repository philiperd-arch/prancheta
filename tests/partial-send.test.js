import test from 'node:test';
import assert from 'node:assert/strict';
import {readyParts} from '../src/convite/question-sets.js';
import {classTotals} from '../src/requests.js';
import {requestChanges,sentBefore} from '../src/extra-requests.js';
test('envio parcial: qualquer questão pronta pode ir; sem o banco novo, só turmas completas',()=>{
 const p=(id,n,want=3)=>({item:{id},want,ready:Array.from({length:n},(_,i)=>({id:id+i}))}),l=[p('a',3),p('b',2),p('c',0)];
 assert.deepEqual(readyParts(l,true).map(x=>[x.item.id,x.n,x.whole]),[['a',3,true],['b',2,false]]);
 assert.deepEqual(readyParts(l).map(x=>x.item.id),['a']);
});
test('2 de 3 enviadas em outro aparelho: a linha diminui sem avisar que o pedido mudou',()=>{
 const it=n=>({id:'a',count:n,discipline:'CLP'}),was=[{id:'1',status:'open',docTitle:'P',items:[it(3)]}],sent={id:'2',status:'submitted',docTitle:'P',items:[it(2)],submission:{items:[{itemId:'a',questions:[{},{}]}]}},left={...was[0],items:[it(1)]};
 assert.deepEqual(requestChanges(was,[left,sent]),[]);
 assert.deepEqual(requestChanges(was,[{...left,items:[it(2)]},sent]).map(x=>[x.kind,x.was,x.n]),[['count',1,2]]);
 assert.deepEqual(sentBefore([left,sent],left,left.items[0]).map(x=>x.questions.length),[2]);
});
test('parte enviada em outro aparelho não aparece como pedido dispensado',()=>{
 const a={id:'a',count:2,discipline:'CLP',modality:'regular'},r={id:'r',count:2,discipline:'CLP',modality:'recovery'};
 const was=[{id:'1',status:'open',docTitle:'P',items:[a,r]}],sent={id:'2',status:'submitted',docTitle:'P',items:[a],submission:{items:[{itemId:'a',questions:[{}]}]}},now=[{id:'1',status:'open',docTitle:'P',items:[r]},sent];
 assert.deepEqual(requestChanges(was,now),[]);
 assert.equal(requestChanges(was,[now[0]]).length,1);
 assert.deepEqual(sentBefore(now,now[0],r).map(x=>x.item.id),['a']);
});
test('turmas: a recuperação e a segunda disciplina não contam como turma nova',()=>{
 const it=(name,shift,modality,discipline)=>({name,discipline,count:3,modality,classes:[{name,shift}]});
 const t=classTotals([it('3M1','M','regular','CLP'),it('3M1','M','recovery','CLP'),it('3V1','V','recovery','CLP'),it('3M1','M','regular','Redes')]);
 assert.equal(t.size,2);assert.deepEqual([...t.values()],[9,3]);
});
