import test from 'node:test';
import assert from 'node:assert/strict';
import {cardPlan} from '../src/card-layout.js';
import {documentModel,templates} from '../src/models.js';
import {encodeCard,decodeGrid} from '../src/cardcode.js';

const plan=o=>cardPlan(documentModel('P'),templates[0],{width:5,...o});
test('poucas questões mantêm o código ao lado do gabarito',()=>{
 assert.equal(plan({count:4}).layout,'side');
 assert.equal(plan({count:20}).layout,'side');
});
test('mais colunas levam o código para o alto do cartão',()=>{
 const p=plan({count:20,chosen:4});
 assert.equal(p.columns,4);assert.notEqual(p.layout,'side');
 assert.equal(plan({count:90}).columns,5);
 assert.equal(plan({count:90,chosen:7}).columns,plan({count:90}).max);
 assert.equal(plan({count:3,chosen:5}).columns,3);
});
test('código de leitura comporta 100 questões com pontos diferentes',()=>{
 const rows=Array.from({length:100},(_,i)=>({number:i+1,type:'mc',count:5,answer:[i%5],points:i<50?.1:.11}));
 const grid=encodeCard({examId:7,title:'Simulado',total:10,rows,layout:{y0:.1,dy:.03,dx:.03,rx:.01,ry:.01,cols:Array.from({length:5},(_,i)=>({x0:.05+i*.19,rows:20}))}});
 assert.ok(grid);
 assert.deepEqual(decodeGrid(grid).rows.map(r=>r.answer),rows.map(r=>r.answer));
});
