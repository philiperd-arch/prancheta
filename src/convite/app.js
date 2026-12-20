// Página do convidado: a pessoa abre o link pessoal (convite.html#chave), vê os pedidos de questões
// de todas as provas, escreve ou cola as questões, marca o gabarito, põe imagens e envia.
// Não há conta: o servidor só aceita leitura e envio pelas funções que conferem a chave.
import './convite.css';
import cloudConfig from '../cloud-config.js';
import {publicRpc} from '../cloud.js';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import {STATUS,Q_STATUS,itemLabel,dateBR,checkItem,checkQuestion,checkSubmission,questionKey,reviewOf,parseMarked,inlineRich,statementBlocks} from '../requests.js';

const app=document.getElementById('app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LETTERS='ABCDEFGH';
const token=decodeURIComponent(location.hash.slice(1)).trim();
let invite=null,drafts={},images={},error='',busy={},sentMsg={},sendingAll=false,allMsg='',touched=false;
// Cartão escolhido (pedido e linha) e o quadro "Colar questão em texto" de cada linha.
let current=null,compose={};

// ---------- Formatação e equações na prévia (o mesmo formato que vai para a prova) ----------
const unTex=t=>t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
const tex=(t,display)=>katex.renderToString(t,{throwOnError:false,displayMode:display});
const storedHtml=stored=>String(stored).split(/(\$[^$\n]+\$)/g).map((p,i)=>i%2?tex(unTex(p.slice(1,-1)),false):p).join('');
const richInline=t=>storedHtml(inlineRich(t));
const richBlock=t=>statementBlocks(t).map(b=>b.type==='math'?'<div class="eq">'+tex(b.content,true)+'</div>':'<div>'+storedHtml(b.content)+'</div>').join('');
const FORMATS=[['b','<b>N</b>','Negrito: **texto**','**','**','texto'],['i','<i>I</i>','Itálico: _texto_','_','_','texto'],['sup','x²','Sobrescrito: x^2^','^','^','2'],['sub','x₂','Subscrito: H~2~O','~','~','2'],
 ['eq','∑ Equação','Equação no meio do texto: $V = R \\cdot I$','$','$','V = R \\cdot I'],['eqblock','∑ Equação em linha própria','Equação centralizada: $$P = V \\cdot I$$','\n$$','$$\n','P = V \\cdot I']];
const toolbar=()=>'<div class="fmt" role="toolbar" aria-label="Formatação">'+FORMATS.map(([k,label,title])=>'<button type="button" data-act="fmt" data-fmt="'+k+'" title="'+esc(title)+'">'+label+'</button>').join('')+'</div>';
function applyFormat(textarea,kind){
 const f=FORMATS.find(x=>x[0]===kind);if(!f)return;
 const [, , ,open,close,sample]=f;
 const a=textarea.selectionStart,b=textarea.selectionEnd,v=textarea.value,sel=v.slice(a,b)||sample;
 textarea.value=v.slice(0,a)+open+sel+close+v.slice(b);
 textarea.focus();textarea.setSelectionRange(a+open.length,a+open.length+sel.length);
 textarea.dispatchEvent(new Event('input',{bubbles:true}));
}

// ---------- Rascunho no próprio navegador (IndexedDB: cabe imagem) ----------
const idb=new Promise(ok=>{
 try{const r=indexedDB.open('prancheta-convite',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts');r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null);}catch{ok(null);}
});
async function loadDraft(){
 const db=await idb;if(!db)return null;
 return new Promise(ok=>{const t=db.transaction('drafts').objectStore('drafts').get(token);t.onsuccess=()=>ok(t.result||null);t.onerror=()=>ok(null);});
}
let saveTimer=null;
function saveDraft(){
 clearTimeout(saveTimer);
 saveTimer=setTimeout(async()=>{const db=await idb;if(!db)return;try{db.transaction('drafts','readwrite').objectStore('drafts').put({drafts,images,compose},token);}catch{}},400);
 pushProgress();
}
// O professor que pediu acompanha quantas questões já estão prontas (sem ver o conteúdo antes do envio).
let progTimer=null,lastProg='';
function pushProgress(){
 clearTimeout(progTimer);
 progTimer=setTimeout(()=>{
  if(!invite)return;
  const out={};
  for(const r of openRequests()){const p=requestProgress(r);out[r.id]=Object.fromEntries(p.items.map(x=>[x.item.id,x.done]));}
  const json=JSON.stringify(out);
  if(json===lastProg||json==='{}')return;
  lastProg=json;
  publicRpc(cloudConfig,'invite_progress',{p_token:token,p_progress:out}).catch(()=>{lastProg='';});
 },2500);
}

// ---------- Questões de um item: texto reconhecido + gabarito, imagens e resposta esperada ----------
const blankDraft=()=>({text:'',answers:{},pics:{},expected:{},ids:{}});
const newQid=()=>'q'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const draftOf=(rid,iid)=>((drafts[rid]??={})[iid]??=blankDraft());
function questionsOf(rid,iid){
 const d=draftOf(rid,iid);
 return parseMarked(d.text).map((p,i)=>{
  const pics=d.pics[i]||{};
  const options=p.options.map((o,k)=>({text:o.text,correct:d.answers[i]!=null?d.answers[i]===k:o.correct,image:pics.opt?.[k]||null}));
  const type=!options.length?'essay':p.type==='multiple_response'&&d.answers[i]!=null?'multiple_choice':p.type;
  const q={type,statement:p.statement,images:[...(pics.st||[])],options,expected:d.expected[i]||''};
  if(d.ids?.[i])q.id=d.ids[i];
  return q;
 });
}
function submissionOf(r,{final=false}={}){
 // No envio, cada questão ganha um código fixo: é por ele que o editor aprova, rejeita ou devolve.
 if(final)for(const it of r.items||[]){const d=draftOf(r.id,it.id);d.ids??={};questionsOf(r.id,it.id).forEach((_,i)=>{d.ids[i]??=newQid();});}
 const items=(r.items||[]).map(it=>({itemId:it.id,questions:questionsOf(r.id,it.id)}));
 const used={};
 for(const it of items)for(const q of it.questions){for(const ref of q.images)used[ref]=images[ref];for(const o of q.options)if(o.image)used[o.image]=images[o.image];}
 for(const k of Object.keys(used))if(!used[k])delete used[k];
 return {version:1,items,images:used};
}
// Questão já enviada → texto para o quadro de correção (o mesmo formato de colar questões).
const questionText=(q,marks=false)=>(q.statement||'')+(q.options||[]).map((o,k)=>'\n'+'abcdefgh'[k]+') '+o.text+(marks&&o.correct?' *':'')).join('');
// Tira uma questão do quadro: o texto das outras é refeito e as marcações (gabarito, imagens) acompanham.
function setQuestions(rid,iid,list){
 const d=blankDraft();
 d.text=list.map((q,i)=>(i+1)+') '+questionText(q,true)).join('\n\n');
 list.forEach((q,i)=>{
  d.pics[i]={st:[...(q.images||[])],opt:Object.fromEntries((q.options||[]).map((o,k)=>[k,o.image]).filter(x=>x[1]))};
  if(q.expected)d.expected[i]=q.expected;
  if(q.id)d.ids[i]=q.id;
 });
 (drafts[rid]??={})[iid]=d;
}
function deleteQuestion(rid,iid,index){setQuestions(rid,iid,questionsOf(rid,iid).filter((_,i)=>i!==index));}
// Texto do quadro "Colar questão em texto" → questões (uma questão sem número também vale).
function parseCompose(text){
 const t=String(text||'').trim();if(!t)return [];
 let list=parseMarked(t);
 if(!list.length||!/^\s*(\d+\s*[).:-]|quest)/i.test(t))list=parseMarked('1) '+t);
 return list.map(p=>({type:p.options.length?p.type:'essay',statement:p.statement,images:[],options:p.options.map(o=>({text:o.text,correct:!!o.correct,image:null})),expected:''}));
}
function draftFromQuestion(q){
 const d=blankDraft();
 d.text=questionText(q);
 const right=(q.options||[]).findIndex(o=>o.correct);if(right>=0)d.answers[0]=right;
 const opt={};(q.options||[]).forEach((o,k)=>{if(o.image)opt[k]=o.image;});
 d.pics[0]={st:[...(q.images||[])],opt};
 if(q.expected)d.expected[0]=q.expected;
 if(q.id)d.ids[0]=q.id;
 return d;
}
// Questões devolvidas para correção: cada uma tem o seu quadro (item "fix:chave").
function fixesOf(r){
 const out=[];
 for(const s of r.submission?.items||[])(s.questions||[]).forEach((q,i)=>{
  const key=questionKey(q,s.itemId,i);
  if(reviewOf(r,key)==='correction')out.push({key,itemId:s.itemId,index:i,q});
 });
 return out;
}
const fixItem=(r,f)=>({...(r.items||[]).find(it=>it.id===f.itemId),id:'fix:'+f.key,count:1,number:f.index+1});
function ensureFixDrafts(r){
 if(r.status!=='correction')return;
 for(const f of fixesOf(r)){(drafts[r.id]??={})['fix:'+f.key]??=draftFromQuestion(f.q);}
}
function fixedSubmission(r){
 const sub=structuredClone(r.submission);
 const used={...(sub.images||{})};
 for(const f of fixesOf(r)){
  const q=questionsOf(r.id,'fix:'+f.key)[0];
  if(!q)continue;
  if(f.q.id)q.id=f.q.id;else delete q.id;
  sub.items.find(s=>s.itemId===f.itemId).questions[f.index]=q;
  for(const ref of q.images)if(images[ref])used[ref]=images[ref];
  for(const o of q.options)if(o.image&&images[o.image])used[o.image]=images[o.image];
 }
 sub.images=used;
 return sub;
}
const fixesReady=r=>fixesOf(r).every(f=>checkItem(fixItem(r,f),questionsOf(r.id,'fix:'+f.key)).ok);
// Progresso: questões prontas (completas e com gabarito), contadas até o número pedido em cada item.
const openRequests=()=>(invite?.requests||[]).filter(r=>r.status==='open');
function itemProgress(check){return {done:Math.min(check.want,check.perQuestion.filter((p,i)=>!p.length&&i<check.want).length),want:check.want};}
function requestProgress(r){
 const c=checkSubmission(r,submissionOf(r));
 const parts=c.items.map(itemProgress);
 return {done:parts.reduce((a,p)=>a+p.done,0),want:parts.reduce((a,p)=>a+p.want,0),ok:c.ok,items:c.items.map((x,k)=>({item:x.item,...parts[k]}))};
}
function allProgress(){
 const rs=openRequests().map(r=>({r,...requestProgress(r)}));
 return {list:rs,done:rs.reduce((a,x)=>a+x.done,0),want:rs.reduce((a,x)=>a+x.want,0),ok:rs.length>0&&rs.every(x=>x.ok)};
}
const bar=(done,want,attr='')=>'<div class="progress" '+attr+'><div class="bar"><i style="width:'+(want?Math.round(done/want*100):0)+'%"></i></div><span>'+done+' de '+want+'</span></div>';
function sendAllCard(){
 const p=allProgress();
 if(!p.list.length)return allMsg?'<section class="card"><p class="saved">'+esc(allMsg)+'</p></section>':'';
 return '<section class="card send-all" id="send-all"><h2>Enviar</h2>'+
  '<ul class="summary">'+p.list.map(x=>'<li><b>'+esc(x.r.docTitle||'Avaliação')+'</b><ul>'+x.items.map(it=>'<li class="'+(it.done>=it.want?'ok':'')+'">'+esc(it.item.discipline||'Disciplina')+([it.item.course,it.item.year].filter(Boolean).length?' – '+esc([it.item.course,it.item.year].filter(Boolean).join(' · ')):'')+': <b>'+it.done+'/'+it.want+'</b></li>').join('')+'</ul></li>').join('')+
  '<li class="total">Total: <b>'+p.done+'/'+p.want+'</b></li></ul>'+
  '<button class="primary" data-act="send-all" '+(p.ok&&!sendingAll?'':'disabled')+'>'+(sendingAll?'Enviando…':'Enviar todas as questões')+'</button>'+
  (p.ok?'':'<small class="muted">O botão libera quando todas as questões pedidas, de todas as provas, estiverem completas.</small>')+'</section>';
}
function updateProgress(){
 const p=allProgress();
 const top=app.querySelector('[data-progress="all"]');if(top)top.outerHTML=bar(p.done,p.want,'data-progress="all"');
 const big=app.querySelector('[data-total]');if(big)big.textContent=p.done+'/'+p.want;
 const chip=app.querySelector('[data-total-chip]');if(chip){const st=p.ok?['done','Pronto para enviar']:p.done?['editing','Em elaboração']:['pending','Pendente'];chip.className='chip '+st[0];chip.textContent=st[1];}
 const cards=app.querySelector('.contrib-cards');if(cards)cards.outerHTML=cardsHtml();
 for(const x of p.list){
  const card=app.querySelector('[data-request="'+CSS.escape(x.r.id)+'"]');if(!card)continue;
  const rb=card.querySelector('[data-progress="request"]');if(rb)rb.outerHTML=bar(x.done,x.want,'data-progress="request"');
  for(const it of x.items){const b=card.querySelector('[data-item="'+CSS.escape(it.item.id)+'"] [data-progress="item"]');if(b)b.outerHTML=bar(it.done,it.want,'data-progress="item"');}
 }
 const sa=app.querySelector('#send-all');if(sa)sa.outerHTML=sendAllCard();
}

// ---------- Tela ----------
const logo='<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 3 7.5 12 12l9-4.5L12 3Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/></svg>';
function render(){
 const head='<header class="top"><div class="brand">'+logo+'<div><b>Prancheta</b><small>Pedido de questões</small></div></div></header>';
 if(error){app.innerHTML=head+'<main><section class="card"><h2>Não foi possível abrir</h2><p class="error">'+esc(error)+'</p></section></main>';return;}
 if(!invite){app.innerHTML=head+'<main><section class="card center"><div class="spinner"></div><p class="muted">Carregando os pedidos…</p></section></main>';return;}
 const open=invite.requests.filter(r=>r.status!=='imported');
 app.innerHTML=head+'<main>'+
  '<section class="card intro"><h1>Olá'+(invite.name?', '+esc(invite.name.split(/\s+/)[0]):'')+'!</h1>'+
  '<p>'+(open.length?'Abaixo estão as questões pedidas a você, por curso, ano e disciplina. Escolha uma solicitação, cole as questões em <b>Colar questão em texto</b> e toque em <b>Adicionar questão</b>. Quando todas estiverem completas, toque em <b>Enviar todas as questões</b>.':'Não há pedidos em aberto para você agora.')+'</p>'+
  (open.length?'<details><summary>Como escrever as questões</summary><ul>'+
   '<li>Numere as questões: <code>1)</code>, <code>2)</code> ou <code>Questão 3</code>.</li>'+
   '<li>Alternativas com letras: <code>a)</code> <code>b)</code> <code>c)</code>… Questão sem alternativas é discursiva.</li>'+
   '<li>Gabarito: toque na letra da alternativa correta (ou escreva <code>Resposta: B</code>).</li>'+
   '<li>Imagens: use os botões <b>+ Imagem</b> do enunciado ou de cada alternativa, ou arraste a imagem para a questão. Diagramas e circuitos entram como imagem.</li>'+
   '<li>Formatação: <code>**negrito**</code>, <code>_itálico_</code>, <code>x^2^</code> (sobrescrito), <code>H~2~O</code> (subscrito). Equações em LaTeX: <code>$V = R \\cdot I$</code> no meio do texto, ou <code>$$P = V \\cdot I$$</code> sozinha na linha. Os botões acima do quadro escrevem isso para você.</li>'+
   '<li>Para mudar uma questão já adicionada, toque em <b>Editar</b> nela; para tirar, em <b>Excluir questão</b>.</li>'+
   '<li>O rascunho fica guardado neste navegador enquanto você não envia.</li>'+
   '<li>Depois do envio, as questões ficam travadas. Se o professor pedir correção de alguma, só ela volta a abrir aqui.</li></ul></details>':'')+
  (openRequests().length?overallHtml():'')+
  (invite.expiresAt?'<p class="muted">Este link vale até '+dateBR(invite.expiresAt)+'.</p>':'')+
  '</section>'+
  (openRequests().length?(pickCurrent(),'<section class="card contrib"><h2>Solicitações</h2>'+cardsHtml()+'</section>'+editorHtml()):'')+
  sendAllCard()+invite.requests.filter(r=>r.status!=='open').map(sentCard).join('')+
  '</main><input type="file" id="pick" accept="image/png,image/jpeg,image/webp" hidden>';
}
// ---------- Pedidos em aberto: cartões por curso, ano e disciplina; questões da linha escolhida embaixo ----------
const itemKey=(rid,iid)=>rid+'|'+iid;
const openItems=()=>openRequests().flatMap(r=>(r.items||[]).map(it=>({r,it})));
function pickCurrent(){
 const list=openItems();
 if(current&&list.some(x=>x.r.id===current.rid&&x.it.id===current.iid))return;
 const first=list.find(x=>{const p=itemProgress(checkItem(x.it,questionsOf(x.r.id,x.it.id)));return p.done<p.want;})||list[0];
 current=first?{rid:first.r.id,iid:first.it.id}:null;
}
function overallHtml(){
 const p=allProgress();
 const st=p.ok?['done','Pronto para enviar']:p.done?['editing','Em elaboração']:['pending','Pendente'];
 return '<div class="overall"><div class="overall-top"><b class="big" data-total>'+p.done+'/'+p.want+'</b><span class="chip '+st[0]+'" data-total-chip>'+st[1]+'</span></div>'+bar(p.done,p.want,'data-progress="all"')+'</div>';
}
function cardsHtml(){
 const list=openItems(),many=openRequests().length>1;
 return '<div class="contrib-cards" role="tablist">'+list.map(({r,it})=>{
  const p=itemProgress(checkItem(it,questionsOf(r.id,it.id)));
  const on=Boolean(current&&current.rid===r.id&&current.iid===it.id);
  return '<button type="button" class="contrib-card'+(on?' on':'')+'" role="tab" aria-selected="'+on+'" data-act="pick" data-rid="'+esc(r.id)+'" data-iid="'+esc(it.id)+'">'+
   '<small>'+esc([it.course,it.year].filter(Boolean).join(' · ')||'Curso a combinar')+(many?' · '+esc(r.docTitle||''):'')+'</small><b>'+esc(it.discipline||'Disciplina')+'</b>'+
   '<span class="count '+(p.done>=p.want?'ok':p.done?'part':'zero')+'">'+p.done+'/'+p.want+'</span></button>';
 }).join('')+'</div>';
}
function editorHtml(){
 if(!current)return '';
 const r=invite.requests.find(x=>x.id===current.rid),it=(r?.items||[]).find(x=>x.id===current.iid);
 if(!it)return '';
 const check=checkItem(it,questionsOf(r.id,it.id)),p=itemProgress(check);
 const c=compose[itemKey(r.id,it.id)]??={text:'',editing:null,preview:false};
 const where=[it.course,it.year].filter(Boolean).join(' · ');
 return '<section class="card editor" data-request="'+esc(r.id)+'" data-item="'+esc(it.id)+'">'+
  '<div class="req-head"><div><h2>'+esc(it.discipline||'Disciplina')+'</h2><p class="muted">'+esc([where,r.docTitle].filter(Boolean).join(' · '))+'</p>'+
  '<p class="muted">Questões solicitadas: <b>'+check.want+'</b>'+(it.type&&it.type!=='any'?' ('+(it.type==='essay'?'discursivas':'múltipla escolha')+')':'')+(r.due?' · Prazo: <b>'+dateBR(r.due)+'</b>':'')+(r.requestedBy?' · Pedido por '+esc(r.requestedBy):'')+'</p></div></div>'+
  bar(p.done,p.want,'data-progress="item"')+
  (r.message?'<p class="message">'+esc(r.message).replace(/\n/g,'<br>')+'</p>':'')+
  (it.notes?'<p class="notes">'+esc(it.notes)+'</p>':'')+
  '<h3 class="added-title">Questões adicionadas</h3><div class="preview">'+previewHtml(r,it,check)+'</div>'+
  composerHtml(it,c)+'</section>';
}
function composerHtml(it,c){
 const editing=c.editing!=null;
 return '<div class="composer'+(editing?' editing':'')+'"><label for="compose-ta"><b>'+(editing?'Editando a questão '+(c.editing+1):'Colar questão em texto')+'</b></label>'+toolbar()+
  '<textarea id="compose-ta" rows="8" spellcheck="true" data-act="compose" placeholder="'+esc(placeholder(it))+'">'+esc(c.text)+'</textarea>'+
  '<div class="compose-preview"'+(c.preview?'':' hidden')+'>'+composePreview(c.text,it)+'</div>'+
  '<div class="compose-actions">'+(editing?'<button type="button" data-act="compose-cancel">Cancelar</button>':'')+
  '<button type="button" data-act="compose-preview" aria-pressed="'+c.preview+'">Pré-visualizar</button>'+
  '<button type="button" class="primary" data-act="compose-add">'+(editing?'Salvar alterações':'Adicionar questão')+'</button></div>'+
  '<p class="muted small">Dá para colar várias questões numeradas de uma vez. Gabarito: um * depois da alternativa correta, ou toque na letra depois de adicionar. Imagens: depois de adicionar, use <b>+ Imagem</b> na questão.</p></div>';
}
function composePreview(text,it){
 const list=parseCompose(text);
 if(!list.length)return '<p class="muted">Nada reconhecido ainda: escreva o enunciado e as alternativas a) b) c)…</p>';
 return list.map((q,i)=>{const probs=checkQuestion(q,it.type).filter(x=>!/gabarito/.test(x));return '<div class="q '+(probs.length?'bad':'good')+'"><div class="q-head"><b>'+(list.length>1?'Questão '+(i+1):'Prévia')+'</b><small>'+(q.type==='essay'?'discursiva':'múltipla escolha')+'</small></div>'+(probs.length?'<p class="problem">'+esc(probs.join('; '))+'</p>':'')+staticQuestion(q)+'</div>';}).join('');
}
// Pedido já enviado: tudo travado, com a situação de cada questão; só as devolvidas abrem para edição.
function sentCard(r){
 const fixes=r.status==='correction'?fixesOf(r):[];
 const head='<div class="req-head"><div><h2>'+esc(r.docTitle||'Avaliação')+'</h2><p class="muted">'+(r.requestedBy?'Pedido por '+esc(r.requestedBy)+' · ':'')+(r.due?'Prazo: <b>'+dateBR(r.due)+'</b>':'Sem prazo definido')+'</p></div><span class="chip '+esc(r.status)+'">'+esc(STATUS[r.status]||r.status)+'</span></div>';
 const items=(r.items||[]).map(it=>{
  const qs=(r.submission?.items||[]).find(s=>s.itemId===it.id)?.questions||[];
  return '<div class="item sent"><div class="item-head"><h3>'+esc(itemLabel(it))+'</h3></div>'+qs.map((q,i)=>{
   const key=questionKey(q,it.id,i),st=reviewOf(r,key),fix=fixes.find(f=>f.key===key);
   if(fix){
    const fi=fixItem(r,fix),check=checkItem(fi,questionsOf(r.id,fi.id));
    return '<div class="fix-box" data-item="'+esc(fi.id)+'"><div class="item-head"><h3>Questão '+(i+1)+' – corrija aqui</h3><span class="count '+(check.ok?'ok':'')+'">'+(check.ok?'pronta':'falta ajustar')+'</span></div>'+
     '<p class="message"><b>Observação do professor:</b> '+esc(r.review?.[key]?.note||'')+'</p>'+
     toolbar()+'<textarea rows="7" spellcheck="true" data-act="text">'+esc(draftOf(r.id,fi.id).text)+'</textarea><div class="preview">'+previewHtml(r,fi,check)+'</div></div>';
   }
   return '<div class="q locked"><div class="q-head"><b>Questão '+(i+1)+'</b><small>'+(q.type==='essay'?'discursiva':'múltipla escolha')+'</small><span class="qchip '+esc(st)+'">'+esc(st==='pending'?'Enviada':Q_STATUS[st]||st)+'</span></div>'+staticQuestion(q)+'</div>';
  }).join('')+'</div>';
 }).join('');
 let foot='';
 if(r.status==='correction'){
  const ok=fixesReady(r);
  foot='<div class="send">'+(sentMsg[r.id]?'<p class="saved">'+esc(sentMsg[r.id])+'</p>':'')+'<p class="muted">'+(fixes.length===1?'Só a questão devolvida pode ser alterada.':'Só as questões devolvidas podem ser alteradas.')+' As outras já estão com o professor.</p>'+
   '<button class="primary" data-act="send-fix" '+(ok&&!busy[r.id]?'':'disabled')+'>'+(busy[r.id]?'Enviando…':'Reenviar '+(fixes.length===1?'a questão corrigida':'as questões corrigidas'))+'</button></div>';
 }else if(r.status==='imported'){
  foot='<p class="saved">O professor terminou a revisão. Obrigado pelas questões!</p>';
 }else{
  foot=(sentMsg[r.id]?'<p class="saved">'+esc(sentMsg[r.id])+'</p>':'')+'<p class="muted">Enviado em '+(r.submittedAt?new Date(r.submittedAt).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'')+'. As questões estão com o professor para revisão; se alguma precisar de ajuste, ela volta a abrir aqui e você recebe um aviso.</p>';
 }
 return '<section class="card request" data-request="'+esc(r.id)+'">'+head+(r.message?'<p class="message">'+esc(r.message).replace(/\n/g,'<br>')+'</p>':'')+items+foot+'</section>';
}
function staticQuestion(q){
 const img=ref=>images[ref]?'<img class="static-img" src="'+esc(images[ref].url)+'" alt="">':'';
 return '<div class="stmt">'+richBlock(q.statement||'')+'</div>'+(q.images||[]).map(img).join('')+
  ((q.options||[]).length?'<ol class="opts">'+q.options.map((o,k)=>'<li class="'+(o.correct?'right':'')+'"><span class="letter static">'+LETTERS[k]+'</span><span class="opt-text">'+richInline(o.text||'')+'</span>'+(o.image?img(o.image):'')+'</li>').join('')+'</ol>':'')+
  (q.expected?'<p class="muted">Resposta esperada: '+esc(q.expected)+'</p>':'');
}
const placeholder=it=>it.type==='essay'?'1) Explique o funcionamento de …':'1) Qual dispositivo protege o motor contra sobrecarga?\na) Contator\nb) Relé térmico\nc) Botoeira\nd) Fusível';
function previewHtml(r,it,check){
 const qs=questionsOf(r.id,it.id);
 if(!qs.length)return '<p class="muted">Nenhuma questão adicionada ainda. Cole abaixo e toque em <b>Adicionar questão</b>.</p>';
 const thumb=(ref,act,extra)=>images[ref]?'<span class="thumb"><img src="'+esc(images[ref].url)+'" alt=""><button type="button" class="x" data-act="'+act+'" '+extra+' aria-label="Tirar imagem">×</button></span>':'';
 return qs.map((q,i)=>{
  const probs=check.perQuestion[i]||[];
  const extra=i>=check.want;
  return '<div class="q '+(probs.length||extra?'bad':'good')+'" data-q="'+i+'">'+
   '<div class="q-head"><b>Questão '+(it.number??i+1)+'</b><small>'+(q.type==='essay'?'discursiva':'múltipla escolha')+'</small>'+(String(it.id).startsWith('fix:')?'':'<span class="q-tools"><button type="button" class="edit-q" data-act="edit-q" title="Carregar esta questão no quadro para editar">Editar</button><button type="button" class="del-q" data-act="del-q" title="Excluir esta questão">Excluir questão</button></span>')+'</div>'+
   (extra?'<p class="problem">Questão a mais: o pedido é de '+check.want+'. Apague esta ou peça para aumentar o pedido.</p>':'')+
   (probs.length?'<p class="problem">'+esc(probs.join('; '))+'</p>':'')+
   '<div class="stmt">'+(q.statement?richBlock(q.statement):'<span class="muted">sem texto</span>')+'</div>'+
   '<div class="pics">'+q.images.map((ref,k)=>thumb(ref,'del-st','data-k="'+k+'"')).join('')+'<button type="button" class="add-img" data-act="img-st">+ Imagem no enunciado</button></div>'+
   (q.options.length?'<ol class="opts">'+q.options.map((o,k)=>'<li class="'+(o.correct?'right':'')+'"><button type="button" class="letter" data-act="answer" data-k="'+k+'" title="Marcar como correta" aria-pressed="'+o.correct+'">'+LETTERS[k]+'</button><span class="opt-text">'+(o.text?richInline(o.text):'<span class="muted">vazia</span>')+'</span>'+
    (o.image?thumb(o.image,'del-opt','data-k="'+k+'"'):'<button type="button" class="add-img small" data-act="img-opt" data-k="'+k+'" title="Imagem nesta alternativa">+ Imagem</button>')+'</li>').join('')+'</ol>':
    '<label class="expected">Resposta esperada (opcional, só o professor vê)<textarea rows="2" data-act="expected">'+esc(draftOf(r.id,it.id).expected[i]||'')+'</textarea></label>')+
   '</div>';
 }).join('');
}
// Atualiza só a prévia e o rodapé do pedido (o quadro de texto continua com o cursor onde estava).
function refresh(rid,iid){
 const r=invite.requests.find(x=>x.id===rid),card=app.querySelector('[data-request="'+CSS.escape(rid)+'"]');
 if(!r||!card)return;
 if(r.status==='correction'){
  for(const f of fixesOf(r)){
   const fi=fixItem(r,f);if(iid&&fi.id!==iid)continue;
   const box=card.querySelector('[data-item="'+CSS.escape(fi.id)+'"]'),check=checkItem(fi,questionsOf(r.id,fi.id));
   box.querySelector('.preview').innerHTML=previewHtml(r,fi,check);
   const c=box.querySelector('.count');c.textContent=check.ok?'pronta':'falta ajustar';c.classList.toggle('ok',check.ok);
  }
  const b=card.querySelector('[data-act="send-fix"]');if(b)b.disabled=!fixesReady(r)||busy[rid];
  return;
 }
 const it=(r.items||[]).find(x=>x.id===(iid||current?.iid));
 if(it&&card.dataset.item===it.id){
  const check=checkItem(it,questionsOf(r.id,it.id)),p=itemProgress(check);
  card.querySelector('.preview').innerHTML=previewHtml(r,it,check);
  const b=card.querySelector('[data-progress="item"]');if(b)b.outerHTML=bar(p.done,p.want,'data-progress="item"');
 }
 updateProgress();
}

// ---------- Imagens: reduzidas para no máximo 1600 px ----------
async function shrink(file){
 if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Use uma imagem PNG, JPEG ou WebP.');
 const url=await new Promise((ok,fail)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=()=>fail(Error('Não foi possível ler a imagem.'));f.readAsDataURL(file);});
 const img=new Image();img.src=url;await img.decode().catch(()=>{throw Error('Não foi possível abrir a imagem.');});
 const max=1600,scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
 const w=Math.round(img.naturalWidth*scale),h=Math.round(img.naturalHeight*scale);
 if(scale===1&&file.size<350000)return {url,width:w,height:h,name:file.name};
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d');
 // PNG pequeno (esquema, circuito) continua PNG para não borrar as linhas; foto vira JPEG.
 const png=file.type==='image/png'&&w*h<1200*900;
 if(!png){g.fillStyle='#fff';g.fillRect(0,0,w,h);}
 g.drawImage(img,0,0,w,h);
 return {url:c.toDataURL(png?'image/png':'image/jpeg',0.85),width:w,height:h,name:file.name};
}
let picking=null;
async function addImage(file,target){
 try{
  const pic=await shrink(file),ref='img'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  images[ref]=pic;
  const d=draftOf(target.rid,target.iid),p=(d.pics[target.q]??={st:[],opt:{}});
  p.st??=[];p.opt??={};
  if(target.opt!=null)p.opt[target.opt]=ref;else p.st.push(ref);
  saveDraft();refresh(target.rid,target.iid);
 }catch(e){alert(e.message);}
}
const where=el=>({rid:el.closest('[data-request]')?.dataset.request,iid:el.closest('[data-item]')?.dataset.item,q:Number(el.closest('[data-q]')?.dataset.q)});

app.addEventListener('input',e=>{
 const t=e.target,act=t.dataset.act;
 if(act==='compose'){
  const c=compose[itemKey(current.rid,current.iid)];c.text=t.value;
  if(c.preview){const box=t.closest('.composer').querySelector('.compose-preview');const it=invite.requests.find(x=>x.id===current.rid)?.items.find(x=>x.id===current.iid);box.innerHTML=composePreview(c.text,it||{});}
  if(!touched){touched=true;publicRpc(cloudConfig,'invite_touch',{p_token:token}).catch(()=>{});}
  saveDraft();return;
 }
 if(act!=='text'&&act!=='expected')return;
 const w=where(t),d=draftOf(w.rid,w.iid);
 if(act==='text'){d.text=t.value;refresh(w.rid,w.iid);}
 if(!touched){touched=true;publicRpc(cloudConfig,'invite_touch',{p_token:token}).catch(()=>{});}
 else{d.expected[w.q]=t.value;}
 saveDraft();
});
app.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b||b.tagName==='TEXTAREA')return;
 const act=b.dataset.act,w=where(b);
 if(act==='answer'){
  const d=draftOf(w.rid,w.iid),k=Number(b.dataset.k);
  d.answers[w.q]=k;saveDraft();refresh(w.rid,w.iid);
 }else if(act==='img-st'||act==='img-opt'){
  picking={...w,opt:act==='img-opt'?Number(b.dataset.k):null};
  const pick=document.getElementById('pick');pick.value='';pick.click();
 }else if(act==='del-st'||act==='del-opt'){
  const p=draftOf(w.rid,w.iid).pics[w.q];
  if(act==='del-st')p?.st?.splice(Number(b.dataset.k),1);else if(p?.opt)delete p.opt[b.dataset.k];
  saveDraft();refresh(w.rid,w.iid);
 }else if(act==='fmt'){
  const ta=b.closest('.composer')?.querySelector('textarea[data-act="compose"]')||b.closest('[data-item]')?.querySelector('textarea[data-act="text"]');if(ta)applyFormat(ta,b.dataset.fmt);
 }else if(act==='del-q'){
  if(!confirm('Excluir a questão '+(w.q+1)+' deste quadro?'))return;
  const y=scrollY;deleteQuestion(w.rid,w.iid,w.q);saveDraft();render();scrollTo(0,y);
 }else if(act==='pick'){
  current={rid:b.dataset.rid,iid:b.dataset.iid};render();
  app.querySelector('.editor')?.scrollIntoView({behavior:'smooth',block:'start'});
 }else if(act==='edit-q'){
  const c=compose[itemKey(w.rid,w.iid)],q=questionsOf(w.rid,w.iid)[w.q];if(!q)return;
  if(c.text.trim()&&c.editing!==w.q&&!confirm('O quadro tem um texto ainda não adicionado. Trocar pelo texto da questão '+(w.q+1)+'?'))return;
  Object.assign(c,{text:questionText(q,true),editing:w.q,preview:false});render();
  const ta=app.querySelector('#compose-ta');ta?.scrollIntoView({behavior:'smooth',block:'center'});ta?.focus();
 }else if(act==='compose-cancel'){
  Object.assign(compose[itemKey(w.rid,w.iid)],{text:'',editing:null,preview:false});saveDraft();render();
 }else if(act==='compose-preview'){
  const c=compose[itemKey(w.rid,w.iid)];c.preview=!c.preview;
  const box=b.closest('.composer').querySelector('.compose-preview');box.hidden=!c.preview;b.setAttribute('aria-pressed',c.preview);
  if(c.preview){const it=invite.requests.find(x=>x.id===w.rid)?.items.find(x=>x.id===w.iid);box.innerHTML=composePreview(c.text,it||{});}
 }else if(act==='compose-add')composeAdd(w.rid,w.iid);
 else if(act==='send-all')sendAll();
 else if(act==='send-fix')sendFix(w.rid);
});
app.addEventListener('change',e=>{
 if(e.target.id==='pick'&&e.target.files[0]&&picking){addImage(e.target.files[0],picking);}
});
// Arrastar uma imagem para cima da questão: entra no enunciado (ou na alternativa, se cair nela).
app.addEventListener('dragover',e=>{if(e.target.closest?.('.q')&&[...e.dataTransfer.items].some(i=>i.kind==='file')){e.preventDefault();e.target.closest('.q').classList.add('drop');}});
app.addEventListener('dragleave',e=>{e.target.closest?.('.q')?.classList.remove('drop');});
app.addEventListener('drop',e=>{
 const q=e.target.closest?.('.q');if(!q)return;
 e.preventDefault();q.classList.remove('drop');
 const file=[...e.dataTransfer.files].find(f=>f.type.startsWith('image/'));if(!file)return;
 const li=e.target.closest('.opts li'),k=li?[...li.parentNode.children].indexOf(li):null;
 addImage(file,{...where(q),opt:k});
});

function composeAdd(rid,iid){
 const c=compose[itemKey(rid,iid)];
 const fresh=parseCompose(c.text);
 if(!fresh.length){alert('Não reconheci nenhuma questão. Escreva o enunciado e, se for de múltipla escolha, as alternativas a) b) c)…');return;}
 const list=questionsOf(rid,iid);
 if(c.editing!=null&&list[c.editing]){
  const old=list[c.editing];
  fresh[0].images=old.images;fresh[0].expected=old.expected;
  fresh[0].options.forEach((o,k)=>{o.image=old.options[k]?.image||null;});
  if(old.id)fresh[0].id=old.id;
  list.splice(c.editing,1,...fresh);
 }else list.push(...fresh);
 setQuestions(rid,iid,list);
 const added=c.editing==null?fresh.length:0;
 Object.assign(c,{text:'',editing:null,preview:false});
 if(!touched){touched=true;publicRpc(cloudConfig,'invite_touch',{p_token:token}).catch(()=>{});}
 saveDraft();
 const y=scrollY;render();scrollTo(0,y);
 if(added){const qs=app.querySelectorAll('.editor .preview .q');qs[qs.length-1]?.scrollIntoView({behavior:'smooth',block:'center'});}
}
// Envio único: todas as provas de uma vez, numa transação só no servidor (ou tudo, ou nada).
async function sendAll(){
 const p=allProgress();
 if(!p.ok||sendingAll)return;
 const lines=p.list.map(x=>'• '+(x.r.docTitle||'Avaliação')+': '+x.want+(x.want===1?' questão':' questões')).join('\n');
 if(!confirm('Enviar '+p.want+(p.want===1?' questão':' questões')+' para o professor responsável?\n\n'+lines+'\n\nDepois do envio elas ficam travadas; se alguma precisar de ajuste, o professor devolve só ela.'))return;
 const all={};for(const x of p.list)all[x.r.id]=submissionOf(x.r,{final:true});
 saveDraft();sendingAll=true;updateProgress();
 try{
  const res=await publicRpc(cloudConfig,'invite_submit_many',{p_token:token,p_all:all});
  for(const x of p.list){Object.assign(x.r,{status:'submitted',submittedAt:res?.submittedAt||new Date().toISOString(),submission:all[x.r.id],review:{}});sentMsg[x.r.id]='Questões enviadas! O professor recebe um aviso na prova.';}
  allMsg='Tudo enviado. Obrigado!';
 }catch(err){alert('Não foi possível enviar: '+err.message);}
 sendingAll=false;render();
}
async function sendFix(rid){
 const r=invite.requests.find(x=>x.id===rid);
 if(!fixesReady(r))return;
 if(!confirm('Reenviar as questões corrigidas?'))return;
 const submission=fixedSubmission(r);
 busy[rid]=true;refresh(rid);
 try{
  const res=await publicRpc(cloudConfig,'invite_submit',{p_token:token,p_request:rid,p_submission:submission});
  for(const f of fixesOf(r)){r.review[f.key]={...r.review[f.key],status:'resubmitted'};delete drafts[rid]['fix:'+f.key];}
  r.status='submitted';r.submittedAt=res?.submittedAt||new Date().toISOString();r.submission=submission;
  sentMsg[rid]='Correções enviadas! O professor recebe um aviso na prova.';saveDraft();
 }catch(err){alert('Não foi possível enviar: '+err.message);}
 busy[rid]=false;render();
}
async function start(){
 render();
 if(!cloudConfig.url||!cloudConfig.key){error='Este site não está ligado ao servidor de pedidos.';render();return;}
 if(token.length<32){error='Este link está incompleto. Abra o link exatamente como veio no e-mail.';render();return;}
 try{
  const [data,saved]=await Promise.all([publicRpc(cloudConfig,'invite_get',{p_token:token}),loadDraft()]);
  if(!data){error='Este link não é válido ou foi desativado. Fale com quem enviou o pedido.';render();return;}
  if(data.expired){error='Este link venceu em '+dateBR(data.expiresAt)+'. Peça ao professor para prorrogar a validade.';render();return;}
  if(saved){drafts=saved.drafts||{};images=saved.images||{};compose=saved.compose||{};for(const c of Object.values(compose))c.preview=false;}
  invite={name:data.name||'',expiresAt:data.expiresAt||null,requests:data.requests||[]};
  for(const r of invite.requests){Object.assign(images,r.submission?.images||{});r.review??={};ensureFixDrafts(r);}
  render();
 }catch(e){error=e.message;render();}
}
start();
