import test from 'node:test';
import assert from 'node:assert/strict';
import {readyParts} from '../src/convite/question-sets.js';
import {classTotals} from '../src/requests.js';
import {requestChanges,sentBefore} from '../src/extra-requests.js';
const p=(id,d,rec,done,want=2)=>({item:{id,discipline:d,course:'E',year:'3',modality:rec?'recovery':'regular'},done,want}),ids=l=>readyParts(l).map(x=>x.item.id).join();
test('envio parcial: vai a prova regular completa; a recuperação espera',()=>{
 assert.equal(ids([p('a','CLP',0,2),p('b','CLP',0,2),p('r','CLP',1,1)]),'a,b');
 assert.equal(ids([p('a','CLP',0,2),p('b','CLP',0,1),p('r','CLP',1,2)]),'r');// falta uma turma da regular: a recuperação pronta pode ir
 assert.equal(ids([p('a','CLP',0,2),p('x','Redes',0,0),p('s','Eólica',1,2)]),'a,s');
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
