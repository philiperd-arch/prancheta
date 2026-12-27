import test from 'node:test';
import assert from 'node:assert/strict';
import {deliveredState,extraItem,extraItems,extrasOf,keepExtra,sentBefore} from '../src/extra-requests.js';
import {inviteCard} from '../src/invite-card.js';
import {groupItems,inviteData,inviteMail,itemLabel} from '../src/requests.js';
import {itemCounters} from '../src/simulado.js';

const it={id:'i',discipline:'Comandos',count:3,type:'essay',points:1},r={id:'r',status:'imported',docTitle:'P',received:{i:3},items:[it],review:{a:{itemId:'i',status:'imported'},b:{itemId:'i',status:'rejected'},c:{itemId:'i',status:'imported'}}};
const more=(n,miss)=>extraItem(r,it,n,miss,()=>'n');
test('questões a mais: linha nova ligada à original, sem mexer nela',()=>{
 const x=more(2,1);
 assert.deepEqual(x,{id:'n',discipline:'Comandos',count:2,type:'essay',extraOf:'r/i',replaces:1});
 assert.equal(it.count,3);
 const open={id:'s',status:'open',items:[x]};
 assert.deepEqual(extrasOf([r,open],r,it),{count:2,replaces:1});
 assert.deepEqual(extrasOf([r,{...open,status:'cancelled'}],r,it),{count:0,replaces:0});
});
test('faltam as rejeitadas e as excluídas, menos as já repostas',()=>{
 const c=itemCounters(r,it,k=>k!=='a');
 assert.deepEqual(deliveredState([r],r,it,c),{valid:1,rejected:1,gone:1,extra:0,missing:2});
 assert.equal(deliveredState([r,{id:'s',status:'open',items:[more(1,2)]}],r,it,c).missing,1);
});
test('editar o pedido adicional em aberto mantém a ligação',()=>{
 assert.deepEqual(keepExtra([{id:'n',count:1},{id:'z',count:1}],[more(3,2)]),[{id:'n',count:1,extraOf:'r/i',replaces:1},{id:'z',count:1}]);
});
test('o aviso diz que são questões adicionais e não repete o que já foi enviado',()=>{
 const l=[{...r,status:'submitted'},{id:'s',docTitle:'P',status:'open',items:[more(2,0)]}],m=inviteMail({name:'Ana'},l,'http://x'),d=inviteData({name:'Ana'},l);
 assert.match(m.subject,/^Questões adicionais – P$/);assert.match(m.body,/2 questões adicionais \(/);assert.match(m.body,/Total: 2 questões adicionais/);assert.doesNotMatch(m.body,/3 questões/);
 assert.equal(d.cards.length,1);assert.equal(d.cards[0].rows[0].label,'2 questões adicionais');assert.match(inviteCard(d,'http://x','http://x/'),/questões adicionais<\/b> para/);
 assert.match(itemLabel(more(1,0)),/^1 questão adicional/);assert.equal(groupItems([it,more(3,0)]).length,2);
 assert.doesNotMatch(inviteMail({name:'Ana'},[{...l[1],items:[it]}],'http://x').body,/adiciona/);
});
test('questões a mais por turma e avaliação; só a mesma linha repõe',()=>{
 let k=0;const id=()=>'n'+(++k),M={name:'3M1ELT',shift:'M'},V={name:'3V1ELT',shift:'V',course:'Eletrotécnica',year:'3º ano'};
 const from={...it,classes:[V]},l=extraItems(r,from,{count:2,classes:[M,V],mode:'both',missing:1},id);
 assert.deepEqual(l.map(x=>[x.id,x.modality||'',x.classes[0].name,x.count,x.replaces]),[['n1','','3M1ELT',2,0],['n2','','3V1ELT',2,1],['n3','recovery','3M1ELT',2,0],['n4','recovery','3V1ELT',2,0]]);
 assert.deepEqual(l[1].classes,[{name:'3V1ELT',shift:'V'}]);
 const one=extraItems(r,it,{count:1,classes:[V],mode:'regular',missing:1},id);assert.deepEqual([one.length,one[0].course,one[0].replaces],[1,'Eletrotécnica',1]);
 assert.equal(extraItems(r,{...it,classes:[M,V]},{count:3,classes:[M,V],mode:'regular'},id).length,1);
 assert.equal(extraItems(r,it,{count:1,classes:[],mode:'recovery',missing:1},id)[0].replaces,0);
});
test('dois pedidos da mesma prova contam como uma avaliação no convite',()=>{
 const l=[{id:'s',docTitle:'Simulado',status:'open',items:[more(2,0)]},{id:'t',docTitle:'Simulado',status:'open',items:[it]}],h=x=>inviteCard(inviteData({name:'Ana'},x),'http://x','http://x/');
 assert.match(h(l),/questões para o <b>Simulado<\/b>/);assert.doesNotMatch(h(l),/2 avaliações/);assert.match(inviteMail({name:'Ana'},l,'http://x').subject,/ – Simulado$/);
 assert.match(h([l[0],{...l[1],docTitle:'Prova'}]),/2 avaliações/);
});
test('pedido adicional mostra as já enviadas da mesma disciplina',()=>{
 const sub=id=>({items:[{itemId:id,questions:[{id:'q'}]}]}),x={...more(1,0),course:'ELT'},now={id:'s',docTitle:'P',status:'open',items:[x]};
 const all=[{...r,submission:sub('i')},{id:'o',docTitle:'P',status:'submitted',items:[{id:'z',discipline:'Outra'},{id:'w',discipline:'comandos',course:'ELT'},{id:'v',discipline:'Comandos',course:'SER'}],submission:{items:['z','w','v'].map(k=>sub(k).items[0])}},{id:'k',docTitle:'Outra prova',status:'imported',items:[it],submission:sub('i')},now];
 assert.deepEqual(sentBefore(all,now,x).map(y=>y.request.id+'/'+y.item.id),['r/i','o/w']);
 assert.deepEqual(sentBefore(all,now,it),[]);
});
