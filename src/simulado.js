// Simulados colaborativos: cadastros (cursos, anos, turmas, disciplinas, professores com vínculos),
// montagem do simulado, sugestão de professores, contadores e ordem de importação.
// Tudo aqui é lógica pura (sem tela), usada pelo editor e testada em tests/simulado.test.js.
//
// Cadastro (store.data.catalog, sincronizado como as outras partes compartilhadas):
//   { courses:[{id,name}], years:[{id,name}], classes:[{id,name,courseId,yearId}],
//     disciplines:[{id,name,color,offers:[{courseId,yearId}]}], teachers:[{id,name,email,links:[{id,courseId,yearId,disciplineId,classIds}]}] }
//   classIds: turmas em que o professor dá a disciplina. Vazio ou ausente = todas as daquele curso e ano.
//   offers: cursos e anos em que a disciplina é dada. Vazio ou ausente = ainda não definido (aparece em todos).
//   classes: em ordem alfabética.
// Plano do simulado (doc.plan): { parts:[{id, disciplineId, count, teacherId, categoryId, requestId, itemId}] }
//   O curso e o ano ficam na própria avaliação (doc.courseId, doc.yearId).

import {byClassName,byName} from './class-order.js';
import {pendingSend} from './requests.js';
export {pendingSend};

const slug=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const DEFAULT_COURSES=['Eletrotécnica','Automação Industrial','Sistemas de Energia Renovável'];
export const DEFAULT_YEARS=['1º ano','2º ano','3º ano'];
const PALETTE=['#1f6fd1','#e8590c','#2b8a3e','#c2255c','#7048e8','#0c8599','#e67700','#5c940d','#a61e4d','#364fc7'];

// Cadastro inicial. Os códigos são fixos (c-, y-, d- + nome) para dois navegadores criarem o mesmo cadastro sem duplicar.
export function defaultCatalog(disciplineNames=[]){
 return {
  courses:DEFAULT_COURSES.map(name=>({id:'c-'+slug(name),name})),
  years:DEFAULT_YEARS.map(name=>({id:'y-'+slug(name),name})),
  classes:[],
  disciplines:[...new Set(disciplineNames.map(n=>String(n).trim()).filter(Boolean))].map((name,i)=>({id:'d-'+slug(name),name,color:PALETTE[i%PALETTE.length]})),
  teachers:[]
 };
}
// Os anos são sempre 1º, 2º e 3º, sem edição. Cadastros antigos: o ano de mesmo número mantém o código
// (turmas, disciplinas e vínculos continuam ligados), repetidos viram um só, e outro ano só fica se ainda estiver em uso.
function fixYears(c){
 const num=y=>String(y.name||'').match(/\d+/)?.[0]||'',to=new Map(),years=DEFAULT_YEARS.map(name=>{
  const same=c.years.filter(y=>num(y)===num({name})),keep=same.find(y=>y.name===name)||same[0]||{id:'y-'+slug(name)};
  for(const y of same)if(y!==keep)to.set(y.id,keep.id);
  return {...keep,name};
 });
 const move=x=>to.has(x.yearId)?{...x,yearId:to.get(x.yearId)}:x;
 c.classes=c.classes.map(move);c.teachers=c.teachers.map(t=>({...t,links:t.links.map(move)}));
 c.disciplines=c.disciplines.map(d=>d.offers?{...d,offers:d.offers.map(move).filter((o,i,l)=>l.findIndex(x=>x.courseId===o.courseId&&x.yearId===o.yearId)===i)}:d);
 const used=new Set([...c.classes,...c.teachers.flatMap(t=>t.links),...c.disciplines.flatMap(d=>d.offers||[])].map(x=>x.yearId));
 c.years=[...years,...c.years.filter(y=>!['1','2','3'].includes(num(y))&&used.has(y.id))];
}
// Completa um cadastro antigo ou parcial (listas que faltam).
export function normalizeCatalog(c,disciplineNames=[]){
 const base=defaultCatalog(disciplineNames);
 if(!c||typeof c!=='object')return base;
 const out={...c};
 for(const k of Object.keys(base))if(!Array.isArray(out[k]))out[k]=base[k];
 out.teachers=out.teachers.map(t=>({...t,links:Array.isArray(t.links)?t.links:[]}));
 fixYears(out);
 out.classes=[...out.classes].sort(byClassName);delete out.classesManual;// ordem à mão: não existe mais
 return out;
}
export const byId=(list,id)=>(list||[]).find(x=>x.id===id)||null;
export const nameOf=(list,id)=>byId(list,id)?.name||'';
// Ano curto para tabelas e e-mails: "3º ano" → "3º".
export const shortYear=name=>String(name||'').replace(/\s*ano$/i,'');
export const newId=prefix=>prefix+'-'+Math.random().toString(36).slice(2,10);
export const nextColor=used=>PALETTE.find(c=>!used.includes(c))||PALETTE[used.length%PALETTE.length];

// Item cadastrado que ainda é usado em algum lugar (para não apagar sem querer).
export function usage(catalog,kind,id){
 const t=catalog.teachers||[];
 const d=(catalog.disciplines||[]).filter(x=>(x.offers||[]).some(o=>o.courseId===id)).length;
 if(kind==='courses')return d+t.filter(x=>x.links.some(l=>l.courseId===id)).length+(catalog.classes||[]).filter(c=>c.courseId===id).length;
 if(kind==='disciplines')return t.filter(x=>x.links.some(l=>l.disciplineId===id)).length;
 return 0;
}

// Onde o vínculo vale: com turmas marcadas, o curso e o ano de cada uma; sem elas, os do próprio vínculo.
function placesOf(catalog,l){
 const own=(catalog.classes||[]).filter(c=>(l.classIds||[]).includes(c.id));
 return own.length?own.map(c=>({courseId:c.courseId||l.courseId,yearId:c.yearId||l.yearId})):[l];
}
// Professores sugeridos para uma disciplina: primeiro quem tem o vínculo exato (curso, ano e disciplina),
// depois quem dá a disciplina no mesmo curso, depois em qualquer curso.
// classNames: turmas da prova. Quem está vinculado a mais delas vem antes; quem só está em outras turmas vai para trás.
export function suggestTeachers(catalog,{courseId,yearId,disciplineId,classNames=[]}){
 const inClass=l=>{
  const own=(catalog.classes||[]).filter(c=>(l.classIds||[]).includes(c.id));
  if(!own.length||!classNames.length)return 0;
  const n=classNames.filter(x=>own.some(c=>c.name===x)).length;
  return n?n/classNames.length/2:-1;
 };
 const score=t=>Math.max(0,...t.links.filter(l=>l.disciplineId===disciplineId).flatMap(l=>placesOf(catalog,l).map(o=>(o.courseId===courseId?2:0)+(o.yearId===yearId?1:0)+1+inClass(l))));
 return (catalog.teachers||[]).map(t=>({t,s:score(t)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s||a.t.name.localeCompare(b.t.name,'pt-BR')).map(x=>({...x.t,exact:x.s>=4,score:x.s}));
}
// Cursos e anos da disciplina, sem os que já saíram do cadastro.
export const offersOf=(catalog,d)=>(d?.offers||[]).filter(o=>byId(catalog.courses,o.courseId)&&byId(catalog.years,o.yearId));
// A disciplina pode ser pedida neste curso e ano? Sem curso e ano definidos, pode em qualquer um.
export function isOffered(catalog,d,courseId,yearId){
 const l=offersOf(catalog,d);
 return !l.length||!courseId||!yearId||l.some(o=>o.courseId===courseId&&o.yearId===yearId);
}
// Ordem das turmas: alfabética; nomes iguais, por curso e ano.
// Serve para turmas do formulário e para avaliações (className, course, year).
export const classOrder=(a,b)=>byName(a.className,b.className)||byName(a.course,b.course)||byName(a.year,b.year);
// Vínculo do professor (disciplina → ano → curso): anos e cursos em que a disciplina escolhida é dada.
export function linkChoices(catalog,l){
 const o=offersOf(catalog,byId(catalog.disciplines,l.disciplineId));
 if(!o.length)return {years:catalog.years,courses:catalog.courses};
 return {years:catalog.years.filter(y=>o.some(x=>x.yearId===y.id)),courses:catalog.courses.filter(c=>o.some(x=>x.courseId===c.id&&(!l.yearId||x.yearId===l.yearId)))};
}
// Depois de trocar a disciplina ou o ano: limpa o que não combina e preenche o que só tem uma opção.
export function fitLink(catalog,l){
 if(!offersOf(catalog,byId(catalog.disciplines,l.disciplineId)).length)return;
 for(const [k,list] of [['yearId','years'],['courseId','courses']]){
  const c=linkChoices(catalog,l)[list];
  if(!c.some(x=>x.id===l[k]))l[k]='';
  if(!l[k]&&c.length===1)l[k]=c[0].id;
 }
}
// Disciplinas possíveis para um curso e um ano dados pelo nome; dá para informar só um dos dois.
// As que não têm curso e ano marcados no cadastro entram sempre; um nome fora do cadastro não filtra.
export function disciplinesNamed(catalog,course,year){
 const c=catalog.courses.find(x=>x.name===course)?.id,y=catalog.years.find(x=>x.name===year)?.id;
 return (catalog.disciplines||[]).filter(d=>{const o=offersOf(catalog,d);return !o.length||o.some(x=>(!c||x.courseId===c)&&(!y||x.yearId===y));});
}
// Marca ou desmarca um curso e ano na disciplina.
export function setOffer(d,courseId,yearId,on){
 d.offers=(d.offers||[]).filter(o=>!(o.courseId===courseId&&o.yearId===yearId));
 if(on)d.offers.push({courseId,yearId});
}
// Disciplinas de um curso e ano, em ordem alfabética; e as que ainda não têm nenhum.
const byTitle=(a,b)=>a.name.localeCompare(b.name,'pt-BR');
export const disciplinesAt=(catalog,courseId,yearId)=>(catalog.disciplines||[]).filter(d=>offersOf(catalog,d).some(o=>o.courseId===courseId&&o.yearId===yearId)).sort(byTitle);
export const looseDisciplines=catalog=>(catalog.disciplines||[]).filter(d=>!offersOf(catalog,d).length).sort(byTitle);
// Põe a disciplina no curso e ano. Se o nome já existe (sem ligar para acento e maiúscula), usa a mesma.
export function addDiscipline(catalog,name,courseId,yearId,id){
 const plain=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim(),key=plain(name);
 if(!key||!byId(catalog.courses,courseId)||!byId(catalog.years,yearId))return null;
 let d=catalog.disciplines.find(x=>plain(x.name)===key);
 if(!d)catalog.disciplines.push(d={id,name:String(name).replace(/\s+/g,' ').trim(),color:nextColor(catalog.disciplines.map(x=>x.color)),offers:[]});
 setOffer(d,courseId,yearId,true);
 return d;
}
// "Eletrotécnica: 1º e 3º · Automação Industrial: 2º"
export function offersText(catalog,d){
 const l=offersOf(catalog,d);
 return catalog.courses.map(c=>{const y=catalog.years.filter(x=>l.some(o=>o.courseId===c.id&&o.yearId===x.id)).map(x=>shortYear(x.name));return y.length?c.name+': '+(y.length>1?y.slice(0,-1).join(', ')+' e '+y.at(-1):y[0]):'';}).filter(Boolean).join(' · ');
}
// Disciplinas de um curso e ano (as que entram por padrão num simulado novo). As que ainda não têm
// curso e ano definidos entram quando algum professor está vinculado a elas ali.
export function disciplinesFor(catalog,courseId,yearId){
 const ids=new Set((catalog.teachers||[]).flatMap(t=>t.links).filter(l=>placesOf(catalog,l).some(o=>o.courseId===courseId&&o.yearId===yearId)).map(l=>l.disciplineId));
 return (catalog.disciplines||[]).filter(d=>offersOf(catalog,d).length?isOffered(catalog,d,courseId,yearId):ids.has(d.id));
}
export const planTotal=plan=>(plan?.parts||[]).reduce((a,p)=>a+(Math.max(0,Number(p.count)||0)),0);

// Pedidos que o plano gera: um por professor (com uma linha por disciplina), só das partes ainda não pedidas.
export function requestsFromPlan(plan,catalog,{courseId,yearId}){
 const course=nameOf(catalog.courses,courseId),year=nameOf(catalog.years,yearId);
 const by=new Map();
 for(const p of plan?.parts||[]){
  if(p.requestId||!p.teacherId||!(Number(p.count)>0))continue;
  const t=byId(catalog.teachers,p.teacherId);if(!t)continue;
  if(!by.has(t.id))by.set(t.id,{teacher:t,items:[]});
  by.get(t.id).items.push({partId:p.id,item:{id:p.itemId||newId('i'),discipline:nameOf(catalog.disciplines,p.disciplineId),course,year,count:Math.min(30,Number(p.count)),type:p.type||'multiple_choice',points:p.points??null,categoryId:p.categoryId||null,notes:p.notes||''}});
 }
 return [...by.values()];
}

// ---------- Quem falta avisar ----------
export function groupByTeacher(requests,invites,{onlyPending=true}={}){
 const out=[];
 for(const inv of invites||[]){
  if(inv.active===false)continue;
  const mine=(requests||[]).filter(r=>r.invite_token===inv.token&&r.status!=='cancelled'&&(onlyPending?pendingSend(r,inv):r.status==='open'));
  if(!mine.length)continue;
  const lines=mine.flatMap(r=>(r.items||[]).map(it=>({request:r,item:it})));
  out.push({invite:inv,requests:mine,lines,total:lines.reduce((a,l)=>a+(Number(l.item.count)||0),0)});
 }
 return out.sort((a,b)=>a.invite.name.localeCompare(b.invite.name,'pt-BR'));
}

// Iniciais do nome: "Beto de Lima" → "BL".
export function initials(name){
 const l=String(name||'').trim().split(/\s+/).filter(w=>!/^(d[aeo]s?|e)$/i.test(w));
 return ((l[0]?.[0]||'?')+(l.length>1?l.at(-1)[0]:'')).toUpperCase();
}
// Etiqueta do prazo (aaaa-mm-dd): vermelha quando passou, laranja quando está perto.
export function dueNote(due,today){
 if(!due)return null;
 const n=Math.round((Date.parse(due)-Date.parse(today))/864e5),br=due.split('-').reverse().slice(0,2).join('/');
 if(n<0)return {tone:'late',text:'Prazo venceu em '+br};
 return n>3?{tone:'plain',text:'Prazo '+br}:{tone:'todo',text:n===0?'Prazo é hoje':n===1?'Prazo é amanhã':'Faltam '+n+' dias'};
}

// ---------- Contadores ----------
// Por linha de pedido: solicitadas, elaboradas (prontas no portal, ainda não enviadas), recebidas, aprovadas, importadas.
// inExam(key): diz se a questão importada continua na prova. As excluídas da prova (gone) saem das contas.
export function itemCounters(request,item,inExam=()=>true){
 const want=Math.max(0,Number(item.count)||0);
 const sent=(request.submission?.items||[]).find(s=>s.itemId===item.id)?.questions;
 const keys=sent?sent.map((q,i)=>q?.id||item.id+':'+i):Object.keys(request.review||{}).filter(k=>(request.review[k]?.itemId||'')===item.id);
 const st=k=>request.review?.[k]?.status||'pending',gone=keys.filter(k=>st(k)==='imported'&&!inExam(k)).length;
 const received=['submitted','reviewed','correction','imported'].includes(request.status)?(sent?sent.length:Number(request.received?.[item.id]??want))-gone:0;
 const approved=keys.filter(k=>['approved','imported'].includes(st(k))).length-gone;
 const imported=keys.filter(k=>st(k)==='imported').length-gone;
 const drafted=request.status==='open'?Math.min(want,Number(request.progress?.[item.id])||0):received;
 return {requested:want,drafted,received,approved,imported,gone};
}
export function sumCounters(list){
 const z={requested:0,drafted:0,received:0,approved:0,imported:0,gone:0,rejected:0};
 for(const c of list)for(const k in z)z[k]+=c[k]||0;
 return z;
}
// Situação de uma linha: Pendente, Em elaboração, Recebido (e as da revisão).
export function partStatus(request,item,invite){
 if(!request)return 'unrequested';
 if(request.status==='cancelled')return 'cancelled';
 if(request.status==='open'){
  const c=itemCounters(request,item);
  return c.drafted>0||invite?.editing_at?'editing':'pending';
 }
 return request.status==='correction'?'correction':request.status==='imported'?'imported':'received';
}
export const PART_STATUS={unrequested:'Sem pedido',pending:'Pendente',editing:'Em elaboração',received:'Recebido',correction:'Correção pedida',imported:'Importado',missing:'Falta questão',cancelled:'Cancelado'};

// ---------- Importação em lote ----------
// Junta as questões novas à lista da prova.
//  group: cada questão entra logo depois da última questão da mesma categoria (ou no fim, na ordem das disciplinas);
//  interleave: as novas entram no fim, alternando as disciplinas (1ª de cada, 2ª de cada…);
//  manual: as novas entram no fim, na ordem em que chegaram (depois é só arrastar).
export function placeImported(items,fresh,mode='group'){
 const out=[...items];
 if(mode==='interleave'){
  const groups=new Map();
  for(const q of fresh){const k=q.categoryId||q.requestInfo?.itemId||'';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(q);}
  const lists=[...groups.values()],max=Math.max(0,...lists.map(l=>l.length));
  for(let i=0;i<max;i++)for(const l of lists)if(l[i])out.push(l[i]);
  return out;
 }
 if(mode==='manual')return [...out,...fresh];
 for(const q of fresh){
  let at=-1;
  if(q.categoryId)for(let i=out.length-1;i>=0;i--)if(out[i].kind==='question'&&out[i].categoryId===q.categoryId){at=i;break;}
  if(at<0)out.push(q);else out.splice(at+1,0,q);
 }
 return out;
}
