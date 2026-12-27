import test from 'node:test';
import assert from 'node:assert/strict';
import {inviteCard} from '../src/invite-card.js';
import {inviteData,newToken,inviteLink,inviteMail,checkSubmission,submissionToEditor,itemLabel} from '../src/requests.js';

const PNG='data:image/png;base64,iVBORw0KGgo=';
const request={id:'r1',docTitle:'Simulado Técnico',due:'2027-03-10',status:'open',items:[
 {id:'a',discipline:'Eletrônica',course:'Técnico em Eletrotécnica',count:2,type:'multiple_choice',points:7,categoryId:'c1'},
 {id:'b',discipline:'Desenho',course:'Edificações',count:1,type:'essay'}]};

test('pedidos: chave longa, link e e-mail com todos os pedidos',()=>{
 const t=newToken();
 assert.ok(t.length>=40&&/^[A-Za-z0-9_-]+$/.test(t));
 assert.notEqual(t,newToken());
 const link=inviteLink('https://x.github.io/prancheta/',t);
 assert.equal(link,'https://x.github.io/prancheta/convite.html#'+t);
 const m=inviteMail({name:'Maria Souza',email:'maria@x.br'},[request,{...request,id:'r2',docTitle:'Prova 2',status:'imported'}],link);
 assert.match(m.body,/Olá, Maria!/);
 assert.match(m.body,/Simulado Técnico \(até 10\/03\/2027\)/);
 assert.doesNotMatch(m.body,/Prova 2/);
 assert.match(m.body,new RegExp(t));
 assert.ok(m.mailto.startsWith('mailto:maria%40x.br?subject='));
 assert.equal(itemLabel(request.items[0]),'2 questões (múltipla escolha) de Eletrônica – Técnico em Eletrotécnica');
 assert.doesNotMatch(m.body+JSON.stringify(inviteData({name:'M'},[request])),/pt cada/);
});

test('pedidos: confere quantidade, gabarito e tipo antes de enviar',()=>{
 const mc=(right=0)=>({type:'multiple_choice',statement:'Qual?',images:[],options:['x','y','z'].map((t,i)=>({text:t,correct:i===right}))});
 let s={items:[{itemId:'a',questions:[mc()]},{itemId:'b',questions:[{type:'essay',statement:'Explique.'}]}]};
 let c=checkSubmission(request,s);
 assert.equal(c.ok,false);assert.equal(c.items[0].missing,1);
 s.items[0].questions.push({...mc(),options:mc().options.map(o=>({...o,correct:false}))});
 c=checkSubmission(request,s);
 assert.match(c.items[0].perQuestion[1].join(),/sem gabarito/);
 s.items[0].questions[1]=mc(2);
 s.items[1].questions=[mc()];
 assert.match(checkSubmission(request,s).items[1].perQuestion[0].join(),/discursiva/);
 s.items[1].questions=[{type:'essay',statement:'',images:['i1']}];
 assert.equal(checkSubmission(request,s).ok,true);
});

test('pedidos: envio vira questões do editor com imagens, gabarito e categoria; texto não vira HTML',()=>{
 const s={images:{i1:{url:PNG,width:10,height:5,name:'circuito.png'},bad:{url:'javascript:alert(1)'}},items:[
  {itemId:'a',questions:[{type:'multiple_choice',statement:'<b>Qual</b>\nlinha 2',images:['i1','bad'],options:[{text:'Um',correct:false},{text:'Dois',correct:true,image:'i1'}]}]},
  {itemId:'b',questions:[{type:'essay',statement:'Explique.',expected:'Resposta esperada'}]}]};
 const {questions,assets}=submissionToEditor(request,s);
 assert.equal(questions.length,2);
 assert.equal(assets.length,1);
 const q=questions[0];
 assert.equal(q.statement[0].content,'&lt;b&gt;Qual&lt;/b&gt;<br>linha 2');
 assert.equal(q.statement.filter(b=>b.type==='image').length,1);
 assert.equal(q.statement[1].assetId,assets[0].id);
 assert.deepEqual(q.answer.correctOptionIds,[q.options[1].id]);
 assert.equal(q.options[1].content[1].assetId,assets[0].id);
 assert.equal(q.categoryId,'c1');assert.equal(q.points,1);/* os pontos do pedido não contam */assert.equal(q.disciplineId,'Eletrônica');
 assert.equal(questions[1].type,'essay');assert.equal(questions[1].answer.explanation,'Resposta esperada');
});

test('pedidos: revisão por questão define a situação do pedido e guarda a versão anterior',async()=>{
 const {sentQuestions,statusAfterReview,previousVersion,correctionMail,submissionToEditor}=await import('../src/requests.js');
 const sub={items:[{itemId:'a',questions:[{id:'q1',statement:'um'},{statement:'legado'}]}]};
 const r={id:'r',docTitle:'Prova',items:[{id:'a',discipline:'Eletrônica',count:2}],submission:sub,review:{},status:'submitted',
  history:[{at:'2026-12-01',submission:{items:[{itemId:'a',questions:[{id:'q1',statement:'um antigo'},{statement:'legado'}]}]}}]};
 assert.deepEqual(sentQuestions(r).map(x=>x.key),['q1','a:1']);
 assert.equal(statusAfterReview(r),'submitted');
 r.review={q1:{status:'approved'},'a:1':{status:'rejected'}};assert.equal(statusAfterReview(r),'reviewed');
 r.review={q1:{status:'correction',note:'Troque a alternativa C.'},'a:1':{status:'imported'}};assert.equal(statusAfterReview(r),'correction');
 r.review={q1:{status:'imported'},'a:1':{status:'rejected'}};assert.equal(statusAfterReview(r),'imported');
 assert.equal(previousVersion(r,'q1').q.statement,'um antigo');
 assert.equal(previousVersion(r,'a:1'),null);
 r.review={q1:{status:'correction',note:'Troque a alternativa C.'}};
 assert.match(correctionMail({name:'Ana Lima',email:'a@x'},r,'L').body,/Questão 1 de Eletrônica: Troque a alternativa C\./);
 const {questions}=submissionToEditor(r,sub,{only:['a:1']});
 assert.equal(questions.length,1);assert.equal(questions[0].requestInfo.key,'a:1');
});

test('pedidos: formatação e equações do convidado viram o formato do editor',async()=>{
 const {parseMarked,inlineRich,statementBlocks,submissionToEditor}=await import('../src/requests.js');
 assert.equal(inlineRich('**Lei** de _Ohm_: V = R·I, P em W^2^, H~2~O e $V_{CC} < 5$'),'<b>Lei</b> de <i>Ohm</i>: V = R·I, P em W<sup>2</sup>, H<sub>2</sub>O e $V_{CC} &lt; 5$');
 assert.equal(inlineRich('arquivo_nome_x e 2*3'),'arquivo_nome_x e 2*3');
 assert.deepEqual(statementBlocks('Calcule:\n$$P = V \\cdot I$$\nem watts.'),[{type:'text',content:'Calcule:'},{type:'math',content:'P = V \\cdot I'},{type:'text',content:'em watts.'}]);
 // **negrito** no fim da alternativa não é confundido com a marca de correta (*)
 const qs=parseMarked('1) Qual?\na) texto **forte**\nb) certa *');
 assert.deepEqual(qs[0].options.map(o=>[o.text,o.correct]),[['texto **forte**',false],['certa',true]]);
 const r={id:'r',items:[{id:'a',count:1}]};
 const {questions}=submissionToEditor(r,{items:[{itemId:'a',questions:[{type:'multiple_choice',statement:'Veja:\n$$x^2$$',options:[{text:'**sim**',correct:true},{text:'$\\alpha$',correct:false}]}]}]});
 const q=questions[0];
 assert.deepEqual(q.statement.map(b=>[b.type,b.content,b.inline]),[['text','Veja:',undefined],['math','x^2',false]]);
 assert.equal(q.options[0].content[0].content,'<b>sim</b>');assert.equal(q.options[1].content[0].content,'$\\alpha$');
});

test('pedidos: situação do convite',async()=>{
 const {inviteStatus}=await import('../src/requests.js');
 const inv={token:'t',active:true};
 const reqs=[{invite_token:'t',status:'open'},{invite_token:'t',status:'submitted'}];
 assert.equal(inviteStatus(inv,reqs),'created');
 assert.equal(inviteStatus({...inv,sent_at:'x'},reqs),'sent');
 assert.equal(inviteStatus({...inv,sent_at:'x',first_access_at:'y'},reqs),'accessed');
 assert.equal(inviteStatus({...inv,editing_at:'z'},reqs),'editing');
 assert.equal(inviteStatus(inv,[{invite_token:'t',status:'submitted'},{invite_token:'t',status:'imported'}]),'done');
 assert.equal(inviteStatus({...inv,expires_at:'2026-01-01'},reqs,'2026-12-18'),'expired');
 assert.equal(inviteStatus({...inv,active:false},reqs),'revoked');
});
test('convite em cartão: dados, prazo, link e textos escapados',()=>{
 const it={discipline:'Matemática',year:'3º ano',count:2,type:'any'},r={docTitle:'Simulado <b>2</b>',status:'open',due:'2027-05-15',items:[it]},link='https://x/convite.html#t',h=l=>inviteCard(inviteData({name:'Ana Lima'},l),link,'https://x/convite/');
 const a=h([r,{...r,status:'imported'}]);assert.match(a,/Olá, Ana!/);assert.match(a,/2 questões/);assert.match(a,/Prazo para envio: <b[^>]*>15\/05\/2027/);assert.ok(a.includes('href="'+link+'"')&&a.includes('Simulado &lt;b&gt;2'));
 assert.doesNotMatch(a,/<style|<script|undefined|<svg/);
 const b=h([r,{...r,docTitle:'Prova',due:'2027-05-20'}]);assert.match(b,/2 avaliações/);assert.match(b,/Elabore as 4 questões\./);assert.match(b,/de <b[^>]*>15\/05\/2027<\/b> a <b[^>]*>20\/05\/2027/);
 assert.doesNotMatch(h([{...r,due:null}]),/Prazo/);
});

test('pedidos: a questão escrita na folha vai no envio e volta igual, com a imagem no lugar',async()=>{
 const {sentFromContent,sentToContent,imageRefs,submissionToEditor,editedQuestion,sentQuestionText}=await import('../src/requests.js');
 const {readContent,blankContent}=await import('../src/question-text.js');
 const url='data:image/png;base64,iVBORw0KGgo=';
 const c={...readContent(blankContent(),'Antes\n![motor]\nDepois\n| A | B |\n| 1 | 2 |\n\nA) um\nB) dois *'),images:{motor:{url,width:4,height:2}}};
 const p=sentFromContent(c,()=>'r1');
 assert.equal(p.statement,'Antes\nDepois\n| A | B |\n| 1 | 2 |');assert.deepEqual(p.images,['r1']);assert.deepEqual(imageRefs(p),['r1']);
 assert.deepEqual(p.options.map(o=>[o.text,o.correct]),[['um',false],['dois',true]]);
 const pics={r1:{url,width:4,height:2,name:'motor'}};
 assert.equal(sentToContent(p,pics).statement,c.statement);
 const {questions,assets}=submissionToEditor({id:'r',items:[{id:'a',points:2}]},{images:pics,items:[{itemId:'a',questions:[{...p,id:'q1'},{...p,id:'q2'}]}]});
 assert.deepEqual(questions[0].statement.map(b=>b.type),['text','image','text','table']);assert.equal(assets.length,1);assert.equal(questions[1].statement[1].assetId,assets[0].id);assert.equal(questions[0].points,1);
 // Edição em texto feita pelo organizador: a tabela continua tabela e a imagem não se perde.
 const ed=editedQuestion(p,sentQuestionText(p).replace('Antes','Antes disso'));
 const e2=submissionToEditor({id:'r',items:[{id:'a'}]},{images:pics,items:[{itemId:'a',questions:[ed]}]}).questions[0];
 assert.deepEqual(e2.statement.map(b=>b.type).sort(),['image','table','text']);assert.match(e2.statement[0].content,/Antes disso/);
});

test('pedidos: sublinhado com __ e lacunas como estão',async()=>{
 const {inlineRich}=await import('../src/requests.js');
 assert.equal(inlineRich('Um __rele térmico__, _fino_ e H~2~O'),'Um <u>rele térmico</u>, <i>fino</i> e H<sub>2</sub>O');
 for(const t of ['A corrente é ______ A.','____ e ____ são','$V__{a}__$'])assert.equal(inlineRich(t),t);
});

test('pedidos: quem pede define o tipo, não o texto de quem escreve',async()=>{
 const {asType,editedQuestion,checkQuestion}=await import('../src/requests.js');
 const mc={type:'multiple_choice',statement:'Explique:',options:[{text:'o relé',correct:true},{text:'o contator'}]};
 assert.deepEqual(asType(mc,'essay'),{type:'essay',statement:'Explique:\na) o relé\nb) o contator',options:[]});
 const open=asType({type:'essay',statement:'Qual?',options:[]},'multiple_choice');
 assert.equal(open.type,'multiple_choice');assert.match(checkQuestion(open,'multiple_choice').join(),/2 alternativas/);
 assert.equal(asType(mc,'any'),mc);
 assert.equal(editedQuestion({type:'essay'},'1) Explique:\na) x\nb) y','essay').type,'essay');
});

test('pedidos: questão barrada não conta como pronta',async()=>{
 const {checkItem,checkSubmission}=await import('../src/requests.js'),q=s=>({type:'essay',statement:s,options:[]}),it={id:'i',count:2,type:'essay'},no=x=>x.statement==='b'?'saiu':'';
 const c=checkItem(it,[q('a'),q('b')],no);assert.equal(c.ok,false);assert.deepEqual(c.perQuestion,[[],['saiu']]);assert.equal(checkItem(it,[q('a'),q('b')]).ok,true);
 assert.equal(checkSubmission({items:[it]},{items:[{itemId:'i',questions:[q('a'),q('b')]}]},no).ok,false);
});

test('pedidos: prova regular sempre antes da recuperação da mesma disciplina',async()=>{
 const {orderedItems,regularFirst}=await import('../src/requests.js'),x=(id,discipline,modality)=>({id,discipline,course:'ELT',year:'3º ano',count:1,modality,classes:[{name:'T'+id}]});
 const l=[x('1','A','recovery'),x('2','B','recovery'),x('3','B'),x('4','A'),x('5','C')];
 assert.deepEqual(orderedItems(l).map(i=>i.id),['4','1','3','2','5']);assert.deepEqual(l.map(i=>i.id),['1','2','3','4','5']);
 assert.deepEqual(regularFirst([{d:'P',it:l[0]},{d:'Q',it:l[3]},{d:'P',it:l[3]}],o=>o.it,o=>o.d).map(o=>o.d+o.it.id),['P4','P1','Q4']);
});
