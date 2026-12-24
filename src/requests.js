// Pedidos de questões a outros professores: regras usadas pelo editor e pela página do convidado.
//
// Pedido (question_requests): { id, docTitle, items:[Item], message, due, status, submission }
//   Item: { id, discipline, course, year, count, type:'multiple_choice'|'essay'|'any', points, categoryId, notes }
// Envio (submission): { version:1, items:[{ itemId, questions:[Q] }], images:{ ref:{url,width,height,name} } }
//   Q: { type, statement, images:[ref], options:[{text, correct, image}], expected }
import {question,option,block,id} from './models.js';
import {esc,safeImage} from './util.js';
import {parseQuestions} from './paste.js';

export const REQUEST_TYPES={multiple_choice:'Múltipla escolha',essay:'Discursiva',any:'Qualquer tipo'};
export const STATUS={open:'Aguardando',submitted:'Recebido',reviewed:'Em revisão',correction:'Correção pedida',imported:'Finalizado',cancelled:'Cancelado'};
// Situação de cada questão enviada (campo review do pedido, por chave da questão).
export const Q_STATUS={pending:'Para revisar',resubmitted:'Corrigida',approved:'Aprovada',rejected:'Rejeitada',correction:'Correção pedida',imported:'Importada'};
// Chave estável da questão: o id dado pela página do convidado (ou item:posição, nos envios antigos).
export const questionKey=(q,itemId,index)=>q?.id||itemId+':'+index;
// Todas as questões de um envio, com a chave e o item de origem.
export function sentQuestions(request){
 const out=[];
 for(const s of request?.submission?.items||[])(s.questions||[]).forEach((q,i)=>out.push({key:questionKey(q,s.itemId,i),itemId:s.itemId,index:i,q}));
 return out;
}
export const reviewOf=(request,key)=>request?.review?.[key]?.status||'pending';
// Situação do pedido a partir da revisão das questões (a página do convidado só destrava o que foi devolvido).
export function statusAfterReview(request){
 const states=sentQuestions(request).map(x=>reviewOf(request,x.key));
 if(!states.length)return request.status;
 if(states.some(s=>s==='correction'))return 'correction';
 if(states.every(s=>s==='imported'||s==='rejected'))return 'imported';
 if(states.some(s=>s==='pending'||s==='resubmitted'))return 'submitted';
 return 'reviewed';
}
// Versão anterior de uma questão (a mais recente do histórico em que ela era diferente).
export function previousVersion(request,key){
 const now=JSON.stringify(sentQuestions(request).find(x=>x.key===key)?.q);
 for(const h of [...(request?.history||[])].reverse()){
  const old=sentQuestions({submission:h.submission}).find(x=>x.key===key);
  if(old&&JSON.stringify(old.q)!==now)return {at:h.at,q:old.q,images:h.submission?.images||{}};
 }
 return null;
}
// E-mail avisando que há questões devolvidas para correção.
export function correctionMail({name,email},request,link){
 const first=String(name||'').trim().split(/\s+/)[0]||'';
 const back=sentQuestions(request).filter(x=>reviewOf(request,x.key)==='correction');
 const items=new Map((request.items||[]).map(it=>[it.id,it]));
 const lines=['Olá'+(first?', '+first:'')+'!','','Obrigado pelas questões para “'+(request.docTitle||request.doc_title||'a avaliação')+'”. Pedi uma correção em '+(back.length===1?'uma delas':back.length+' delas')+':',''];
 for(const x of back){
  const it=items.get(x.itemId);
  lines.push('• Questão '+(x.index+1)+(it?' de '+(it.discipline||'')+(it.course?' – '+it.course:''):'')+': '+(request.review?.[x.key]?.note||'veja a observação no link'));
 }
 lines.push('','As outras questões continuam como estão. Pelo mesmo link, só as devolvidas ficam abertas para edição:','',link,'','Obrigado!');
 const subject='Correção de questões – '+(request.docTitle||request.doc_title||'');
 return {subject,body:lines.join('\n'),mailto:'mailto:'+encodeURIComponent(email||'')+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(lines.join('\n'))};
}
const LETTERS='ABCDEFGH';

// ---------- Formatação e equações escritas pelo convidado ----------
// **negrito**, _itálico_, ^sobrescrito^, ~subscrito~, $equação no meio do texto$ e, numa linha só,
// $$equação centralizada$$. Vira o mesmo formato do editor (HTML simples com <b>, <i>, <sup>, <sub>
// e a equação entre $...$; a equação centralizada vira um bloco de equação).
const PB='\u0001',PE='\u0002';
// O leitor de "colar questões" usa * no fim da alternativa para marcar a correta: protege o **negrito**.
export function parseMarked(text){
 const back=t=>String(t||'').replace(/\u0001/g,'**').replace(/\u0002/g,'**');
 return parseQuestions(String(text||'').replace(/\*\*([^*\n]+?)\*\*/g,PB+'$1'+PE))
  .map(q=>({...q,statement:back(q.statement),options:q.options.map(o=>({...o,text:back(o.text)}))}));
}
function formatPlain(t){
 return esc(t)
  .replace(/\*\*([^*\n]+?)\*\*/g,'<b>$1</b>')
  .replace(/(^|[\s(\[{"'“])_([^_\n]*?[^_\s])_(?=$|[\s.,;:!?)\]}"'”])/g,'$1<i>$2</i>')
  .replace(/\^([^\^\s][^\^\n]{0,40}?)\^/g,'<sup>$1</sup>')
  .replace(/~([^~\s][^~\n]{0,40}?)~/g,'<sub>$1</sub>')
  .replace(/\r?\n/g,'<br>');
}
// Texto de uma linha ou parágrafo → formato do editor (equações $...$ ficam como estão, escapadas).
export function inlineRich(text){
 return String(text||'').replace(/\$\$([^$\n]+)\$\$/g,'$$$1$$').split(/(\$[^$\n]+\$)/g)
  .map((p,i)=>i%2?'$'+esc(p.slice(1,-1))+'$':formatPlain(p)).join('');
}
// Enunciado → blocos: texto formatado e, para linhas $$...$$, blocos de equação.
export function statementBlocks(text){
 const out=[];let buf=[];
 const flush=()=>{const t=buf.join('\n').replace(/^\n+|\n+$/g,'');if(t)out.push({type:'text',content:inlineRich(t)});buf=[];};
 for(const line of String(text||'').split(/\r?\n/)){
  const m=line.match(/^\s*\$\$(.+)\$\$\s*$/);
  if(m){flush();out.push({type:'math',content:m[1].trim()});}else buf.push(line);
 }
 flush();
 return out;
}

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
 const where=[it.course,it.year].filter(Boolean).join(' · ');
 return what+' de '+(it.discipline||'disciplina a combinar')+(where?' – '+where:'')+(it.points?', '+String(it.points).replace('.',',')+' pt cada':'');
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
 const total=open.reduce((a,r)=>a+(r.items||[]).reduce((b,it)=>b+(Number(it.count)||0),0),0);
 if(total)lines.push('','Total: '+plural(total,'questão','questões')+'.');
 lines.push('','Pelo link abaixo você vê os pedidos, escreve ou cola as questões (com imagens, se precisar) e envia quando terminar. O link é individual e não exige cadastro nem senha:','',link,'','Por favor, não repasse o link.','','Obrigado!'+(from?'\n'+from:''));
 const subject='Pedido de questões'+(open.length===1?' – '+(open[0].docTitle||''):'');
 return {subject,body:lines.join('\n'),mailto:'mailto:'+encodeURIComponent(email||'')+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(lines.join('\n'))};
}

// Os mesmos pedidos, para o convite em formato de cartão (invite-card.js).
export function inviteData({name},requests){
 const open=requests.filter(r=>r.status==='open'||r.status==='submitted'),items=r=>r.items||[];
 return {name,title:open.length===1?open[0].docTitle||'Avaliação':'',total:open.reduce((a,r)=>a+items(r).reduce((b,it)=>b+(Number(it.count)||0),0),0),dues:open.map(r=>r.due),
  cards:open.map(r=>({title:r.docTitle||'Avaliação',note:r.message||'',rows:items(r).map(it=>({year:it.year||'',discipline:it.discipline||'Disciplina a combinar',count:Number(it.count)||1,
   detail:[it.course,it.type&&it.type!=='any'?REQUEST_TYPES[it.type]||it.type:'',it.points?String(it.points).replace('.',',')+' pt cada':'',it.notes].filter(Boolean).join(' · ')}))}))};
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

// Envio com as edições do editor (review[chave].edited) no lugar das questões originais.
// O original continua guardado em submission; só a cópia usada para revisar e importar muda.
export function withEdits(request){
 const sub=structuredClone(request?.submission||{items:[]});
 for(const s of sub.items||[])(s.questions||[]).forEach((q,i)=>{
  const ed=request?.review?.[questionKey(q,s.itemId,i)]?.edited;
  if(ed)s.questions[i]={...ed,id:q.id};
 });
 return sub;
}
// Questão do envio → texto no formato de colar questões (alternativa correta com *), para editar.
export const sentQuestionText=q=>'1) '+(q.statement||'')+(q.options||[]).map((o,k)=>'\n'+'abcdefgh'[k]+') '+(o.text||'')+(o.correct?' *':'')).join('');
// Texto editado → questão do envio. Imagens e resposta esperada continuam as da questão original.
export function editedQuestion(original,text){
 const p=parseMarked(text)[0];
 if(!p)return null;
 const options=(p.options||[]).map((o,k)=>({text:o.text,correct:!!o.correct,image:original?.options?.[k]?.image||null}));
 return {type:options.length?(options.filter(o=>o.correct).length>1?'multiple_response':'multiple_choice'):'essay',statement:p.statement,images:[...(original?.images||[])],options,expected:original?.expected||''};
}
// Converte o envio em questões do editor. Todo texto vindo do convidado entra como texto puro.
export function submissionToEditor(request,submission,{only=null}={}){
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
  const questions=[];
 for(const it of request.items||[]){
  const sent=(submission?.items||[]).find(s=>s.itemId===it.id)?.questions||[];
  for(const [index,p] of sent.slice(0,50).entries()){
   const key=questionKey(p,it.id,index);
   if(only&&!only.includes(key))continue;
   const type=['multiple_choice','multiple_response','true_false','essay'].includes(p.type)?p.type:'multiple_choice';
   const q=question(type==='true_false'?'multiple_choice':type,'');
   const parts=statementBlocks(String(p.statement||'').slice(0,20000));
   q.statement=parts.length?parts.map(b=>b.type==='math'?{...block('math',b.content),inline:false}:block('text',b.content)):[block('text','')];
   for(const ref of (p.images||[]).slice(0,10)){const a=asset(ref);if(a)q.statement.push(imageBlock(a,false));}
   if(type!=='essay'){
    q.options=(p.options||[]).slice(0,LETTERS.length).map(o=>{
     const opt=option(inlineRich(String(o.text||'').slice(0,5000)));
     const a=asset(o.image);if(a)opt.content.push(imageBlock(a,true));
     return opt;
    });
    q.answer.correctOptionIds=q.options.filter((_,i)=>p.options[i]?.correct).map(o=>o.id);
   }
   if(p.expected)q.answer.explanation=String(p.expected).slice(0,5000);
   if(it.points)q.points=Number(it.points)||q.points;
   if(it.discipline)q.disciplineId=it.discipline;
   if(it.categoryId)q.categoryId=it.categoryId;
   q.requestInfo={requestId:request.id,itemId:it.id,key,from:request.inviteName||''};
   // Autoria: quem escreveu a questão (fica nas propriedades da questão, não sai na prova).
   if(request.inviteName||request.inviteEmail)q.author={name:request.inviteName||'',email:request.inviteEmail||'',at:request.submittedAt||null};
   questions.push(q);
  }
 }
 return {questions,assets};
}

// Situação do convite de uma pessoa (para o editor).
export const INVITE_STATUS={created:'Criado',sent:'Enviado',accessed:'Acessado',editing:'Em elaboração',done:'Concluído',expired:'Expirado',revoked:'Revogado'};
export function inviteStatus(inv,requests,today=new Date().toISOString().slice(0,10)){
 if(!inv)return 'created';
 if(inv.active===false)return 'revoked';
 if(inv.expires_at&&String(inv.expires_at).slice(0,10)<today)return 'expired';
 const mine=(requests||[]).filter(r=>r.invite_token===inv.token&&r.status!=='cancelled');
 if(mine.length&&mine.every(r=>r.status!=='open'&&r.status!=='correction'))return 'done';
 if(inv.editing_at)return 'editing';
 if(inv.first_access_at)return 'accessed';
 if(inv.sent_at)return 'sent';
 return 'created';
}
