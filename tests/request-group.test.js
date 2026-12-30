import test from 'node:test';
import assert from 'node:assert/strict';
import {joinRequests,placeRows,dropItems,itemsPatch,commonValue,sameItems} from '../src/request-group.js';
const splitRequests=(rows,requests)=>placeRows(rows,requests).stay;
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
test('a mesma disciplina em cursos diferentes: uma linha só, e cada turma volta com o seu curso',()=>{
 const R={id:'R',items:[line('1','3M1ELT'),line('2','2M1AID',{course:'Automação Industrial',year:'2º ano'})]},l=joinRequests([R]);
 assert.equal(l.length,1);assert.deepEqual([l[0].course,l[0].year,l[0].classes.map(c=>[c.name,c.course,c.year])],['','',[['2M1AID','Automação Industrial','2º ano'],['3M1ELT','Eletrotécnica','3º ano']]]);
 assert.ok(!('from' in l[0]));assert.ok(sameItems(splitRequests(same(l),[R])[0].items,R.items));
 // Salvar sem mudar nada, passando pela tela.
 const ids=Object.fromEntries(l[0].items.map(x=>[x.classes[0].name,x.id])),{items,total,...row}=l[0];
 assert.ok(sameItems(splitRequests([{id:row.id,items:splitItem(row,row.classes,ids)}],[R])[0].items,R.items));
 // Linha com várias turmas numa quantidade só: o curso continua nela.
 assert.equal(joinRequests([{id:'P',items:[{...line('1','3M1ELT'),classes:[{name:'3M1ELT'},{name:'3V1ELT'}]}]}])[0].course,'Eletrotécnica');
});
test('trocar a prova: o pedido inteiro muda; só uma parte vira outro pedido',()=>{
 const it=(id,name)=>({id,discipline:'CC',count:3,classes:[{name}]}),A={id:'A',doc_id:'p3',items:[it('1','1M1'),it('2','1V1')]},B={id:'B',doc_id:'p3',items:[it('3','3M1')]};
 const row=(r,i,doc)=>({id:r.id+'/'+i.id,doc,items:[{...i,id:r.id+'/'+i.id}]}),brief=x=>[x.stay.map(s=>[s.request.id,s.doc,s.items.map(i=>i.id).join('')]),x.split.map(s=>[s.request?.id||'',s.doc,s.items.map(i=>i.id).join('')])];
 assert.deepEqual(brief(placeRows([row(A,A.items[0],'p1'),row(A,A.items[1],'p1'),row(B,B.items[0],'p3')],[A,B])),[[['A','p1','12'],['B','p3','3']],[]]);
 assert.deepEqual(brief(placeRows([row(A,A.items[0],'p1'),row(A,A.items[1],'p3'),row(B,B.items[0],'p3')],[A,B])),[[['A','p3','2'],['B','p3','3']],[['A','p1','1']]]);
 const novo={id:'n',discipline:'X',classes:[]};
 assert.deepEqual(brief(placeRows([row(B,B.items[0],'p3'),{id:'n',doc:'p9',items:[novo]}],[B])),[[['B','p3','3']],[['','p9','n']]]);
 assert.deepEqual(brief(placeRows([row(B,B.items[0],'p1'),{id:'n',doc:'p1',items:[novo]}],[B])),[[['B','p1','3n']],[]]);
 assert.deepEqual(brief(placeRows([row(B,B.items[0],'p3')],[A,B])),[[['A','p3',''],['B','p3','3']],[]]);
});
