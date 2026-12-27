// Pedido já entregue: as questões a mais viram um pedido adicional, no mesmo link da pessoa.
// O que ela já enviou não muda. Na linha nova: extraOf = "pedido/linha" de origem (só "pedido" quando a disciplina é nova)
// e replaces = quantas repõem questões rejeitadas ou excluídas da prova (o total pedido não aumenta por causa delas).
export const isExtra=it=>Boolean(it?.extraOf);
const num=v=>Math.max(0,Math.floor(Number(v)||0));
// Pedidos adicionais de uma linha: quantas questões já foram pedidas a mais e quantas repõem as que faltam.
export function extrasOf(requests,request,item){
 const l=(requests||[]).filter(r=>r.status!=='cancelled').flatMap(r=>r.items||[]).filter(x=>x.extraOf===request.id+'/'+item.id);
 return {count:l.reduce((a,x)=>a+num(x.count),0),replaces:l.reduce((a,x)=>a+num(x.replaces),0)};
}
// Situação de uma linha entregue. c: contagens de itemCounters.
export function deliveredState(requests,request,item,c){
 const rejected=Object.values(request.review||{}).filter(v=>v.itemId===item.id&&v.status==='rejected').length;
 const extra=extrasOf(requests,request,item),valid=Math.max(0,c.received-rejected);
 return {valid,rejected,gone:c.gone||0,extra:extra.count,missing:Math.max(0,num(item.count)-valid-extra.replaces)};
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
  return extraItem(request,{...base,...(m==='recovery'?{modality:m}:{}),course:item.course||set[0]?.course||'',year:item.year||set[0]?.year||'',classes:plain(set)},count,miss,newId);
 }));
}
// Ao editar um pedido adicional ainda em aberto, as linhas continuam marcadas.
export function keepExtra(items,before){
 return items.map(x=>{const o=(before||[]).find(b=>b.id===x.id);return isExtra(o)?{...x,extraOf:o.extraOf,replaces:Math.min(num(o.replaces),num(x.count))}:x;});
}
// O que a pessoa já enviou para a mesma disciplina de um pedido adicional: o pedido de origem e os outros da mesma prova.
// Curso ou ano em branco não separa. Devolve [{request, item, questions}], do mais antigo para o mais novo.
export function sentBefore(requests,request,item){
 if(!isExtra(item))return [];
 const plain=v=>String(v||'').trim().toLowerCase(),fits=(a,b)=>!plain(a)||!plain(b)||plain(a)===plain(b),from=String(item.extraOf).split('/')[0];
 return (requests||[]).filter(r=>r.id!==request.id&&r.status!=='open'&&(r.id===from||r.docTitle===request.docTitle)).flatMap(r=>(r.items||[])
  .filter(x=>plain(x.discipline)===plain(item.discipline)&&fits(x.course,item.course)&&fits(x.year,item.year))
  .map(x=>({request:r,item:x,questions:(r.submission?.items||[]).find(s=>s.itemId===x.id)?.questions||[]})).filter(x=>x.questions.length));
}
