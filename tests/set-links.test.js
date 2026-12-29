import test from 'node:test';
import assert from 'node:assert/strict';
import {linkPath,setLinks} from '../src/convite/set-links.js';
const q=t=>({type:'essay',statement:t,options:[],images:[]});
const card=(id,letter,row,col,list=[])=>({id,letter,tone:letter==='A'?'M':'V',row,col,list});
test('regular de um turno liga na recuperação do outro',()=>{
 const l=setLinks([card('0','A',0,0),card('1','B',1,0),card('2','B',0,1),card('3','A',1,1)]);
 assert.deepEqual(l,[{a:'0',b:'3',tone:'M',on:false},{a:'1',b:'2',tone:'V',on:false}]);
});
test('três turmas: cada uma liga na mais próxima, e a que já divide a questão vem primeiro',()=>{
 const far=[card('0','B',2,0),card('1','B',0,1),card('2','B',1,1)];
 assert.deepEqual(setLinks(far).map(x=>x.a+x.b),['02','21']);
 const x=q('Uma questão');
 assert.deepEqual(setLinks([card('0','B',2,0,[x]),card('1','B',0,1,[x]),card('2','B',1,1)]).map(x=>[x.a+x.b,x.on]),[['01',true],['02',false]]);
});
test('turma sozinha no conjunto não tem linha',()=>assert.deepEqual(setLinks([card('0','A',0,0),card('1','B',1,0)]),[]));
test('desenho: S de um lado ao outro, arco na mesma coluna',()=>{
 assert.equal(linkPath({x:0,y:0,bend:10},{x:20,y:100,bend:-10}),'M0 0C8 0 12 100 20 100');
 assert.equal(linkPath({x:0,y:0,bend:10},{x:0,y:100,bend:10}),'M0 0C10 0 10 100 0 100');
});
