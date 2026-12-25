import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyPlan,applyVariant,sectionsOf,variantsFor} from '../src/organize.js';
import {goodStop,search,simulate,textOnly} from '../src/pack.js';

const page=(cols=1,extra={})=>({first:100,cap:100,cols,gap:0,...extra});
const box=(h,extra={})=>({h,mg:0,mgq:0,q:true,...extra});
const group=(key,h,extra={})=>({key,category:extra.category||'',before:extra.before||[],variants:extra.variants||[{item:box(h,extra.item),price:0}],split:extra.split||'never'});
const run=(groups,options={},pg=page())=>search({page:pg,sections:[{lead:options.lead||[],groups,tail:[]}]},{ms:150,...options});
const keys=r=>r.best[0].plan[0].map(x=>x.key).join(' ');

test('simulação: conta a sobra de cada coluna, e não só a da mais comprida',()=>{
 // Duas colunas: a primeira para em 40 (60 não cabe com 70), a segunda leva 70; a próxima abre outra folha.
 const r=simulate([box(40),box(70),box(50)],page(2));
 assert.equal(r.pages,2);
 assert.equal(Math.round(r.waste),(60+30)/2);
});
test('simulação: sobra depois do último item e antes de uma quebra pedida não conta',()=>{
 const r=simulate([box(40),{type:'break'},box(30)],page());
 assert.equal(r.pages,2);assert.equal(r.waste,0);
});
test('simulação: entre questões vale metade do espaçamento, e nada no fim da coluna',()=>{
 const q=()=>box(48,{mg:8,mgq:4});
 assert.equal(simulate([q(),q()],page(1,{gap:8})).pages,1);
 assert.equal(simulate([{...q(),q:false},q()],page(1,{gap:8})).pages,2);
});
test('simulação: cartão-resposta ocupa a folha dele e o verso em branco',()=>{
 const r=simulate([{...box(90,{q:false}),type:'card'},box(50)],page());
 assert.equal(r.pages,3);assert.equal(r.waste,0);
});
test('simulação: só divide quem pode, no ponto que mais preenche',()=>{
 const splits=[[30,40],[45,25]];
 const inteira=simulate([box(50),box(70,{splits})],page());
 assert.equal(inteira.pages,2);assert.equal(inteira.waste,50);
 const dividida=simulate([box(50),box(70,{splits,can:true})],page());
 assert.equal(dividida.waste,5);assert.equal(dividida.pageSplits,1);
 assert.equal(simulate([box(50),box(70,{splits,can:true})],page(2)).colSplits,1);
 // Maior que a folha: divide mesmo sem permissão, para não cortar conteúdo.
 assert.equal(simulate([box(130,{splits:[[80,50]]})],page()).over,0);
});

test('busca: preenche as páginas e mantém a ordem quando ela já é a melhor',async()=>{
 const r=await run([group('a',60),group('b',50),group('c',40),group('d',50)]);
 assert.equal(r.best[0].result.pages,2);assert.equal(Math.round(r.best[0].result.waste),0);
 assert.equal(keys(await run([group('a',50),group('b',50),group('c',30)])),'a b c');
});
test('busca: não mistura categorias e respeita a ordem escolhida',async()=>{
 const g=()=>[group('m1',60,{category:'mat'}),group('f1',70,{category:'fis'}),group('m2',50,{category:'mat'}),group('f2',30,{category:'fis'}),group('m3',40,{category:'mat'})];
 const livre=(await run(g(),{order:['mat','fis']})).best[0].plan[0].map(x=>x.key[0]).join('');
 assert.ok(['mmmff','ffmmm'].includes(livre),livre);
 const fixa=(await run(g(),{order:['fis','mat'],auto:false})).best[0].plan[0].map(x=>x.key[0]).join('');
 assert.equal(fixa,'ffmmm');
});
test('busca: escolhe a ordem das categorias que ocupa menos folhas',async()=>{
 const r=await run([group('a',70,{category:'A'}),group('b',40,{category:'B'}),group('c',30,{category:'C'}),group('d',60,{category:'D'})],{order:['A','B','C','D']});
 assert.equal(r.best[0].result.pages,2);
});
test('busca: usa a variação que faz caber e só divide quando compensa',async()=>{
 const v=await run([group('a',60),group('b',50,{variants:[{item:box(50),price:0},{item:box(40),price:.6}]})]);
 assert.equal(v.best[0].result.pages,1);assert.equal(v.best[0].plan[0].find(x=>x.key==='b').variant,1);
 const splits=[[40,30]];
 const sim=await run([group('a',60),group('b',70,{item:{splits},split:'maybe'}),group('c',70)]);
 assert.equal(sim.best[0].plan[0].find(x=>x.key==='b').cut,true);
 const nao=await run([group('a',50),group('b',50,{item:{splits:[[25,25]]},split:'maybe'})]);
 assert.equal(nao.best[0].plan[0].find(x=>x.key==='b').cut,false);
});

test('seções: quebras, títulos do começo, textos de apoio e rascunho',()=>{
 const q=(id,k=true)=>({id,kind:'question',layout:{keepTogether:k}}),b=(id,type='text')=>({id,kind:'block',type});
 const s=sectionsOf([b('t','title'),q('a'),b('apoio'),q('b'),b('fim'),b('r','draft'),b('br','break'),q('c')]);
 assert.equal(s.length,2);assert.deepEqual(s[0].lead.map(x=>x.id),['t']);assert.deepEqual(s[0].tail.map(x=>x.id),['fim']);
 const items=applyPlan(s,[[{key:'b',cut:true},{key:'a',cut:false}],[{key:'c'}]]);
 assert.equal(items.map(x=>x.id).join(' '),'t apoio b a fim br c');
 assert.deepEqual(items[2].layout,{keepTogether:true,splitColumns:true});assert.deepEqual(items[3].layout,{keepTogether:true});
});
test('sem figura nem tabela: imagem ou tabela impedem a divisão; equação não',()=>{
 const t=(content='x')=>({type:'text',content}),o={content:[t()]};
 const q=x=>({kind:'question',statement:[t()],options:[o,o],...x});
 assert.equal(textOnly(q()),true);
 assert.equal(textOnly(q({statement:[t(),{type:'image'}]})),false);
 assert.equal(textOnly(q({statement:[t('<table></table>')]})),false);
 assert.equal(textOnly(q({options:[{content:[{type:'image'}]}]})),false);
 assert.equal(textOnly(q({options:[]})),true);
 assert.equal(textOnly(q({statement:[t(),{type:'math',content:'x'}]})),true);
 assert.equal(textOnly(q({statement:[t(),{type:'circuit'}]})),false);
});
test('pontos de divisão: nunca sobra uma alternativa sozinha',()=>{
 const q={statement:[{content:'curto'}],options:[1,2,3,4,5]};
 const stops=(q,cols)=>[1,2,3,4,5].filter(s=>goodStop(q,0,s,6,cols));
 assert.deepEqual(stops(q,1),[3,4]);
 assert.deepEqual(stops(q,2),[]);
 assert.deepEqual(stops({...q,statement:[{content:'x'.repeat(200)}]},1),[1,3,4]);
});
test('pontos de divisão: discursiva não separa a pergunta das linhas, nem a equação do texto dela',()=>{
 const long={type:'support',content:'x'.repeat(200)},t={type:'text',content:'Explique.'},eq={type:'math',content:'x'};
 const stops=(statement,parts)=>[1,2,3].filter(s=>s<parts&&goodStop({statement,options:[]},0,s,parts));
 assert.deepEqual(stops([t],2),[]);
 assert.deepEqual(stops([long,t],3),[1]);
 assert.deepEqual(stops([long,eq,t],4),[2]);
});
test('simulação: na mesma folha, só divide se o resto couber na coluna ao lado',()=>{
 const q=box(70,{splits:[[30,40],[45,25]],can:true,same:true});
 assert.equal(simulate([box(50),q],page()).pageSplits,0);
 assert.equal(simulate([box(50),q],page()).pages,2);
 assert.equal(simulate([box(50),q],page(2)).colSplits,1);
 // Já na última coluna: vai inteira para a outra folha.
 const r=simulate([box(100),box(50),q],page(2));
 assert.deepEqual([r.pages,r.colSplits,r.pageSplits],[2,0,0]);
});
test('variações de colunas e imagens',()=>{
 const opt=t=>({content:[{type:'text',content:t}]});
 const short={id:'s',kind:'question',type:'multiple_choice',options:['1 V','2 V','3 V','4 V'].map(opt),statement:[{type:'text',content:'?'}]};
 const long={id:'l',kind:'question',type:'multiple_choice',options:['texto bem comprido que não cabe em duas colunas sem quebrar várias vezes','b'].map(opt),statement:[{type:'image',widthPercent:80}]};
 assert.deepEqual(variantsFor(short).map(v=>v.cols),[1,2,4]);
 const lv=variantsFor(long);
 assert.deepEqual(lv.map(v=>[v.cols,v.scale]),[[1,1],[1,.85],[1,.7]]);
 assert.equal(applyVariant(long,lv[2]).statement[0].widthPercent,56);
 assert.equal(applyVariant(short,variantsFor(short)[1]).layout.columns,2);
});
