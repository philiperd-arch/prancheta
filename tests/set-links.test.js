import test from 'node:test';
import assert from 'node:assert/strict';
import {linkPath,setLinks} from '../src/convite/set-links.js';
const q=t=>({type:'essay',statement:t,options:[],images:[]});
const card=(id,letter,row,col,list=[])=>({id,letter,tone:letter==='A'?'M':'V',row,col,want:1,full:true,list});
const x=q('Uma questão'),y=q('Outra questão');
test('regular de um turno liga na recuperação do outro só depois de aproveitar a questão',()=>{
 const four=(a,b)=>[card('0','A',0,0,[x]),card('1','B',1,0,[y]),card('2','B',0,1,b),card('3','A',1,1,a)];
 assert.deepEqual(setLinks(four([],[])),[]);
 assert.deepEqual(setLinks(four([x],[])),[{a:'0',b:'3',tone:'M',part:false}]);
 assert.deepEqual(setLinks(four([x],[y])),[{a:'0',b:'3',tone:'M',part:false},{a:'1',b:'2',tone:'V',part:false}]);
});
test('três turmas: cada uma liga na mais próxima; quem não aproveitou fica sem linha',()=>{
 const ids=(a,b,c)=>setLinks([card('0','B',2,0,a),card('1','B',0,1,b),card('2','B',1,1,c)]).map(l=>l.a+l.b);
 assert.deepEqual(ids([x],[x],[x]),['02','21']);
 assert.deepEqual(ids([x],[x],[]),['01']);
 assert.deepEqual(ids([],[x],[x]),['12']);
});
test('linha pontilhada até tudo ficar pronto e aproveitado nas duas turmas',()=>{
 const z=q('Terceira questão'),part=(a,b,wa=2,wb=wa)=>setLinks([{...card('0','A',0,0,a),want:wa,full:a.length>=wa},{...card('1','A',1,1,b),want:wb,full:b.length>=wb}]).map(l=>l.part);
 assert.deepEqual(part([x],[x]),[true]);
 assert.deepEqual(part([x,y],[x]),[true]);
 assert.deepEqual(part([x,y],[x,z]),[true]);
 assert.deepEqual(part([x,y],[x,y]),[false]);
 assert.deepEqual(part([x,y],[x],2,1),[false]);
 assert.deepEqual(part([x,y],[]),[]);
});
test('turma sozinha no conjunto não tem linha',()=>assert.deepEqual(setLinks([card('0','A',0,0),card('1','B',1,0)]),[]));
test('desenho: S de um lado ao outro, arco na mesma coluna',()=>{
 assert.equal(linkPath({x:0,y:0,bend:10},{x:20,y:100,bend:-10}),'M0 0C8 0 12 100 20 100');
 assert.equal(linkPath({x:0,y:0,bend:10},{x:0,y:100,bend:10}),'M0 0C10 0 10 100 0 100');
});
