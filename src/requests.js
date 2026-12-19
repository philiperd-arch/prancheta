// Pedidos de questões a outros professores: regras usadas pelo editor e pela página do convidado.
//
// Pedido (question_requests): { id, docTitle, items:[Item], message, due, status, submission }
//   Item: { id, discipline, course, count, type:'multiple_choice'|'essay'|'any', points, categoryId, notes }
// Envio (submission): { version:1, items:[{ itemId, questions:[Q] }], images:{ ref:{url,width,height,name} } }
//   Q: { type, statement, images:[ref], options:[{text, correct, image}], expected }
import {question,option,block,id} from './models.js';
import {esc,safeImage} from './util.js';

export const REQUEST_TYPES={multiple_choice:'Múltipla escolha',essay:'Discursiva',any:'Qualquer tipo'};
export const STATUS={open:'Aguardando',submitted:'Recebido',imported:'Importado',cancelled:'Cancelado'};
const LETTERS='ABCDEFGH';

// Chave do convite: 32 bytes aleatórios em base64 de URL (43 caracteres).
export function newToken(){
 const bytes=crypto.getRandomValues(new Uint8Array(32));
 let s='';for(const b of bytes)s+=String.fromCharCode(b);
 return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
export const inviteLink=(base,token)=>new URL('convite.html',base).href.split('#')[0]+'#'+token;

const plural=(n,one,many)=>n+' '+(n===1?one:many);
export function itemLabel(it){
 const what=plural(Number(it.count)||1,'questão','questões')+(it.type&&it.type!=='any'?' ('+(REQUEST_TYPES[it.type]||it.type).toLowerCase()+')':'');
 return what+' de '+(it.discipline||'disciplina a combinar')+(it.course?' – '+it.course:'')+(it.points?', '+String(it.points).replace('.',',')+' pt cada':'');
}
export const dateBR=iso=>{if(!iso)return '';const [y,m,d]=String(iso).slice(0,10).split('-');return d+'/'+m+'/'+y;};

// Texto do e-mail com todos os pedidos em aberto da pessoa (de todas as provas).
export function inviteMail({name,email},requests,link,from=''){
 const open=requests.filter(r=>r.status==='open'||r.status==='submitted');
 const first=String(name||'').trim().split(/\s+/)[0]||'';
 const lines=['Olá'+(first?', '+first:'')+'!','','Gostaria da sua ajuda com questões para as avaliações abaixo:',''];
 for(const r of open){
  lines.push('• '+(r.docTitle||'Avaliação')+(r.due?' (até '+dateBR(r.due)+')':''));
  for(const it of r.items||[])lines.push('   – '+itemLabel(it)+(it.notes?'. '+it.notes:''));
  if(r.message)lines.push('   '+r.message);
 }
 lines.push('','Pelo link abaixo você vê os pedidos, escreve ou cola as questões (com imagens, se precisar) e envia quando terminar. Não precisa criar conta:','',link,'','O link é pessoal: por favor, não repasse.','','Obrigado!'+(from?'\n'+from:''));
 const subject='Pedido de questões'+(open.length===1?' – '+(open[0].docTitle||''):'');
 return {subject,body:lines.join('\n'),mailto:'mailto:'+encodeURIComponent(email||'')+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(lines.join('\n'))};
}

// Confere um item do envio: quantidade e questões completas.
export function checkQuestion(q,type='any'){
 const problems=[];
 if(!String(q.statement||'').trim()&&!(q.images||[]).length)problems.push('sem enunciado');
 const objective=q.type!=='essay';
 if(type==='multiple_choice'&&!objective)problems.push('deve ser de múltipla escolha (com alternativas)');
 if(type==='essay'&&objective)problems.push('deve ser discursiva (sem alternativas)');
 if(objective){
  const opts=q.options||[];
  if(opts.length<2)problems.push('precisa de pelo menos 2 alternativas');
  if(opts.some(o=>!String(o.text||'').trim()&&!o.image))problems.push('tem alternativa vazia');
  const right=opts.filter(o=>o.correct).length;
  if(!right)problems.push('sem gabarito: toque na letra da alternativa correta');
  else if(right>1&&q.type!=='multiple_response')problems.push('mais de uma alternativa marcada como correta');
 }
 return problems;
}
export function checkItem(item,questions){
 const want=Math.max(1,Number(item.count)||1),have=(questions||[]).length;
 const perQuestion=(questions||[]).map(q=>checkQuestion(q,item.type));
 const missing=Math.max(0,want-have),extra=Math.max(0,have-want);
 const ok=!missing&&!extra&&perQuestion.every(p=>!p.length);
 return {ok,want,have,missing,extra,perQuestion};
}
export function checkSubmission(request,submission){
 const by=new Map((submission?.items||[]).map(s=>[s.itemId,s.questions||[]]));
 const items=(request.items||[]).map(it=>({item:it,...checkItem(it,by.get(it.id))}));
 return {ok:items.length>0&&items.every(i=>i.ok),items};
}

// Converte o envio em questões do editor. Todo texto vindo do convidado entra como texto puro.
export function submissionToEditor(request,submission){
 const pics=submission?.images||{},assets=[],made=new Map();
 const asset=ref=>{
  if(!ref)return null;
  if(made.has(ref))return made.get(ref);
  const img=pics[ref],url=safeImage(img?.url);
  if(!url||url.startsWith('data:image/svg'))return null;
  const a={id:id(),name:String(img.name||'imagem').slice(0,80),url,width:Number(img.width)||null,height:Number(img.height)||null};
  assets.push(a);made.set(ref,a);return a;
 };
 const imageBlock=(a,inOption)=>({...block('image'),assetId:a.id,alt:'',widthPercent:inOption?40:60,...(inOption?{alignment:'left'}:{})});
 const text=t=>esc(String(t||'').slice(0,20000)).replace(/\r?\n/g,'<br>');
 const questions=[];
 for(const it of request.items||[]){
  const sent=(submission?.items||[]).find(s=>s.itemId===it.id)?.questions||[];
  for(const p of sent.slice(0,50)){
   const type=['multiple_choice','multiple_response','true_false','essay'].includes(p.type)?p.type:'multiple_choice';
   const q=question(type==='true_false'?'multiple_choice':type,text(p.statement));
   for(const ref of (p.images||[]).slice(0,10)){const a=asset(ref);if(a)q.statement.push(imageBlock(a,false));}
   if(type!=='essay'){
    q.options=(p.options||[]).slice(0,LETTERS.length).map(o=>{
     const opt=option(text(o.text));
     const a=asset(o.image);if(a)opt.content.push(imageBlock(a,true));
     return opt;
    });
    q.answer.correctOptionIds=q.options.filter((_,i)=>p.options[i]?.correct).map(o=>o.id);
   }
   if(p.expected)q.answer.explanation=String(p.expected).slice(0,5000);
   if(it.points)q.points=Number(it.points)||q.points;
   if(it.discipline)q.disciplineId=it.discipline;
   if(it.categoryId)q.categoryId=it.categoryId;
   q.requestInfo={requestId:request.id,itemId:it.id,from:request.inviteName||''};
   questions.push(q);
  }
 }
 return {questions,assets};
}
