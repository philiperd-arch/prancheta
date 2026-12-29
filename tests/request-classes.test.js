import test from 'node:test';
import assert from 'node:assert/strict';
import {attachClasses,classesOf,fillLink,fitClasses,linkClasses,setLinkClass,settleLink,linkOptions,requestOptions,splitItem,splitModes,unusedDisciplines} from '../src/request-classes.js';
import {classText,groupItems,orderedItems,inviteData,inviteMail,itemLabel,sameSent} from '../src/requests.js';

const cat={courses:[{id:'s',name:'Sistemas de Energia Renovável'},{id:'e',name:'Eletrotécnica'}],years:[{id:'2',name:'2º ano'},{id:'3',name:'3º ano'}],
 classes:[{id:'a',name:'3M1SER',courseId:'s',yearId:'3'},{id:'b',name:'3V1SER',courseId:'s',yearId:'3',shift:'V'},{id:'c',name:'2M1SER',courseId:'s',yearId:'2'},{id:'d',name:'3M1ELT',courseId:'e',yearId:'3'}]};
const it={id:'x1',discipline:'Controle Automático',course:'Sistemas de Energia Renovável',year:'3º ano',count:3,type:'multiple_choice',notes:''};

test('turmas de um curso, com ou sem ano, com o turno',()=>{
 assert.deepEqual(classesOf(cat,it.course,'3º ano').map(c=>c.name+c.shift),['3M1SERM','3V1SERV']);
 assert.equal(classesOf(cat,it.course,'').length,3);
 for(const [c,y] of [['',''],['Outro',''],[it.course,'9º ano']])assert.equal(classesOf(cat,c,y).length,0);
});
test('pedido sem turma: uma linha por turma, e a primeira guarda o código antigo',()=>{
 const l=attachClasses([it],cat);
 assert.deepEqual(l.map(x=>[x.id,x.classes[0].name,x.count]),[['x1','3M1SER',3],['x1-3v1ser','3V1SER',3]]);
 assert.equal(attachClasses(l,cat),null);// já tem turmas: não muda de novo
 assert.equal(attachClasses([{...it,course:''}],cat),null);
 assert.equal(attachClasses([{...it,classes:[]}],cat).length,2);// pedido feito antes de cadastrar as turmas
 assert.deepEqual(attachClasses([{...it,year:''}],cat).map(x=>x.year),['2º ano','3º ano','3º ano']);
});
test('linha de plano: as turmas entram, a quantidade continua a da prova',()=>{
 const l=attachClasses([it],cat,()=>true);
 assert.equal(l.length,1);assert.equal(l[0].count,3);assert.equal(l[0].classes.length,2);
});
test('editar: turma que já existia mantém o código; nova recebe outro',()=>{
 const l=splitItem(it,classesOf(cat,it.course,'3º ano'),{'3V1SER':'velho'});
 assert.deepEqual(l.map(x=>x.id),['x1-3m1ser','velho']);
 assert.deepEqual(splitItem(it,[])[0].classes,[]);
});
test('textos: agrupa as turmas e soma o total',()=>{
 const l=attachClasses([it],cat),g=groupItems(l);
 assert.equal(g.length,1);assert.equal(g[0].total,6);assert.deepEqual(g[0].items.map(x=>x.id),['x1','x1-3v1ser']);
 assert.match(itemLabel(l[0]),/3 questões .* 3º ano – 3M1SER$/);
 assert.equal(classText(g[0]),'3 para cada turma: 3M1SER e 3V1SER');
 const mail=inviteMail({name:'Ana'},[{id:'r',docTitle:'P',status:'open',items:l}],'http://x').body;
 assert.match(mail,/3M1SER: 3 questões\n.*3V1SER: 3 questões/);assert.match(mail,/Total: 6 questões/);
 const d=inviteData({name:'Ana'},[{id:'r',docTitle:'P',status:'open',items:l}]);
 assert.equal(d.cards[0].rows.length,1);assert.equal(d.cards[0].rows[0].count,6);assert.deepEqual(d.cards[0].rows[0].lines.map(x=>[x.classes[0].name,x.count]),[['3M1SER',3],['3V1SER',3]]);
 assert.equal(groupItems([it,{...it,id:'x2',discipline:'Outra'}]).length,2);assert.equal(classText(groupItems([it])[0]),'');
});
test('mesma questão em duas turmas: compara o conteúdo, não o código',()=>{
 const q={id:'1',type:'essay',statement:'Oi',options:[],images:[]};
 assert.ok(sameSent(q,{...q,id:'2'}));assert.ok(!sameSent(q,{...q,statement:'Oi!'}));
});
test('turma sem curso ou sem ano no cadastro: o nome completa; turmas de simulados só quando faltam no cadastro',()=>{
 const c={...cat,classes:[{id:'1',name:'3M1SER',courseId:'',yearId:''},{id:'2',name:'3V1SER',courseId:'s',yearId:''},{id:'3',name:'2M1SER',courseId:'s',yearId:''},{id:'4',name:'3M1ELT',courseId:'',yearId:''}]};
 assert.deepEqual(classesOf(c,it.course,'3º ano'),[{name:'3M1SER',shift:'M',year:'3º ano'},{name:'3V1SER',shift:'V',year:'3º ano'}]);
 const extra=[{name:'3V1SER',course:it.course,year:'3º ano',shift:'V'},{name:'3V1SER',course:it.course,year:'3º ano',shift:'V'},{name:'3M1AID',course:'Automação Industrial',year:'3º ano',shift:'M'}];
 assert.deepEqual(classesOf({...cat,classes:[]},it.course,'3º ano',extra).map(x=>x.name),['3V1SER']);
 assert.equal(classesOf(cat,it.course,'3º ano',extra).length,2);
 assert.equal(attachClasses([it],{...cat,classes:[]},()=>false,extra).length,1);
});
test('campos do pedido: cada escolha filtra as outras pelas turmas cadastradas',()=>{
 const o=(c,y)=>({courseId:c,yearId:y});
 const c={...cat,courses:[...cat.courses,{id:'m',name:'Mecânica'}],years:[{id:'1',name:'1º ano'},...cat.years],teachers:[],disciplines:[{id:'A',name:'Solar',offers:[o('s','2'),o('s','3')]},{id:'B',name:'Motores',offers:[o('e','3')]},{id:'C',name:'Tornearia',offers:[o('m','1')]},{id:'D',name:'Livre'}]};
 const all=requestOptions(c);
 assert.deepEqual(all.courses,['Sistemas de Energia Renovável','Eletrotécnica']);assert.deepEqual(all.years,['2º ano','3º ano']);
 assert.deepEqual(all.disciplines,['Solar','Motores','Livre']);assert.equal(all.classes.length,4);
 const m=requestOptions(c,{discipline:'Motores'});
 assert.deepEqual([m.courses,m.years,m.classes.map(k=>k.name)],[['Eletrotécnica'],['3º ano'],['3M1ELT']]);
 assert.deepEqual(requestOptions(c,{year:'2º ano'}).courses,['Sistemas de Energia Renovável']);
 assert.deepEqual(requestOptions(c,{names:['3M1ELT']}).disciplines,['Motores','Livre']);
 const semCurso={...c,classes:[...c.classes,{id:'z',name:'3N1XYZ',courseId:'',yearId:''}]};// só aparece enquanto nenhum curso foi escolhido
 assert.equal(requestOptions(semCurso).classes.length,5);assert.deepEqual(requestOptions(semCurso,{course:'Eletrotécnica'}).classes.map(k=>k.name),['3M1ELT']);
 assert.deepEqual(unusedDisciplines(c).map(d=>d.name),['Tornearia']);
 assert.equal(requestOptions({...c,classes:[]}),null);assert.deepEqual(unusedDisciplines({...c,classes:[]}),[]);
});
test('vínculo do professor: todos os cursos do cadastro, e cada campo filtra os outros',()=>{
 const o=(c,y)=>({courseId:c,yearId:y}),n=(c,l)=>{const x=linkOptions(c,l);return [x.disciplines,x.years,x.courses].map(k=>k.map(y=>y.id).join(''));};
 const c={...cat,courses:[...cat.courses,{id:'m',name:'Mecânica'}],teachers:[],disciplines:[{id:'A',name:'Solar',offers:[o('s','2'),o('s','3')]},{id:'B',name:'Motores',offers:[o('e','3')]},{id:'L',name:'Livre'}]};
 const l={disciplineId:'',yearId:'',courseId:''};
 assert.deepEqual(n(c,l),['ABL','23','sem']);
 assert.deepEqual(n(c,{...l,courseId:'e'}),['BL','3','sem']);assert.deepEqual(n(c,{...l,yearId:'2'}),['AL','23','sm']);
 assert.deepEqual(n(c,{...l,courseId:'m'}),['L','23','sem']);
 assert.deepEqual(n(c,{...l,disciplineId:'A'}),['ABL','23','s']);
 const b={...l,disciplineId:'B'};fillLink(c,b);assert.deepEqual([b.yearId,b.courseId],['3','e']);
 const a={...l,disciplineId:'A'};fillLink(c,a);assert.deepEqual([a.yearId,a.courseId],['','s']);
 assert.deepEqual(n({...c,classes:[],disciplines:[]},l),['','23','sem']);
});
test('turma sem curso no cadastro: o curso sai do código no nome',()=>{
 const k=n=>({id:n,name:n,courseId:'',yearId:''}),c={courses:[{id:'e',name:'Eletrotécnica'},{id:'a',name:'Automação Industrial'},{id:'s',name:'Sistemas de Energia Renovável'}],years:cat.years,disciplines:[],classes:['3V1ELT','3M1AID','3V1SER','3M9XY'].map(k)};
 assert.deepEqual(requestOptions(c).classes.map(x=>x.course),['Eletrotécnica','Automação Industrial','Sistemas de Energia Renovável','']);
 assert.deepEqual(classesOf(c,'Automação Industrial','3º ano').map(x=>x.name),['3M1AID']);
});
test('turmas do vínculo: marcar não mexe na busca, e mudar a disciplina tira as que não combinam',()=>{
 const c={...cat,disciplines:[{id:'A',name:'Solar',offers:[{courseId:'s',yearId:'3'}]},{id:'L',name:'Livre'}]},l={disciplineId:'',yearId:'',courseId:''},n=()=>linkClasses(c,l).map(k=>k.name);
 assert.equal(n().length,4);
 setLinkClass(c,l,'a',true);assert.deepEqual([l.courseId,l.yearId,l.classIds],['','',['a']]);assert.equal(n().length,4);// as de outros cursos continuam à vista
 setLinkClass(c,l,'b',true);assert.deepEqual(l.classIds,['a','b']);
 setLinkClass(c,l,'c',true);assert.equal(l.classIds.length,3);assert.equal(l.yearId,'');
 l.disciplineId='A';fitClasses(c,l);assert.deepEqual(l.classIds,['a','b']);
 l.courseId='e';fitClasses(c,l);assert.deepEqual(l.classIds,['a','b']);// ano e curso só procuram: as marcadas ficam
 settleLink(c,l);assert.deepEqual([l.courseId,l.yearId],['s','3']);
 c.disciplines.push({id:'B',name:'Motores',offers:[{courseId:'e',yearId:'3'}]});l.disciplineId='B';fitClasses(c,l);assert.equal('classIds' in l,false);
});
test('escolha pronta: ano, curso e a única disciplina possível se preenchem',()=>{
 const o=(c,y)=>({courseId:c,yearId:y}),c={...cat,disciplines:[{id:'A',name:'Solar',offers:[o('s','3')]},{id:'B',name:'Motores',offers:[o('e','3'),o('s','2')]}]};
 const l={disciplineId:'',yearId:'',courseId:''};setLinkClass(c,l,'a',true);
 assert.deepEqual([l.disciplineId,l.courseId,l.yearId],['','','']);settleLink(c,l);
 assert.deepEqual([l.disciplineId,l.courseId,l.yearId],['A','s','3']);// só Solar é dada ali
 const m={disciplineId:'',yearId:'',courseId:'s'};setLinkClass(c,m,'a',true);assert.deepEqual([m.courseId,m.yearId],['s','']);settleLink(c,m);assert.equal(m.yearId,'3');
 const v={disciplineId:'',yearId:'',courseId:'s',classIds:['a']};setLinkClass(c,v,'c',true);settleLink(c,v);assert.deepEqual([v.yearId,v.classIds],['',['a','c']]);// anos diferentes
 const x={disciplineId:'',yearId:'',courseId:''};const more={...c,disciplines:[...c.disciplines,{id:'L',name:'Livre'}]};setLinkClass(more,x,'a',true);settleLink(more,x);assert.equal(x.disciplineId,'');// mais de uma possível
});
test('linhas do pedido: turmas em ordem alfabética, sem mudar os códigos',()=>{
 const r=(id,n)=>({id,discipline:'X',count:1,classes:[{name:n}]}),l=[r('a','3V1ELT'),r('b','3M2ELT'),r('c','3M1ELT')];
 assert.deepEqual(orderedItems(l).map(x=>x.id),['c','b','a']);assert.deepEqual(l.map(x=>x.id),['a','b','c']);assert.equal(groupItems(l)[0].id,'a');
});

test('recuperação: linhas próprias, código mantido ao editar e nome nos textos',()=>{
 let n=0;const make=(x,same)=>splitItem(x,classesOf(cat,it.course,'3º ano'),same?{}:{}),id=()=>'novo'+(++n);
 const both=splitModes(it,'both',undefined,make,id);
 assert.deepEqual(both.map(x=>[x.id,x.modality]),[['x1',undefined],['x1-3v1ser',undefined],['novo1','recovery'],['novo1-3v1ser','recovery']]);
 assert.deepEqual(splitModes({...it,id:'r'},'both','recovery',x=>[x],id).map(x=>[x.id,x.modality]),[['novo2',undefined],['r','recovery']]);
 assert.deepEqual(splitModes({...it,modality:'recovery'},'regular','recovery',x=>[x],id).map(x=>[x.id,x.modality]),[['x1',undefined]]);
 const g=groupItems(both);assert.equal(g.length,2);
 assert.equal(classText(g[1]),'3 para cada turma: 3M1SER e 3V1SER (recuperação)');
 assert.match(itemLabel(both[2]),/3M1SER \(recuperação\)$/);assert.match(itemLabel({...it,modality:'recovery'}),/recuperação$/);
 assert.match(inviteMail({name:'Ana'},[{id:'r',docTitle:'P',status:'open',items:both}],'http://x').body,/3V1SER, recuperação: 3 questões/);
});
test('turmas de cursos diferentes na mesma linha: só as disciplinas de todas elas, e cada turma leva o seu curso e ano',()=>{
 const o=(c,y)=>({courseId:c,yearId:y}),c={...cat,disciplines:[{id:'A',name:'Solar',offers:[o('s','3')]},{id:'B',name:'Motores',offers:[o('e','3'),o('s','3')]}]};
 assert.deepEqual(requestOptions(c,{names:['3M1SER']}).disciplines,['Solar','Motores']);
 assert.deepEqual(requestOptions(c,{names:['3M1SER','3M1ELT']}).disciplines,['Motores']);
 assert.deepEqual(requestOptions(c,{course:'Eletrotécnica',names:['3M1SER']}).disciplines,['Solar','Motores']);// a busca não tira as marcadas
 const l=splitItem({id:'x',discipline:'Motores',course:'',year:''},[{name:'3M1SER',shift:'M',course:'Sistemas de Energia Renovável',year:'3º ano'},{name:'3M1ELT',shift:'M',course:'Eletrotécnica',year:'3º ano'}]);
 assert.deepEqual(l.map(x=>[x.id,x.course,x.year,x.classes]),[['x','Sistemas de Energia Renovável','3º ano',[{name:'3M1SER',shift:'M'}]],['x-3m1elt','Eletrotécnica','3º ano',[{name:'3M1ELT',shift:'M'}]]]);
});
