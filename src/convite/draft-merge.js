// Rascunho do convite em mais de um aparelho: o que vai para o servidor e como juntar as mudanças.
// Não depende do navegador. Pacote: {items:{'pedido|linha':rascunho}, boxes:{'pedido|linha':quadro}, at:{chave:quando mudou}}.
import {imageRefs} from '../requests.js';

export const emptyPack=()=>({items:{},boxes:{},at:{}});
// O banco devolve as chaves em outra ordem: compara sem depender dela.
const sorted=v=>Array.isArray(v)?v.map(sorted):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>[k,sorted(v[k])])):v;
export const same=(a,b)=>JSON.stringify(sorted(a))===JSON.stringify(sorted(b));
export const samePack=(a,b)=>same([a.items,a.boxes],[b.items,b.boxes]);
const split=key=>{const i=key.indexOf('|');return [key.slice(0,i),key.slice(i+1)];};

// Só os pedidos que ainda podem mudar (active). Linhas e quadros vazios ficam de fora.
export function packDraft(drafts,compose,active){
 const out=emptyPack();
 for(const [rid,byItem] of Object.entries(drafts))if(active(rid))for(const [iid,d] of Object.entries(byItem))if(d.list?.length||d.text)out.items[rid+'|'+iid]=d;
 for(const [key,c] of Object.entries(compose)){
  const [rid,iid]=split(key);if(!active(rid))continue;
  const q=c.editing==null?null:drafts[rid]?.[iid]?.list?.[c.editing];
  if(c.text?.trim()||imageRefs(c.base||{}).length)out.boxes[key]={text:c.text||'',...(q?.id?{editing:q.id}:{}),...(c.base?{base:c.base}:{})};
 }
 return JSON.parse(JSON.stringify(out));
}
// Põe o pacote no rascunho deste aparelho. Os pedidos que não estão ativos ficam como estavam.
export function unpackDraft(pack,drafts,compose,active){
 for(const rid of Object.keys(drafts))if(active(rid))delete drafts[rid];
 for(const [key,d] of Object.entries(pack.items)){const [rid,iid]=split(key);if(active(rid))(drafts[rid]??={})[iid]=structuredClone(d);}
 for(const key of new Set([...Object.keys(compose),...Object.keys(pack.boxes)])){
  const [rid,iid]=split(key);if(!active(rid))continue;
  const b=pack.boxes[key],c=compose[key]??={text:'',editing:null,preview:false},at=b?.editing?(drafts[rid]?.[iid]?.list||[]).findIndex(q=>q.id===b.editing):-1;
  Object.assign(c,{text:b?.text||'',editing:at<0?null:at,base:b?.base||null});
 }
}
export const packRefs=p=>[...new Set([...Object.values(p.items).flatMap(d=>[...(d.list||[]),...(d.base?[d.base]:[])]),...Object.values(p.boxes).flatMap(b=>b.base?[b.base]:[])].flatMap(imageRefs))];

// Questões da mesma turma mudadas nos dois aparelhos: ficam as novas dos dois; excluída num e não mexida no outro, sai.
function mergeItem(base,win,other){
 if(!win)return other;if(!other)return win;
 if(win.text!=null||other.text!=null)return win;
 const byId=d=>new Map((d?.list||[]).map(q=>[q.id,q])),b=byId(base),o=byId(other),w=byId(win),list=[];
 for(const q of win.list||[]){
  const x=o.get(q.id),old=b.get(q.id),still=old&&same(q,old);
  if(x)list.push(still?x:q);else if(!still)list.push(q);
 }
 for(const q of other.list||[])if(!w.has(q.id)&&!(b.has(q.id)&&same(q,b.get(q.id))))list.push(q);
 return {...win,list};
}
// Junção em três vias. base: o que os dois aparelhos tinham em comum da última vez.
export function mergePacks(base,mine,theirs){
 const out=emptyPack(),newer=k=>(theirs.at?.[k]||0)>(mine.at?.[k]||0);
 for(const part of ['items','boxes'])for(const key of new Set([...Object.keys(mine[part]),...Object.keys(theirs[part])])){
  const b=base[part][key],m=mine[part][key],t=theirs[part][key];
  const [win,other]=newer(key)?[t,m]:[m,t];
  const v=same(m,t)||same(t,b)?m:same(m,b)?t:part==='items'?mergeItem(b,win,other):win||other;
  if(v&&(part==='boxes'||v.list?.length||v.text))out[part][key]=v;
 }
 for(const k of new Set([...Object.keys(mine.at||{}),...Object.keys(theirs.at||{})]))out.at[k]=Math.max(mine.at?.[k]||0,theirs.at?.[k]||0);
 return out;
}
