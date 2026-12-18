import test from 'node:test';
import assert from 'node:assert/strict';
import {createCorretorSync} from '../src/corretor/sync.js';

// Servidor de mentira com versões, como a tabela corretor_items.
function fakeServer(){
 const rows=new Map();
 const copy=v=>JSON.parse(JSON.stringify(v));
 return {rows,client:{
  list:async()=>[...rows].map(([key,r])=>({key,version:r.version})),
  fetch:async keys=>keys.filter(k=>rows.has(k)).map(k=>({key:k,version:rows.get(k).version,data:copy(rows.get(k).data)})),
  insert:async(key,data)=>{if(rows.has(key)){const e=new Error('conflito');e.status=409;throw e;}rows.set(key,{version:1,data:copy(data)});return {version:1};},
  update:async(key,data,version)=>{const r=rows.get(key);if(!r||r.version!==version)return null;r.version++;r.data=copy(data);return {version:r.version};},
  remove:async(key,version)=>{const r=rows.get(key);if(!r||r.version!==version)return null;rows.delete(key);return {version};}
 }};
}
function device(client,db){
 let base=[];
 const s=createCorretorSync({client,getDb:()=>db,changed(){},loadBase:()=>base,saveBase:b=>{base=b;}});
 return {db,run:()=>s.run().then(()=>{if(s.lastError)throw s.lastError;})};
}

test('corretor: notas do celular aparecem no computador e as duas notas novas se juntam',async()=>{
 const {client}=fakeServer();
 const phone=device(client,{classes:[{id:'t1',name:'2A',students:[{id:'a',name:'Ana'},{id:'b',name:'Bruno'}]}],exams:{'123':{title:'P1',results:{a:{grade:8}}}},classId:'t1'});
 const pc=device(client,{classes:[],exams:{},classId:null});
 await phone.run();await pc.run();
 assert.equal(pc.db.classes[0].name,'2A');
 assert.equal(pc.db.exams['123'].results.a.grade,8);
 assert.equal(pc.db.classId,'t1');
 // Cada aparelho lança uma nota diferente na mesma prova, sem sincronizar no meio.
 phone.db.exams['123'].results.b={grade:6};
 pc.db.exams['123'].results.a={grade:9};
 await phone.run();await pc.run();await phone.run();
 assert.deepEqual(phone.db.exams['123'].results,{a:{grade:9},b:{grade:6}});
 assert.deepEqual(pc.db.exams['123'].results,phone.db.exams['123'].results);
 // Apagar a prova num aparelho apaga no outro.
 delete pc.db.exams['123'];
 await pc.run();await phone.run();
 assert.equal(phone.db.exams['123'],undefined);
});
