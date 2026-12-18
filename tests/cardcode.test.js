import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeCard,decodeGrid,capacity,CODE_N} from '../src/cardcode.js';

const card=(n,title='Prova de Eletricidade — 2º bimestre')=>({
 examId:0xBEEF,title,total:10,
 rows:Array.from({length:n},(_,i)=>({number:i+1+(i>=5?1:0),type:i%7===3?'mr':i%9===4?'tf':'mc',count:i%9===4?2:5,answer:i%7===3?[0,2]:[i%5%(i%9===4?2:5)],points:i%3?0.5:0.75})),
 layout:{y0:0.12,dy:0.033,dx:0.045,rx:0.018,ry:0.012,cols:[{x0:0.1,rows:Math.ceil(n/2)},{x0:0.55,rows:Math.floor(n/2)}]}
});

test('código do cartão: ida e volta', ()=>{
 const c=card(20);
 const grid=encodeCard(c);
 assert.ok(grid.length<=CODE_N&&grid.length>=14);
 const back=decodeGrid(grid);
 assert.equal(back.examId,0xBEEF);
 assert.ok(back.title===''||'PROVA DE ELETRICIDADE 2º BIMESTRE'.startsWith(back.title));
 assert.equal(back.rows.length,20);
 assert.deepEqual(back.rows.map(r=>r.number),c.rows.map(r=>r.number));
 assert.deepEqual(back.rows.map(r=>r.answer),c.rows.map(r=>r.answer));
 assert.deepEqual(back.rows.map(r=>r.type),c.rows.map(r=>r.type));
 assert.deepEqual(back.rows.map(r=>r.points),c.rows.map(r=>r.points));
 assert.ok(Math.abs(back.layout.dy-0.033)<0.0002);
 assert.equal(back.layout.cols[1].rows,10);
 assert.equal(back.total,10);
});

test('código do cartão: erro de leitura é detectado', ()=>{
 const grid=encodeCard(card(12));
 grid[5][6]^=1;
 assert.throws(()=>decodeGrid(grid));
});

test('código do cartão: provas grandes cabem', ()=>{
 assert.ok(capacity()>800);
 const grid=encodeCard(card(50));
 assert.ok(grid);
 assert.equal(decodeGrid(grid).rows.length,50);
});
