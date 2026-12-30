// Conjuntos de questões (A, B, C…) de um quadro com prova regular e recuperação: turmas que podem usar as mesmas
// questões ficam no mesmo conjunto. Regular do matutino serve para a recuperação do vespertino, e vice-versa.
import {isRecovery,sameSent} from '../requests.js';
import {isExtra} from '../extra-requests.js';
const OTHER={M:'V',V:'M'};
const shiftOf=it=>{const l=[...new Set((it.classes||[]).map(c=>c.shift||''))];return l.length===1?l[0]:'';};
const keyOf=it=>{const s=shiftOf(it),x=isRecovery(it)?OTHER[s]:s;return x?x+'|'+(it.type||''):'';};
const has=(list,q)=>list.some(x=>sameSent(x,q));
const readyOf=c=>c.locked?c.list:c.ready||[],allOf=c=>c.locked?c.list:[...readyOf(c),...c.list];
const union=(cards,of=allOf)=>cards.reduce((a,c)=>[...a,...of(c).filter(q=>!has(a,q))],[]);
// Blocos que já podem ser enviados sem esperar o resto: todas as regulares ou todas as recuperações da prova; se ainda falta
// algum ano, as de cada ano completo. places: [{item, exam, ok: turma completa, …}]. Devolve [{exam, rec, year ('' = todos), list}].
export function sendBlocks(places){
 const split=(l,f)=>{const m=new Map();for(const x of l){const k=f(x);m.has(k)?m.get(k).push(x):m.set(k,[x]);}return [...m];},full=l=>l.every(x=>x.ok);
 return split(places,x=>x.exam).flatMap(([exam,l])=>split(l,x=>isRecovery(x.item)).sort((a,b)=>a[0]-b[0]).flatMap(([rec,all])=>full(all)?[{exam,rec,year:'',list:all}]:
  split(all,x=>String(x.item.year||'').trim()).filter(([year,own])=>year&&full(own)).sort((a,b)=>a[0].localeCompare(b[0],'pt-BR',{numeric:true})).map(([year,list])=>({exam,rec,year,list}))));
}
// Quadros [{r, g, list}] da mesma prova, disciplina, ano e tipo, de cursos diferentes, viram um só: turmas do mesmo turno usam
// as mesmas questões, seja qual for o curso. Sem ano ou sem turma não dá para saber, e o quadro fica como está.
export function joinCourses(groups){
 const by=new Map(),out=[],text=v=>String(v||'').trim(),name=x=>x.it.classes?.[0]?.name||'';
 for(const x of groups){
  const k=text(x.g.year)&&x.list.every(m=>m.it.classes?.length)?JSON.stringify([x.r.docTitle,x.g.discipline,x.g.year,x.g.modality,x.g.type,x.g.notes,isExtra(x.g)].map(v=>text(v).toLowerCase())):'',old=k&&by.get(k),courses=[text(x.g.course)].filter(Boolean);
  if(!old){const y={...x,courses};out.push(y);if(k)by.set(k,y);continue;}
  old.courses=[...new Set([...old.courses,...courses])].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  old.g={...old.g,course:old.courses.join(', ').replace(/, ([^,]*)$/,' e $1')};
  old.list=[...old.list,...x.list].sort((a,b)=>name(a).localeCompare(name(b),'pt-BR',{numeric:true}));
 }
 return out;
}
// cards: [{item,list}] na ordem da tela (list = questões já escritas). Sem nada para aproveitar, devolve null.
// locked: turma que já enviou (list = as enviadas): entra nas letras, mas não no que falta escrever.
// ready: enviadas antes por uma turma que ainda tem questões a fazer; também já estão prontas.
// Cada cartão recebe {letter, tone (cor: M, V, x0 ou x1), main (de onde vêm as questões), role: 'main'|'same'|'part'|'own', mates}.
export function questionSets(cards){
 const keys=cards.map(c=>keyOf(c.item));
 if(keys.some(k=>!k)||new Set(keys).size===keys.length)return null;
 const sets=[],late=[];
 for(const key of new Set(keys)){
  // O conjunto é da prova regular, mesmo ainda vazia; entre as regulares, vale a que tem mais questões.
  const all=cards.filter((c,i)=>keys[i]===key),order=[...all].sort((a,b)=>isRecovery(a.item)-isRecovery(b.item)||b.list.length-a.list.length),mine=[{key,main:order[0],cards:[order[0]]}];
  for(const c of order.slice(1)){
   // Quem escreveu questões só suas forma um conjunto à parte.
   const best=mine.map(s=>({s,n:c.list.filter(q=>has(union(s.cards),q)).length})).sort((a,b)=>b.n-a.n)[0];
   if(c.list.length&&!best.n)mine.push({key,main:c,cards:[c]});else best.s.cards.push(c);
  }
  mine[0].tone=key[0];// a cor do turno; os outros conjuntos têm cor própria
  sets.push(mine[0]);late.push(...mine.slice(1));
 }
 const out=new Map(),want=c=>Number(c.item.count)||1;let make=0,made=0;
 [...sets,...late].forEach((s,index)=>{
  const ready=union(s.cards,readyOf).length,written=union(s.cards).length;make+=Math.max(written,...s.cards.filter(c=>!c.locked).map(c=>want(c)+readyOf(c).length))-ready;made+=written-ready;
  // Ninguém começou: dá para escrever em qualquer uma das regulares do conjunto, e vale para as outras.
  const free=c=>!written&&!isRecovery(c.item)&&!isRecovery(s.main.item)&&!s.main.locked;
  for(const c of s.cards)out.set(c,{letter:String.fromCharCode(65+index%26),tone:s.tone||'x'+(index-sets.length)%2,main:s.main,mates:cards.filter(x=>x!==c&&s.cards.includes(x)),
   role:s.cards.length===1?'own':c===s.main||free(c)?'main':c.list.some(q=>!has(allOf(s.main),q))?'part':'same'});
 });
 return {of:c=>out.get(c),asked:cards.filter(c=>!c.locked).reduce((a,c)=>a+want(c),0),make,made};
}
