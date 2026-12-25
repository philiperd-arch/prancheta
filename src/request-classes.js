// Turmas dos pedidos avulsos. Cada turma é uma linha própria do pedido (item com classes:[{name,shift}]), com a sua
// quantidade: por isso a contagem, o envio, a revisão e a importação funcionam como sempre, linha por linha.
// Só as linhas de um simulado montado numa prova só (plano) têm várias turmas: ali a quantidade é da prova inteira.
// Só contas (nada de tela): tests/request-classes.test.js.
import {guessShift} from './assembly.js';

const same=(a,b)=>String(a||'').trim().toLowerCase()===String(b||'').trim().toLowerCase();
const slug=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const plain=c=>({name:c.name,shift:c.shift||''});

// Turmas do cadastro de um curso (e de um ano, se houver), pelo nome, na ordem do cadastro.
export function classesOf(catalog,course,year){
 const c=(catalog.courses||[]).find(x=>same(x.name,course)),y=(catalog.years||[]).find(x=>same(x.name,year));
 if(!c||!String(course||'').trim()||(String(year||'').trim()&&!y))return [];
 return (catalog.classes||[]).filter(k=>k.name&&k.courseId===c.id&&(!y||k.yearId===y.id))
  .map(k=>({name:k.name,shift:k.shift||guessShift(k.name)||'',year:(catalog.years||[]).find(x=>x.id===k.yearId)?.name||''}));
}
// Uma linha → uma linha por turma. A primeira fica com o código da linha (o rascunho de quem já começou continua nela);
// ids: códigos das turmas que já existiam.
export function splitItem(item,classes,ids={}){
 if(!classes.length)return [{...item,classes:[]}];
 const known=Object.keys(ids).length>0;
 return classes.map((c,i)=>({...item,id:ids[c.name]||(i||known?item.id+'-'+slug(c.name):item.id),year:item.year||c.year||'',classes:[plain(c)]}));
}
// Pedido antigo, sem turmas: vale para todas as turmas do curso (e do ano, se foi escolhido). Devolve null se não há o que mudar.
// shared(item): linha de um plano, em que a quantidade é da prova inteira e não se repete por turma.
export function attachClasses(items,catalog,shared=()=>false){
 let changed=false;
 const out=(items||[]).flatMap(it=>{
  if(it.classes?.length)return [it];
  const list=classesOf(catalog,it.course,it.year);if(!list.length)return [it];
  changed=true;
  return shared(it)?[{...it,classes:list.map(plain)}]:splitItem(it,list);
 });
 return changed?out:null;
}
