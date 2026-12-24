// Simulados com várias turmas: monta o que foi pedido a partir do formulário e monta/atualiza as provas no editor.
// Só contas e textos (nada de tela): tests/assembly.test.js.
import {documentFrom,oneColumn} from './document-models.js';
import {applyEvenPoints} from './services.js';
import {nextColor} from './simulado.js';
import {examName} from './linking.js';
import {standardize,toEditorQuestion} from './question-text.js';

const uid=()=>crypto.randomUUID();
// "3M1AID" → M, "3V2SER" → V. Sem a letra do turno no nome, devolve ''.
export const guessShift=name=>String(name||'').trim().match(/^\d+\s*[ºª°]?\s*([MVNI])\d/i)?.[1].toUpperCase()||'';
export const groupKey=x=>(x.course||'')+'|'+(x.year||'');

// ---------- Formulário do simulado ----------
// Rascunho: classes [{className,course,year,shift,regular,recovery}], counts {'curso|ano|modalidade|disciplina':n},
// teachers {'curso|ano|disciplina':convite}. Valor que varia entre as turmas do grupo fica '*' e só muda se a pessoa escolher outro.
export function draftFrom(data,title=''){
 const d={id:data?.simulado?.id||null,title:data?.simulado?.title||title,due:'',classes:[],counts:{},teachers:{},points:{}};
 if(!data)return d;
 const at=new Map(data.exams.map(e=>[e.id,e])),set=(o,k,v)=>{o[k]=k in o&&o[k]!==v?'*':v;};
 for(const e of data.exams){
  let c=d.classes.find(x=>x.className===e.className&&groupKey(x)===groupKey(e));
  if(!c){c={className:e.className,course:e.course,year:e.year,shift:e.shift,regular:false,recovery:false};d.classes.push(c);}
  c[e.modality]=true;
 }
 const names=[...new Set(data.requests.map(r=>r.disciplineId))];
 for(const e of data.exams)for(const k of names)set(d.counts,groupKey(e)+'|'+e.modality+'|'+k,data.requests.find(r=>r.examId===e.id&&r.disciplineId===k)?.count||0);
 for(const r of data.requests)set(d.teachers,groupKey(at.get(r.examId))+'|'+r.disciplineId,r.invite||'');
 for(const r of data.requests)set(d.points,groupKey(at.get(r.examId))+'|'+r.disciplineId,r.points??'');
 const dues=[...new Set(data.requests.map(r=>r.due||''))];d.due=dues.length===1?dues[0]:dues.length?'*':'';
 return d;
}
// O que mandar ao servidor (sim_save): nada que já existe é recriado.
export function planSimulado(draft,data,disciplines){
 const out={id:draft.id||uid(),title:draft.title,exams:[],requests:[],removedExams:[],removedRequests:[]},old=data?.exams||[];
 for(const c of draft.classes)for(const modality of ['regular','recovery']){
  if(!c[modality])continue;
  const was=old.find(e=>e.className===(c.was||c.className)&&groupKey(e)===groupKey(c)&&e.modality===modality);
  const exam={id:was?.id||uid(),className:c.className,course:c.course,year:c.year,shift:c.shift,modality};
  out.exams.push(exam);
  for(const d of disciplines){
   const before=was&&data.requests.find(r=>r.examId===was.id&&r.disciplineId===d.id),v=draft.counts[groupKey(c)+'|'+modality+'|'+d.id],n=v==='*'?before?before.count:was?0:1:Number(v)||0;
   if(!n){if(before)out.removedRequests.push(before.id);continue;}
   const t=draft.teachers[groupKey(c)+'|'+d.id],p=draft.points?.[groupKey(c)+'|'+d.id];
   out.requests.push({id:before?.id||uid(),examId:exam.id,disciplineId:d.id,discipline:d.name,count:n,invite:t==='*'?before?.invite||'':t??before?.invite??'',due:draft.due==='*'?before?.due||'':draft.due||'',points:p==='*'||p===undefined?before?.points??'':p,notes:before?.notes||''});
  }
 }
 const kept=new Set(out.exams.map(e=>e.id));
 for(const e of old)if(!kept.has(e.id))out.removedExams.push(e.id);
 return out;
}
// Simulado novo com as configurações de outro: mesmas turmas, disciplinas, quantidades, valores e professores.
// Nada do antigo muda; questões e prazos não vêm junto.
export const cloneDraft=(data,title='')=>({...draftFrom(data),id:null,title,due:'',source:data});
export function clonePlan(draft,disciplines){
 const plan=planSimulado({...draft,id:null},draft.source,disciplines),ids=new Map(plan.exams.map(e=>[e.id,uid()]));
 return {...plan,exams:plan.exams.map(e=>({...e,id:ids.get(e.id)})),requests:plan.requests.map(r=>({...r,id:uid(),examId:ids.get(r.examId)})),removedExams:[],removedRequests:[]};
}

// ---------- Prova no editor ----------
// Entram só questões aprovadas, vinculadas e sem conflito, na ordem das disciplinas.
export function examEntries(matrix,examId,catalog){
 const at=id=>{const i=(catalog?.disciplines||[]).findIndex(d=>d.id===id);return i<0?999:i;};
 return matrix.examCells(examId).sort((a,b)=>at(a.request.disciplineId)-at(b.request.disciplineId)||a.request.discipline.localeCompare(b.request.discipline,'pt-BR'))
  .flatMap(c=>c.links.filter(x=>x.question.status==='approved'&&!x.conflicts.length).sort((a,b)=>(a.question.seq||0)-(b.question.seq||0)).map(x=>({question:x.question,request:c.request})));
}
function category(doc,catalog,request){
 doc.categories??=[];
 let c=doc.categories.find(x=>x.name.trim().toLowerCase()===request.discipline.trim().toLowerCase());
 if(!c){c={id:uid(),name:request.discipline,color:catalog?.disciplines?.find(d=>d.id===request.disciplineId)?.color||nextColor(doc.categories.map(x=>x.color))};doc.categories.push(c);}
 return c.id;
}
// Imagem repetida entre provas é guardada uma vez só.
function reuseAssets(q,assets,pool){
 const swap=new Map(),fresh=[];
 for(const a of assets){const same=pool.find(x=>x.url===a.url);if(same)swap.set(a.id,same.id);else{pool.push(a);fresh.push(a);}}
 const walk=b=>{if(b.assetId&&swap.has(b.assetId))b.assetId=swap.get(b.assetId);};
 q.statement.forEach(walk);q.options.forEach(o=>o.content.forEach(walk));
 return fresh;
}
const pointsOf=e=>{const n=Number(e.request.points??e.question.content.points);return n>0?n:null;};
function make(doc,entry,catalog,pool,added){
 const {question:q,request:r}=entry,made=toEditorQuestion(standardize(q.content),{points:pointsOf(entry),categoryId:category(doc,catalog,r),author:q.author,simRef:{questionId:q.id,version:q.version}});
 added.push(...reuseAssets(made.question,made.assets,pool));
 return oneColumn(doc,[made.question])[0];
}
export function examDocument({exam,simulado,entries,catalog,state}){
 const doc=documentFrom('type:simulado',simulado.title+' – '+examName(exam),state),assets=[],pool=[...(state.assets||[])];
 doc.className=exam.className;doc.subtitle=exam.modality==='recovery'?'Recuperação':'';
 doc.courseId=catalog?.courses?.find(c=>c.name===exam.course)?.id||'';doc.yearId=catalog?.years?.find(y=>y.name===exam.year)?.id||'';
 doc.simExam={examId:exam.id,simuladoId:simulado.id};
 const items=entries.map(e=>make(doc,e,catalog,pool,assets)),fixed=entries.map(pointsOf);
 if(fixed.some(Boolean)){// há valor definido por quem pediu ou escreveu: mostra os pontos e reparte o que sobra
  const rest=(Number(doc.target)||10)-fixed.reduce((a,b)=>a+(b||0),0),open=fixed.filter(x=>!x).length;
  items.forEach((q,i)=>{if(!fixed[i])q.points=rest>0?Math.round(rest/open*100)/100:1;});
  doc.target=Math.round(items.reduce((a,q)=>a+q.points,0)*100)/100;doc.showQuestionPoints=true;
 }else doc.showQuestionPoints=false;
 doc.items.push(...items);applyEvenPoints(doc);
 return {doc,assets};
}
const refs=doc=>doc.items.filter(i=>i.kind==='question'&&i.simRef);
export const docVersions=doc=>Object.fromEntries(refs(doc).map(i=>[i.simRef.questionId,i.simRef.version]));
// none: prova não montada; stale: a matriz mudou depois da montagem; ok: igual.
export function docState(doc,entries){
 if(!doc)return 'none';
 const have=docVersions(doc);
 return Object.keys(have).length===entries.length&&entries.every(e=>have[e.question.id]===e.question.version)?'ok':'stale';
}
// Altera a prova já montada: troca as questões com versão nova, põe as que faltam e tira as desvinculadas.
// Capa, cartão-resposta, ordem, diagramação e itens criados no editor ficam como estão.
export function updateExamDocument(doc,entries,{catalog,state}){
 const pool=[...(state.assets||[])],assets=[],want=new Map(entries.map(e=>[e.question.id,e])),n={updated:0,added:0,removed:0};
 doc.items=doc.items.filter(i=>{const out=i.simRef&&!want.has(i.simRef.questionId);if(out)n.removed++;return !out;}).map(i=>{
  const e=i.simRef&&want.get(i.simRef.questionId);if(!e)return i;
  want.delete(i.simRef.questionId);
  if(i.simRef.version===e.question.version)return i;
  n.updated++;const q=make(doc,e,catalog,pool,assets);
  for(const k of ['id','layout','group','section','shuffleLocked','comments'])if(i[k]!==undefined)q[k]=i[k];
  if(!pointsOf(e))q.points=i.points;
  return q;
 });
 for(const e of want.values()){
  const q=make(doc,e,catalog,pool,assets),last=doc.items.findLastIndex(i=>i.kind==='question'&&i.categoryId===q.categoryId);
  doc.items.splice(last<0?doc.items.length:last+1,0,q);n.added++;
 }
 applyEvenPoints(doc);
 return {...n,assets};
}
