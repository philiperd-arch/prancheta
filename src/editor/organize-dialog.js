// Organizar para economizar espaço.
import {button,dialog,doc,store,ui} from './core.js';
import {block,clone} from '../models.js';
import {categoryDot,esc,measureItems,optionColumns,paginate} from '../render.js';
import {applyPlan,applyVariant,sectionsOf,variantsFor,withSplit} from '../organize.js';
import {COST,search,textOnly} from '../pack.js';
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
 return '<form id="organize-form"><p class="hint">Procura a arrumação que deixa menos espaço em branco: testa milhares de ordens das questões e, se permitido, muda as colunas das alternativas, o tamanho das imagens e divide questões. As melhores são conferidas na folha de verdade. Quebras de página e títulos do início continuam no lugar, e textos de apoio continuam junto da questão que vem depois deles. A nova arrumação só é aplicada se não aumentar o número de páginas. Dá para desfazer.</p>'+
  categoryOrderField()+
  '<fieldset class="org-options"><legend>O que pode mudar</legend>'+
  check('adjust','Colunas das alternativas (1, 2 ou 4, quando o texto for curto) e imagens do enunciado até 70% do tamanho')+
  check('split','Dividir questões sem figuras e tabelas, quando isso economizar espaço. A questão só passa de uma coluna para a outra da mesma página, nunca para outra página')+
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
 const opts={draft:form.draft?.checked,adjust:form.adjust?.checked,fill:form.fill?.checked,split:form.split?.checked,auto:form.autoOrder?.checked};
 submit.disabled=true;status.textContent='';
 try{
  const d=clone(doc()),t=templateOf(d);
  const original=d.items.filter(i=>i.type!=='draft');
  // Com a divisão permitida, toda questão fica inteira na mesma página; as sem figura nem tabela podem mudar de coluna.
  const base={...d,items:opts.split?original.map(q=>q.kind==='question'&&!q.layout?.keepTogether?withSplit(q,textOnly(q)):q):original};
  const scratch=document.createElement('div');
  // Monta na folha de verdade: páginas, espaço em branco e em que página ficou cada item.
  const real=async items=>{
   const r=await paginate({...base,items},store.data,t,scratch,null);
   const pageOf=new Map(),pieces=new Map();
   [...scratch.querySelectorAll('.sheet')].forEach((s,i)=>s.querySelectorAll('[data-item]').forEach(el=>{const id=el.dataset.item;if(!pageOf.has(id))pageOf.set(id,i);pieces.set(id,(pieces.get(id)||0)+1);}));
   return {...r,pageOf,divided:[...pieces].filter(([,n])=>n>1).map(([id])=>id),blank:r.waste.reduce((a,b)=>a+b,0)};
  };
  progress('Medindo as questões…',.05);
  const before=await real(d.items);
  const plainBefore=await real(original),baseline=base.items.some((q,i)=>q!==original[i])?await real(base.items):plainBefore;
  // 1) Mede cada questão, com as variações permitidas (colunas das alternativas, tamanho das imagens).
  const variants=new Map(),clones=[];
  for(const q of base.items){
   if(q.kind!=='question')continue;
   const cols=q.options?.length?optionColumns(q):1;
   const list=opts.adjust?variantsFor(q,{currentCols:cols}):[{cols,scale:1,changed:false}];
   list.forEach((v,i)=>{if(i)clones.push({...applyVariant(q,v),id:q.id+'§'+i});});
   variants.set(q.id,list);
  }
  const {page,specs}=await measureItems(base,store.data,t,[...base.items.filter(i=>i.type!=='break'),...clones]);
  // As instruções que saem dentro do cartão já entram na altura dele.
  const inCard=Boolean(scratch.querySelector('.ac-cover'));
  const spec=it=>it.type==='cover'&&inCard?{...specs.get(it.id),h:0,mg:0}:it.type==='answer-card'?{...specs.get(it.id),type:'card'}:specs.get(it.id);
  // 2) Simula milhares de arranjos e fica com os melhores.
  const sections=sectionsOf(base.items);
  const model={page,sections:sections.map(s=>({lead:s.lead.map(spec),tail:s.tail.map(spec),groups:s.groups.map(({q,before,category})=>({
   key:q.id,category,before:before.map(b=>({...spec(b),glue:true})),
   variants:variants.get(q.id).map((v,i)=>({item:{...(i?specs.get(q.id+'§'+i):spec(q)),same:Boolean(q.layout?.keepTogether)},price:(i&&v.scale===1?COST.columns:0)+(1-v.scale)/.15*COST.image})),
   split:!q.layout?.keepTogether?'always':opts.split&&textOnly(q)?specs.get(q.id).splits.length?'maybe':'never':q.layout.splitColumns?'always':'never'
  }))}))};
  const manual=[...form.querySelectorAll('.cat-order li')].map(li=>li.dataset.cat);
  const found=await search(model,{order:manual,auto:Boolean(opts.auto),ms:Math.min(6000,1500+base.items.length*60),
   tick:(f,n)=>progress('Testando arranjos… ('+n.toLocaleString('pt-BR')+')',.1+.7*f)});
  // 3) Confere os melhores na folha de verdade.
  const variantOf=(q,i)=>i?applyVariant(q,variants.get(q.id)[i]):q;
  const sign=items=>items.map(i=>i.id+':'+(i.layout?.columns??'')+':'+(i.layout?.keepTogether?1:0)+(i.layout?.splitColumns?1:0)+':'+(i.statement||[]).map(b=>b.widthPercent??'').join(',')).join('|');
  const total=(r,extra)=>r.count*COST.page+r.blank+extra;
  const runs=base.items.filter(i=>i.kind==='question').map(i=>i.categoryId||'').filter((c,i,a)=>i===0||c!==a[i-1]);
  const mixed=runs.length>new Set(runs).size;
  // A arrumação atual só perde se a nova for melhor (a não ser que ela misture categorias).
  let best=mixed?null:{items:base.items,r:baseline,cost:total(baseline,0)-1},categoryOrder=manual,tested=0;
  if(!mixed&&!opts.auto&&runs.join('|')!==manual.join('|'))best=null;
  for(const f of found.best){
   const items=applyPlan(sections,f.plan,variantOf),r=await real(items),c=total(r,f.cost-f.result.pages*COST.page-f.result.waste);
   progress('Conferindo na folha… ('+(++tested)+' de '+found.best.length+')',.8+.05*tested/found.best.length);
   if(!best||c<best.cost){best={items,r,cost:c};categoryOrder=f.order;}
  }
  // Não deixa liberada para divisão uma questão que acabou inteira.
  if(opts.split){const cut=new Set(best.r.divided);
   best.items=best.items.map(it=>it.layout?.splitColumns&&textOnly(it)&&!cut.has(it.id)?withSplit(it,false):it);}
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
     const m=(await measureItems(base,store.data,t,[{...target,id:'a'},{...target,id:'b',responseLines:lines+5}])).specs;
     lineCache.set(target.id,(m.get('b').h-m.get('a').h)/5);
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
  const numbers=[];{let n=0;const cut=new Set(cur.divided);for(const it of items)if(it.kind==='question'){n++;if(cut.has(it.id))numbers.push(n);}}
  const orderNote=opts.auto&&categoryOrder.length>1?' Ordem das categorias: '+categoryOrder.map(id=>categoryById(d,id)?.name||'Sem categoria').join(' → ')+'.':'';
  const parts=[colChanges?colChanges+(colChanges===1?' questão com as alternativas em outra quantidade de colunas':' questões com as alternativas em outra quantidade de colunas'):'',imgChanges?imgChanges+(imgChanges===1?' imagem reduzida':' imagens reduzidas'):'',numbers.length?(numbers.length===1?'questão dividida: ':'questões divididas: ')+numbers.join(', '):'',extraLines?'+'+extraLines+(extraLines===1?' linha de resposta':' linhas de resposta'):''].filter(Boolean);
  ui.selected=null;
  mutate(doc=>{doc.items=items;});
  dialog.close();
  const pages=n=>n+' '+(n===1?'página':'páginas');
  ui.notice='Questões organizadas: '+pages(before.count)+' → '+pages(cur.count)+', '+Math.round(cur.blank)+' mm em branco no meio da prova (eram '+Math.round(plainBefore.blank)+').'+(parts.length?' Ajustes: '+parts.join(', ')+'.':'')+orderNote+draftNote+' Use Desfazer para voltar.';
  paintStatus();
 }catch(error){
  status.textContent='Não foi possível organizar: '+error.message;box.hidden=true;submit.disabled=false;
 }
}
