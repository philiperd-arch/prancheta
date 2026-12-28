import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultCatalog,normalizeCatalog,suggestTeachers,disciplinesFor,planTotal,requestsFromPlan,groupByTeacher,pendingSend,itemCounters,sumCounters,partStatus,placeImported,usage,isOffered,setOffer,offersText,classOrder,linkChoices,fitLink,disciplinesNamed,addDiscipline,disciplinesAt,looseDisciplines} from '../src/simulado.js';
import {inviteMail,itemLabel,withEdits,editedQuestion,sentQuestionText,submissionToEditor} from '../src/requests.js';

const cat=()=>{
 const c=defaultCatalog(['Comandos Elétricos','Eletrônica de Potência','Eletricidade Básica']);
 const [ele,aut]=c.courses,[,y2,y3]=c.years,[cmd,pot,bas]=c.disciplines;
 c.teachers=[
  {id:'tA',name:'Professor A',email:'a@x.br',links:[{id:'l1',courseId:ele.id,yearId:y3.id,disciplineId:cmd.id},{id:'l2',courseId:aut.id,yearId:y2.id,disciplineId:bas.id}]},
  {id:'tB',name:'Professor B',email:'b@x.br',links:[{id:'l3',courseId:aut.id,yearId:y3.id,disciplineId:cmd.id}]},
  {id:'tC',name:'Professor C',email:'c@x.br',links:[{id:'l4',courseId:ele.id,yearId:y3.id,disciplineId:pot.id}]}
 ];
 return {c,ele,aut,y2,y3,cmd,pot,bas};
};

test('cadastro inicial: cursos, anos e disciplinas com códigos fixos; completa cadastros parciais',()=>{
 const a=defaultCatalog(['Comandos Elétricos']),b=defaultCatalog(['Comandos Elétricos']);
 assert.deepEqual(a,b);
 assert.deepEqual(a.courses.map(x=>x.name),['Eletrotécnica','Automação Industrial','Sistemas de Energia Renovável']);
 assert.deepEqual(a.years.map(x=>x.name),['1º ano','2º ano','3º ano']);
 assert.equal(a.disciplines[0].id,'d-comandos-eletricos');
 const n=normalizeCatalog({courses:[{id:'x',name:'Mecânica'}],teachers:[{id:'t',name:'T'}]});
 assert.equal(n.courses.length,1);assert.equal(n.years.length,3);assert.deepEqual(n.teachers[0].links,[]);
});

test('anos sempre 1º, 2º e 3º: cadastro antigo mantém os vínculos',()=>{
 const old={courses:[{id:'c',name:'C'}],years:[{id:'t',name:'3ª série'},{id:'a',name:'1º ano'},{id:'b',name:'1 ano'},{id:'q',name:'4º ano'},{id:'z',name:'5º ano'}],classes:[{id:'k',name:'1M1',courseId:'c',yearId:'b'},{id:'m',name:'4M1',courseId:'c',yearId:'q'}],
  disciplines:[{id:'d',name:'D',offers:[{courseId:'c',yearId:'a'},{courseId:'c',yearId:'b'},{courseId:'c',yearId:'t'}]}],teachers:[{id:'p',name:'P',links:[{id:'l',courseId:'c',yearId:'b',disciplineId:'d'}]}]};
 const copy=structuredClone(old),n=normalizeCatalog(old);
 assert.deepEqual(n.years,[{id:'a',name:'1º ano'},{id:'y-2-ano',name:'2º ano'},{id:'t',name:'3º ano'},{id:'q',name:'4º ano'}]);// 4º ainda em uso; 5º sai
 assert.equal(n.classes.find(k=>k.id==='k').yearId,'a');assert.equal(n.teachers[0].links[0].yearId,'a');assert.deepEqual(n.disciplines[0].offers.map(o=>o.yearId),['a','t']);
 assert.deepEqual(old,copy);assert.deepEqual(normalizeCatalog(n),n);
 assert.deepEqual(normalizeCatalog({years:[]}).years.map(y=>y.id),['y-1-ano','y-2-ano','y-3-ano']);
});

test('sugestão de professor: vínculo exato primeiro, depois mesmo curso, depois só a disciplina',()=>{
 const {c,ele,aut,y3,cmd,pot}=cat();
 const s=suggestTeachers(c,{courseId:ele.id,yearId:y3.id,disciplineId:cmd.id});
 assert.deepEqual(s.map(t=>t.name),['Professor A','Professor B']);
 assert.equal(s[0].exact,true);assert.equal(s[1].exact,false);
 assert.deepEqual(suggestTeachers(c,{courseId:aut.id,yearId:y3.id,disciplineId:cmd.id}).map(t=>t.name),['Professor B','Professor A']);
 assert.deepEqual(suggestTeachers(c,{courseId:aut.id,yearId:y3.id,disciplineId:pot.id}).map(t=>t.name),['Professor C']);
 assert.deepEqual(disciplinesFor(c,ele.id,y3.id).map(d=>d.name),['Comandos Elétricos','Eletrônica de Potência']);
 assert.equal(usage(c,'disciplines',cmd.id),2);
});

test('sugestão pelas turmas do vínculo: quem dá aula nas turmas da prova vem antes',()=>{
 const {c,ele,y3,cmd}=cat(),t=(id,classIds)=>({id,name:id,email:id,links:[{id,courseId:ele.id,yearId:y3.id,disciplineId:cmd.id,...(classIds?{classIds}:{})}]});
 c.classes=[{id:'m',name:'3M1ELT'},{id:'v',name:'3V1ELT'}];c.teachers=[t('Todas'),t('Manhã',['m']),t('Tarde',['v']),t('Antiga',['saiu'])];
 const s=(...classNames)=>suggestTeachers(c,{courseId:ele.id,yearId:y3.id,disciplineId:cmd.id,classNames}).map(x=>x.name+(x.exact?'*':''));
 assert.deepEqual(s('3M1ELT'),['Manhã*','Antiga*','Todas*','Tarde']);
 assert.deepEqual(s('3V1ELT')[0],'Tarde*');assert.equal(s().filter(x=>x.endsWith('*')).length,4);
});

test('vínculo com turmas marcadas vale para o curso e o ano delas',()=>{
 const {c,ele,aut,y2,y3,cmd}=cat();c.classes=[{id:'m',name:'3M1ELT',courseId:ele.id,yearId:y3.id},{id:'n',name:'2M1AID',courseId:aut.id,yearId:y2.id}];
 c.teachers=[{id:'x',name:'Duas',links:[{id:'x',disciplineId:cmd.id,courseId:'',yearId:'',classIds:['m','n']}]},{id:'z',name:'Outro',links:[{id:'z',disciplineId:cmd.id,courseId:aut.id,yearId:y3.id}]}];
 const s=(k,y)=>suggestTeachers(c,{courseId:k.id,yearId:y.id,disciplineId:cmd.id}).map(t=>t.name+(t.exact?'*':''));
 assert.deepEqual(s(ele,y3),['Duas*','Outro']);assert.deepEqual(s(aut,y2),['Duas*','Outro']);
 assert.ok(disciplinesFor(c,aut.id,y2.id).includes(cmd));
});

test('disciplina com curso e ano: só entra onde é dada; sem definição, continua em todos',()=>{
 const {c,ele,aut,y2,y3,cmd,pot,bas}=cat();
 assert.equal(isOffered(c,pot,aut.id,y2.id),true);assert.equal(offersText(c,pot),'');
 setOffer(pot,ele.id,y3.id,true);setOffer(pot,ele.id,y3.id,true);setOffer(pot,ele.id,y2.id,true);setOffer(bas,ele.id,y3.id,true);
 assert.equal(pot.offers.length,2);assert.equal(offersText(c,pot),'Eletrotécnica: 2º e 3º');
 assert.equal(isOffered(c,pot,ele.id,y3.id),true);assert.equal(isOffered(c,pot,aut.id,y3.id),false);
 assert.equal(isOffered(c,pot,undefined,undefined),true);
 // bas não tem professor em Eletrotécnica 3º, mas é dada ali; em Automação 2º tem professor, mas não é dada
 assert.ok(disciplinesFor(c,ele.id,y3.id).includes(bas));assert.ok(!disciplinesFor(c,aut.id,y2.id).includes(bas));
 assert.ok(disciplinesFor(c,ele.id,y3.id).includes(cmd));
 assert.equal(usage(c,'courses',aut.id),2);
 setOffer(pot,ele.id,y2.id,false);assert.equal(isOffered(c,pot,ele.id,y2.id),false);
 // curso apagado: a disciplina volta a "não definida"
 c.courses=c.courses.filter(x=>x!==ele);assert.equal(isOffered(c,pot,aut.id,y3.id),true);
});

test('ordem das turmas: alfabética; nomes iguais, por curso',()=>{
 const l=['3V1ELT','1M10','2M1ELT','1M2'].map(className=>({className,course:'Z'}));l.push({className:'1M2',course:'A'});
 assert.deepEqual(l.sort(classOrder).map(x=>x.className+x.course),['1M2A','1M2Z','1M10Z','2M1ELTZ','3V1ELTZ']);
});

test('turmas do cadastro sempre em ordem alfabética',()=>{
 const c={classesManual:true,classes:['3V1SER','3V1ELT','','2M10','3M1ELT','2M2'].map((name,i)=>({id:'k'+i,name}))},n=normalizeCatalog(c);
 assert.deepEqual(n.classes.map(x=>x.name),['2M2','2M10','3M1ELT','3V1ELT','3V1SER','']);assert.equal('classesManual' in n,false);
});

test('vínculo do professor: ano e curso seguem a disciplina escolhida',()=>{
 const {c,ele,aut,y2,y3,cmd,pot}=cat();
 setOffer(pot,ele.id,y3.id,true);setOffer(cmd,ele.id,y2.id,true);setOffer(cmd,aut.id,y3.id,true);setOffer(cmd,ele.id,y3.id,true);
 const l={disciplineId:pot.id,yearId:'',courseId:''};fitLink(c,l);
 assert.deepEqual([l.yearId,l.courseId],[y3.id,ele.id]);// só há uma opção
 l.disciplineId=cmd.id;fitLink(c,l);assert.deepEqual([l.yearId,l.courseId],[y3.id,ele.id]);// ainda combina
 assert.equal(linkChoices(c,l).courses.length,2);
 l.courseId=aut.id;l.yearId=y2.id;fitLink(c,l);assert.equal(l.courseId,ele.id);// no 2º ano só há Eletrotécnica
 const free={disciplineId:'',yearId:y2.id,courseId:aut.id};fitLink(c,free);assert.deepEqual([free.yearId,free.courseId],[y2.id,aut.id]);
 assert.equal(linkChoices(c,free).years.length,3);
});

test('disciplinas possíveis pelo nome do curso e do ano, juntos ou só um',()=>{
 const {c,ele,aut,y2,y3,cmd,pot,bas}=cat(),n=(a,b)=>disciplinesNamed(c,a,b).filter(d=>[cmd,pot,bas].includes(d));
 setOffer(pot,ele.id,y3.id,true);setOffer(cmd,aut.id,y2.id,true);
 assert.deepEqual(n(ele.name,y3.name),[cmd,pot,bas].filter(d=>d!==cmd&&c.disciplines.includes(d)).sort((a,b)=>c.disciplines.indexOf(a)-c.disciplines.indexOf(b)));
 assert.ok(!n(ele.name,y2.name).includes(pot));assert.ok(n(ele.name,'').includes(pot));assert.ok(!n('',y2.name).includes(pot));
 assert.equal(n('','').length,3);assert.equal(n('Curso antigo','').length,3);
});

test('plano: total automático e um pedido por professor, só das partes ainda não pedidas',()=>{
 const {c,ele,y3,cmd,pot}=cat();
 const plan={parts:[{id:'p1',disciplineId:cmd.id,count:5,teacherId:'tA'},{id:'p2',disciplineId:pot.id,count:4,teacherId:'tA'},{id:'p3',disciplineId:pot.id,count:3,teacherId:'tC',requestId:'r9'},{id:'p4',disciplineId:cmd.id,count:2,teacherId:''}]};
 assert.equal(planTotal(plan),14);
 const g=requestsFromPlan(plan,c,{courseId:ele.id,yearId:y3.id});
 assert.equal(g.length,1);assert.equal(g[0].teacher.name,'Professor A');
 assert.deepEqual(g[0].items.map(x=>[x.partId,x.item.discipline,x.item.course,x.item.year,x.item.count]),[['p1','Comandos Elétricos','Eletrotécnica','3º ano',5],['p2','Eletrônica de Potência','Eletrotécnica','3º ano',4]]);
});

test('central: pedidos agrupados por professor, de provas, cursos e anos diferentes; só os não avisados',()=>{
 const inv=[{token:'A',name:'Professor A',sent_at:'2026-12-10T00:00:00Z'},{token:'B',name:'Professor B'},{token:'C',name:'Professor C',active:false}];
 const req=[
  {id:'1',invite_token:'A',status:'open',created_at:'2026-12-01T00:00:00Z',items:[{id:'i',count:5}]},
  {id:'2',invite_token:'A',status:'open',created_at:'2026-12-15T00:00:00Z',doc_id:'s2',items:[{id:'i',count:5,course:'Automação Industrial',year:'2º ano'},{id:'j',count:5}]},
  {id:'3',invite_token:'B',status:'open',created_at:'2026-12-15T00:00:00Z',items:[{id:'i',count:4}]},
  {id:'4',invite_token:'B',status:'submitted',created_at:'2026-12-15T00:00:00Z',items:[{id:'i',count:4}]},
  {id:'5',invite_token:'C',status:'open',items:[{id:'i',count:1}]}
 ];
 assert.equal(pendingSend(req[0],inv[0]),false);assert.equal(pendingSend(req[1],inv[0]),true);
 const g=groupByTeacher(req,inv);
 assert.deepEqual(g.map(x=>[x.invite.name,x.lines.length,x.total]),[['Professor A',2,10],['Professor B',1,4]]);
});

test('contadores: solicitadas, elaboradas, recebidas, aprovadas e importadas; situação da linha',()=>{
 const it={id:'i1',count:5};
 const open={status:'open',items:[it],progress:{i1:3},review:{}};
 assert.deepEqual(itemCounters(open,it),{requested:5,drafted:3,received:0,approved:0,imported:0,gone:0});
 assert.equal(partStatus(open,it,{}),'editing');
 assert.equal(partStatus({...open,progress:{}},it,{}),'pending');
 const got={status:'reviewed',items:[it],received:{i1:5},review:{a:{status:'approved',itemId:'i1'},b:{status:'imported',itemId:'i1'},c:{status:'rejected',itemId:'i1'},d:{status:'approved',itemId:'i2'}}};
 assert.deepEqual(itemCounters(got,it),{requested:5,drafted:5,received:5,approved:2,imported:1,gone:0});
 assert.equal(partStatus(got,it),'received');
 assert.deepEqual(sumCounters([itemCounters(open,it),itemCounters(got,it)]),{requested:10,drafted:8,received:5,approved:2,imported:1,gone:0,rejected:0});
});

test('importação: agrupar por disciplina, intercalar e manual',()=>{
 const q=(id,cat)=>({id,kind:'question',categoryId:cat});
 const items=[{id:'t',type:'title'},q('a1','A'),q('b1','B'),q('x','X')];
 const fresh=[q('a2','A'),q('a3','A'),q('b2','B'),q('c1','C'),q('c2','C')];
 assert.deepEqual(placeImported(items,fresh,'group').map(x=>x.id),['t','a1','a2','a3','b1','b2','x','c1','c2']);
 assert.deepEqual(placeImported(items,fresh,'interleave').map(x=>x.id),['t','a1','b1','x','a2','b2','c1','a3','c2']);
 assert.deepEqual(placeImported(items,fresh,'manual').map(x=>x.id),['t','a1','b1','x','a2','a3','b2','c1','c2']);
 assert.equal(items.length,4);
});

test('e-mail do convite: curso, ano, disciplina, quantidade e total',()=>{
 assert.equal(itemLabel({discipline:'Comandos Elétricos',course:'Eletrotécnica',year:'3º ano',count:5,type:'any'}),'5 questões de Comandos Elétricos – Eletrotécnica · 3º ano');
 const m=inviteMail({name:'Ana Lima',email:'a@x.br'},[{docTitle:'Simulado',status:'open',items:[{discipline:'Comandos Elétricos',course:'Eletrotécnica',year:'3º ano',count:5,type:'any'},{discipline:'Eletricidade Básica',course:'Automação Industrial',year:'2º ano',count:5,type:'any'}]}],'https://x/convite.html#t');
 assert.match(m.body,/Eletrotécnica · 3º ano/);assert.match(m.body,/Total: 10 questões\./);assert.match(m.body,/não exige cadastro nem senha/);
});

test('edição do editor: guarda o original, usa a versão editada e mantém imagens; autoria na importação',()=>{
 const q={id:'q1',type:'multiple_choice',statement:'Qual é 2+2?',images:['img1'],options:[{text:'3',correct:false},{text:'5',correct:true,image:'img2'}],expected:''};
 const text=sentQuestionText(q);
 assert.equal(text,'1) Qual é 2+2?\na) 3\nb) 5 *');
 const ed=editedQuestion(q,'1) Quanto é 2+2?\na) 3\nb) 4 *\nc) 5');
 assert.equal(ed.statement,'Quanto é 2+2?');assert.deepEqual(ed.options.map(o=>[o.text,o.correct,o.image]),[['3',false,null],['4',true,'img2'],['5',false,null]]);
 assert.deepEqual(ed.images,['img1']);
 const r={id:'r1',items:[{id:'i1',count:1,discipline:'Matemática'}],submission:{items:[{itemId:'i1',questions:[q]}],images:{}},review:{q1:{status:'approved',edited:ed}}};
 const sub=withEdits(r);
 assert.equal(sub.items[0].questions[0].statement,'Quanto é 2+2?');assert.equal(sub.items[0].questions[0].id,'q1');
 assert.equal(r.submission.items[0].questions[0].statement,'Qual é 2+2?');
 const {questions}=submissionToEditor({...r,inviteName:'Ana',inviteEmail:'a@x.br',submittedAt:'2026-12-01T10:00:00Z'},sub);
 assert.deepEqual(questions[0].author,{name:'Ana',email:'a@x.br',at:'2026-12-01T10:00:00Z'});
});
test('disciplinas por curso e ano: nova, repetida e sem lugar',()=>{
 const cat=normalizeCatalog({courses:[{id:'c1',name:'Eletrotécnica'},{id:'c2',name:'Automação'}],years:[{id:'y1',name:'1º ano'},{id:'y2',name:'2º ano'}],classes:[],teachers:[],disciplines:[{id:'d1',name:'Eletrônica Analógica',color:'#111111',offers:[{courseId:'c1',yearId:'y2'}]},{id:'d2',name:'Solta',color:'#222222',offers:[]}]},[]);
 assert.equal(addDiscipline(cat,'  eletronica  analogica ','c2','y1','x').id,'d1');// mesma disciplina, sem criar outra
 assert.equal(addDiscipline(cat,'Circuitos','c1','y1','d3').name,'Circuitos');
 addDiscipline(cat,'Circuitos','c1','y1','d4');
 assert.equal(cat.disciplines.length,3);
 assert.deepEqual(disciplinesAt(cat,'c1','y1').map(d=>d.id),['d3']);
 assert.deepEqual(disciplinesAt(cat,'c2','y1').map(d=>d.id),['d1']);
 assert.deepEqual(looseDisciplines(cat).map(d=>d.id),['d2']);
 assert.equal(addDiscipline(cat,' ','c1','y1','z'),null);assert.equal(addDiscipline(cat,'A','c9','y1','z'),null);
});
test('questão importada e excluída da prova sai das contas do painel',()=>{
 const it={id:'i',count:3},r={status:'imported',submission:{items:[{itemId:'i',questions:[{id:'a'},{id:'b'},{id:'c'}]}]},review:{a:{status:'imported'},b:{status:'imported'},c:{status:'rejected'}}};
 assert.deepEqual(itemCounters(r,it),{requested:3,drafted:3,received:3,approved:2,imported:2,gone:0});
 assert.deepEqual(itemCounters(r,it,k=>k!=='a'),{requested:3,drafted:2,received:2,approved:1,imported:1,gone:1});
});
