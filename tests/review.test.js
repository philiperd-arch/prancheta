import test from 'node:test';
import assert from 'node:assert/strict';
import {keyDistribution,reviewDocument} from '../src/review.js';
import {documentModel,option,question} from '../src/models.js';
import {swapRanges} from '../src/util.js';

const mc=(text,right)=>{
 const q=question('multiple_choice');
 q.statement[0].content=text;
 q.options=['um','dois','três','quatro'].map(t=>option(t+' '+text));
 q.answer.correctOptionIds=right==null?[]:[q.options[right].id];
 q.points=1;
 return q;
};
const exam=(...rights)=>({...documentModel('Prova'),discipline:'Física',target:rights.length,items:rights.map((r,i)=>mc('Enunciado '+i,r))});

test('conta as letras do gabarito e avisa quando a distribuição é desigual',()=>{
 const even=keyDistribution(exam(0,1,2,3,0,1,2,3));
 assert.deepEqual(even.letters.map(l=>l.questions.length),[2,2,2,2]);
 assert.equal(even.uneven,false);
 assert.equal(keyDistribution(exam(1,1,1,1,1,1,2,3)).uneven,true);
 assert.equal(keyDistribution(exam(1,1)).uneven,false,'poucas questões não geram aviso');
 assert.deepEqual(even.letters[1].questions.map(q=>q.number),[2,6]);
});
test('a revisão aponta a questão sem gabarito e a folha com problema',()=>{
 const d=exam(0,null),r=reviewDocument(d,{sheet:{count:1,outside:[d.items[0].id],oversize:[],card:null}});
 const by=id=>r.checks.find(c=>c.id===id);
 assert.equal(by('score').level,'ok');
 assert.equal(by('key').items[0].itemId,d.items[1].id);
 assert.equal(by('images').level,'error');
 assert.equal(by('pages').level,'ok');
 assert.equal(by('card').level,'off');
 assert.equal(r.questions,2);
 assert.ok(r.errors>=2);
});
test('sem pontuação a conferir quando a avaliação não vale nota',()=>{
 const d={...exam(0),showScore:false,showQuestionPoints:false,target:9};
 assert.equal(reviewDocument(d).checks.find(c=>c.id==='score').level,'off');
});
test('trocar duas folhas mantém a quebra de página entre elas',()=>{
 const it=(id,type='text')=>({id,type}),items=[it('x'),it('a'),it('q1','break'),it('b'),it('c'),it('q2','break'),it('z')];
 const out=swapRanges(items,{at:1,end:3},{at:3,end:6}).map(i=>i.id);
 assert.deepEqual(out,['x','b','c','q1','a','q2','z']);
});
