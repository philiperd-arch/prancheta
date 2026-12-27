import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyPack,mergePacks,packDraft,packRefs,samePack,unpackDraft} from '../src/convite/draft-merge.js';
const q=(id,statement=id,x={})=>({id,type:'essay',statement,images:[],options:[],...x});
const P=(list,box,at=0)=>({items:list?{'r|a':{list}}:{},boxes:box?{'r|a':{text:box}}:{},at:{'r|a':at}});
const ids=p=>(p.items['r|a']?.list||[]).map(x=>x.statement).join(' ');
test('rascunho: só um lado mudou, vale esse lado',()=>{
 const b=P([q('1')],'x');
 assert.equal(ids(mergePacks(b,b,P([q('1'),q('2')]))),'1 2');
 assert.equal(ids(mergePacks(b,P([q('1','um')],'x'),b)),'um');
 assert.equal(ids(mergePacks(b,b,P(null))),'');
 assert.deepEqual(mergePacks(b,b,P([q('1')])).boxes,{});
});
test('rascunho: os dois lados mudaram, nada escrito se perde',()=>{
 const b=P([q('1'),q('2')]);
 assert.equal(ids(mergePacks(b,P([q('1'),q('2'),q('3')],'',5),P([q('1'),q('2'),q('4')],'',9))),'1 2 4 3');
 // Excluída num lado e intacta no outro: sai. Mudada no outro: fica.
 assert.equal(ids(mergePacks(b,P([q('2'),q('3')]),P([q('1'),q('2','dois')],'',9))),'dois 3');
 assert.equal(ids(mergePacks(b,P([q('2'),q('3')]),P([q('1','um'),q('2')],'',9))),'um 2 3');
 // A mesma questão nos dois: vale a mais recente.
 assert.equal(ids(mergePacks(b,P([q('1','velha'),q('2')],'',1),P([q('1','nova'),q('2')],'',2))),'nova 2');
 // Texto do quadro: o que tem texto vence o vazio.
 assert.equal(mergePacks(P(null,'a'),P(null,null,9),P(null,'ab',1)).boxes['r|a'].text,'ab');
 // Primeira vez (sem base): junta os dois aparelhos.
 assert.equal(ids(mergePacks(emptyPack(),P([q('1')]),P([q('2')]))),'1 2');
});
test('rascunho: ida e volta, com a questão em edição e as imagens',()=>{
 const drafts={r:{a:{list:[q('1'),q('2','2',{images:['img1']})]},b:{list:[]}},velho:{a:{list:[q('9')]}}},compose={'r|a':{text:'novo',editing:1,preview:true},'r|b':{text:'',editing:null}};
 const on=r=>r==='r',p=packDraft(drafts,compose,on);
 assert.deepEqual([Object.keys(p.items),p.boxes['r|a'].editing,packRefs(p)],[['r|a'],'2',['img1']]);
 p.items['r|a'].list.unshift(q('0'));
 const d={r:{x:{list:[q('z')]}},velho:drafts.velho},c={'r|a':{text:'',editing:null,preview:true}};
 unpackDraft(p,d,c,on);
 assert.deepEqual([Object.keys(d.r),c['r|a'].editing,c['r|a'].preview,d.velho.a.list.length],[['a'],2,true,1]);
 assert.ok(samePack(p,packDraft(d,c,on)));
});
test('rascunho: imagem no quadro, mesmo sem texto, vai para o outro aparelho',()=>{
 const base={images:['i1'],options:[{text:'',image:'i2'}]},p=packDraft({},{'r|a':{text:'',editing:null,base}},()=>true),c={};
 assert.deepEqual(packRefs(p).sort(),['i1','i2']);
 unpackDraft(p,{},c,()=>true);assert.deepEqual(c['r|a'].base,base);
 assert.deepEqual(packDraft({},{'r|a':{text:'',editing:null,base:{images:[],options:[]}}},()=>true).boxes,{});
});
