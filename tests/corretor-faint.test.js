import test from 'node:test';import assert from 'node:assert/strict';
import {markFaint} from '../src/corretor/omr.js';
// 6 questões de 5 alternativas; o papel escurece para baixo (sombra). tone(i,k): quanto a bolinha é mais escura que o papel (0 a 1).
const card=tone=>Array.from({length:6},(_,i)=>{const paper=200-i*12,t=[0,1,2,3,4].map(k=>tone(i,k)||0);
 return {fills:t.map(x=>x>0.6?1:0),tones:t.map(x=>paper-(paper-40)*x),rings:t.map(()=>paper),uv:t.map((_,k)=>[k*.1,i*.1]),radius:[.03,.03],doubt:false};});
test('marca clara ao lado da cheia deixa a questão em dúvida',()=>{
 const rows=markFaint(card((i,k)=>i===2?(k===1?1:k===3?.3:0):k===0?1:0),40);
 assert.deepEqual(rows[2].faint,[3]);assert.equal(rows[2].doubt,true);
 assert.deepEqual(rows.filter(r=>r.doubt).length,1);
});
test('borda de sombra escurece a bolinha e o papel em volta: não é marca',()=>{
 const rows=card((i,k)=>k===0?1:i===3&&k===4?.35:0);rows[3].rings[4]=rows[3].tones[4]+2;
 assert.equal(markFaint(rows,40).some(r=>r.doubt),false);
});
test('lápis apagado e sombra não geram aviso',()=>{
 const rows=markFaint(card((i,k)=>k===0?1:i===4&&k===2?.12:0),40);
 assert.equal(rows.some(r=>r.doubt),false);
});
