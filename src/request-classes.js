// Turmas dos pedidos avulsos. Cada turma é uma linha própria do pedido (item com classes:[{name,shift}]), com a sua
// quantidade: por isso a contagem, o envio, a revisão e a importação funcionam como sempre, linha por linha.
// Só as linhas de um simulado montado numa prova só (plano) têm várias turmas: ali a quantidade é da prova inteira.
// Só contas (nada de tela): tests/request-classes.test.js.
import {guessShift} from './assembly.js';
import {byClassName} from './class-order.js';
import {offersOf} from './simulado.js';

const same=(a,b)=>String(a||'').trim().toLowerCase()===String(b||'').trim().toLowerCase();
const slug=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const plain=c=>({name:c.name,shift:c.shift||''});

// "3V1SER" → ano 3, curso SER. "Sistemas de Energia Renovável" → SER. Completa turmas cadastradas sem curso ou sem ano.
const codeOf=name=>{const m=String(name||'').trim().match(/^(\d+)\s*[ºª°]?\s*[MVNI]\d+\s*([A-Za-z]*)$/i);return m?{year:m[1],course:m[2].toUpperCase()}:{year:'',course:''};};
const initials=course=>String(course||'').split(/\s+/).filter(w=>w&&!/^(d[aeo]s?|e|em|t[eé]cnico)$/i.test(w)).map(w=>w[0].toUpperCase()).join('');
// O código da turma é deste curso? "SER" e "AID" pelas iniciais (Automação Industrial); "ELT" pelas letras de Eletrotécnica.
const codeFits=(code,course)=>{
 const i=initials(course),w=slug(course).toUpperCase();
 if(code.length<2)return false;
 if(i.length>1)return code.startsWith(i);
 let at=-1;return w.startsWith(code.slice(0,2))&&[...code].every(ch=>(at=w.indexOf(ch,at+1))>=0);
};
const digits=y=>String(y||'').match(/\d+/)?.[0]||'';
// Turmas de um curso (e de um ano, se houver), na ordem do cadastro.
// extra: turmas usadas em simulados e provas ([{name,course,year,shift}]), só para cursos sem turma no cadastro.
export function classesOf(catalog,course,year,extra=[]){
 if(!String(course||'').trim())return [];
 const nameIn=(l,id)=>(l||[]).find(x=>x.id===id)?.name||'',any=!String(year||'').trim();
 const pick=l=>{
  const seen=new Set(),out=[];
  for(const k of l){
   const code=codeOf(k.name),okCourse=k.course?same(k.course,course):codeFits(code.course,course);
   const okYear=any||(k.year?same(k.year,year):code.year!==''&&code.year===digits(year));
   if(!k.name||!okCourse||!okYear||seen.has(k.name))continue;
   seen.add(k.name);
   out.push({name:k.name,shift:k.shift||guessShift(k.name)||'',year:k.year||(any?(catalog.years||[]).find(y=>digits(y.name)===code.year)?.name||'':year)});
  }
  return out;
 };
 const list=pick((catalog.classes||[]).map(k=>({name:k.name,shift:k.shift,course:nameIn(catalog.courses,k.courseId),year:nameIn(catalog.years,k.yearId)})));
 return (list.length?list:pick(extra)).sort(byClassName);
}
const only=l=>l.length===1?l[0]:null;
// Turmas cadastradas com o curso e o ano (quando faltam no cadastro, saem do nome da turma, se der).
function listed(catalog){
 return (catalog.classes||[]).filter(k=>String(k.name||'').trim()).map(k=>{
  const code=codeOf(k.name);
  const c=catalog.courses.find(x=>x.id===k.courseId)||only(catalog.courses.filter(x=>codeFits(code.course,x.name)));
  const y=catalog.years.find(x=>x.id===k.yearId)||catalog.years.find(x=>code.year&&digits(x.name)===code.year);
  return {id:k.id,name:k.name,shift:k.shift||guessShift(k.name)||'',courseId:c?.id||'',course:c?.name||'',yearId:y?.id||'',year:y?.name||''};
 });
}
// A turma tem a disciplina? Disciplina sem curso e ano marcados, ou turma sem curso ou ano: não dá para dizer que não.
const gives=(catalog,d,k)=>{const o=offersOf(catalog,d);return !o.length||o.some(x=>(!k.courseId||x.courseId===k.courseId)&&(!k.yearId||x.yearId===k.yearId));};
// Opções de cada campo do pedido, de acordo com os outros campos e com as turmas cadastradas.
// names: turmas marcadas uma a uma, de qualquer curso (as disciplinas passam a ser só as que todas elas têm). null = nenhuma turma cadastrada.
export function requestOptions(catalog,{course='',year='',discipline='',names=[]}={}){
 const all=listed(catalog);if(!all.length)return null;
 const dis=catalog.disciplines.filter(d=>same(d.name,discipline));
 const inC=k=>!course||same(k.course,course),inY=k=>!year||same(k.year,year),inD=k=>!dis.length||dis.some(d=>gives(catalog,d,k));
 const fits=all.filter(k=>inC(k)&&inY(k)),picked=all.filter(k=>names.includes(k.name)),seen=new Set();
 const common=catalog.disciplines.filter(d=>picked.every(k=>gives(catalog,d,k)));
 return {
  courses:catalog.courses.map(c=>c.name).filter(n=>all.some(k=>same(k.course,n)&&inY(k)&&inD(k))),
  years:catalog.years.map(y=>y.name).filter(n=>all.some(k=>same(k.year,n)&&inC(k)&&inD(k))),
  disciplines:(picked.length&&common.length?common:catalog.disciplines.filter(d=>(picked.length?picked:fits).some(k=>gives(catalog,d,k)))).map(d=>d.name).filter(Boolean),
  classes:fits.filter(inD).filter(k=>{const key=[k.name,k.course,k.year].join('|');return !seen.has(key)&&seen.add(key);}).map(({name,shift,course,year})=>({name,shift,course,year}))
 };
}
// Vínculo do professor: todos os cursos, anos e disciplinas do cadastro que ainda combinam com os outros campos.
// O que combina sai dos cursos e anos de cada disciplina e das turmas. Curso, ano ou disciplina sem nada disso marcado
// aparece sempre: não dá para dizer que não combina.
export function linkOptions(catalog,l){
 const offers=d=>offersOf(catalog,d),pairs=[...listed(catalog).filter(k=>k.courseId&&k.yearId),...catalog.disciplines.flatMap(offers)];
 const d=catalog.disciplines.find(x=>x.id===l.disciplineId),own=d?offers(d):[],by=own.length?own:pairs;
 const pick=(list,k,other)=>catalog[list].filter(x=>{
  if(!by.some(o=>o[k]===x.id))return !own.length;
  return !l[other]||!by.some(o=>o[other]===l[other])||by.some(o=>o[k]===x.id&&o[other]===l[other]);
 });
 return {
  disciplines:catalog.disciplines.filter(x=>{const o=offers(x);return !o.length||o.some(y=>(!l.courseId||y.courseId===l.courseId)&&(!l.yearId||y.yearId===l.yearId));}),
  years:pick('years','yearId','courseId'),courses:pick('courses','courseId','yearId')
 };
}
// Turmas para escolher no vínculo: as que combinam com a disciplina e com a busca por ano e curso, mais as já marcadas.
export function linkClasses(catalog,l){
 const d=catalog.disciplines.find(x=>x.id===l.disciplineId);
 return listed(catalog).filter(k=>(!d||gives(catalog,d,k))&&((l.classIds||[]).includes(k.id)||(!l.courseId||k.courseId===l.courseId)&&(!l.yearId||k.yearId===l.yearId)));
}
// Marca ou desmarca uma turma no vínculo (l.classIds). Disciplina, ano e curso ficam como a pessoa deixou:
// mudar a busca no meio da escolha esconderia as turmas dos outros cursos.
export function setLinkClass(catalog,l,id,on){
 const k=listed(catalog).some(x=>x.id===id),had=l.classIds||[];if(!k)return;
 l.classIds=on?[...new Set([...had,id])]:had.filter(x=>x!==id);
 fitClasses(catalog,l);
}
// Escolha pronta: ano e curso (que só servem para achar as turmas) voltam a ser os das turmas marcadas; vazio se variam.
// Sem disciplina escolhida, entra a única que é dada em todas elas, se for uma só.
export function settleLink(catalog,l){
 const own=markedClasses(catalog,l);if(!own.length)return;
 for(const f of ['courseId','yearId'])l[f]=own.every(x=>x[f]===own[0][f])?own[0][f]:'';
 const fit=catalog.disciplines.filter(d=>own.every(k=>gives(catalog,d,k)));if(!l.disciplineId&&fit.length===1)l.disciplineId=fit[0].id;
}
export const markedClasses=(catalog,l)=>listed(catalog).filter(k=>(l.classIds||[]).includes(k.id));
// Tira do vínculo as turmas em que a disciplina não é dada (ou que saíram do cadastro).
export function fitClasses(catalog,l){
 if(!l.classIds)return;
 const ok=new Set(linkClasses(catalog,l).map(k=>k.id));l.classIds=l.classIds.filter(x=>ok.has(x));
 if(!l.classIds.length)delete l.classIds;
}
// Escolheu a disciplina: o ano e o curso que só têm uma opção já ficam preenchidos.
export function fillLink(catalog,l){
 if(!l.disciplineId)return;
 for(const [k,list] of [['yearId','years'],['courseId','courses']]){const o=linkOptions(catalog,l)[list];if(!l[k]&&o.length===1)l[k]=o[0].id;}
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
 return classes.map((c,i)=>({...item,id:ids[c.name]||(i||known?item.id+'-'+slug(c.name):item.id),...(c.course?{course:c.course}:{}),year:c.year||item.year||'',classes:[plain(c)]}));
}
// Prova regular, recuperação ou as duas (mode: 'regular', 'recovery', 'both'): cada uma tem as suas linhas. Ao editar,
// a que já existia (had) fica com os códigos dela, e a outra recebe códigos novos.
export function splitModes(item,mode,had,make,newId){
 const modes=mode==='both'?['regular','recovery']:[mode==='recovery'?mode:'regular'],keep=modes.length>1?had==='recovery'?had:'regular':modes[0];
 return modes.flatMap(m=>{const {modality,...x}=item;return make({...x,...(m==='recovery'?{modality:m}:{}),id:m===keep?item.id:newId()},m===keep);});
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
