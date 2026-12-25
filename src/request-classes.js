// Turmas dos pedidos avulsos. Cada turma é uma linha própria do pedido (item com classes:[{name,shift}]), com a sua
// quantidade: por isso a contagem, o envio, a revisão e a importação funcionam como sempre, linha por linha.
// Só as linhas de um simulado montado numa prova só (plano) têm várias turmas: ali a quantidade é da prova inteira.
// Só contas (nada de tela): tests/request-classes.test.js.
import {guessShift} from './assembly.js';

const same=(a,b)=>String(a||'').trim().toLowerCase()===String(b||'').trim().toLowerCase();
const slug=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const plain=c=>({name:c.name,shift:c.shift||''});

// "3V1SER" → ano 3, curso SER. "Sistemas de Energia Renovável" → SER. Completa turmas cadastradas sem curso ou sem ano.
const codeOf=name=>{const m=String(name||'').trim().match(/^(\d+)\s*[ºª°]?\s*[MVNI]\d+\s*([A-Za-z]*)$/i);return m?{year:m[1],course:m[2].toUpperCase()}:{year:'',course:''};};
const initials=course=>String(course||'').split(/\s+/).filter(w=>w&&!/^(d[aeo]s?|e|em|t[eé]cnico)$/i.test(w)).map(w=>w[0].toUpperCase()).join('');
const digits=y=>String(y||'').match(/\d+/)?.[0]||'';
// Turmas de um curso (e de um ano, se houver), na ordem do cadastro.
// extra: turmas usadas em simulados e provas ([{name,course,year,shift}]), só para cursos sem turma no cadastro.
export function classesOf(catalog,course,year,extra=[]){
 if(!String(course||'').trim())return [];
 const nameIn=(l,id)=>(l||[]).find(x=>x.id===id)?.name||'',any=!String(year||'').trim();
 const pick=l=>{
  const seen=new Set(),out=[];
  for(const k of l){
   const code=codeOf(k.name),okCourse=k.course?same(k.course,course):code.course.length>1&&code.course===initials(course);
   const okYear=any||(k.year?same(k.year,year):code.year!==''&&code.year===digits(year));
   if(!k.name||!okCourse||!okYear||seen.has(k.name))continue;
   seen.add(k.name);
   out.push({name:k.name,shift:k.shift||guessShift(k.name)||'',year:k.year||(any?(catalog.years||[]).find(y=>digits(y.name)===code.year)?.name||'':year)});
  }
  return out;
 };
 const list=pick((catalog.classes||[]).map(k=>({name:k.name,shift:k.shift,course:nameIn(catalog.courses,k.courseId),year:nameIn(catalog.years,k.yearId)})));
 return list.length?list:pick(extra);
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
export function attachClasses(items,catalog,shared=()=>false,extra=[]){
 let changed=false;
 const out=(items||[]).flatMap(it=>{
  if(it.classes?.length)return [it];
  const list=classesOf(catalog,it.course,it.year,extra);if(!list.length)return [it];
  changed=true;
  return shared(it)?[{...it,classes:list.map(plain)}]:splitItem(it,list);
 });
 return changed?out:null;
}
