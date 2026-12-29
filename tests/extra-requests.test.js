import test from 'node:test';
import assert from 'node:assert/strict';
import {deliveredState,extraText,extraTitle,splitExtra,extraItem,extraItems,extrasOf,forgetMissing,waivePatches,requestChanges,goneReview,joinExtras,keepExtra,sentBefore} from '../src/extra-requests.js';
import {inviteCard} from '../src/invite-card.js';
import {groupItems,leftOut,inviteData,inviteMail,itemLabel} from '../src/requests.js';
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
test('dispensar a que falta: sobram só as adicionais e a turma não volta a ficar incompleta',()=>{
 const old=more(3,1),now=keepExtra([{...old,count:2,replaces:0}],[old]);
 assert.deepEqual(splitExtra(now[0]),{lack:0,more:2});assert.deepEqual(splitExtra(keepExtra([{...old,count:2,replaces:1}],[old])[0]),{lack:1,more:1});
 const cut=forgetMissing([r,{id:'n',items:[old]}],[old],now);assert.deepEqual(cut.map(x=>[x.id,x.items[0].count]),[['r',2]]);
 assert.equal(deliveredState([{id:'n',items:now}],{...r,items:cut[0].items},cut[0].items[0],{received:3}).missing,0);
 assert.deepEqual(forgetMissing([r],[old],[{...old,count:2}]),[]);assert.equal(forgetMissing([{...r,items:[{...it,count:1}]}],[old],now)[0].items[0].waived,true);
 assert.deepEqual(keepExtra([{id:'z',count:1,replaces:1}],[old]),[{id:'z',count:1}]);
});
test('pedidos não atendidos: só vai no aviso o que foi marcado, e dá para dispensar',()=>{
 const inv={name:'Ana',sent_at:'2026-12-10'},a={...it,id:'a',classes:[{name:'3M1SER',shift:'M'}]},b={...it,id:'b',classes:[{name:'3V1SER',shift:'V'}]},old={id:'v',docTitle:'P',status:'open',created_at:'2026-12-01',items:[a,b]},nova={id:'w',docTitle:'P',status:'open',created_at:'2026-12-20',items:[more(2,0)]};
 assert.deepEqual(leftOut([old,nova],inv),{list:[old],reminder:false});assert.deepEqual(leftOut([old],inv),{list:[old],reminder:true});
 const d=inviteData(inv,[old,nova],(r,x)=>x.id==='b');assert.deepEqual([d.total,d.kinds],[5,{lack:3,new:0,extra:2}]);
 const m=inviteMail(inv,[old,nova],'http://x','',(r,x)=>x.id==='b');assert.match(m.subject,/que faltam e adicionais/);assert.match(m.body,/3V1SER/);assert.doesNotMatch(m.body,/3M1SER/);
 assert.equal(inviteData(inv,[old,nova]).total,2);
 assert.deepEqual(waivePatches([old],old,a,3),[{id:'v',items:[b]}]);assert.deepEqual(waivePatches([old],{...old,items:[a]},a,3),[{id:'v',status:'cancelled'}]);
 const x={id:'n',status:'open',items:[more(1,1)]},p=waivePatches([r,x],x,x.items[0],1);assert.deepEqual([p[0],p[1].id,p[1].items[0].count],[{id:'n',status:'cancelled'},'r',2]);
 const one={...r,items:[{...it,count:1}]},w=waivePatches([one],one,one.items[0],1)[0].items[0];assert.equal(deliveredState([],one,w,{received:0}).missing,0);
});
test('o que mudou no pedido com a página do professor aberta',()=>{
 const q=(id,items,status='open')=>({id,status,items}),a={id:'a',count:3},b={id:'b',count:2},k=l=>l.map(x=>[x.kind,x.it.id,x.was,x.n].join());
 assert.deepEqual(k(requestChanges([q('1',[a,b])],[q('1',[{...a,count:2}])])),['count,a,3,2','off,b,2,0']);
 assert.deepEqual(k(requestChanges([q('1',[a])],[])),['off,a,3,0']);assert.deepEqual(requestChanges([q('1',[a])],[q('1',[a],'submitted')]),[]);
 assert.deepEqual(k(requestChanges([q('1',[a])],[q('1',[a]),q('2',[b])])),['new,b,0,2']);
});
test('o aviso diz que são questões adicionais e não repete o que já foi enviado',()=>{
 const l=[{...r,status:'submitted'},{id:'s',docTitle:'P',status:'open',items:[more(2,0)]}],m=inviteMail({name:'Ana'},l,'http://x'),d=inviteData({name:'Ana'},l);
 assert.match(m.subject,/^Questões adicionais – P$/);assert.match(m.body,/Total: 2 questões adicionais/);assert.doesNotMatch(m.body,/3 questões/);
 assert.equal(d.cards.length,1);assert.equal(d.cards[0].rows[0].count,2);assert.deepEqual([d.kinds,d.cards[0].rows[0].kind],[{lack:0,new:0,extra:2},'extra']);assert.match(inviteCard(d,'http://x','http://x/'),/<b>2 questões adicionais<\/b> para/);
 assert.match(itemLabel(more(1,0)),/^1 questão adicional/);assert.equal(groupItems([it,more(3,0)]).length,2);
 assert.doesNotMatch(inviteMail({name:'Ana'},[{...l[1],items:[it]}],'http://x').body,/adiciona/);
});
test('questões a mais por turma e avaliação; só a mesma linha repõe',()=>{
 let k=0;const id=()=>'n'+(++k),M={name:'3M1ELT',shift:'M'},V={name:'3V1ELT',shift:'V',course:'Eletrotécnica',year:'3º ano'};
 const from={...it,classes:[V]},l=extraItems(r,from,{count:2,classes:[M,V],mode:'both',missing:1},id);
 assert.deepEqual(l.map(x=>[x.id,x.modality||'',x.classes[0].name,x.count,x.replaces]),[['n1','','3M1ELT',2,0],['n2','','3V1ELT',2,1],['n3','recovery','3M1ELT',2,0],['n4','recovery','3V1ELT',2,0]]);
 assert.deepEqual(l[1].classes,[{name:'3V1ELT',shift:'V'}]);
 const one=extraItems(r,it,{count:1,classes:[V],mode:'regular',missing:1},id);assert.deepEqual([one.length,one[0].course,one[0].replaces],[1,'Eletrotécnica',1]);
 const other=extraItems(r,from,{count:1,classes:[V,{name:'2M1AID',shift:'M',course:'Automação Industrial',year:'2º ano'}],mode:'regular'},id);assert.deepEqual(other.map(x=>[x.course,x.year]),[['Eletrotécnica',from.year||V.year||''],['Automação Industrial','2º ano']]);// turma de outro curso leva o dela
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
test('adicionais do mesmo curso e ano ficam num quadro só',()=>{
 const x=(id,name,o={})=>({...more(1,0),id,course:'ELT',year:'3º ano',classes:[{name,shift:'M'}],...o}),R=(id,items,docTitle='P')=>({id,docTitle,items}),G=l=>joinExtras(l.flatMap(r=>groupItems(r.items).map(g=>({r,g})))).map(y=>y.list.map(m=>m.r.id+m.it.id).join(' '));
 assert.deepEqual(G([R('1',[x('b','3M2'),x('r','3M1',{modality:'recovery'})]),R('2',[x('a','3M1',{count:3,notes:'n'}),x('q','3M1',{modality:'recovery'})])]),['2a 1b','1r 2q']);
 assert.deepEqual(G([R('1',[x('a','3M1')]),R('2',[x('a','3M1')],'Outra'),R('3',[x('a','3M1',{course:'SER'})]),R('4',[x('a','3M1',{year:'2º ano'})]),R('5',[x('a','3M1',{extraOf:''})]),R('6',[x('a','3M1',{extraOf:''})])]),['1a','2a','3a','4a','5a','6a']);
});
test('importada que saiu da prova fica anotada, e volta a contar se retornar',()=>{
 const r={review:{a:{status:'imported',itemId:'i'},b:{status:'imported',itemId:'i'},c:{status:'rejected',itemId:'i'}}},x=goneReview(r,k=>k==='a');
 assert.deepEqual([x.a.gone,x.b.gone,x.c.gone],[undefined,true,undefined]);
 assert.equal(goneReview({review:x},k=>k==='a'),null);assert.deepEqual(goneReview({review:x},()=>true),r.review);
});
test('e-mail: com questões adicionais, vai só o que é novo; sem nada novo, é um lembrete',()=>{
 const at=h=>'2026-12-27T0'+h+':00:00+00:00',P='Simulado',old={id:'o',docTitle:P,status:'open',created_at:at(1),items:[{...it,id:'o1',count:6}]},add={id:'n',docTitle:P,status:'open',created_at:at(3),items:[more(2,0)]};
 const total=inv=>{const d=inviteData({name:'Ana',...inv},[old,add]);return [d.total,!d.kinds.lack&&!d.kinds.new,d.reminder];};
 assert.deepEqual(total({sent_at:at(2)}),[2,true,false]);// já avisada do antigo
 assert.deepEqual(total({sent_at:null,last_access_at:at(2)}),[2,true,false]);// link trocado, mas ela já viu o antigo
 assert.deepEqual(total({sent_at:null,last_access_at:null}),[8,false,false]);// ainda não sabe de nenhum: vão os dois
 assert.deepEqual(total({sent_at:at(4)}),[8,false,true]);
 assert.match(inviteMail({name:'Ana',sent_at:at(4)},[old,add],'http://x').subject,/^Lembrete/);
 assert.doesNotMatch(inviteMail({name:'Ana',sent_at:at(2)},[old,add],'http://x').body,/6 questões/);
});
test('e-mail: vários pedidos da mesma prova viram um quadro, com uma linha por turma',()=>{
 const V={name:'3V1ELT',shift:'V'},M={name:'3M1ELT',shift:'M'},r=(id,c,x={})=>({id,docTitle:'S',status:'open',due:'2027-01-0'+(id==='4'?2:1),items:[{...more(1,0),id,classes:[c],...x}]});
 const d=inviteData({name:'Ana'},[r('1',V,{modality:'recovery'}),r('2',V),r('3',M),r('5',M),r('4',M)]);
 assert.equal(d.cards.length,1);assert.equal(d.cards[0].rows.length,1);
 assert.deepEqual(d.cards[0].rows[0].lines.map(x=>[x.classes[0].name,x.recovery,x.count,x.due]),[['3M1ELT',false,2,'2027-01-01'],['3M1ELT',false,1,'2027-01-02'],['3V1ELT',false,1,'2027-01-01'],['3V1ELT',true,1,'2027-01-01']]);
 const h=inviteCard(d,'http://x','http://x/');assert.equal(h.split('alvo.png').length,2);assert.match(h,/#d9f3e2;color:#14693a[^>]*>3M1ELT/);assert.match(h,/#d9e8fc;color:#0f4fae[^>]*>3V1ELT/);
});
test('as que faltam do pedido anterior ficam separadas das adicionais',()=>{
 assert.deepEqual([splitExtra(more(3,1)),splitExtra(more(1,1)),splitExtra(it)],[{lack:1,more:2},{lack:1,more:0},{lack:0,more:Math.max(1,it.count||1)}]);
 assert.equal(extraText([more(3,1)]),'1 que falta + 2 adicionais');assert.equal(extraText([it]),'');assert.equal(extraTitle([more(1,1),more(2,0)]),'Questões que faltam e adicionais');assert.equal(extraTitle([more(1,1)]),'Questões que faltam');
 const R=(id,x)=>({id,docTitle:'P',status:'open',items:[x]}),kinds=d=>d.cards[0].rows.map(x=>[x.kind,x.count]),inv={name:'Ana'},html=l=>inviteCard(inviteData(inv,l),'http://x','http://x/');
 const both=[R('s',more(3,1))],lack=[R('s',more(1,1))];
 assert.deepEqual(kinds(inviteData(inv,both)),[['lack',1],['extra',2]]);assert.match(html(both),/Faltam do pedido anterior \(1\)[^]*Questões adicionais \(2\)/);assert.match(html(both),/Falta <b>1 questão<\/b> do pedido anterior para .*<b>2 questões adicionais<\/b>/);
 const m=inviteMail(inv,both,'http://x');assert.match(m.subject,/^Questões que faltam e adicionais/);assert.match(m.body,/FALTAM DO PEDIDO ANTERIOR\n[^]*1 questão\n[^]*QUESTÕES ADICIONAIS\n[^]*2 questões/);
 assert.match(html(lack),/Elabore a questão que falta\./);assert.doesNotMatch(html(lack),/adiciona/);assert.match(inviteMail(inv,lack,'http://x').subject,/^Questões que faltam – P/);
 // No lembrete, o pedido comum que não foi entregue é o que falta.
 const l=[{...R('o',it),created_at:'1'},{...R('n',more(2,0)),created_at:'2'}];assert.deepEqual(kinds(inviteData({...inv,sent_at:'3'},l)).map(x=>x[0]),['lack','extra']);assert.deepEqual(kinds(inviteData(inv,l)).map(x=>x[0]),['new','extra']);
});
