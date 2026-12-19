import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planOrder,sameOrder} from '../src/organize.js';

const q=(id,extra={})=>({id,kind:'question',type:'essay',...extra});
const b=(id,type='text')=>({id,kind:'block',type});
const H=obj=>new Map(Object.entries(obj));
const ids=list=>list.map(i=>i.id).join(' ');

test('preenche cada página e mantém a ordem quando possível',()=>{
 // Página de 100: na ordem original, 60+50 não cabem e sobram 40 na primeira página.
 const items=[q('a'),q('b'),q('c'),q('d')];
 const order=planOrder(items,{capacity:100,firstCapacity:100,columns:1},H({a:60,b:50,c:40,d:50}));
 assert.equal(ids(order),'a c b d');
});
test('não mexe quando a ordem já é a melhor',()=>{
 const items=[q('a'),q('b'),q('c')];
 const order=planOrder(items,{capacity:100,firstCapacity:100,columns:1},H({a:50,b:50,c:30}));
 assert.ok(sameOrder(order,items));
});
test('respeita quebras de página, títulos iniciais e blocos grudados',()=>{
 const items=[b('t','title'),q('a'),b('txt'),q('b'),q('c'),b('br','break'),q('d'),q('e')];
 const order=planOrder(items,{capacity:100,firstCapacity:90,columns:1},H({t:10,a:50,txt:10,b:40,c:30,d:70,e:40}));
 // primeira página: 90-10(título)=80 → a(50)+c(30) completa; texto segue grudado em b
 assert.equal(ids(order),'t a c txt b br d e');
});
test('retira rascunhos do planejamento',()=>{
 const items=[q('a'),b('r','draft'),q('b')];
 const order=planOrder(items,{capacity:100,firstCapacity:100,columns:1},H({a:40,b:40}));
 assert.equal(ids(order),'a b');
});
test('questão maior que a página vai sozinha',()=>{
 const items=[q('a'),q('b')];
 const order=planOrder(items,{capacity:100,firstCapacity:100,columns:1},H({a:150,b:30}));
 assert.equal(ids(order),'b a');
});
test('não mistura categorias e as mantém juntas na ordem em que aparecem',()=>{
 const items=[q('m1',{categoryId:'mat'}),q('f1',{categoryId:'fis'}),q('m2',{categoryId:'mat'}),q('f2',{categoryId:'fis'}),q('m3',{categoryId:'mat'})];
 const order=planOrder(items,{capacity:100,firstCapacity:100,columns:1},H({m1:60,m2:50,m3:40,f1:70,f2:30}));
 const cats=order.map(i=>i.categoryId);
 // todas as de matemática primeiro, depois física
 assert.deepEqual(cats,['mat','mat','mat','fis','fis']);
 // matemática: 60+40 completam a 1ª página; m2 (50) abre a 2ª e sobra 50,
 // onde cabe f2 (30) — f1 (70) vai para a 3ª
 assert.equal(ids(order),'m1 m3 m2 f2 f1');
});
test('uma categoria continua na página onde a anterior terminou',()=>{
 const items=[q('a1',{categoryId:'a'}),q('b1',{categoryId:'b'}),q('b2',{categoryId:'b'})];
 // a1 ocupa 40; sobram 60: b2 (55) cabe ali, b1 (80) vai para a página seguinte
 const order=planOrder(items,{capacity:100,firstCapacity:100,columns:1},H({a1:40,b1:80,b2:55}));
 assert.equal(ids(order),'a1 b2 b1');
});

test('organizar: ordem das categorias escolhida, sem misturar categorias',()=>{
 const q=(id,c)=>({id,kind:'question',categoryId:c});
 const items=[q('a1','A'),q('b1','B'),q('a2','A'),q('c1',''),q('b2','B')];
 const heights=new Map(items.map(i=>[i.id,30]));
 const ids=o=>planOrder(items,{capacity:100,firstCapacity:100,columns:1,categoryOrder:o},heights).map(i=>i.id);
 assert.deepEqual(ids(undefined),['a1','a2','b1','b2','c1']);
 const order=ids(['B','','A']);
 assert.deepEqual(order.map(id=>id[0]),['b','b','c','a','a']);
});

test('organizar: escolhe sozinho a ordem das categorias que ocupa menos espaço',async()=>{
 const {bestCategoryOrder}=await import('../src/organize.js');
 const q=(id,c)=>({id,kind:'question',categoryId:c});
 // Página de 100. Na ordem A, B, C: A=70 deixa 30 sobrando (B=40 não cabe) → 3 páginas.
 // Pondo C (30) logo depois de A, a primeira página fecha em 100 → 2 páginas.
 const items=[q('a','A'),q('b','B'),q('c','C')];
 const heights=new Map([['a',70],['b',40],['c',30]]);
 const layout={capacity:100,firstCapacity:100,columns:1};
 const order=bestCategoryOrder(items,layout,heights);
 const planned=planOrder(items,{...layout,categoryOrder:order},heights).map(i=>i.id).join('');
 assert.equal(planned,'acb');
 assert.deepEqual(order,['A','C','B']);
 // Já compacta: mantém a ordem atual.
 assert.deepEqual(bestCategoryOrder([q('x','X'),q('y','Y')],layout,new Map([['x',50],['y',50]])),['X','Y']);
});

test('organizar: variantes de colunas e imagens, escolha pela estimativa e troca de grupos',async()=>{
 const {variantsFor,applyVariant,chooseVariants,movableGroups,swapGroups}=await import('../src/organize.js');
 const opt=t=>({content:[{type:'text',content:t}]});
 const short={id:'s',kind:'question',type:'multiple_choice',options:['1 V','2 V','3 V','4 V'].map(opt),statement:[{type:'text',content:'?'}]};
 const long={id:'l',kind:'question',type:'multiple_choice',options:['texto bem comprido que não cabe em duas colunas sem quebrar várias vezes','b'].map(opt),statement:[{type:'image',widthPercent:80}]};
 assert.deepEqual(variantsFor(short).map(v=>v.cols),[1,2,4]);
 const lv=variantsFor(long);
 assert.deepEqual(lv.map(v=>[v.cols,v.scale]),[[1,1],[1,.85],[1,.7]]);
 assert.equal(applyVariant(long,lv[2]).statement[0].widthPercent,56);
 assert.equal(applyVariant(short,variantsFor(short)[1]).layout.columns,2);
 // Página de 100: a=60 e b=50 não cabem juntas; com b em 2 colunas (40), cabem numa página só.
 const items=[{id:'a',kind:'question'},{id:'b',kind:'question'}];
 const heights=new Map([['a',60],['b',50]]);
 const variants=new Map([['b',[{height:50},{height:40}]]]);
 const r=chooseVariants(items,{capacity:100,firstCapacity:100,columns:1},heights,variants);
 assert.equal(r.pick.get('b'),1);assert.equal(r.score[0],1);
 // Grupos: o texto de apoio anda junto com a questão seguinte; título do início fica fixo.
 const list=[{id:'t',type:'title'},{id:'q1',kind:'question',categoryId:'A'},{id:'apoio',type:'text'},{id:'q2',kind:'question',categoryId:'A'}];
 const g=movableGroups(list);
 assert.deepEqual(g.map(x=>[x.start,x.end]),[[1,1],[2,3]]);
 assert.deepEqual(swapGroups(list,g[0],g[1]).map(x=>x.id),['t','apoio','q2','q1']);
});
