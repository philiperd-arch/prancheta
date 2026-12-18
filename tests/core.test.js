import {test} from 'node:test';
import assert from 'node:assert/strict';
import {question,documentModel,score,total,seed} from '../src/models.js';
import {correct,distribute,shuffled,parseDocument,keyDocument} from '../src/services.js';

test('soma em centésimos, inclusive os subitens',()=>{
 const doc=documentModel();
 const q=question();q.points=0.1;
 const r=question('essay');r.subitems=[{points:0.1},{points:0.2}];
 doc.items=[q,r];assert.equal(score(r),30);assert.equal(total(doc),40);
});
test('distribuição preserva questões bloqueadas e fecha a meta',()=>{
 const doc=seed().docs[0];doc.target=12.13;doc.items[0].pointsLocked=true;
 distribute(doc,'proportional');
 assert.equal(score(doc.items[0]),200);assert.equal(total(doc),1213);
});
test('embaralhamento é determinístico e mantém respostas por ID',()=>{
 const original=seed().docs[0];const previous=structuredClone(original);
 const a=shuffled(original,'abc','A'),b=shuffled(original,'abc','B');
 assert.deepEqual(a.items,b.items);assert.deepEqual(original,previous);
 for(const q of a.items.filter(q=>q.options.length)){
  assert.ok(q.options.some(o=>q.answer.correctOptionIds.includes(o.id)));
  assert.equal(correct(q),String.fromCharCode(65+q.options.findIndex(o=>q.answer.correctOptionIds.includes(o.id))));
 }
 assert.ok(keyDocument(a,false).items[0].content.startsWith('1.'));
});
test('importação básica aceita documentos e rejeita estruturas inválidas',()=>{
 const doc=seed().docs[0],copy=parseDocument(doc);
 assert.notEqual(copy.id,doc.id);
 assert.deepEqual(copy.items,doc.items);
 assert.throws(()=>parseDocument({title:'Inválida',items:false}));
 assert.throws(()=>parseDocument({title:'Inválida',items:[],schemaVersion:9}));
});
test('cópia da questão no documento é independente do banco',()=>{
 const data=seed();const q=data.docs[0].items[0];const original=data.bank.find(b=>b.id===q.sourceId);
 q.statement[0].content='Editada';assert.notEqual(original.statement[0].content,q.statement[0].content);
});