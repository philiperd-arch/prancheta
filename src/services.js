import {clone,id,cents,score,total,format,block,question,documentModel} from './models.js';
export const letters = index => {
 let n=index+1, result='';
 while(n){n--;result=String.fromCharCode(65+n%26)+result;n=Math.floor(n/26);}
 return result;
};
export function correct(q){
 return q.options.map((o,i)=>q.answer.correctOptionIds.includes(o.id)?letters(i):null).filter(Boolean).join(', ')||q.answer.value||'Consultar resolução';
}
export function distribute(doc, mode, step=1){
 const questions=doc.items.filter(q=>q.kind==='question'), unlocked=questions.filter(q=>!q.pointsLocked);
 const remaining=cents(doc.target)-questions.filter(q=>q.pointsLocked).reduce((sum,q)=>sum+score(q),0);
 if(!unlocked.length||remaining<0) throw Error('Verifique a meta e as pontuações bloqueadas.');
 const unit=step>1&&remaining%step===0?step:1;
 const spread=(items,amount,weights,assign)=>{
  const weight=weights.reduce((a,b)=>a+b,0);
  let accumulated=0,used=0;
  items.forEach((item,i)=>{
   accumulated+=weight?weights[i]:1;
   const next=Math.round(amount*accumulated/(weight||items.length));
   assign(item,next-used); used=next;
  });
 };
 spread(unlocked,remaining/unit,unlocked.map(q=>mode==='proportional'?score(q):1),(q,value)=>{
  q.points=value*unit/100;
  if(q.subitems.length) spread(q.subitems,value,q.subitems.map(s=>cents(s.points)),(s,n)=>{s.points=n*unit/100;});
 });
}
// Prova só de questões objetivas, sem os pontos ao lado das questões: todas valem o mesmo.
export function evenPoints(doc){
 const questions=doc.items.filter(q=>q.kind==='question');
 return doc.showQuestionPoints===false&&cents(doc.target)>0&&questions.length>0&&
  questions.every(q=>['multiple_choice','multiple_response','true_false'].includes(q.type)&&!q.subitems?.length);
}
// Reparte o valor da avaliação por igual. Quando a conta não é exata, algumas ficam com 0,01 a mais, para a soma fechar.
// Se já está repartido, não mexe (a ordem das questões pode mudar sem trocar os valores). Devolve se mudou algo.
export function applyEvenPoints(doc){
 if(!evenPoints(doc))return false;
 const questions=doc.items.filter(q=>q.kind==='question'),values=questions.map(score),target=cents(doc.target);
 if(values.reduce((a,b)=>a+b,0)===target&&Math.max(...values)-Math.min(...values)<=1)return false;
 const base=Math.floor(target/questions.length),extra=target-base*questions.length;
 questions.forEach((q,i)=>{q.points=(base+(i<extra?1:0))/100;});
 return true;
}
export function shuffled(doc, seed, name, mixQuestions=true, mixOptions=true){
 let state=2166136261;
 for(const c of String(seed)) state=Math.imul(state^c.charCodeAt(0),16777619);
 const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 const mix=items=>{for(let i=items.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;};
 const output={...clone(doc),id:id(),title:doc.title+' · Versão '+name,version:name,seed,sourceId:doc.id};
 if(mixQuestions){
  const items=output.items;
  for(let start=0;start<items.length;){
   if(items[start].kind!=='question'||items[start].shuffleLocked){start++;continue;}
   let end=start+1;
   while(end<items.length&&items[end].kind==='question'&&!items[end].shuffleLocked&&items[end].section===items[start].section)end++;
   const groups=[];
   for(let i=start;i<end;i++){
    const q=items[i],previous=groups.at(-1);
    if(q.group&&previous?.[0].group===q.group)previous.push(q);else groups.push([q]);
   }
   items.splice(start,end-start,...mix(groups).flat());start=end;
  }
 }
 if(mixOptions) for(const q of output.items.filter(q=>q.kind==='question'&&q.shuffleOptions)){
  const movable=mix(q.options.filter(o=>!o.locked));
  q.options=q.options.map(o=>o.locked?o:movable.shift());
 }
 return output;
}
export function keyDocument(doc,commented){
 const result={...doc,title:'Gabarito · '+doc.title,target:null,items:[]};
 let number=0;
 const total=doc.items.filter(q=>q.kind==='question').length;
 for(const q of doc.items.filter(q=>q.kind==='question')){
  number++;
  result.items.push(block('subtitle',(total>=10?String(number).padStart(2,'0'):number)+'. '+correct(q)+' · '+format(score(q))+' pts'));
  if(!commented)continue;
  result.items.push(...q.statement.map(b=>clone(b)));
  if(q.answer.explanation)result.items.push(block('callout',q.answer.explanation));
  for(const b of q.answer.blocks||[])result.items.push(clone(b));
  for(const c of q.answer.criteria)result.items.push(block('text',c.description+' ('+format(cents(c.points))+' pts)'));
  for(const [i,s] of q.subitems.entries())result.items.push(block('text',letters(i)+') '+s.content+' · '+format(cents(s.points))+' pts. '+(s.answer||'')));
 }
 return result;
}
export function statistics(doc){
 const rows=Array.from({length:5},()=>({count:0,points:0}));
 const topics=new Map();
 let minutes=0, weighted=0,objective=0;
 for(const q of doc.items.filter(q=>q.kind==='question')){
  const points=score(q),row=rows[(q.difficulty||3)-1]||rows[2];
  row.count++;row.points+=points; minutes+=Number(q.estimatedMinutes)||0;
  weighted+=(q.difficulty||3)*points;
  if(['multiple_choice','multiple_response','true_false','fill','matching'].includes(q.type))objective+=points;
  const topic=q.topicId||'Sem conteúdo';topics.set(topic,(topics.get(topic)||0)+points);
 }
 const sum=total(doc);
 return {rows,topics,minutes,objective,discursive:sum-objective,average:sum?weighted/sum:0,sum};
}
const parseBlock = b => {
 if(!b||typeof b.type!=='string')throw Error('Bloco inválido.');
 return {...block(b.type),...b,content:String(b.content??'')};
};
function parseQuestion(q){
 if(!q||!Array.isArray(q.statement)||!Array.isArray(q.options??[]))throw Error('Questão inválida. Informe enunciado e alternativas.');
 const difficulty={very_easy:1,easy:2,medium:3,hard:4,very_hard:5}[q.difficulty]||Number(q.difficulty)||3;
 const result={...question(q.type),...q,kind:'question',difficulty:Math.min(5,Math.max(1,Math.round(difficulty))),points:Math.max(0,Number(q.points)||0)};
 result.statement=q.statement.map(parseBlock);
 result.options=(q.options||[]).map(o=>({id:id(),...o,content:Array.isArray(o.content)?o.content.map(parseBlock):[block('text',String(o.content??''))]}));
 result.answer={correctOptionIds:[],explanation:'',criteria:[],...q.answer};
 if(!Array.isArray(result.answer.correctOptionIds)||!Array.isArray(result.answer.criteria)||!Array.isArray(result.subitems)||!Array.isArray(result.tags))throw Error('Resposta, subitens ou palavras-chave inválidos.');
 return result;
}
export function parseDocument(input){
 if(!input||typeof input.title!=='string'||!Array.isArray(input.items))throw Error('Documento inválido. Informe title e items.');
 if(input.schemaVersion!=null&&input.schemaVersion!==1)throw Error('Versão de documento incompatível.');
 const result={...documentModel(),...input,id:id()};
 result.items=input.items.map(i=>i?.kind==='question'||i?.statement?parseQuestion(i):parseBlock(i));
 const seen=new Set();
 for(const item of result.items){if(seen.has(item.id))item.id=id();seen.add(item.id);}
 return result;
}
export function parseImport(input){
 if(Array.isArray(input))return {bank:input.map(parseQuestion)};
 if(input?.statement)return {bank:[parseQuestion(input)]};
 if(input?.items)return {doc:parseDocument(input)};
 if(!input?.doc&&!input?.bank&&!input?.template)throw Error('Formato JSON desconhecido.');
 return {...input,doc:input.doc?parseDocument(input.doc):null,bank:input.bank?input.bank.map(parseQuestion):[]};
}