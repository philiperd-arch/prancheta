import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDocx,latexText,zip} from '../src/docx.js';
import {seed} from '../src/models.js';

test('gera um .docx (zip) com as questões', ()=>{
 const s=seed();
 const bytes=buildDocx(s.docs[0],s);
 assert.deepEqual([...bytes.slice(0,4)],[0x50,0x4b,0x03,0x04]);
 const text=new TextDecoder().decode(bytes);
 assert.match(text,/word\/document\.xml/);
 assert.match(text,/Questão 1\. /);
 assert.match(text,/Relé térmico/);
});

test('fórmulas viram texto legível', ()=>{
 assert.equal(latexText('P = V \\cdot I'),'P = V · I');
 assert.equal(latexText('\\frac{V^{2}}{R}'),'(V²)/R');
 assert.equal(latexText('x_{1} \\approx 4 \\Omega'),'x₁ ≈ 4 Ω');
});

test('zip guarda arquivos com nome e tamanho', ()=>{
 const z=zip([{name:'a.txt',data:'olá'}]);
 assert.equal(new TextDecoder().decode(z.slice(30,35)),'a.txt');
});
