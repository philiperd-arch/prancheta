// A mesma questão em mais de uma turma: mudou numa, muda nas outras.
// São a mesma questão enquanto o conteúdo for igual; por isso compara-se com como estavam antes da mudança.
import {sameSent} from '../requests.js';
const blank=q=>!String(q.statement||'').trim()&&!(q.images||[]).length&&!(q.options||[]).some(o=>String(o.text||'').trim()||o.image);
const equal=(a,b)=>sameSent(a,b)&&a.type===b.type&&(a.expected||'')===(b.expected||'');
// entries: [{key, place, item, q}] (place = turma onde a questão está).
export const twinState=entries=>new Map(entries.map(e=>[e.key,structuredClone(e.q)]));
// before: twinState de antes. share(itemA,itemB): as duas turmas podem usar a mesma questão?
// Devolve as cópias a atualizar [{from,to,old}] e as questões apagadas no meio da escrita, que esperam o texto novo.
export function twinEdits(before,entries,share){
 const moved=new Set(entries.filter(e=>before.has(e.key)&&!equal(before.get(e.key),e.q))),edits=[],waiting=[];
 for(const from of moved){
  const was=before.get(from.key);
  if(blank(was))continue;
  if(blank(from.q)){waiting.push(from.key);continue;}
  for(const to of entries)if(!moved.has(to)&&to.place!==from.place&&before.has(to.key)&&sameSent(before.get(to.key),was)&&share(from.item,to.item)&&!edits.some(x=>x.to===to))edits.push({from,to,old:structuredClone(to.q)});
 }
 return {edits,waiting};
}
