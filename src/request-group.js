// Vários pedidos em aberto da mesma pessoa vistos como um só: a tela junta as linhas e, ao salvar, cada linha volta para o
// pedido de onde veio, com o mesmo código (o rascunho de quem já começou fica nele).
// Só contas (nada de tela): tests/request-group.test.js.
import {groupItems,isRecovery} from './requests.js';

const names=it=>(it.classes||[]).map(c=>c.name).sort().join('|');
// Código de uma linha na tela: "pedido/linha".
const rowId=(r,it)=>r.id+'/'+it.id;
// Linhas da tela. Turmas com o mesmo pedido (disciplina, quantidade, tipo…) ficam na mesma linha, mesmo vindo de pedidos
// diferentes. A mesma turma pedida duas vezes na mesma avaliação fica em linhas separadas: cada uma é de um pedido.
// Turmas de cursos ou anos diferentes com o mesmo pedido também ficam juntas: a linha vem sem curso e ano, e cada turma traz os seus.
const place=it=>it.classes?.length===1?{...it,course:'',year:'',from:it}:it;
const together=items=>groupItems(items.map(place)).map(({from,...g})=>({...g,items:g.items.map(it=>it.from||it),classes:from?g.items.map(it=>({...it.classes[0],course:it.from.course||'',year:it.from.year||''})):g.classes}));
export function joinRequests(requests){
 const lots=[];
 for(const r of requests)for(const it of r.items||[]){
  const k=JSON.stringify([it.discipline||'',isRecovery(it),names(it)]);
  let lot=lots.find(l=>!l.keys.has(k));if(!lot)lots.push(lot={keys:new Set(),items:[]});
  lot.keys.add(k);lot.items.push({...it,id:rowId(r,it)});
 }
 // Uma disciplina de cada vez (na ordem em que foram pedidas), a prova regular antes da recuperação.
 const all=lots.flatMap(l=>together(l.items)),order=[...new Set(all.map(g=>g.discipline||''))],at=g=>order.indexOf(g.discipline||'');
 return all.map((g,i)=>({g,i})).sort((a,b)=>at(a.g)-at(b.g)||isRecovery(a.g)-isRecovery(b.g)||a.i-b.i).map(x=>x.g);
}
// De volta aos pedidos. rows: [{id, items}] da tela. Linha ou turma nova entra no pedido da linha em que foi posta; linha
// inteira nova, no primeiro. Devolve [{request, items}], um por pedido; sem linha nenhuma, items vem vazio.
export function splitRequests(rows,requests){
 const out=new Map(requests.map(r=>[r.id,[]])),part=id=>{const s=String(id),i=s.indexOf('/'),rid=i>0?s.slice(0,i):'';return out.has(rid)?[rid,s.slice(i+1)]:['',s];};
 for(const row of rows){
  const home=part(row.id)[0]||requests[0].id;
  for(const it of row.items){const [rid,id]=part(it.id);out.get(rid||home).push({...it,id});}
 }
 return requests.map(request=>({request,items:out.get(request.id)}));
}
// As linhas são as mesmas? Campo vazio e campo que não existe valem o mesmo; a ordem das linhas não importa.
const flat=v=>Array.isArray(v)?v.map(flat):v&&typeof v==='object'?Object.keys(v).sort().filter(k=>![null,undefined,''].includes(v[k])).map(k=>[k,flat(v[k])]):v;
const print=items=>JSON.stringify((items||[]).map(it=>JSON.stringify(flat(it))).sort());
export const sameItems=(a,b)=>print(a)===print(b);
// Tira dos pedidos as linhas escolhidas (códigos da tela). Devolve só os pedidos que mudam: [{request, items}].
export function dropItems(requests,ids){
 const off=new Set(ids);
 return requests.map(request=>({request,items:(request.items||[]).filter(it=>!off.has(rowId(request,it)))})).filter(x=>x.items.length!==(x.request.items||[]).length);
}
// O que gravar num pedido: as linhas que ficaram ou, sem nenhuma, o cancelamento.
export const itemsPatch=(items,rest={})=>items.length?{items,...rest}:{status:'cancelled'};
// Valor comum a todos os pedidos (prazo, mensagem). mixed: cada um tem o seu.
export function commonValue(requests,pick){const l=[...new Set(requests.map(r=>String(pick(r)||'')))];return {value:l.length===1?l[0]:'',mixed:l.length>1};}
