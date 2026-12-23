import {test} from 'node:test';
import assert from 'node:assert/strict';
import {question,documentModel,score,total,seed} from '../src/models.js';
import {applyEvenPoints,correct,distribute,evenPoints} from '../src/services.js';
import {answerKey,applyImport,exportPayload,fileName,fingerprint,versions} from '../src/transfer.js';

test('distribuição em décimos fecha a meta sem centésimos',()=>{
 const doc=documentModel();doc.target=10;
 doc.items=[question(),question(),question()];
 distribute(doc,'equal',10);
 assert.equal(total(doc),1000);
 for(const q of doc.items)assert.equal(score(q)%10,0);
});
test('exportação e importação preservam a avaliação e as imagens usadas',()=>{
 const state=seed();
 const doc=state.docs[0];
 state.assets.push({id:'img-usada',url:'data:image/png;base64,AA=='},{id:'img-sobra',url:'data:image/png;base64,AA=='});
 doc.headerImageId='img-usada';
 const payload=JSON.parse(JSON.stringify(exportPayload(state,doc)));
 assert.deepEqual(payload.assets.map(a=>a.id),['img-usada']);
 const target=seed();target.assets=[];
 const opened=applyImport(target,payload);
 const imported=target.docs.find(d=>d.id===opened);
 assert.equal(target.active,opened);
 assert.notEqual(opened,doc.id);
 assert.deepEqual(imported.items,doc.items);
 assert.equal(target.assets.length,1);
 assert.throws(()=>applyImport(seed(),{foo:1}));
});
test('assinatura muda quando a avaliação muda',()=>{
 const doc=seed().docs[0],before=fingerprint(doc);
 doc.items[0].points=9;
 assert.notEqual(fingerprint(doc),before);
});
test('versões têm gabarito correto e mantêm Verdadeiro/Falso',()=>{
 const doc=seed().docs[0];
 const tf=question('true_false','Afirmação');tf.answer.correctOptionIds=[tf.options[1].id];
 doc.items.push(tf);
 const {list,key}=versions(doc,{count:3,seed:'X1'});
 assert.deepEqual(list.map(v=>v.version),['A','B','C']);
 for(const v of list){
  const t=v.items.find(q=>q.type==='true_false');
  assert.equal(t.options[0].content[0].content,'Verdadeiro');
  assert.equal(correct(t),'B');
 }
 assert.equal(key.items.filter(i=>i.type==='title').length,3);
 assert.equal(new Set(key.items.map(i=>i.id)).size,key.items.length);
 assert.deepEqual(versions(doc,{count:2,seed:'X1'}).list[1].items.map(q=>q.sourceId),list[1].items.map(q=>q.sourceId));
});
test('gabarito é um documento novo',()=>{
 const doc=seed().docs[0],key=answerKey(doc,true);
 assert.notEqual(key.id,doc.id);assert.equal(key.sourceId,doc.id);
 assert.ok(key.items[0].content.startsWith('1. B'));
});
test('nome de arquivo sem acentos nem símbolos',()=>{
 assert.equal(fileName('Avaliação Final: Comandos Elétricos'),'avaliacao-final-comandos-eletricos.json');
});
test('versões embaralham só dentro de cada categoria',()=>{
 const doc=documentModel();
 const make=(cat,n)=>Array.from({length:n},(_,i)=>{const q=question('essay','Q '+cat+i);q.categoryId=cat;return q;});
 doc.items=[...make('mat',5),...make('fis',5)];
 for(const seedCode of ['A1','B2','C3','D4']){
  const {list}=versions(doc,{count:2,seed:seedCode});
  for(const v of list)assert.deepEqual(v.items.map(q=>q.categoryId),[...Array(5).fill('mat'),...Array(5).fill('fis')]);
 }
});

test('múltipla escolha sem pontos à mostra: valor igual e automático',()=>{
 const doc=documentModel('Prova');
 doc.items=Array.from({length:11},()=>question('multiple_choice','x'));
 doc.items[3].points=5;doc.items[4].pointsLocked=true;
 assert.equal(applyEvenPoints(doc),false);
 doc.showQuestionPoints=false;
 assert.equal(applyEvenPoints(doc),true);
 assert.equal(total(doc),1000);
 assert.deepEqual([...new Set(doc.items.map(q=>q.points))],[.91,.9]);
 doc.items.reverse();
 assert.equal(applyEvenPoints(doc),false);
 doc.items.pop();applyEvenPoints(doc);
 assert.ok(doc.items.every(q=>q.points===1));
 doc.items.push(question('essay','y'));
 assert.equal(evenPoints(doc),false);
});
