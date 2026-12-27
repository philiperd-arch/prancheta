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
// Ao editar um pedido adicional ainda em aberto, as linhas continuam marcadas.
export function keepExtra(items,before){
 return items.map(x=>{const o=(before||[]).find(b=>b.id===x.id);return isExtra(o)?{...x,extraOf:o.extraOf,replaces:Math.min(num(o.replaces),num(x.count))}:x;});
}
