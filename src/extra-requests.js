// Pedido já entregue: as questões a mais viram um pedido adicional, no mesmo link da pessoa.
// O que ela já enviou não muda. Na linha nova: extraOf = "pedido/linha" de origem (só "pedido" quando a disciplina é nova)
// e replaces = quantas repõem questões rejeitadas ou excluídas da prova (o total pedido não aumenta por causa delas).
export const isExtra=it=>Boolean(it?.extraOf);
const num=v=>Math.max(0,Math.floor(Number(v)||0));
// Das questões de uma linha: quantas repõem as que faltam do pedido anterior (lack) e quantas são mesmo a mais (more).
export function splitExtra(it){const n=Math.max(1,num(it.count)),lack=isExtra(it)?Math.min(num(it.replaces),n):0;return {lack,more:n-lack};}
const sumExtra=items=>(items||[]).filter(isExtra).map(splitExtra).reduce((a,x)=>({lack:a.lack+x.lack,more:a.more+x.more}),{lack:0,more:0});
// "1 que falta + 2 adicionais" e "Questões que faltam e adicionais", para as linhas dadas; sem linha adicional, ''.
export function extraText(items){const {lack,more}=sumExtra(items);return [lack&&lack+(lack===1?' que falta':' que faltam'),more&&more+(more===1?' adicional':' adicionais')].filter(Boolean).join(' + ');}
export function extraTitle(items){const {lack,more}=sumExtra(items);return lack||more?'Questões '+[lack&&'que faltam',more&&'adicionais'].filter(Boolean).join(' e '):'';}
// Pedidos adicionais de uma linha: quantas questões já foram pedidas a mais e quantas repõem as que faltam.
export function extrasOf(requests,request,item){
 const l=(requests||[]).filter(r=>r.status!=='cancelled').flatMap(r=>r.items||[]).filter(x=>x.extraOf===request.id+'/'+item.id);
 return {count:l.reduce((a,x)=>a+num(x.count),0),replaces:l.reduce((a,x)=>a+num(x.replaces),0)};
}
// Situação de uma linha entregue. c: contagens de itemCounters.
export function deliveredState(requests,request,item,c){
 const rejected=Object.values(request.review||{}).filter(v=>v.itemId===item.id&&v.status==='rejected').length;
 const extra=extrasOf(requests,request,item),valid=Math.max(0,c.received-rejected);
 return {valid,rejected,gone:c.gone||0,extra:extra.count,missing:item.waived?0:Math.max(0,num(item.count)-valid-extra.replaces)};
}
// A mesma linha, só com as questões a mais. missing: as que faltam são repostas primeiro.
export function extraItem(request,item,count,missing,newId){
 const {points,...rest}=item;
 return {...rest,id:newId(),count,extraOf:request.id+'/'+item.id,replaces:Math.min(num(count),num(missing))};
}
// Questões a mais por turma e avaliação (mode: 'regular', 'recovery' ou 'both'): uma linha para cada, com a mesma quantidade.
// Só a linha da mesma turma e avaliação da original repõe as que faltam. Original com várias turmas: a quantidade é do conjunto.
export function extraItems(request,item,{count,classes=[],mode='regular',missing=0},newId){
 const own=(item.classes||[]).map(c=>c.name),shared=own.length>1,had=item.modality==='recovery'?'recovery':'regular',plain=l=>l.map(c=>({name:c.name,shift:c.shift||''}));
 const sets=!classes.length||shared?[classes]:classes.map(c=>[c]);let left=missing;
 return (mode==='both'?['regular','recovery']:[mode]).flatMap(m=>sets.map(set=>{
  const {modality,...base}=item,same=m===had&&(!own.length||set.some(c=>own.includes(c.name))),miss=same?left:0;if(same)left=0;
  // Turma de outro curso ou ano leva os dela.
  const mine=shared||set.some(c=>own.includes(c.name)),at=k=>(mine?item[k]||set[0]?.[k]:set[0]?.[k]||item[k])||'';
  return extraItem(request,{...base,...(m==='recovery'?{modality:m}:{}),course:at('course'),year:at('year'),classes:plain(set)},count,miss,newId);
 }));
}
// Ao editar um pedido adicional ainda em aberto, as linhas continuam marcadas. replaces na linha editada: quantas das que
// faltam continuam pedidas (nunca mais do que antes).
export function keepExtra(items,before){
 return items.map(x=>{const o=(before||[]).find(b=>b.id===x.id);const {replaces,...rest}=x;return isExtra(o)?{...rest,extraOf:o.extraOf,replaces:Math.min(num(replaces??o.replaces),num(o.replaces),num(x.count))}:rest;});
}
// Linha com n questões a menos. A quantidade nunca chega a 0: a linha em que nada mais é preciso fica marcada (waived).
const lessItem=(it,n)=>num(it.count)-n>=1?{...it,count:num(it.count)-n}:{...it,waived:true};
// "Não preciso mais" numa linha: o que gravar em cada pedido, [{id, items ou status}]. Pedido em aberto: a linha sai (sem
// nenhuma, ele é cancelado) e as que ela repunha deixam de faltar na origem. Já entregue: diminuem as n que faltam.
export function waivePatches(requests,request,item,n){
 if(request.status!=='open')return [{id:request.id,items:request.items.map(it=>it.id===item.id?lessItem(it,n):it)}];
 const items=request.items.filter(it=>it.id!==item.id);
 return [{id:request.id,...(items.length?{items}:{status:'cancelled'})},...forgetMissing(requests.filter(r=>r.id!==request.id),[item],[{...item,replaces:0}])];
}
// Questões que faltavam e foram dispensadas ao editar o adicional: o pedido de origem diminui, para a turma não voltar a
// aparecer como incompleta. Devolve [{id, items}] dos pedidos de origem que mudam.
export function forgetMissing(requests,before,after){
 const less=new Map();
 for(const b of (before||[]).filter(isExtra)){const a=(after||[]).find(x=>x.id===b.id),n=a?splitExtra(b).lack-splitExtra(a).lack:0;if(n>0)less.set(b.extraOf,(less.get(b.extraOf)||0)+n);}
 const cut=(r,it)=>{const n=less.get(r.id+'/'+it.id)||0;return n?lessItem(it,n):it;};
 return (requests||[]).map(r=>({r,items:(r.items||[]).map(it=>cut(r,it))})).filter(({r,items})=>items.some((it,i)=>it!==r.items[i])).map(({r,items})=>({id:r.id,items}));
}
// O que a pessoa já enviou para a mesma disciplina de um pedido adicional: o pedido de origem e os outros da mesma prova.
// Recuperação comum: a prova regular da mesma prova, enviada antes dela.
// Curso ou ano em branco não separa. Devolve [{request, item, questions}], do mais antigo para o mais novo.
export function sentBefore(requests,request,item){
 const questions=(r,x)=>(r.submission?.items||[]).find(s=>s.itemId===x.id)?.questions||[],own=[];
 // Parte da mesma linha que já foi: está em outro pedido, com o mesmo código.
 if((request.items||[]).some(y=>y.id===item?.id))for(const r of requests||[])if(r.id!==request.id&&r.status!=='open'&&r.docTitle===request.docTitle)for(const x of r.items||[])if(x.id===item?.id&&questions(r,x).length)own.push({request:r,item:x,questions:questions(r,x)});
 const extra=isExtra(item);if(!extra&&item?.modality!=='recovery')return own;
 const plain=v=>String(v||'').trim().toLowerCase(),fits=(a,b)=>!plain(a)||!plain(b)||plain(a)===plain(b),from=extra?String(item.extraOf).split('/')[0]:'';
 return [...own,...(requests||[]).filter(r=>r.id!==request.id&&r.status!=='open'&&(r.id===from||r.docTitle===request.docTitle)).flatMap(r=>(r.items||[])
  .filter(x=>!own.some(o=>o.request===r&&o.item===x)&&(extra||x.modality!=='recovery')&&plain(x.discipline)===plain(item.discipline)&&fits(x.course,item.course)&&fits(x.year,item.year))
  .map(x=>({request:r,item:x,questions:questions(r,x)})).filter(x=>x.questions.length))];
}
// Quadros da página da pessoa ([{r, g}], um por pedido e disciplina): os adicionais da mesma prova, disciplina, curso, ano e
// avaliação viram um só, mesmo vindo de pedidos diferentes. list: as linhas do quadro, cada uma com o seu pedido e grupo.
export function joinExtras(groups){
 const key=({r,g})=>JSON.stringify([r.docTitle,g.discipline,g.course,g.year,g.modality].map(v=>String(v||'').trim().toLowerCase())),by=new Map(),out=[];
 for(const x of groups){
  const list=x.g.items.map(it=>({r:x.r,g:x.g,it})),old=isExtra(x.g)&&by.get(key(x));
  if(old){old.list.push(...list);continue;}
  const y={...x,list};out.push(y);if(isExtra(x.g))by.set(key(x),y);
 }
 const name=x=>x.it.classes?.[0]?.name||'';
 for(const y of by.values())y.list.sort((a,b)=>name(a).localeCompare(name(b),'pt-BR',{numeric:true}));
 return out;
}
// Marca na revisão (gone) as questões importadas que saíram da prova, para a página da pessoa saber; desmarca as que voltaram.
// inExam(key): a questão está na prova? Devolve a revisão nova, ou null se não há o que mudar.
export function goneReview(request,inExam){
 let changed=false;
 const out=Object.fromEntries(Object.entries(request.review||{}).map(([k,v])=>{
  const gone=v?.status==='imported'&&!inExam(k);if(Boolean(v?.gone)===gone)return [k,v];
  changed=true;const {gone:old,...rest}=v;return [k,gone?{...rest,gone:true}:rest];
 }));
 return changed?out:null;
}
// O que mudou nos pedidos em aberto com a página da pessoa aberta: [{kind:'off'|'count'|'new', it, was, n}].
// Pedido que ela mesma enviou por outro aparelho não é mudança.
export function requestChanges(before,now){
 const lines=l=>(l||[]).filter(r=>r.status==='open').flatMap(r=>(r.items||[]).map(it=>({r,it,key:r.id+'/'+it.id}))),old=lines(before),cur=lines(now),out=[];
 // Quantas de uma linha foram enviadas desde então (2 de 3, em outro aparelho): a linha diminui, mas o pedido não mudou.
 const news=id=>(now||[]).filter(q=>q.status!=='open'&&!(before||[]).some(b=>b.id===q.id)).flatMap(q=>q.items||[]).filter(i=>i.id===id).reduce((a,i)=>a+num(i.count),0);
 for(const x of old){
  const y=cur.find(c=>c.key===x.key),r=(now||[]).find(r=>r.id===x.r.id);
  // Só uma parte do pedido foi enviada (em outro aparelho): a linha está num pedido novo, já entregue.
  const sent=!y&&(now||[]).some(q=>q.status!=='open'&&(q.items||[]).some(i=>i.id===x.it.id)&&!(before||[]).some(b=>b.id===q.id));
  if(!y){if(!sent&&(!r||r.status==='open'))out.push({kind:'off',it:x.it,was:num(x.it.count),n:0});}
  else if(num(y.it.count)+news(x.it.id)!==num(x.it.count))out.push({kind:'count',it:y.it,was:num(x.it.count)-news(x.it.id),n:num(y.it.count)});
 }
 return [...out,...cur.filter(c=>!old.some(x=>x.key===c.key)).map(c=>({kind:'new',it:c.it,was:0,n:num(c.it.count)}))];
}
