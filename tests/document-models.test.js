import test from 'node:test';
import assert from 'node:assert/strict';
import {documentFrom,insertAt,makeModel,modelsOf,oneColumn} from '../src/document-models.js';
import {block,documentModel,question} from '../src/models.js';

const base=()=>{const d=documentModel('Bimestral');d.discipline='Física';d.date='2027-03-01';d.plan={a:1};d.items=[block('heading','Parte 1'),question('multiple_choice')];return d;};
test('modelo sem questões guarda só a estrutura',()=>{
 const m=makeModel(base(),{name:'Padrão'});
 assert.equal(m.kind,'model');assert.equal(m.doc.items.length,1);assert.equal(m.doc.date,'');assert.equal(m.doc.plan,undefined);assert.equal(m.doc.discipline,'Física');
});
test('avaliação criada do modelo tem identificações próprias',()=>{
 const m=makeModel(base(),{name:'Completo',withQuestions:true}),state={templates:[{id:'visual'},m]};
 assert.deepEqual(modelsOf(state),[m]);
 const d=documentFrom('model:'+m.id,'Prova 2',state),q=d.items[1],old=m.doc.items[1];
 assert.equal(d.title,'Prova 2');assert.notEqual(d.id,m.doc.id);assert.notEqual(q.id,old.id);
 assert.equal(q.options.length,old.options.length);assert.notEqual(q.options[0].id,old.options[0].id);
 assert.ok(q.answer.correctOptionIds.every(x=>q.options.some(o=>o.id===x)));
});
test('modelo excluído ou vazio vira avaliação em branco; simulado vem com o cartão, em duas colunas',()=>{
 assert.equal(documentFrom('model:nada','A',{templates:[]}).title,'A');
 assert.deepEqual(documentFrom('type:simulado','S',{templates:[]}).items.map(i=>i.type),['answer-card','break']);
 const s=documentFrom('type:simulado','S',{templates:[]});assert.equal(s.columns,2);assert.equal(s.margins.left,12.7);assert.equal(s.items[0].cardInstructions,undefined);
});
test('no simulado com cartão, as questões que chegam entram em uma coluna; nas outras provas, como vieram',()=>{
 const q=()=>{const x=question('multiple_choice');x.layout={...x.layout,span:true,columns:2,order:'row',size:12};return x;},s=documentFrom('type:simulado','S',{templates:[]});
 const [a]=oneColumn(s,[q()]);assert.deepEqual(a.layout,{columns:1,keepTogether:true,span:false,size:12});
 const [b]=oneColumn(documentFrom('type:prova','P',{templates:[]}),[q()]);assert.equal(b.layout.span,true);assert.equal(b.layout.columns,2);
 const card=s.items.find(i=>i.type==='answer-card');assert.equal(insertAt(s.items,card.id),2);assert.equal(insertAt(s.items,'nada'),2);
 assert.equal(insertAt([a,b],a.id),1);
});
