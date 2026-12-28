import test from 'node:test';
import assert from 'node:assert/strict';
import {joinRequests,splitRequests,dropItems,itemsPatch,commonValue,sameItems} from '../src/request-group.js';
import {splitItem} from '../src/request-classes.js';

const line=(id,name,extra={})=>({id,discipline:'Eletrônica de Potência',course:'Eletrotécnica',year:'3º ano',type:'multiple_choice',count:3,notes:'',classes:[{name,shift:name[1]}],...extra});
const A={id:'A',due:'2027-01-04',items:[line('a','3M1ELT',{extraOf:'o/1'})]},B={id:'B',items:[line('b','3V1ELT',{count:1,extraOf:'o/2',replaces:1})]};
const C={id:'C',due:'2027-01-04',items:[line('c','3M1ELT',{modality:'recovery',extraOf:'o/3'})]},D={id:'D',due:'2027-01-04',items:[line('d','3V1ELT',{modality:'recovery',extraOf:'o/4'})]};
const all=[A,B,C,D],same=rows=>rows.map(g=>({id:g.id,items:g.items}));

test('junta turmas iguais de pedidos diferentes, regular antes da recuperação',()=>{
 const l=joinRequests([C,A,B,D]);
 assert.deepEqual(l.map(g=>[g.modality||'',g.items.map(x=>x.id)]),[['',['A/a']],['',['B/b']],['recovery',['C/c','D/d']]]);
});
test('uma disciplina de cada vez, cada uma com a sua recuperação',()=>{
 const x=(id,discipline,modality)=>line(id,'3M1ELT',{discipline,...(modality?{modality}:{})});
 assert.deepEqual(joinRequests([{id:'R',items:[x('1','Comandos'),x('2','Comandos','recovery'),x('3','Potência'),x('4','Potência','recovery')]}]).map(g=>g.id),['R/1','R/2','R/3','R/4']);
});
test('sem mexer em nada, cada linha volta igual ao pedido dela',()=>{
 for(const {request,items} of splitRequests(same(joinRequests(all)),all))assert.deepEqual(items,request.items);
});
test('turma tirada: o pedido dela fica vazio e é cancelado; os outros não mudam',()=>{
 const rows=same(joinRequests(all));rows[2].items=rows[2].items.filter(x=>x.id!=='D/d');
 const out=splitRequests(rows,all);assert.deepEqual(out.map(x=>x.items.length),[1,1,1,0]);
 assert.deepEqual(itemsPatch(out[3].items,{due:null}),{status:'cancelled'});assert.deepEqual(itemsPatch(out[0].items,{due:null}),{items:A.items,due:null});
});
test('turma nova na linha entra no pedido da linha; linha nova, no primeiro',()=>{
 const g=joinRequests([B])[0],added=splitItem({...g,items:undefined},[{name:'3V1ELT',shift:'V'},{name:'3M1ELT',shift:'M'}],{'3V1ELT':'B/b'});
 const out=splitRequests([{id:g.id,items:added},{id:'novo',items:[line('novo','3M1SER')]}],[A,B]);
 assert.deepEqual(out.map(x=>x.items.map(i=>i.id)),[['novo'],['b','b-3m1elt']]);
});
test('a mesma turma pedida duas vezes não se perde',()=>{
 const E={id:'E',items:[line('a','3M1ELT',{extraOf:'o/1'})]},l=joinRequests([A,E]);
 assert.equal(l.length,2);assert.deepEqual(splitRequests(same(l),[A,E]).map(x=>x.items),[A.items,E.items]);
});
test('pedido sem mudança é reconhecido',()=>{
 const {notes,...plain}=A.items[0];assert.ok(sameItems(A.items,[{categoryId:null,...plain}]));
 assert.ok(!sameItems(A.items,[{...A.items[0],count:2}]));assert.ok(!sameItems(A.items,[]));
});
test('cancelar só as escolhidas',()=>{
 const R={id:'R',items:[line('1','3M1SER'),line('2','3V1SER')]};
 assert.deepEqual(dropItems([R,A,B],['R/2','A/a']).map(x=>[x.request.id,x.items.map(i=>i.id)]),[['R',['1']],['A',[]]]);
});
test('prazo comum ou de cada um',()=>{
 assert.deepEqual(commonValue([A,C],r=>r.due),{value:'2027-01-04',mixed:false});assert.deepEqual(commonValue(all,r=>r.due),{value:'',mixed:true});
});
