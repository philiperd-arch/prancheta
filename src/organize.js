// Prepara a prova para a busca de src/pack.js e aplica o resultado.
//
// Regras:
// - Quebras de página continuam no lugar e dividem a avaliação em seções independentes; o cartão-resposta
//   também fica onde está.
// - Blocos que não são questões (títulos, textos, imagens soltas) no início de uma seção ficam no início.
// - Os demais blocos que não são questões seguem grudados na questão logo depois deles.
// - Blocos de Rascunho são retirados; o chamador decide se coloca um no final.
// - Questões de categorias diferentes não se misturam: cada categoria fica junta.

// Seções da prova: {breakItem, lead, groups:[{q, before, category}], tail}.
export function sectionsOf(items){
 const out=[{breakItem:null,lead:[],groups:[],tail:[]}];
 let pending=[];
 const close=()=>{out.at(-1)[out.at(-1).groups.length?'tail':'lead'].push(...pending);pending=[];};
 for(const it of items){
  if(it.type==='draft')continue;
  const s=out.at(-1);
  if(it.type==='break'){close();out.push({breakItem:it,lead:[],groups:[],tail:[]});continue;}
  if(it.kind!=='question'){(s.groups.length?pending:s.lead).push(it);continue;}
  s.groups.push({q:it,before:pending,category:it.categoryId||''});pending=[];
 }
 close();
 return out;
}
// Inteira na mesma página, podendo (on) ou não ser dividida entre as colunas dela.
export function withSplit(q,on){
 const {splitColumns,...layout}=q.layout||{};
 return {...q,layout:{...layout,keepTogether:true,...(on?{splitColumns:true}:{})}};
}
// Remonta a lista de itens a partir de um plano da busca. pickVariant(q, i): a questão com a variante i.
// A questão que a busca quis dividir continua inteira na mesma página: ganha só a permissão de passar para a coluna ao lado.
export function applyPlan(sections,plan,pickVariant=q=>q){
 return sections.flatMap((s,k)=>{
  const byKey=new Map(s.groups.map(g=>[g.q.id,g]));
  return [...(s.breakItem?[s.breakItem]:[]),...s.lead,...plan[k].flatMap(x=>{
   const g=byKey.get(x.key),q=pickVariant(g.q,x.variant);
   return [...g.before,!q.layout?.keepTogether||Boolean(q.layout.splitColumns)===Boolean(x.cut)?q:withSplit(q,x.cut)];
  }),...s.tail];
 });
}

// ---------- Ajustes de desenho para encher melhor as páginas ----------
// Variantes de uma questão: colunas das alternativas (1, 2 ou 4, conforme o tamanho do texto) e
// imagens do enunciado em 100%, 85% ou 70% da largura atual. A primeira variante é sempre a atual.
const plainText=html=>String(html??'').replace(/<[^>]*>/g,'').replace(/\$[^$]*\$/g,'xxxxxx').trim();
export function variantsFor(q,{currentCols=1,images=true,columns=true}={}){
 const cols=[currentCols];
 const objective=['multiple_choice','multiple_response','true_false'].includes(q.type)&&q.options?.length>=2&&!q.subitems?.length;
 if(columns&&objective&&!q.options.some(o=>o.content.some(b=>b.type!=='text'))){
  const longest=Math.max(0,...q.options.map(o=>plainText(o.content.map(b=>b.content).join(' ')).length));
  for(const c of [1,2,4]){
   if(cols.includes(c))continue;
   if(c===2&&longest>40)continue;
   if(c===4&&(longest>14||q.options.length<3))continue;
   cols.push(c);
  }
 }
 const hasImages=images&&(q.statement||[]).some(b=>b.type==='image');
 const scales=hasImages?[1,.85,.7]:[1];
 const out=[];
 for(const scale of scales)for(const c of cols)out.push({cols:c,scale,changed:c!==currentCols||scale!==1});
 return out;
}
export function applyVariant(q,v){
 if(!v||!v.changed)return q;
 const copy=structuredClone(q);
 if(v.cols!=null)copy.layout={...(copy.layout||{}),columns:v.cols};
 if(v.scale!==1)copy.statement=copy.statement.map(b=>b.type==='image'?{...b,widthPercent:Math.max(15,Math.round((Number(b.widthPercent)||70)*v.scale))}:b);
 return copy;
}
