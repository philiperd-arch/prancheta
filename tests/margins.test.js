import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkMargins,cm,marginPresets,pageMargins,resolveMargins,sameMargins} from '../src/margins.js';

test('sem margem própria usa a margem do modelo',()=>{
 assert.deepEqual(resolveMargins({},{margin:16}),{top:16,bottom:16,left:16,right:16,mirror:false});
 const normal=marginPresets.find(p=>p.id==='normal').margins;
 assert.ok(sameMargins(resolveMargins({margins:normal},{margin:16}),normal));
});
test('margens espelhadas trocam os lados nas páginas pares',()=>{
 const m=resolveMargins({margins:{top:25.4,bottom:25.4,left:31.8,right:25.4,mirror:true}},{margin:16});
 assert.equal(pageMargins(m,1).left,31.8);
 assert.equal(pageMargins(m,2).left,25.4);
 assert.equal(pageMargins(m,2).right,31.8);
});
test('valida a área útil e formata em centímetros',()=>{
 assert.equal(checkMargins({top:10,bottom:10,left:10,right:10},'portrait'),'');
 assert.match(checkMargins({top:10,bottom:10,left:80,right:80},'portrait'),/largura/);
 assert.match(checkMargins({top:70,bottom:70,left:10,right:10},'landscape'),/altura/);
 assert.equal(cm(12.7),'1,27 cm');assert.equal(cm(30),'3 cm');assert.equal(cm(50.8),'5,08 cm');
});
