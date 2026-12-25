import test from 'node:test';
import assert from 'node:assert/strict';
import {attachClasses,classesOf,splitItem} from '../src/request-classes.js';
import {classText,groupItems,inviteData,inviteMail,itemLabel,sameSent} from '../src/requests.js';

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
 assert.deepEqual(attachClasses([{...it,year:''}],cat).map(x=>x.year),['3º ano','3º ano','2º ano']);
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
 assert.match(mail,/6 questões .*3 para cada turma: 3M1SER e 3V1SER/);assert.match(mail,/Total: 6 questões/);
 const d=inviteData({name:'Ana'},[{id:'r',docTitle:'P',status:'open',items:l}]);
 assert.equal(d.cards[0].rows.length,1);assert.equal(d.cards[0].rows[0].count,6);assert.match(d.cards[0].rows[0].detail,/3 para cada turma/);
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
