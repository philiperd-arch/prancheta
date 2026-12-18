import test from 'node:test';
import assert from 'node:assert/strict';
import {createSync,merge3,split} from '../src/sync.js';

// Servidor em memória que imita a tabela workspace_items (versão sobe a cada gravação).
function fakeServer(){
 const rows=new Map();
 const copy=v=>structuredClone(v);
 return {rows,client:email=>({
  list:async()=>[...rows].map(([key,r])=>({key,version:r.version,updated_by:r.by,updated_at:r.at})),
  fetch:async keys=>keys.filter(k=>rows.has(k)).map(key=>({key,version:rows.get(key).version,data:copy(rows.get(key).data)})),
  insert:async(key,data)=>{if(rows.has(key))throw Object.assign(Error('conflito'),{status:409});rows.set(key,{version:1,data:copy(data),by:email,at:new Date().toISOString()});return {key,version:1};},
  update:async(key,data,version)=>{const r=rows.get(key);if(!r||r.version!==version)return null;r.version++;r.data=copy(data);r.by=email;return {key,version:r.version};},
  remove:async(key,version)=>{const r=rows.get(key);if(!r||r.version!==version)return null;rows.delete(key);return {key};}
 })};
}
function browser(server,email,data){
 const box={data:structuredClone(data),saved:null};
 box.sync=createSync({
  client:server.client(email),
  getData:()=>box.data,
  adopt:edit=>{const next=structuredClone(box.data);edit(next);box.data=next;},
  loadBase:async()=>box.saved,
  saveBase:async list=>{box.saved=list;}
 });
 return box;
}
const q=(id,text)=>({id,kind:'question',statement:[{id:id+'-s',type:'text',content:text}],points:1});
const workspace=()=>({active:'d1',docs:[{id:'d1',title:'Prova 1',items:[q('a','A'),q('b','B')]}],bank:[],templates:[],assets:[],diagrams:[],disciplines:['Física'],topics:[],settings:{}});

test('divide o espaço em partes', ()=>{
 const parts=split(workspace());
 assert.deepEqual([...parts.keys()].sort(),['assets','bank','diagrams','disciplines','doc:d1','templates','topics']);
});

test('junta alterações diferentes na mesma avaliação', ()=>{
 const base={id:'d1',title:'P',items:[q('a','A'),q('b','B')]};
 const local={...structuredClone(base),title:'Prova nova',items:[q('a','A editada'),q('b','B'),q('c','C')]};
 const remote={...structuredClone(base),items:[q('a','A'),q('b','B do amigo'),q('d','D')]};
 const out=merge3(base,local,remote);
 assert.equal(out.title,'Prova nova');
 assert.deepEqual(out.items.map(i=>i.id),['a','b','c','d']);
 assert.equal(out.items[0].statement[0].content,'A editada');
 assert.equal(out.items[1].statement[0].content,'B do amigo');
});

test('exclusão de um lado e reordenação local', ()=>{
 const base=[q('a','A'),q('b','B'),q('c','C')];
 assert.deepEqual(merge3(base,[base[2],base[0],base[1]],[base[0],base[1],base[2],q('d','D')]).map(x=>x.id),['c','a','b','d']);
 assert.deepEqual(merge3(base,[base[0],base[2]],[base[0],base[1],base[2]]).map(x=>x.id),['a','c']);
 assert.deepEqual(merge3(base,[base[0],base[1],base[2]],[base[0],base[2]]).map(x=>x.id),['a','c']);
 assert.deepEqual(merge3(['x','y'],['x','y','z'],['w','x','y']),['w','x','y','z']);
});

test('dois navegadores trocam avaliações', async()=>{
 const server=fakeServer();
 const me=browser(server,'eu@x',workspace());
 await me.sync.run();
 assert.equal(server.rows.get('doc:d1').version,1);

 const friend=browser(server,'amigo@x',{active:null,docs:[],settings:{}});
 await friend.sync.run();
 assert.equal(friend.data.docs[0].title,'Prova 1');
 assert.equal(friend.data.active,'d1');

 // Os dois alteram questões diferentes ao mesmo tempo.
 me.data.docs[0].items[0].statement[0].content='A (eu)';
 friend.data.docs[0].items[1].statement[0].content='B (amigo)';
 friend.data.docs.push({id:'d2',title:'Prova 2',items:[]});
 await me.sync.run();
 await friend.sync.run();
 await me.sync.run();
 for(const who of [me,friend]){
  assert.deepEqual(who.data.docs.find(d=>d.id==='d1').items.map(i=>i.statement[0].content),['A (eu)','B (amigo)']);
  assert.ok(who.data.docs.some(d=>d.id==='d2'));
 }

 // Exclusão de uma avaliação chega ao outro lado.
 friend.data.docs=friend.data.docs.filter(d=>d.id!=='d2');
 await friend.sync.run();
 await me.sync.run();
 assert.ok(!me.data.docs.some(d=>d.id==='d2'));
 assert.ok(!server.rows.has('doc:d2'));
});

test('exemplo inicial de um navegador novo não é enviado', async()=>{
 const server=fakeServer();
 const me=browser(server,'eu@x',workspace());
 await me.sync.run();
 const example={id:'s1',title:'Exemplo',items:[q('e1','Exemplo')]};
 const friendData=workspace();
 friendData.docs=[structuredClone(example)];friendData.active='s1';
 const friend=createSyncWithSeed(server,'amigo@x',friendData,{docs:[{...example,id:'outro',items:[q('zz','Exemplo')]}],bank:[]});
 await friend.sync.run();
 assert.deepEqual(friend.data.docs.map(d=>d.id),['d1']);
 assert.ok(!server.rows.has('doc:s1'));
});
function createSyncWithSeed(server,email,data,seed){
 const box={data:structuredClone(data),saved:null};
 box.sync=createSync({client:server.client(email),getData:()=>box.data,adopt:edit=>{const n=structuredClone(box.data);edit(n);box.data=n;},loadBase:async()=>box.saved,saveBase:async l=>{box.saved=l;},seed});
 return box;
}
