import test from 'node:test';
import assert from 'node:assert/strict';
import {dueNote,initials} from '../src/simulado.js';

test('iniciais do professor',()=>{
 assert.deepEqual(['Beto de Lima','Ana','maria dos Santos e Silva',''].map(initials),['BL','A','MS','?']);
});
test('etiqueta do prazo: vencido, perto e longe',()=>{
 const t='2026-12-30',f=d=>{const n=dueNote(d,t);return n&&n.tone+' '+n.text;};
 assert.deepEqual(['2026-12-29',t,'2026-12-31','2027-01-02','2027-01-03',''].map(f),['late Prazo venceu em 29/12','todo Prazo é hoje','todo Prazo é amanhã','todo Faltam 3 dias','plain Prazo 03/01',null]);
});
