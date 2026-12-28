// Verificação da avaliação antes de imprimir, e localizar/substituir no texto das questões.
import {score,total,format} from './models.js';

const plain=html=>String(html||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&[a-z]+;/gi,'x').replace(/\s+/g,' ').trim();
const PLACEHOLDER=/^digite o (enunciado|texto)/i;

export function checkDocument(d,{assets=[]}={}){
 const issues=[];
 // code: a que item da central de revisão o aviso pertence.
 const add=(level,itemId,text,code='text')=>issues.push({level,itemId,text,code});
 const questions=d.items.filter(i=>i.kind==='question');
 if(!questions.length)add('warn',null,'A avaliação ainda não tem questões.','other');
 const seen=new Map();
 questions.forEach(q=>{
  const text=plain((q.statement||[]).filter(b=>b.type==='text').map(b=>b.content).join(' '));
  const hasOther=(q.statement||[]).some(b=>b.type!=='text');
  if((!text||PLACEHOLDER.test(text))&&!hasOther)add('error',q.id,'Enunciado vazio ou ainda com o texto de exemplo.');
  else if(PLACEHOLDER.test(text))add('error',q.id,'Enunciado ainda com o texto de exemplo.');
  if(text.length>20){
   const key=text.toLowerCase();
   if(seen.has(key))add('warn',q.id,'Enunciado igual ao de outra questão.','repeat');
   else seen.set(key,q.id);
  }
  const objective=['multiple_choice','multiple_response','true_false'].includes(q.type);
  if(objective){
   const correct=(q.answer?.correctOptionIds||[]).filter(x=>q.options.some(o=>o.id===x));
   if(!correct.length)add('error',q.id,'Sem resposta correta marcada no gabarito.','key');
   if(q.type==='multiple_choice'&&correct.length>1)add('warn',q.id,'Mais de uma alternativa marcada como correta.','key');
   const texts=q.options.map(o=>plain((o.content||[]).filter(b=>b.type==='text').map(b=>b.content).join(' ')));
   q.options.forEach((o,i)=>{
    const hasImage=(o.content||[]).some(b=>b.type!=='text');
    if(!texts[i]&&!hasImage)add('error',q.id,'Alternativa '+'ABCDEFGH'[i]+' está vazia.');
   });
   const dup=texts.filter((t,i)=>t&&texts.indexOf(t)!==i);
   if(dup.length)add('warn',q.id,'Há alternativas repetidas.','repeat');
   if(q.options.length<2)add('error',q.id,'Precisa de ao menos duas alternativas.');
  }else if(!q.subitems?.length&&!Number(q.responseLines??3)&&!hasOther)add('info',q.id,'Questão discursiva sem linhas de resposta.','other');
  // Listas e roteiros sem pontuação não precisam de pontos.
  if(!score(q)&&!(d.showScore===false&&d.showQuestionPoints===false))add('warn',q.id,'Questão sem pontuação (0 pontos).','score');
  for(const b of q.statement||[]){
   if(b.type==='image'){
    const asset=assets.find(a=>a.id===b.assetId);
    if(!asset)add('error',q.id,'Imagem do enunciado não encontrada (foi removida?).','image');
    else if(!String(b.alt||'').trim())add('info',q.id,'Imagem sem descrição (ajuda quem usa leitor de tela).','image');
   }
   if(b.type==='table'&&!plain(b.content))add('warn',q.id,'Tabela vazia.');
   if(b.type==='math'&&!String(b.content||'').trim())add('warn',q.id,'Fórmula vazia.');
  }
 });
 const sum=total(d),target=Math.round((Number(d.target)||0)*100);
 if(target&&sum!==target&&d.showScore!==false)add('error',null,'A soma dos pontos ('+format(sum)+') é diferente do valor da avaliação ('+format(target)+'). Use Distribuir pontos para acertar.','score');
 if(!String(d.title||'').trim())add('warn',null,'A avaliação está sem título.','other');
 return issues;
}

// ---- Localizar e substituir ----
// Percorre todos os textos editáveis de um item (enunciado, alternativas, subitens, blocos, resolução).
export function textSlots(item){
 const slots=[];
 const push=(where,get,set,type='text')=>slots.push({where,type,get,set});
 if(item.kind==='question'){
  (item.statement||[]).forEach((b,i)=>{if(['text','table','math'].includes(b.type))push('enunciado',()=>b.content,v=>{b.content=v;},b.type);});
  (item.options||[]).forEach((o,i)=>(o.content||[]).forEach(b=>{if(b.type==='text')push('alternativa '+'ABCDEFGH'[i],()=>b.content,v=>{b.content=v;});}));
  (item.subitems||[]).forEach((s,i)=>push('subitem '+'abcdefgh'[i],()=>s.content,v=>{s.content=v;}));
  if(item.answer)push('resolução',()=>item.answer.explanation,v=>{item.answer.explanation=v;});
 }else if(typeof item.content==='string')push('texto',()=>item.content,v=>{item.content=v;},item.type);
 return slots;
}
const escapeRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function finder(query,{caseSensitive=false,wholeWord=false}={}){
 if(!query)return null;
 const body=escapeRe(query);
 return new RegExp(wholeWord?'(?<![\\p{L}\\p{N}])'+body+'(?![\\p{L}\\p{N}])':body,'gu'+(caseSensitive?'':'i'));
}
// Substitui só no texto, sem tocar nas marcas de formatação (<b>, <i>…).
export function replaceInHtml(html,re,replacement){
 let count=0;
 const out=String(html||'').split(/(<[^>]*>)/).map(part=>{
  if(part.startsWith('<'))return part;
  return part.replace(re,()=>{count++;return replacement;});
 }).join('');
 return {html:out,count};
}
export function findMatches(items,re){
 const results=[];
 for(const item of items)for(const slot of textSlots(item)){
  const text=String(slot.get()||'');
  const visible=text.replace(/<[^>]*>/g,'');
  const found=[...visible.matchAll(re)];
  for(const m of found){
   const from=Math.max(0,m.index-30),to=Math.min(visible.length,m.index+m[0].length+30);
   results.push({itemId:item.id,where:slot.where,before:(from?'…':'')+visible.slice(from,m.index),match:m[0],after:visible.slice(m.index+m[0].length,to)+(to<visible.length?'…':'')});
  }
 }
 return results;
}
export function replaceAll(items,re,replacement){
 let count=0;
 for(const item of items)for(const slot of textSlots(item)){
  const r=replaceInHtml(slot.get(),re,replacement);
  if(r.count){slot.set(r.html);count+=r.count;if(item.kind==='question')item.updatedAt=new Date().toISOString();}
 }
 return count;
}
