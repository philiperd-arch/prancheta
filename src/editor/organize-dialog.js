// Organizar para economizar espaço.
import {button,dialog,doc,store,ui} from './core.js';
import {block,clone} from '../models.js';
import {categoryDot,esc,measureLayout,optionColumns,paginate} from '../render.js';
import {applyVariant,bestCategoryOrder,chooseVariants,movableGroups,planOrder,swapGroups,variantsFor} from '../organize.js';
import {mutate} from './sheet.js';
import {paintStatus} from './account.js';
import {categoryById} from './categories.js';
import {templateOf} from './margin-menu.js';

// Ordem das categorias na prova (cada categoria continua junta; muda só qual vem antes).
function categoryOrderField(){
 const d=doc(),used=[];
 for(const q of d.items)if(q.kind==='question'&&!used.includes(q.categoryId||''))used.push(q.categoryId||'');
 if(used.length<2)return '';
 return '<fieldset class="cat-order-field"><legend>Ordem das categorias</legend><p class="hint">As questões de uma categoria nunca se misturam com as de outra.</p>'+
  '<label class="check-field"><input type="checkbox" name="autoOrder" checked><span>Escolher a ordem automaticamente: a que ocupa menos espaço</span></label>'+
  '<ol class="cat-order auto">'+
  used.map(id=>{const c=categoryById(d,id);return '<li data-cat="'+esc(id)+'">'+(c?categoryDot(c):'<span class="cat-none"></span>')+'<span class="cat-name">'+esc(c?.name||'Sem categoria')+'</span>'+
   button('cat-up',null,'↑','class="mini" aria-label="Subir" title="Subir"')+button('cat-down',null,'↓','class="mini" aria-label="Descer" title="Descer"')+'</li>';}).join('')+'</ol></fieldset>';
}
export function organizeForm(){
 const hasDraft=doc().items.some(i=>i.type==='draft');
 const check=(name,text,on=true)=>'<label class="check-field"><input type="checkbox" name="'+name+'"'+(on?' checked':'')+'><span>'+text+'</span></label>';
 return '<form id="organize-form"><p class="hint">Procura a arrumação que deixa menos espaço em branco: muda a ordem das questões e, se permitido, as colunas das alternativas e o tamanho das imagens. Cada tentativa é montada na folha de verdade, por isso leva alguns segundos. Quebras de página e títulos do início continuam no lugar, e textos de apoio continuam junto da questão que vem depois deles. A nova arrumação só é aplicada se não aumentar o número de páginas. Dá para desfazer.</p>'+
  categoryOrderField()+
  '<fieldset class="org-options"><legend>O que pode mudar</legend>'+
  check('adjust','Colunas das alternativas (1, 2 ou 4, quando o texto for curto) e imagens do enunciado até 70% do tamanho')+
  check('fill','Sobra no fim de cada página: mais linhas de resposta na última discursiva da página')+
  check('draft','Sobra na última página: bloco de Rascunho'+(hasDraft?' (substitui os rascunhos atuais)':''))+
  '</fieldset>'+
  '<p class="hint">Gabaritos e versões gerados antes continuam com a ordem antiga.</p>'+
  '<div class="org-progress" hidden><div class="bar"><i></i></div><span></span></div>'+
  '<p class="warning" role="status"></p><button class="primary">Organizar</button></form>';
}
// Questão com linhas de resposta que podem crescer (discursiva, cálculo, desenho…).
const growsLines=q=>q.kind==='question'&&!q.options?.length&&!q.subitems?.length&&q.type!=='fill';
export async function organizeQuestions(form){
 const status=form.querySelector('[role="status"]'),submit=form.querySelector('button.primary');
 const box=form.querySelector('.org-progress');
 const progress=(text,frac)=>{box.hidden=false;box.querySelector('span').textContent=text;box.querySelector('i').style.width=Math.round(Math.min(1,frac)*100)+'%';};
 const opts={draft:form.draft?.checked,adjust:form.adjust?.checked,fill:form.fill?.checked,auto:form.autoOrder?.checked};
 submit.disabled=true;status.textContent='';
 try{
  const d=clone(doc()),t=templateOf(d);
  const base={...d,items:d.items.filter(i=>i.type!=='draft')};
  const scratch=document.createElement('div');
  // Monta na folha de verdade: páginas, espaço livre de cada uma e em que página ficou cada item.
  const real=async items=>{
   const r=await paginate({...base,items},store.data,t,scratch,null);
   const pageOf=new Map();
   [...scratch.querySelectorAll('.sheet')].forEach((s,i)=>s.querySelectorAll('[data-item]').forEach(el=>{if(!pageOf.has(el.dataset.item))pageOf.set(el.dataset.item,i);}));
   return {...r,pageOf,blank:r.free.slice(0,-1).reduce((a,b)=>a+b,0)};
  };
  const betterReal=(a,b)=>a.count<b.count||(a.count===b.count&&a.blank<b.blank-1);
  progress('Medindo as questões…',.03);
  const before=await real(d.items);
  const plainBefore=await real(base.items);
  const layout=await measureLayout(base,store.data,t);
  const heights=layout.heights;
  // 1) Variantes de cada questão (colunas das alternativas, tamanho das imagens), medidas de uma vez.
  const variants=new Map();
  if(opts.adjust){
   const clones=[];
   for(const q of base.items){
    if(q.kind!=='question')continue;
    const list=variantsFor(q,{currentCols:q.options?.length?optionColumns(q):1});
    if(list.length<2)continue;
    list.forEach((v,i)=>{if(i)clones.push({...applyVariant(q,v),id:q.id+'§'+i});});
    variants.set(q.id,list);
   }
   if(clones.length){
    progress('Medindo as variações (colunas e imagens)…',.08);
    const m=await measureLayout({...base,items:clones},store.data,t);
    for(const [id,list] of variants)list.forEach((v,i)=>{v.height=i?m.heights.get(id+'§'+i):heights.get(id);});
   }
  }
  // 2) Pela estimativa: ordem das categorias + variantes; guarda as melhores combinações.
  progress('Procurando a melhor combinação…',.15);
  const manual=[...form.querySelectorAll('.cat-order li')].map(li=>li.dataset.cat);
  let categoryOrder=opts.auto?bestCategoryOrder(base.items,layout,heights):manual;
  let chosen=variants.size?chooseVariants(base.items,layout,heights,variants,{categoryOrder}):{pick:new Map(),found:[],heights};
  if(opts.auto&&variants.size){
   const again=bestCategoryOrder(base.items,layout,chosen.heights);
   if(again.join('|')!==categoryOrder.join('|')){categoryOrder=again;chosen=chooseVariants(base.items,layout,heights,variants,{categoryOrder});}
  }
  const withPick=pick=>base.items.map(it=>{const i=pick.get(it.id);return i?applyVariant(it,variants.get(it.id)[i]):it;});
  const build=pick=>{const h=new Map(heights);for(const [id,i] of pick)if(i)h.set(id,variants.get(id)[i].height);return planOrder(withPick(pick),{...layout,categoryOrder},h);};
  const runs=list=>list.filter(i=>i.kind==='question').map(i=>i.categoryId||'').filter((c,i,a)=>i===0||c!==a[i-1]);
  const mixed=runs(base.items).length>new Set(runs(base.items)).size;
  const sign=items=>items.map(i=>i.id+':'+(i.layout?.columns??'')+':'+(i.statement||[]).map(b=>b.widthPercent??'').join(',')).join('|');
  const candidates=[...(mixed?[]:[base.items]),build(new Map()),...chosen.found.map(f=>build(f.pick)),build(chosen.pick)];
  const seen=new Set();
  let best=null,tries=0;
  for(const items of candidates){
   const s=sign(items);if(seen.has(s))continue;seen.add(s);
   const r=await real(items);tries++;
   if(!best||betterReal(r,best.r))best={items,r};
   progress('Conferindo na folha montada… ('+tries+')',.2+.1*tries/candidates.length);
  }
  // 3) Na folha de verdade: troca e move questões da mesma categoria (e seção), preferindo questões
  //    em páginas diferentes, e fica com o que deixa menos espaço em branco.
  const budget=12000,t0=performance.now();
  let misses=0;
  while(performance.now()-t0<budget&&misses<250&&best.r.blank>2){
   const groups=movableGroups(best.items);
   const pairs=[];
   for(let a=0;a<groups.length;a++)for(let b=a+1;b<groups.length;b++){
    const A=groups[a],B=groups[b];
    if(A.section!==B.section||A.category!==B.category)continue;
    const pa=best.r.pageOf.get(best.items[A.end].id),pb=best.r.pageOf.get(best.items[B.end].id);
    pairs.push({A,B,far:pa!==pb});
   }
   const pool=pairs.filter(p=>p.far).length?pairs.filter(p=>p.far):pairs;
   const varIds=[...variants.keys()];
   if(!pool.length&&!varIds.length)break;
   let items;
   // Às vezes troca a variante (colunas/imagem) de uma questão, já na folha de verdade.
   if(varIds.length&&(!pool.length||Math.random()<.35)){
    const id=varIds[Math.floor(Math.random()*varIds.length)],list=variants.get(id);
    const v=list[Math.floor(Math.random()*list.length)],orig=base.items.find(x=>x.id===id);
    items=best.items.map(it=>it.id===id?applyVariant(orig,v):it);
   }else{
   const {A,B}=pool[Math.floor(Math.random()*pool.length)];
   if(Math.random()<.5)items=swapGroups(best.items,A,B);
   else{ // move B para logo antes de A
    const moving=best.items.slice(B.start,B.end+1),rest=[...best.items.slice(0,B.start),...best.items.slice(B.end+1)];
    items=[...rest.slice(0,A.start),...moving,...rest.slice(A.start)];
   }
   }
   const s=sign(items);if(seen.has(s)){misses++;continue;}seen.add(s);
   const r=await real(items);tries++;
   if(betterReal(r,best.r)){best={items,r};misses=0;}else misses++;
   progress('Testando arranjos na folha… ('+tries+' tentativas)',.3+.5*(performance.now()-t0)/budget);
  }
  if(best.r.count>plainBefore.count){
   status.textContent='Não achei uma arrumação sem aumentar o número de páginas. Nada foi alterado.';box.hidden=true;submit.disabled=false;return;
  }
  let items=best.items,cur=best.r,extraLines=0;
  // 4) Sobra no fim de cada página: mais linhas de resposta na última discursiva daquela página,
  //    conferindo que nenhum item muda de página.
  if(opts.fill){
   progress('Usando a sobra das páginas…',.85);
   const same=(a,b)=>[...b.entries()].every(([id,p])=>a.get(id)===p);
   const lineCache=new Map();
   for(let p=0;p<cur.free.length;p++){
    if(p===cur.free.length-1&&opts.draft)continue;
    if(cur.free[p]<6)continue;
    const target=items.filter(it=>growsLines(it)&&cur.pageOf.get(it.id)===p).at(-1);
    if(!target)continue;
    const lines=target.responseLines??3;
    if(!lineCache.has(target.id)){
     const m=await measureLayout({...base,items:[{...target,id:'a'},{...target,id:'b',responseLines:lines+5}]},store.data,t);
     lineCache.set(target.id,(m.heights.get('b')-m.heights.get('a'))/5/(96/25.4));
    }
    const lineMM=lineCache.get(target.id);
    if(!(lineMM>0))continue;
    for(let n=Math.min(35-lines,Math.floor((cur.free[p]-1)/lineMM));n>0;n--){
     const trial=items.map(it=>it.id===target.id?{...it,responseLines:lines+n}:it);
     const r=await real(trial);
     if(r.count===cur.count&&same(r.pageOf,cur.pageOf)){items=trial;cur=r;extraLines+=n;break;}
     if(n<=Math.floor((cur.free[p]-1)/lineMM)-2)break;
    }
   }
  }
  // 5) Rascunho na última página (como antes).
  let draftNote='';
  if(opts.draft){
   const trial=[...items,{...block('draft','Rascunho'),autoDraft:true}];
   const check=await real(trial);
   const last=cur.free.at(-1)||0;
   if(check.count===cur.count&&last>=25&&!check.warnings.some(w=>w.includes('Rascunho'))){items=trial;draftNote=' Rascunho de '+Math.round(last)+' mm no final.';}
   else draftNote=' Não sobrou espaço suficiente para o Rascunho na última página (mínimo de 2,5 cm).';
  }
  progress('Pronto.',1);
  if(sign(items)===sign(d.items)&&!extraLines){status.textContent='A arrumação atual já é a mais compacta. Nada foi alterado.'+(opts.draft?draftNote:'');box.hidden=true;submit.disabled=false;return;}
  // Resumo do que mudou.
  const orig=new Map(base.items.map(i=>[i.id,i]));
  let colChanges=0,imgChanges=0;
  for(const it of items){
   const o=orig.get(it.id);if(!o||it.kind!=='question')continue;
   if((o.layout?.columns??null)!==(it.layout?.columns??null))colChanges++;
   if((o.statement||[]).some((b,k)=>b.type==='image'&&b.widthPercent!==it.statement[k]?.widthPercent))imgChanges++;
  }
  const orderNote=opts.auto&&categoryOrder.length>1?' Ordem das categorias: '+categoryOrder.map(id=>categoryById(d,id)?.name||'Sem categoria').join(' → ')+'.':'';
  const parts=[colChanges?colChanges+(colChanges===1?' questão com as alternativas em outra quantidade de colunas':' questões com as alternativas em outra quantidade de colunas'):'',imgChanges?imgChanges+(imgChanges===1?' imagem reduzida':' imagens reduzidas'):'',extraLines?'+'+extraLines+(extraLines===1?' linha de resposta':' linhas de resposta'):''].filter(Boolean);
  ui.selected=null;
  mutate(doc=>{doc.items=items;});
  dialog.close();
  const pages=n=>n+' '+(n===1?'página':'páginas');
  ui.notice='Questões organizadas: '+pages(before.count)+' → '+pages(cur.count)+', '+Math.round(cur.blank)+' mm em branco antes do fim (eram '+Math.round(plainBefore.blank)+').'+(parts.length?' Ajustes: '+parts.join(', ')+'.':'')+orderNote+draftNote+' Use Desfazer para voltar.';
  paintStatus();
 }catch(error){
  status.textContent='Não foi possível organizar: '+error.message;box.hidden=true;submit.disabled=false;
 }
}
