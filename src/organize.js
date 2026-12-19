// Reorganiza as questões para preencher melhor cada página.
//
// Regras:
// - Quebras de página continuam no lugar e dividem a avaliação em seções independentes.
// - Blocos que não são questões (títulos, textos, imagens soltas) no início de uma seção ficam no início.
// - Os demais blocos que não são questões seguem grudados na questão logo depois deles.
// - Blocos de Rascunho são retirados do planejamento; o chamador decide se coloca um no final.
// - Questões de categorias diferentes não se misturam: cada categoria fica junta e é organizada por dentro,
//   na ordem de categorias pedida (layout.categoryOrder) ou na ordem em que aparecem.
// - Em cada página (ou coluna), escolhe o conjunto de questões que mais preenche o espaço,
//   preferindo manter a ordem original quando há empate.

const isDraft = item => item.type==='draft';

function groupsOf(items){
 const prefix=[],groups=[];
 let pending=[];
 let started=false;
 items.forEach((item,index)=>{
  if(item.kind!=='question'&&!started){prefix.push(item);return;}
  started=true;
  if(item.kind!=='question'){pending.push(item);return;}
  groups.push({items:[...pending,item],index,category:item.categoryId||''});
  pending=[];
 });
 // Blocos depois da última questão ficam no fim da seção.
 return {prefix,groups,tail:pending};
}

// Escolhe o subconjunto de alturas que mais se aproxima da capacidade sem passar dela.
// Em empate, fica com o conjunto que usa as questões que vinham antes.
function bestSubset(groups,capacity){
 const cap=Math.max(0,Math.floor(capacity));
 const reach=new Array(cap+1).fill(null);
 reach[0]=[];
 groups.forEach((g,i)=>{
  const h=Math.max(1,Math.ceil(g.height));
  for(let total=cap;total>=h;total--){
   const from=reach[total-h];
   if(!from)continue;
   const candidate=[...from,i];
   if(!reach[total]||earlier(candidate,reach[total]))reach[total]=candidate;
  }
 });
 for(let total=cap;total>0;total--)if(reach[total])return reach[total];
 return [];
}
const earlier=(a,b)=>{
 for(let i=0;i<Math.min(a.length,b.length);i++)if(a[i]!==b[i])return a[i]<b[i];
 return a.length>b.length;
};

// Empacota uma sequência de grupos continuando da página atual (room = espaço que ainda sobra nela).
function packRun(groups,cursor){
 let remaining=[...groups];
 const out=[];
 while(remaining.length){
  let chosen=bestSubset(remaining,cursor.room);
  if(!chosen.length){
   if(cursor.room<cursor.capacityOf(cursor.bin)){cursor.next();continue;} // nada cabe no resto da página: começa outra
   chosen=[0]; // nada cabe nem numa página vazia: vai sozinha e será dividida
  }
  const picked=chosen.map(i=>remaining[i]).sort((a,b)=>a.index-b.index);
  for(const g of picked)out.push(...g.items);
  const used=picked.reduce((sum,g)=>sum+g.height,0);
  const set=new Set(chosen);
  remaining=remaining.filter((_,i)=>!set.has(i));
  if(remaining.length)cursor.next();
  else cursor.room=Math.max(0,cursor.room-used);
 }
 return out;
}

function packSection(items,{capacity,firstCapacity,columns,categoryOrder},heights){
 const {prefix,groups,tail}=groupsOf(items);
 const heightOf=g=>g.items.reduce((sum,item)=>sum+(heights.get(item.id)||0),0);
 const sized=groups.map(g=>({...g,height:heightOf(g)}));
 const capacityOf=bin=>bin<columns&&firstCapacity!=null?firstCapacity:capacity;
 const cursor={bin:0,room:capacityOf(0)-prefix.reduce((sum,item)=>sum+(heights.get(item.id)||0),0),capacityOf,
  next(){this.bin++;this.room=capacityOf(this.bin);}};
 // Questões de categorias diferentes nunca se misturam: cada categoria é organizada separadamente,
 // na ordem em que aparece pela primeira vez.
 const runs=new Map();
 for(const g of sized){
  const key=g.category??'';
  if(!runs.has(key))runs.set(key,[]);
  runs.get(key).push(g);
 }
 // Ordem das categorias escolhida pelo usuário (as que não estão na lista vêm depois, na ordem original).
 const rank=key=>{const i=(categoryOrder||[]).indexOf(key);return i<0?Infinity:i;};
 const ordered=[...runs.entries()].map(([key,run],i)=>({key,run,i})).sort((a,b)=>rank(a.key)-rank(b.key)||a.i-b.i);
 const result=[...prefix];
 for(const {run} of ordered)result.push(...packRun(run,cursor));
 return {items:[...result,...tail],bins:cursor.bin+1,room:cursor.room};
}

// items: itens do documento; layout: {capacity, firstCapacity, columns}; heights: Map id → altura.
export function planOrder(items,layout,heights){
 return plan(items,layout,heights).items;
}
// Mesmo planejamento, com o espaço usado: colunas/páginas ocupadas e o que sobra na última.
function plan(items,layout,heights){
 const plain=items.filter(item=>!isDraft(item));
 const sections=[[]];
 for(const item of plain){
  if(item.type==='break')sections.push([item],[]);
  else sections.at(-1).push(item);
 }
 const out=[];
 let firstSection=true,bins=0,room=0;
 for(const section of sections){
  if(section.length===1&&section[0].type==='break'){out.push(section[0]);continue;}
  const r=packSection(section,{...layout,firstCapacity:firstSection?layout.firstCapacity:layout.capacity},heights);
  out.push(...r.items);bins+=r.bins;room=r.room;
  firstSection=false;
 }
 return {items:out,bins,room};
}

// Ordem das categorias que ocupa menos espaço: testa todas as ordens (até 7 categorias) e fica com a
// que usa menos colunas/páginas e, em empate, deixa mais espaço livre no fim. Em empate total, a
// ordem atual (ou a mais próxima dela) é mantida.
export function bestCategoryOrder(items,layout,heights){
 const keys=[];
 for(const it of items)if(it.kind==='question'&&!keys.includes(it.categoryId||''))keys.push(it.categoryId||'');
 if(keys.length<2)return keys;
 if(keys.length>7)return keys;
 let best=null;
 const tryOrder=order=>{
  const r=plan(items,{...layout,categoryOrder:order},heights);
  if(!best||r.bins<best.bins||(r.bins===best.bins&&r.room>best.room+0.5))best={order:[...order],bins:r.bins,room:r.room};
 };
 const permute=(rest,acc)=>{
  if(!rest.length){tryOrder(acc);return;}
  rest.forEach((k,i)=>permute([...rest.slice(0,i),...rest.slice(i+1)],[...acc,k]));
 };
 permute(keys,[]);
 return best.order;
}

export const sameOrder=(a,b)=>a.length===b.length&&a.every((item,i)=>item.id===b[i].id);
