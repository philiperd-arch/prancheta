// Procura a arrumação que ocupa menos folhas e deixa menos espaço em branco. Não depende do navegador.
//
// Montar cada tentativa na folha de verdade é lento. Aqui as alturas são medidas uma vez e a paginação é
// simulada, o que permite testar dezenas de milhares de arranjos; só os melhores são montados de verdade.
// Base: paginação otimizada no documento inteiro, não página a página (Mittelbach, DocEng 2016), busca com
// trocas entre "caixas" preferindo caixas cheias (Fleszar e Hindi, 2002) e itens que podem ser divididos
// com um custo por divisão (empacotamento com fragmentação: Menakerman e Rom, 2001).
//
// Todas as medidas são em milímetros.

// ---------- Onde uma questão pode ser dividida ----------
const plain=html=>String(html??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const onlyTextBlocks=list=>(list||[]).every(b=>['text','support','math','callout'].includes(b.type)&&!/<(img|table|svg)\b/i.test(b.content||''));
// Questão sem figura nem tabela (imagem, gráfico, circuito, diagrama) no enunciado e nas alternativas. Equação pode.
export function textOnly(q){
 return q.kind==='question'&&q.type!=='drawing'&&onlyTextBlocks(q.statement)&&(q.options||[]).every(o=>onlyTextBlocks(o.content));
}
// A parte de `start` até `stop` pode terminar a coluna? parts: quantas partes a questão tem ao todo
// (blocos do enunciado e, depois, alternativas ou subitens); cols: colunas das alternativas.
export function goodStop(q,start,stop,parts,cols=1){
 const options=q.options?.length||0,head=parts-options;
 // A equação não se separa do texto que a apresenta.
 if(q.statement?.[stop]?.type==='math')return false;
 // Discursiva: a última parte do enunciado fica junto das linhas de resposta.
 if(!options&&!q.subitems?.length)return stop<(q.statement?.length||0)&&(start>0||stop>=2||plain(q.statement[0].content).length>=150);
 if(!options)return stop>=2;
 if(stop<=head)return start>0||stop>=2||plain(q.statement?.[0]?.content).length>=150;
 // Entre as alternativas: pelo menos duas de cada lado, e nunca no meio de alternativas em colunas.
 return cols===1&&stop-Math.max(head,start)>=2&&parts-stop>=2;
}

// ---------- Simulação da folha ----------
// seq: itens na ordem, cada um {h, mg, mgq, q, span, title, first, splits:[[altura de cima, altura de baixo]…], can, same, glue}
//  can: pode ser dividido; same: só se as duas partes ficarem na mesma folha (em colunas vizinhas).
//  ou {type:'break'} / {type:'card'}. page: {first, cap, cols, gap}.
// waste: espaço em branco antes do fim do conteúdo, em mm de folha inteira (uma coluna de duas vale metade).
export function simulate(seq,{first,cap:other,cols:n,gap}){
 const TOL=.27;
 let pages=1,cap=first,y=0,ymg=0,inRow=false,rowTop=0,col=0,fills=[],prev=[],empty=true;
 let seqMark=null;
 let waste=0,squares=0,colSplits=0,pageSplits=0,apart=0,over=0,free=0;
 const closeRow=()=>{
  if(!inRow)return;
  const h=Math.max(...fills);
  for(const f of fills)waste+=(h-f)/n;
  y=rowTop+h;ymg=gap;inRow=false;
 };
 // end: fim de uma seção (quebra pedida pelo usuário ou fim da prova); a sobra depois dele é inevitável.
 const endPage=(end,count=true)=>{
  if(count){
   if(inRow){
    const room=cap-rowTop;
    for(let c=0;c<n;c++)if(!end||c<col){const w=Math.max(0,room-fills[c]);waste+=w/n;squares+=w*w/room/n;}
    free=Math.max(0,room-fills[col])/n+(n-1-col)*room/n;
   }else{free=Math.max(0,cap-y);if(!end){waste+=free;squares+=free*free/cap;}}
  }
  y=0;ymg=0;inRow=false;empty=true;
 };
 const newPage=()=>{pages++;cap=other;};
 const advance=()=>{if(col+1<n)col++;else{endPage(false);newPage();return true;}return false;};
 for(let i=0;i<seq.length;i++){
  const it=seq[i],next=seq[i+1];
  if(it.type==='break'){endPage(true);newPage();continue;}
  const keep=it.title&&next&&!next.type?(it.mg+(next.first??next.h)):0;
  let h=it.h,part=false;
  for(let guard=0;guard<60;guard++){
   if(it.span){
    const base=inRow?rowTop+Math.max(...fills)+gap:y?y+ymg:0;
    if(base+h+keep<=cap+TOL||empty){
     closeRow();if(base+h>cap+TOL)over++;
     y=Math.min(cap,base+h);ymg=it.mg;empty=false;break;
    }
    endPage(false);newPage();continue;
   }
   if(!inRow){rowTop=y?y+ymg:0;inRow=true;fills=new Array(n).fill(0);prev=new Array(n).fill(null);col=0;}
   const before=prev[col],top=before?fills[col]+(before.q&&it.q?before.mgq:before.mg):0,room=cap-rowTop-top;
   if(h+keep<=room+TOL||(keep&&empty&&h<=room+TOL)){fills[col]=top+h;prev[col]=it;empty=false;break;}
   if(!part&&it.splits?.length&&(it.can||empty)){
    let best=null;
    for(const s of it.splits)if(s[0]<=room+TOL&&(empty||!it.same||col+1<n&&s[1]+keep<=cap-rowTop+TOL)&&(!best||s[0]>best[0]))best=s;
    if(best){
     fills[col]=top+best[0];prev[col]=it;empty=false;
     if(advance())pageSplits++;else colSplits++;
     h=best[1];part=true;continue;
    }
   }
   if(empty){fills[col]=cap-rowTop;prev[col]=it;empty=false;over++;if(next&&next.type!=='break'){endPage(false);newPage();}break;}
   advance();
  }
  // Texto de apoio que ficou longe da questão a que pertence.
  if(it.glue&&next&&!next.type)seqMark=pages*10+(it.span?0:col);
  else if(i&&seq[i-1].glue&&seqMark!==null&&!part&&pages*10+(seq[i-1].span?0:col)!==seqMark)apart++;
  if(it.type==='card'){endPage(true,false);newPage();if(next&&next.type!=='break')newPage();}
 }
 endPage(true);
 return {pages,waste,squares,colSplits,pageSplits,apart,over,free};
}

// ---------- Custo de uma arrumação ----------
// Em milímetros de folha: uma divisão só compensa se economizar mais espaço do que o incômodo de ler a
// questão em duas partes (maior quando é preciso virar a folha).
export const COST={page:400,over:400,apart:60,colSplit:5,pageSplit:14,columns:.6,image:5};
export function cost(r,extra=0){
 return r.pages*COST.page+r.over*COST.over+r.apart*COST.apart+r.waste+r.colSplits*COST.colSplit+r.pageSplits*COST.pageSplit+extra;
}

// ---------- Busca ----------
function random(seed){return ()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}

// model: {page, sections:[{lead:[itens fixos do começo], groups:[{key, category, before:[itens], variants:[{item, price}], split}], tail:[itens]}]}
//  split: 'never' | 'maybe' (a busca decide) | 'always' (o usuário já permitiu).
// options: {order: ordem das categorias, auto: pode mudar essa ordem, ms, seed, tick}
// Devolve as melhores arrumações encontradas, da melhor para a pior: {cost, plan, result}.
export async function search(model,{order=[],auto=true,ms=1500,seed=7,keep=6,tick}={}){
 const rnd=random(seed),pick=n=>Math.floor(rnd()*n);
 const sections=model.sections;
 const buildState=order=>({order:[...order],secs:sections.map(s=>{
  const cats=new Map();
  s.groups.forEach((g,i)=>{if(!cats.has(g.category))cats.set(g.category,[]);cats.get(g.category).push(i);});
  return {cats};
 }),v:sections.map(s=>s.groups.map(()=>0)),cut:sections.map(s=>s.groups.map(g=>g.split==='always'))});
 const copy=s=>({order:[...s.order],secs:s.secs.map(x=>({cats:new Map([...x.cats].map(([k,l])=>[k,[...l]]))})),v:s.v.map(a=>[...a]),cut:s.cut.map(a=>[...a])});
 const known=new Set(order),all=[...order];
 for(const s of sections)for(const g of s.groups)if(!known.has(g.category)){known.add(g.category);all.push(g.category);}
 const listOf=(st,k)=>st.order.flatMap(c=>st.secs[k].cats.get(c)||[]);
 const evaluate=st=>{
  const seq=[];let extra=0;
  sections.forEach((s,k)=>{
   if(k)seq.push({type:'break'});
   seq.push(...s.lead);
   listOf(st,k).forEach((gi,pos)=>{
    const g=s.groups[gi],v=g.variants[st.v[k][gi]];
    for(const b of g.before)seq.push(b);
    seq.push(st.cut[k][gi]?(v.cut??={...v.item,can:true}):v.item);
    extra+=v.price+Math.abs(pos-gi)*.01;
   });
   seq.push(...s.tail);
  });
  const r=simulate(seq,model.page),c=cost(r,extra);
  // Na busca, empates são desfeitos a favor de juntar a sobra num lugar só (colunas cheias).
  return {c,e:c-.12*r.squares-.02*r.free,r};
 };
 const best=[];
 const remember=(st,ev)=>{
  if(best.length>=keep&&ev.c>=best.at(-1).cost)return;
  const plan=sections.map((s,k)=>listOf(st,k).map(gi=>({key:s.groups[gi].key,variant:st.v[k][gi],cut:st.cut[k][gi]})));
  const sign=JSON.stringify(plan);
  if(best.some(b=>b.sign===sign))return;
  best.push({cost:ev.c,plan,result:ev.r,sign,order:[...st.order]});best.sort((a,b)=>a.cost-b.cost);best.length=Math.min(best.length,keep);
 };
 const spots=sections.flatMap((s,k)=>s.groups.map((g,i)=>[k,i,g]));
 const varied=spots.filter(([,,g])=>g.variants.length>1),cuttable=spots.filter(([,,g])=>g.split==='maybe');
 const busy=()=>{const l=[];sections.forEach((s,k)=>{for(const [c,list] of new Map(s.groups.map(g=>[g.category,s.groups.filter(x=>x.category===g.category).length])))if(list>1)l.push([k,c]);});return l;};
 const runs=busy(),canOrder=auto&&all.length>1;
 const start=buildState(all),ev0=evaluate(start);
 remember(start,ev0);
 if(!runs.length&&!varied.length&&!cuttable.length&&!canOrder)return {best,tries:1,start:ev0};
 const mutate=st=>{
  const p=rnd();
  if(canOrder&&p<.06){const a=pick(st.order.length),b=pick(st.order.length);[st.order[a],st.order[b]]=[st.order[b],st.order[a]];return;}
  if(varied.length&&(p<.26||!runs.length&&!cuttable.length)){const [k,i,g]=varied[pick(varied.length)];st.v[k][i]=pick(g.variants.length);return;}
  if(cuttable.length&&(p<.42||!runs.length)){const [k,i]=cuttable[pick(cuttable.length)];st.cut[k][i]=!st.cut[k][i];return;}
  if(!runs.length)return;
  const [k,c]=runs[pick(runs.length)],l=st.secs[k].cats.get(c),a=pick(l.length);let b=pick(l.length-1);if(b>=a)b++;
  if(rnd()<.55)[l[a],l[b]]=[l[b],l[a]];
  else l.splice(b,0,...l.splice(a,1));
 };
 const now=()=>performance.now(),t0=now();let tries=1,slice=t0;
 const rounds=4;
 for(let round=0;round<rounds;round++){
  let cur=copy(start),ce=ev0;
  if(round===rounds-1){ // última rodada: parte da melhor já encontrada, com pouca variação
   const b=best[0];cur.order=[...b.order];
   b.plan.forEach((list,k)=>{const idx=new Map(sections[k].groups.map((g,i)=>[g.key,i])),cats=new Map();
    for(const x of list){const i=idx.get(x.key),c=sections[k].groups[i].category;if(!cats.has(c))cats.set(c,[]);cats.get(c).push(i);cur.v[k][i]=x.variant;cur.cut[k][i]=x.cut;}
    cur.secs[k].cats=cats;});
   ce=evaluate(cur);
  }
  const from=t0+ms*round/rounds,to=t0+ms*(round+1)/rounds,hot=round===rounds-1?6:45;
  for(;;){
   const t=now();if(t>=to)break;
   const temp=hot*Math.pow(.02,Math.max(0,t-from)/(to-from));
   for(let i=0;i<25;i++){
    const next=copy(cur);mutate(next);if(rnd()<.2)mutate(next);
    const e=evaluate(next);tries++;
    if(e.e<=ce.e||rnd()<Math.exp((ce.e-e.e)/temp)){cur=next;ce=e;remember(cur,e);}
   }
   if(t-slice>60){tick?.((t-t0)/ms,tries);await new Promise(r=>setTimeout(r));slice=now();}
  }
 }
 return {best,tries,start:ev0};
}
