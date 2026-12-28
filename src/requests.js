// Pedidos de questões a outros professores: regras usadas pelo editor e pela página do convidado.
//
// Pedido (question_requests): { id, docTitle, items:[Item], message, due, status, submission }
//   Item: { id, discipline, course, year, classes:[{name,shift}], modality:'recovery' (ausente = prova regular), count, type:'multiple_choice'|'essay' ('any' só em pedidos antigos), categoryId, notes }
// Envio (submission): { version:1, items:[{ itemId, questions:[Q] }], images:{ ref:{url,width,height,name} } }
//   Q: { type, statement, images:[ref], options:[{text, correct, image}], expected, rich }
import {extraText,isExtra,splitExtra} from './extra-requests.js';
import {dayOf} from './clock.js';
import {byClassName,byName} from './class-order.js';
import {esc,safeImage} from './util.js';
import {parseQuestions} from './paste.js';
import {blankContent,contentFrom,toEditorQuestion} from './question-text.js';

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
  .replace(/(^|[^_])__([^_\s\n](?:[^_\n]*[^_\s\n])?)__(?!_)/g,'$1<u>$2</u>')// lacunas (______) ficam como estão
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
// Turmas de uma linha e as linhas que são o mesmo pedido em turmas diferentes (uma linha por turma: request-classes.js).
export const isRecovery=it=>it?.modality==='recovery';
const plainNames=it=>(it?.classes||[]).map(c=>c.name).sort(byName);
export const classNames=it=>plainNames(it).map(n=>n+(isRecovery(it)?' (recuperação)':''));
// Questões de cada turma, somando disciplinas, prova regular e recuperação: {turma: quantas}. O tamanho é o número de turmas.
export function classTotals(items){
 const by=new Map();
 for(const it of items)for(const c of it.classes||[]){const k=[c.name,c.shift||''].join('|');by.set(k,(by.get(k)||0)+(Number(it.count)||1));}
 return by;
}
const listText=l=>l.length>1?l.slice(0,-1).join(', ')+' e '+l.at(-1):l[0]||'';
// Em cada disciplina (curso e ano), a prova regular vem antes da recuperação. As disciplinas ficam na ordem em que aparecem.
export function regularFirst(list,itemOf=x=>x,extra=()=>''){
 const at=new Map(),place=x=>{const it=itemOf(x),k=JSON.stringify([extra(x),it.discipline,it.course,it.year].map(v=>String(v??'').trim().toLowerCase()));if(!at.has(k))at.set(k,at.size);return at.get(k);};
 return list.map(x=>({x,p:place(x),r:isRecovery(itemOf(x))?1:0})).sort((a,b)=>a.p-b.p||a.r-b.r).map(o=>o.x);
}
export function groupItems(items){
 const by=new Map();
 for(const it of items||[]){
  const several=(it.classes||[]).length!==1,k=several?'#'+it.id:JSON.stringify([it.discipline,it.course,it.year,it.type,it.notes,it.categoryId,it.count,it.modality,isExtra(it),splitExtra(it).lack].map(x=>String(x??'')));
  if(!by.has(k))by.set(k,{...it,items:[],total:0});
  const g=by.get(k);g.items.push(it);g.total+=Number(it.count)||1;if(isExtra(it))g.replaces=g.items.reduce((n,x)=>n+splitExtra(x).lack,0);
 }
 return regularFirst([...by.values()]).map(g=>({...g,items:g.items.sort((a,b)=>byName(a.classes?.[0]?.name,b.classes?.[0]?.name)),classes:g.items.flatMap(it=>it.classes||[]).sort(byClassName)}));
}
// Linhas do pedido na ordem de exibição: por disciplina pedida, turmas em ordem alfabética.
export const orderedItems=items=>groupItems(items).flatMap(g=>g.items);
// "3 para cada turma: 3M1SER e 3V1SER"; linha única com várias turmas: "para as turmas …".
export function classText(g){
 const names=plainNames(g),end=isRecovery(g)?' (recuperação)':'';if(!names.length)return end&&'recuperação';
 return (names.length===1?'turma '+names[0]:g.items.length>1?(Number(g.count)||1)+' para cada turma: '+listText(names):'para as turmas '+listText(names))+end;
}
const groupLabel=g=>itemLabel({...g,count:g.total,classes:[],modality:''})+(classText(g)?' ('+classText(g)+')':'');
export const requestLabels=items=>groupItems(items).map(groupLabel);
// A mesma questão (conteúdo igual) usada em mais de uma turma.
const sentPrint=q=>JSON.stringify([q.type==='essay',q.statement||'',q.images||[],(q.options||[]).map(o=>[o.text||'',o.image||null,!!o.correct])]);
export const sameSent=(a,b)=>sentPrint(a)===sentPrint(b);
// Questão repetida em outra turma do mesmo pedido: {chave: {key, item}} da primeira igual a ela.
export function repeatedIn(request,submission=request.submission){
 const seen=new Map(),out={};
 for(const {key,q,itemId} of sentQuestions({...request,submission})){
  const p=sentPrint(q),first=seen.get(p);
  if(!first)seen.set(p,{key,itemId});
  else if(first.itemId!==itemId)out[key]={key:first.key,item:(request.items||[]).find(it=>it.id===first.itemId)};
 }
 return out;
}
// Pontos não fazem parte do pedido: são definidos na prova, no editor.
export function itemLabel(it){
 const what=(isExtra(it)?splitExtra(it).lack?'questões: '+extraText([it]):plural(Number(it.count)||1,'questão adicional','questões adicionais'):plural(Number(it.count)||1,'questão','questões'))+(it.type&&it.type!=='any'?' ('+(REQUEST_TYPES[it.type]||it.type).toLowerCase()+')':'');
 const where=[[it.course,it.year].filter(Boolean).join(' · '),classNames(it).join(', ')||(isRecovery(it)?'recuperação':'')].filter(Boolean).join(' – ');
 return what+' de '+(it.discipline||'disciplina a combinar')+(where?' – '+where:'');
}
export const dateBR=iso=>{if(!iso)return '';const [y,m,d]=String(iso).slice(0,10).split('-');return d+'/'+m+'/'+y;};

// Pedido ainda não avisado: criado depois do último envio do convite (ou o convite nunca foi enviado).
export const pendingSend=(r,inv)=>r.status==='open'&&(!inv?.sent_at||String(r.created_at||'')>String(inv.sent_at));
const hasExtra=r=>(r.items||[]).some(isExtra);
// O que vai no e-mail. Pedido novo: só ele, sem repetir o que a pessoa já sabe. Com questões adicionais, também fica de fora
// o pedido comum que ela já viu ao abrir o link. Nada novo: é um lembrete, com tudo o que falta. Nada em aberto: o que já foi enviado.
// Pedido anterior deixado de fora: vai junto só o que foi marcado para pedir de novo, again(pedido, linha). left: os de fora.
function mailRequests(requests,inv,again=()=>false){
 const open=requests.filter(r=>r.status==='open'),fresh=open.filter(r=>pendingSend(r,inv));
 if(!open.length)return {list:requests.filter(r=>r.status==='submitted'),left:[],reminder:false};
 if(!fresh.length)return {list:open,left:[],reminder:true};
 const seen=r=>Boolean(inv?.last_access_at&&r.created_at&&String(r.created_at)<=String(inv.last_access_at));
 const list=fresh.some(hasExtra)?fresh.filter(r=>hasExtra(r)||!seen(r)):fresh,left=open.filter(r=>!list.includes(r));
 return {list:[...list,...left.map(r=>({...r,before:true,items:(r.items||[]).filter(it=>again(r,it))})).filter(r=>r.items.length)],left,reminder:false};
}
// Pedidos não atendidos, para decidir antes do aviso: no lembrete, todos os em aberto; com pedido novo, os que ficam de fora.
export function leftOut(requests,inv){const x=mailRequests(requests,inv);return {list:x.reminder?x.list:x.left,reminder:x.reminder};}
const sumCount=list=>list.reduce((a,r)=>a+(r.items||[]).reduce((b,it)=>b+(Number(it.count)||0),0),0);
// As questões vão separadas: as que faltam do pedido anterior ('lack'), as de um pedido novo ('new') e as adicionais ('extra').
// Uma linha adicional pode ter das duas; no lembrete, o pedido comum que ela não entregou também é o que falta.
const KIND_ORDER=['lack','new','extra'];
export const KIND_TITLE={lack:'Faltam do pedido anterior',new:'Pedido novo',extra:'Questões adicionais'};
const kindsOf=(it,reminder,before)=>{if(before)return [['lack',Number(it.count)||1]];if(!isExtra(it))return [[reminder?'lack':'new',Number(it.count)||1]];const {lack,more}=splitExtra(it);return [['lack',lack],['extra',more]].filter(x=>x[1]);};
const countKinds=cards=>{const n={lack:0,new:0,extra:0};for(const c of cards)for(const r of c.rows)n[r.kind]+=r.count;return n;};
// Um quadro por avaliação, mesmo com vários pedidos dela: em cada disciplina (curso, ano e tipo), uma linha por turma.
function mailCards(list,reminder){
 const cards=new Map();
 for(const r of list){
  const title=r.docTitle||'Avaliação';if(!cards.has(title))cards.set(title,{title,notes:[],rows:new Map(),dues:new Set()});
  const c=cards.get(title),due=r.due||'';c.dues.add(due);if(r.message&&!c.notes.includes(r.message))c.notes.push(r.message);
  for(const it of r.items||[])for(const [kind,n] of kindsOf(it,reminder,r.before)){
   const k=JSON.stringify([kind,...[it.discipline,it.course,it.year,it.type].map(v=>String(v??'').trim().toLowerCase())]);
   if(!c.rows.has(k))c.rows.set(k,{kind,discipline:it.discipline||'Disciplina a combinar',where:[it.course,it.year,it.type&&it.type!=='any'?REQUEST_TYPES[it.type]||it.type:''].filter(Boolean).join(' · '),count:0,lines:[]});
   const row=c.rows.get(k),classes=[...(it.classes||[])].sort(byClassName),recovery=isRecovery(it),notes=it.notes||'',same=x=>JSON.stringify([x.classes.map(y=>y.name),x.recovery,x.notes,x.due]);
   const line={classes,recovery,notes,due,count:n},old=row.lines.find(x=>same(x)===same(line));
   row.count+=n;if(old)old.count+=n;else row.lines.push(line);
  }
 }
 return [...cards.values()].map(c=>({title:c.title,note:c.notes.join('\n'),due:c.dues.size===1?[...c.dues][0]:'',rows:[...c.rows.values()].sort((a,b)=>KIND_ORDER.indexOf(a.kind)-KIND_ORDER.indexOf(b.kind)).map(r=>({...r,
  lines:r.lines.sort((a,b)=>a.recovery-b.recovery||byName(a.classes[0]?.name,b.classes[0]?.name)).map(x=>({...x,due:c.dues.size>1?x.due:''}))}))}));
}
// Texto do e-mail, com as mesmas informações do cartão. inv: convite da pessoa (nome, e-mail, último aviso e último acesso).
export function inviteMail(inv,requests,link,from='',picked){
 const {name,email}=inv,{list,reminder}=mailRequests(requests,inv,picked),cards=mailCards(list,reminder),total=sumCount(list),kinds=countKinds(cards),mixed=Object.values(kinds).filter(Boolean).length>1,again=!reminder&&!kinds.new&&total>0,extra=again&&!kinds.lack;
 const first=String(name||'').trim().split(/\s+/)[0]||'',many=n=>plural(n,'questão','questões');
 const lines=['Olá'+(first?', '+first:'')+'!','',reminder?'Passando para lembrar: ainda faltam questões para as avaliações abaixo:':extra?'Preciso de questões adicionais, além das que já tinham sido pedidas, para as avaliações abaixo:':again?(kinds.lack===1?'Falta 1 questão':'Faltam '+kinds.lack+' questões')+' do pedido anterior'+(kinds.extra?', e preciso de mais '+plural(kinds.extra,'questão adicional','questões adicionais'):'')+':':'Gostaria da sua ajuda com questões para as avaliações abaixo:',''];
 for(const c of cards){
  lines.push('• '+c.title+(c.due?' (até '+dateBR(c.due)+')':''));
  let kind='';
  for(const r of c.rows){
   if(mixed&&r.kind!==kind)lines.push('   '+KIND_TITLE[kind=r.kind].toUpperCase());
   lines.push('   '+r.discipline+(r.where?' – '+r.where:''));
   for(const x of r.lines)lines.push('   – '+[x.classes.map(y=>y.name).join(', '),x.recovery?'recuperação':''].filter(Boolean).join(', ').replace(/(.)$/,'$1: ')+many(x.count)+(x.due?' (até '+dateBR(x.due)+')':'')+(x.notes?'. '+x.notes:''));
  }
  if(c.note)lines.push('   '+c.note);
 }
 if(total)lines.push('','Total: '+(extra?plural(total,'questão adicional','questões adicionais'):many(total))+'.');
 lines.push('','Pelo link abaixo você vê os pedidos, escreve ou cola as questões (com imagens, se precisar) e envia quando terminar. O link é individual e não exige cadastro nem senha:','',link,'','Por favor, não repasse o link.','','Obrigado!'+(from?'\n'+from:''));
 const subject=(reminder?'Lembrete: questões pendentes':extra?'Questões adicionais':again?'Questões que faltam'+(kinds.extra?' e adicionais':''):'Pedido de questões')+(cards.length===1?' – '+cards[0].title:'');
 return {subject,body:lines.join('\n'),mailto:'mailto:'+encodeURIComponent(email||'')+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(lines.join('\n'))};
}
// Os mesmos pedidos, para o convite em formato de cartão (invite-card.js).
export function inviteData(inv,requests,again){
 const {list,reminder}=mailRequests(requests,inv,again),cards=mailCards(list,reminder);
 return {name:inv.name,kinds:countKinds(cards),reminder,title:cards.length===1?cards[0].title:'',total:sumCount(list),dues:list.map(r=>r.due),cards};
}

// O tipo é o do pedido, não o do texto: na discursiva, "a) … b) …" são itens do enunciado; na de múltipla escolha, faltam alternativas.
export function asType(q,type){
 if(type==='essay')return {...q,type,statement:[q.statement,...(q.options||[]).map((o,k)=>'abcdefgh'[k]+') '+(o.text||''))].filter(Boolean).join('\n'),options:[]};
 return type==='multiple_choice'&&q.type==='essay'?{...q,type}:q;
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
// barred(q,item): motivo para a questão não contar (ex.: cópia de uma excluída da prova), ou ''.
export function checkItem(item,questions,barred=()=>''){
 const want=Math.max(1,Number(item.count)||1),have=(questions||[]).length;
 const perQuestion=(questions||[]).map(q=>[barred(q,item),...checkQuestion(q,item.type)].filter(Boolean));
 const missing=Math.max(0,want-have),extra=Math.max(0,have-want);
 const ok=!missing&&!extra&&perQuestion.every(p=>!p.length);
 return {ok,want,have,missing,extra,perQuestion};
}
export function checkSubmission(request,submission,barred){
 const by=new Map((submission?.items||[]).map(s=>[s.itemId,s.questions||[]]));
 const items=orderedItems(request.items).map(it=>({item:it,...checkItem(it,by.get(it.id),barred)}));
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
export function editedQuestion(original,text,type=''){
 const p=parseMarked(text)[0];
 if(!p)return null;
 const options=(p.options||[]).map((o,k)=>({text:o.text,correct:!!o.correct,image:original?.options?.[k]?.image||null}));
 return asType({type:options.length?(options.filter(o=>o.correct).length>1?'multiple_response':'multiple_choice'):'essay',statement:p.statement,images:[...(original?.images||[])],options,expected:original?.expected||'',...(original?.rich?{rich:original.rich}:{})},type);
}
// ---------- Questão do envio ↔ questão do editor ----------
// No envio, o texto fica sem as imagens (images: códigos) e a formatação que o texto não mostra vai em rich (veja question-text.js),
// com image: código. Assim quem só lê o texto continua entendendo a questão.
const richBlocks=r=>[...(Array.isArray(r?.statement)?r.statement:[]),...(Array.isArray(r?.options)?r.options.flat():[])];
export const imageRefs=q=>[...new Set([...(q.images||[]),...(q.options||[]).map(o=>o.image),...richBlocks(q.rich).map(b=>b?.image)].filter(Boolean))];
export function sentToEditor(p,pics={}){
 const images={},several=p.type==='multiple_response';
 for(const ref of imageRefs(p).slice(0,30)){const url=safeImage(pics[ref]?.url);if(url&&!url.startsWith('data:image/svg'))images[ref]={url,width:pics[ref].width,height:pics[ref].height};}
 const mark=ref=>images[ref]?['!['+ref+']']:[];
 const {question:q,assets}=toEditorQuestion({type:p.type==='essay'?'essay':'multiple_choice',images,rich:p.rich,expected:p.expected,
  statement:[p.statement,...(p.images||[]).slice(0,10).flatMap(mark)].filter(Boolean).join('\n'),
  options:p.type==='essay'?[]:(p.options||[]).map(o=>({text:[o.text,...mark(o.image)].filter(Boolean).join('\n'),correct:Boolean(o.correct)}))},{},{loose:true});
 if(several)q.type='multiple_response';
 for(const b of [...q.statement,...q.options.flatMap(o=>o.content)])if(b.type==='image'&&images[b.alt])b.alt='';
 return {question:q,assets:assets.map(a=>({...a,ref:a.name,name:String(pics[a.name]?.name||'imagem').slice(0,80)}))};
}
export function sentToContent(p,pics={}){const {question:q,assets}=sentToEditor(p,pics);return contentFrom(q,assets,blankContent({type:q.type}));}
// refOf(nome,imagem) devolve o código da imagem no envio.
export function sentFromContent(content,refOf){
 const made=toEditorQuestion(content),c=contentFrom(made.question,made.assets,content),line=/^\s*!\[([^\]\n]+)\]\s*$/;
 const ref=name=>refOf(name,c.images[name]),split=t=>{const l=String(t||'').split('\n');return {text:l.filter(x=>!line.test(x)).join('\n').trim(),images:l.map(x=>x.match(line)?.[1]).filter(Boolean).map(ref)};};
 const coded=l=>l.map(b=>b.type==='image'?{...b,image:ref(b.image)}:b),head=split(c.statement);
 const options=c.type==='essay'?[]:c.options.map(o=>{const x=split(o.text);return {text:x.text,correct:o.correct,image:x.images[0]||null};});
 return {type:c.type==='essay'?'essay':options.filter(o=>o.correct).length>1?'multiple_response':'multiple_choice',statement:head.text,images:head.images,options,expected:c.expected||'',
  rich:{...c.rich,statement:coded(c.rich.statement),...(c.rich.options?{options:c.rich.options.map(coded)}:{})}};
}
// Converte o envio em questões do editor. Todo texto vindo do convidado entra como texto puro.
export function submissionToEditor(request,submission,{only=null}={}){
 const pics=submission?.images||{},assets=[],made=new Map(),questions=[];
 for(const it of request.items||[]){
  const sent=(submission?.items||[]).find(s=>s.itemId===it.id)?.questions||[];
  for(const [index,p] of sent.slice(0,50).entries()){
   const key=questionKey(p,it.id,index);
   if(only&&!only.includes(key))continue;
   const {question:q,assets:own}=sentToEditor(p,pics),same=new Map();
   for(const {ref,...a} of own){if(!made.has(ref)){made.set(ref,a);assets.push(a);}same.set(a.id,made.get(ref).id);}
   for(const b of [...q.statement,...q.options.flatMap(o=>o.content)])if(b.type==='image')b.assetId=same.get(b.assetId);
   if(it.discipline)q.disciplineId=it.discipline;
   if(it.categoryId)q.categoryId=it.categoryId;
   q.requestInfo={requestId:request.id,itemId:it.id,key,from:request.inviteName||'',...(it.classes?.length?{classes:classNames(it)}:{})};
   // Autoria: quem escreveu a questão (fica nas propriedades da questão, não sai na prova).
   if(request.inviteName||request.inviteEmail)q.author={name:request.inviteName||'',email:request.inviteEmail||'',at:request.submittedAt||null};
   questions.push(q);
  }
 }
 return {questions,assets};
}

// Situação do convite de uma pessoa (para o editor).
export const INVITE_STATUS={created:'Criado',sent:'Enviado',accessed:'Acessado',editing:'Em elaboração',done:'Concluído',expired:'Expirado',revoked:'Revogado'};
export function inviteStatus(inv,requests,today=dayOf()){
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
