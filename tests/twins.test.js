import test from 'node:test';
import assert from 'node:assert/strict';
import {twinEdits,twinState} from '../src/convite/twins.js';
const e=(place,t,x={})=>({key:place+t,place,item:{place},q:{id:place+t,type:'essay',statement:t,images:[],options:[],expected:'',...x}});
const yes=()=>true,run=(l,change,share=yes)=>{const b=twinState(l);change();const r=twinEdits(b,l,share);return [r.edits.map(x=>x.from.key+'>'+x.to.key),r.waiting];};
test('mudança numa questão vai para as iguais das outras turmas',()=>{
 let l=[e('a','x'),e('b','x'),e('c','x'),e('a','y'),e('b','y')];
 assert.deepEqual(run(l,()=>{l[0].q.statement='x2';}),[['ax>bx','ax>cx'],[]]);
 l=[e('a','x'),e('b','x')];assert.deepEqual(run(l,()=>{l[1].q.expected='r';}),[['bx>ax'],[]]);
 l=[e('a','x'),e('b','x')];assert.deepEqual(run(l,()=>{l[1].q={expected:'',options:[],images:[],statement:'x',type:'essay',id:'bx'};}),[[],[]]);
});
test('não muda as que não podem ser compartilhadas, as da mesma turma nem as que já eram diferentes',()=>{
 let l=[e('a','x'),e('b','x')];assert.deepEqual(run(l,()=>{l[0].q.statement='z';},()=>false),[[],[]]);
 l=[e('a','x'),{...e('a','x'),key:'a2'},e('b','w')];assert.deepEqual(run(l,()=>{l[0].q.statement='z';}),[[],[]]);
 l=[e('a','x'),e('b','x')];assert.deepEqual(run(l,()=>{l[0].q.statement='1';l[1].q.statement='2';}),[[],[]]);
});
test('texto todo apagado espera o novo antes de mudar as cópias',()=>{
 const l=[e('a','x'),e('b','x')];assert.deepEqual(run(l,()=>{l[0].q.statement='';}),[[],['ax']]);
 const v=[e('a',''),e('b','')];assert.deepEqual(run(v,()=>{v[0].q.statement='novo';}),[[],[]]);
});
