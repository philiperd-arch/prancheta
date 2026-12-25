// Turmas dos pedidos avulsos. Cada turma é uma linha própria do pedido (item com classes:[{name,shift}]), com a sua
// quantidade: por isso a contagem, o envio, a revisão e a importação funcionam como sempre, linha por linha.
// Só as linhas de um simulado montado numa prova só (plano) têm várias turmas: ali a quantidade é da prova inteira.
// Só contas (nada de tela): tests/request-classes.test.js.
import {guessShift} from './assembly.js';
import {offersOf} from './simulado.js';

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
// Turmas cadastradas com o curso e o ano (quando faltam no cadastro, saem do nome da turma, se der).
function listed(catalog){
 return (catalog.classes||[]).filter(k=>String(k.name||'').trim()).map(k=>{
  const code=codeOf(k.name);
  const c=catalog.courses.find(x=>x.id===k.courseId)||catalog.courses.find(x=>code.course.length>1&&initials(x.name)===code.course);
  const y=catalog.years.find(x=>x.id===k.yearId)||catalog.years.find(x=>code.year&&digits(x.name)===code.year);
  return {name:k.name,shift:k.shift||guessShift(k.name)||'',courseId:c?.id||'',course:c?.name||'',yearId:y?.id||'',year:y?.name||''};
 });
}
// A turma tem a disciplina? Disciplina sem curso e ano marcados, ou turma sem curso ou ano: não dá para dizer que não.
const gives=(catalog,d,k)=>{const o=offersOf(catalog,d);return !o.length||o.some(x=>(!k.courseId||x.courseId===k.courseId)&&(!k.yearId||x.yearId===k.yearId));};
// Opções de cada campo do pedido, de acordo com os outros campos e com as turmas cadastradas.
// names: turmas marcadas uma a uma (as disciplinas passam a ser só as delas). null = nenhuma turma cadastrada.
export function requestOptions(catalog,{course='',year='',discipline='',names=[]}={}){
 const all=listed(catalog);if(!all.length)return null;
 const dis=catalog.disciplines.filter(d=>same(d.name,discipline));
 const inC=k=>!course||same(k.course,course),inY=k=>!year||same(k.year,year),inD=k=>!dis.length||dis.some(d=>gives(catalog,d,k));
 const fits=all.filter(k=>inC(k)&&inY(k)),picked=fits.filter(k=>names.includes(k.name)),seen=new Set();
 return {
  courses:catalog.courses.map(c=>c.name).filter(n=>all.some(k=>same(k.course,n)&&inY(k)&&inD(k))),
  years:catalog.years.map(y=>y.name).filter(n=>all.some(k=>same(k.year,n)&&inC(k)&&inD(k))),
  disciplines:catalog.disciplines.filter(d=>(picked.length?picked:fits).some(k=>gives(catalog,d,k))).map(d=>d.name).filter(Boolean),
  classes:fits.filter(inD).filter(k=>{const key=[k.name,k.course,k.year].join('|');return !seen.has(key)&&seen.add(key);}).map(({name,shift,course,year})=>({name,shift,course,year}))
 };
}
// Vínculo do professor: disciplinas, anos e cursos que ainda combinam com os outros campos, só os que têm turma cadastrada.
// Um curso ou ano antigo, que não tem mais turma, não filtra os outros. null = nenhuma turma cadastrada.
export function linkOptions(catalog,l){
 const all=requestOptions(catalog);if(!all)return null;
 const name=(list,id)=>catalog[list].find(x=>x.id===id)?.name||'',live=(list,id)=>{const n=name(list,id);return all[list].includes(n)?n:'';};
 const o=requestOptions(catalog,{course:live('courses',l.courseId),year:live('years',l.yearId),discipline:live('disciplines',l.disciplineId)});
 return Object.fromEntries(['disciplines','years','courses'].map(k=>[k,catalog[k].filter(x=>o[k].includes(x.name))]));
}
// Escolheu a disciplina: o ano e o curso que só têm uma opção já ficam preenchidos.
export function fillLink(catalog,l){
 if(!l.disciplineId)return;
 for(const [k,list] of [['yearId','years'],['courseId','courses']]){const o=linkOptions(catalog,l)?.[list];if(!l[k]&&o?.length===1)l[k]=o[0].id;}
}
// Disciplinas que só são dadas em cursos e anos sem nenhuma turma cadastrada. As sem curso e ano marcados não entram.
export function unusedDisciplines(catalog){
 const all=listed(catalog);if(!all.length)return [];
 return catalog.disciplines.filter(d=>offersOf(catalog,d).length&&!all.some(k=>gives(catalog,d,k)));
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
