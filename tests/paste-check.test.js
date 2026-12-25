import test from 'node:test';
import assert from 'node:assert/strict';
import {parseQuestions,looksLikeQuestions} from '../src/paste.js';
import {checkDocument,finder,findMatches,replaceAll,replaceInHtml} from '../src/check.js';
import {question,option} from '../src/models.js';

test('separa questões numeradas, alternativas e gabarito', ()=>{
 const text=`1) (2,0 pts) Qual dispositivo protege o motor contra sobrecarga?
a) Contator
b) Relé térmico
c) Botoeira
d) Fusível
Resposta: B

Questão 2 - Explique o circuito de selo.
Use suas palavras.

3. A tensão de linha em 220 V vale:
(A) 127 V
(B) 220 V *
(C) 380 V`;
 const qs=parseQuestions(text);
 assert.equal(qs.length,3);
 assert.equal(qs[0].points,2);
 assert.equal(qs[0].statement,'Qual dispositivo protege o motor contra sobrecarga?');
 assert.deepEqual(qs[0].options.map(o=>o.correct),[false,true,false,false]);
 assert.equal(qs[0].type,'multiple_choice');
 assert.equal(qs[1].type,'essay');
 assert.equal(qs[1].statement,'Explique o circuito de selo.\nUse suas palavras.');
 assert.deepEqual(qs[2].options.map(o=>o.text),['127 V','220 V','380 V']);
 assert.equal(qs[2].options[1].correct,true);
 assert.ok(looksLikeQuestions(text));
 assert.ok(!looksLikeQuestions('Um texto comum\ncom duas linhas.'));
});

test('alternativas na mesma linha e continuação de linha', ()=>{
 const qs=parseQuestions('Quanto é 2+2?\na) 3 b) 4 c) 5\n\n2) Marque a correta:\na) primeira parte\ncontinua aqui\nb) outra');
 assert.equal(qs.length,2);
 assert.deepEqual(qs[0].options.map(o=>o.text),['3','4','5']);
 assert.equal(qs[1].options[0].text,'primeira parte continua aqui');
});

test('verificação aponta problemas', ()=>{
 const a=question('multiple_choice','Digite o enunciado aqui.');
 a.points=0;
 const b=question('multiple_choice','Qual é a cor do céu num dia limpo?');
 b.options=['Azul','Azul','Verde'].map(option);b.answer.correctOptionIds=[b.options[0].id];b.points=10;
 const issues=checkDocument({title:'Prova',target:10,items:[a,b]});
 const text=issues.map(i=>i.text).join(' | ');
 assert.match(text,/Enunciado/);
 assert.match(text,/Sem resposta correta/);
 assert.match(text,/vazia/);
 assert.match(text,/repetidas/);
 assert.match(text,/0 pontos/);
 assert.ok(!/soma dos pontos/.test(text));
 b.points=8;
 assert.match(checkDocument({title:'P',target:10,items:[b]}).map(i=>i.text).join(),/soma dos pontos/);
});

test('localizar e substituir respeita formatação', ()=>{
 assert.deepEqual(replaceInHtml('<b class="motor">motor</b>',/motor/g,'X'),{html:'<b class="motor">X</b>',count:1});
 const q=question('multiple_choice','O <b>Motor</b> trifásico e o motor monofásico.');
 q.options=['motor A','bomba'].map(option);
 const re=finder('motor');
 assert.equal(findMatches([q],re).length,3);
 assert.equal(replaceAll([q],finder('motor'),'MOTOR'),3);
 assert.equal(q.statement[0].content,'O <b>MOTOR</b> trifásico e o MOTOR monofásico.');
 assert.equal(findMatches([q],finder('MOTOR',{caseSensitive:true,wholeWord:true})).length,3);
 assert.equal(findMatches([q],finder('MOT',{wholeWord:true})).length,0);
});
test('letra sozinha na linha, com o texto embaixo',()=>{
 const [q]=parseQuestions('1) Quais componentes?\n\nA)\nContator e temporizador.\nB)\n\nBotoeiras e relé.\nC)\nDisjuntor *\n\nD) outro\n\nResposta: c');
 assert.equal(q.statement,'Quais componentes?');assert.deepEqual(q.options.map(o=>o.text),['Contator e temporizador.','Botoeiras e relé.','Disjuntor','outro']);assert.deepEqual(q.options.map(o=>o.correct),[false,false,true,false]);
 assert.deepEqual(parseQuestions('1) X?\na) um\nb)\nc) três')[0].options.map(o=>o.text),['um','','três']);
});
