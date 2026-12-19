import test from 'node:test';
import assert from 'node:assert/strict';
import {newToken,inviteLink,inviteMail,checkSubmission,submissionToEditor,itemLabel} from '../src/requests.js';

const PNG='data:image/png;base64,iVBORw0KGgo=';
const request={id:'r1',docTitle:'Simulado Técnico',due:'2027-03-10',status:'open',items:[
 {id:'a',discipline:'Eletrônica',course:'Técnico em Eletrotécnica',count:2,type:'multiple_choice',points:1,categoryId:'c1'},
 {id:'b',discipline:'Desenho',course:'Edificações',count:1,type:'essay'}]};

test('pedidos: chave longa, link e e-mail com todos os pedidos',()=>{
 const t=newToken();
 assert.ok(t.length>=40&&/^[A-Za-z0-9_-]+$/.test(t));
 assert.notEqual(t,newToken());
 const link=inviteLink('https://x.github.io/prancheta/',t);
 assert.equal(link,'https://x.github.io/prancheta/convite.html#'+t);
 const m=inviteMail({name:'Maria Souza',email:'maria@x.br'},[request,{...request,id:'r2',docTitle:'Prova 2',status:'imported'}],link);
 assert.match(m.body,/Olá, Maria!/);
 assert.match(m.body,/Simulado Técnico \(até 10\/03\/2027\)/);
 assert.doesNotMatch(m.body,/Prova 2/);
 assert.match(m.body,new RegExp(t));
 assert.ok(m.mailto.startsWith('mailto:maria%40x.br?subject='));
 assert.equal(itemLabel(request.items[0]),'2 questões (múltipla escolha) de Eletrônica – Técnico em Eletrotécnica, 1 pt cada');
});

test('pedidos: confere quantidade, gabarito e tipo antes de enviar',()=>{
 const mc=(right=0)=>({type:'multiple_choice',statement:'Qual?',images:[],options:['x','y','z'].map((t,i)=>({text:t,correct:i===right}))});
 let s={items:[{itemId:'a',questions:[mc()]},{itemId:'b',questions:[{type:'essay',statement:'Explique.'}]}]};
 let c=checkSubmission(request,s);
 assert.equal(c.ok,false);assert.equal(c.items[0].missing,1);
 s.items[0].questions.push({...mc(),options:mc().options.map(o=>({...o,correct:false}))});
 c=checkSubmission(request,s);
 assert.match(c.items[0].perQuestion[1].join(),/sem gabarito/);
 s.items[0].questions[1]=mc(2);
 s.items[1].questions=[mc()];
 assert.match(checkSubmission(request,s).items[1].perQuestion[0].join(),/discursiva/);
 s.items[1].questions=[{type:'essay',statement:'',images:['i1']}];
 assert.equal(checkSubmission(request,s).ok,true);
});

test('pedidos: envio vira questões do editor com imagens, gabarito e categoria; texto não vira HTML',()=>{
 const s={images:{i1:{url:PNG,width:10,height:5,name:'circuito.png'},bad:{url:'javascript:alert(1)'}},items:[
  {itemId:'a',questions:[{type:'multiple_choice',statement:'<b>Qual</b>\nlinha 2',images:['i1','bad'],options:[{text:'Um',correct:false},{text:'Dois',correct:true,image:'i1'}]}]},
  {itemId:'b',questions:[{type:'essay',statement:'Explique.',expected:'Resposta esperada'}]}]};
 const {questions,assets}=submissionToEditor(request,s);
 assert.equal(questions.length,2);
 assert.equal(assets.length,1);
 const q=questions[0];
 assert.equal(q.statement[0].content,'&lt;b&gt;Qual&lt;/b&gt;<br>linha 2');
 assert.equal(q.statement.filter(b=>b.type==='image').length,1);
 assert.equal(q.statement[1].assetId,assets[0].id);
 assert.deepEqual(q.answer.correctOptionIds,[q.options[1].id]);
 assert.equal(q.options[1].content[1].assetId,assets[0].id);
 assert.equal(q.categoryId,'c1');assert.equal(q.points,1);assert.equal(q.disciplineId,'Eletrônica');
 assert.equal(questions[1].type,'essay');assert.equal(questions[1].answer.explanation,'Resposta esperada');
});
