// Página do convidado: a pessoa abre o link pessoal (convite.html#chave), vê os pedidos de questões
// de todas as provas, escreve ou cola as questões, marca o gabarito, põe imagens e envia.
// Não há conta: o servidor só aceita leitura e envio pelas funções que conferem a chave.
import '../question-editor.css';
import './convite.css';
import cloudConfig from '../cloud-config.js';
import {publicRpc} from '../cloud.js';
import 'katex/dist/katex.min.css';
import {STATUS,Q_STATUS,itemLabel,dateBR,checkItem,checkQuestion,checkSubmission,imageRefs,questionKey,reviewOf,parseMarked,sentFromContent,sentToContent,sentToEditor} from '../requests.js';
import {blankContent,changeType,hasOptions,readContent,trimOptions} from '../question-text.js';
import {esc,renderBlock} from '../render.js';
import {createStudio} from '../question-studio.js';

const app=document.getElementById('app');
const LETTERS='ABCDEFGH';
const token=decodeURIComponent(location.hash.slice(1)).trim();
let invite=null,drafts={},images={},error='',busy={},sentMsg={},sendingAll=false,allMsg='',touched=false;
// Cartão escolhido (pedido e linha) e a questão que está sendo escrita em cada linha.
let current=null,compose={};
// Folhas do editor de provas: uma para escrever e outra para a questão devolvida que está aberta (fixing: 'pedido|item').
const studios={},studioFor={};let fixing='';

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

// ---------- Questões de um item ----------
const newQid=()=>'q'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const draftOf=(rid,iid)=>((drafts[rid]??={})[iid]??={list:[]});
const questionsOf=(rid,iid)=>draftOf(rid,iid).list;
// Rascunho antigo: um texto com todas as questões e, à parte, gabarito, imagens e resposta esperada.
const migrated=d=>d.list?d:{list:parseMarked(d.text).map((p,i)=>{
 const options=p.options.map((o,k)=>({text:o.text,correct:d.answers?.[i]!=null?d.answers[i]===k:o.correct,image:d.pics?.[i]?.opt?.[k]||null}));
 return {id:d.ids?.[i]||newQid(),type:!options.length?'essay':p.type==='multiple_response'&&d.answers?.[i]!=null?'multiple_choice':p.type,statement:p.statement,images:[...(d.pics?.[i]?.st||[])],options,expected:d.expected?.[i]||''};
})};
// Imagem da folha → código no envio (a mesma imagem não entra duas vezes).
function imageRef(name,img){
 const known=Object.keys(images).find(k=>images[k]?.url===img.url);if(known)return known;
 const ref='img'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
 images[ref]={url:img.url,width:img.width,height:img.height,name};return ref;
}
const sent=content=>sentFromContent(trimOptions(content),imageRef);
const written=c=>Boolean(c.statement.trim()||c.options.some(o=>o.text.trim()));
const blankFor=it=>blankContent({type:it?.type==='essay'?'essay':'multiple_choice'});
function submissionOf(r){
 // Cada questão tem um código fixo (id): é por ele que o editor aprova, rejeita ou devolve.
 const items=(r.items||[]).map(it=>({itemId:it.id,questions:questionsOf(r.id,it.id)}));
 const used={};
 for(const it of items)for(const q of it.questions)for(const ref of imageRefs(q))used[ref]=images[ref];
 for(const k of Object.keys(used))if(!used[k])delete used[k];
 return {version:1,items,images:used};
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
 for(const f of fixesOf(r)){(drafts[r.id]??={})['fix:'+f.key]??={list:[structuredClone(f.q)]};}
}
function fixedSubmission(r){
 const sub=structuredClone(r.submission);
 const used={...(sub.images||{})};
 for(const f of fixesOf(r)){
  const q=questionsOf(r.id,'fix:'+f.key)[0];
  if(!q)continue;
  const {id,...rest}=q;
  sub.items.find(s=>s.itemId===f.itemId).questions[f.index]=f.q.id?{...rest,id:f.q.id}:rest;
  for(const ref of imageRefs(q))if(images[ref])used[ref]=images[ref];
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
 for(const s of Object.values(studios))s.park();
 const head='<header class="top"><div class="brand">'+logo+'<div><b>Prancheta</b><small>Pedido de questões</small></div></div></header>';
 if(error){app.innerHTML=head+'<main><section class="card"><h2>Não foi possível abrir</h2><p class="error">'+esc(error)+'</p></section></main>';return;}
 if(!invite){app.innerHTML=head+'<main><section class="card center"><div class="spinner"></div><p class="muted">Carregando os pedidos…</p></section></main>';return;}
 const open=invite.requests.filter(r=>r.status!=='imported');
 app.innerHTML=head+'<main>'+
  '<section class="card intro"><h1>Olá'+(invite.name?', '+esc(invite.name.split(/\s+/)[0]):'')+'!</h1>'+
  '<p>'+(open.length?'Abaixo estão as questões pedidas a você, por curso, ano e disciplina. Escolha uma solicitação, escreva ou cole a questão na folha e toque em <b>Adicionar questão</b>. Quando todas estiverem completas, toque em <b>Enviar todas as questões</b>.':'Não há pedidos em aberto para você agora.')+'</p>'+
  (open.length?'<details><summary>Como escrever as questões</summary><ul>'+
   '<li>Clique na folha e escreva: ela mostra a questão como sai na prova. Para marcar a resposta correta, clique na letra da alternativa.</li>'+
   '<li>Na aba <b>Formatação</b> estão negrito, subscrito, símbolos e alinhamento. Na aba <b>Inserir</b>, imagem, tabela, equação e texto de apoio.</li>'+
   '<li>Questão pronta em outro lugar: cole na folha em branco. Se colar várias questões numeradas, todas entram de uma vez.</li>'+
   '<li><b>Colar ou editar como texto</b> abre a mesma questão em texto simples, ao lado da folha.</li>'+
   '<li>Para mudar uma questão já adicionada, toque em <b>Editar</b> nela; para tirar, em <b>Excluir questão</b>.</li>'+
   '<li>O rascunho fica guardado neste navegador enquanto você não envia.</li>'+
   '<li>Depois do envio, as questões ficam travadas. Se o professor pedir correção de alguma, só ela volta a abrir aqui.</li></ul></details>':'')+
  (openRequests().length?overallHtml():'')+
  (invite.expiresAt?'<p class="muted">Este link vale até '+dateBR(invite.expiresAt)+'.</p>':'')+
  '</section>'+
  (openRequests().length?(pickCurrent(),'<section class="card contrib"><h2>Solicitações</h2>'+cardsHtml()+'</section>'+editorHtml()):'')+
  sendAllCard()+invite.requests.filter(r=>r.status!=='open').map(sentCard).join('')+
  '</main>';
 mountStudios();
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
 const c=compose[itemKey(r.id,it.id)]??={content:blankFor(it),editing:null};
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
 const editing=c.editing!=null,type=c.content.type;
 return '<div class="composer'+(editing?' editing':'')+'"><div class="compose-head"><h3>'+(editing?'Editando a questão '+(c.editing+1):'Escrever questão')+'</h3>'+
  (!it.type||it.type==='any'?'<div class="kinds">'+[['multiple_choice','Com alternativas'],['essay','Discursiva']].map(([k,n])=>'<button type="button" data-act="kind" data-kind="'+k+'" aria-pressed="'+((type==='essay')===(k==='essay'))+'">'+n+'</button>').join('')+'</div>':'')+'</div>'+
  '<div class="studio-host" data-studio="compose"></div>'+
  '<div class="compose-actions">'+(editing?'<button type="button" data-act="compose-cancel">Cancelar</button>':'')+
  '<button type="button" class="primary" data-act="compose-add">'+(editing?'Salvar alterações':'Adicionar questão')+'</button></div></div>';
}
const touch=()=>{if(!touched){touched=true;publicRpc(cloudConfig,'invite_touch',{p_token:token}).catch(()=>{});}saveDraft();};
const paintKinds=type=>app.querySelectorAll('[data-act=kind]').forEach(b=>b.setAttribute('aria-pressed',(type==='essay')===(b.dataset.kind==='essay')));
// Põe as folhas nos lugares delas depois de redesenhar a página.
function mountStudios(){
 const at=name=>app.querySelector('[data-studio="'+name+'"]');
 if(at('compose')){
  const key=itemKey(current.rid,current.iid),c=compose[key];
  studios.compose??=createStudio({
   onChange(content){const c=compose[itemKey(current.rid,current.iid)];c.content=content;paintKinds(content.type);touch();},
   onMany(texts){
    if(!confirm('O texto tem '+texts.length+' questões. Adicionar todas?'))return false;
    const {rid,iid}=current;
    questionsOf(rid,iid).push(...texts.map(t=>({...sent(readContent(blankContent({type:hasOptions(t)?'multiple_choice':'essay'}),t)),id:newQid()})));
    touch();setTimeout(()=>{const y=scrollY;render();scrollTo(0,y);});
   }});
  studios.compose.mount(at('compose'));
  const id=key+'|'+c.editing;studios.compose.set(c.content,{number:(c.editing??questionsOf(current.rid,current.iid).length)+1,same:studioFor.compose===id});studioFor.compose=id;
 }
 if(at('fix')){
  const box=at('fix').closest('[data-item]'),w=where(box),key=itemKey(w.rid,w.iid);
  studios.fix??=createStudio({onChange(content){
   const [rid,iid]=fixing.split('|'),d=draftOf(rid,iid);d.list=[{...sent(content),id:d.list[0]?.id}];touch();refresh(rid,iid);
  }});
  studios.fix.mount(at('fix'));
  studios.fix.set(sentToContent(questionsOf(w.rid,w.iid)[0],images),{number:Number(box.dataset.number)||1,same:studioFor.fix===key});studioFor.fix=key;
 }
}
// A questão devolvida que está aberta na folha ainda existe?
const openFix=()=>invite.requests.some(r=>r.status==='correction'&&fixesOf(r).some(f=>itemKey(r.id,'fix:'+f.key)===fixing));
// Pedido já enviado: tudo travado, com a situação de cada questão; só as devolvidas abrem para edição.
function sentCard(r){
 const fixes=r.status==='correction'?fixesOf(r):[];
 if(fixes.length&&!fixes.some(f=>itemKey(r.id,'fix:'+f.key)===fixing)&&!fixing.startsWith(r.id+'|')&&!openFix())fixing=itemKey(r.id,'fix:'+fixes[0].key);
 const head='<div class="req-head"><div><h2>'+esc(r.docTitle||'Avaliação')+'</h2><p class="muted">'+(r.requestedBy?'Pedido por '+esc(r.requestedBy)+' · ':'')+(r.due?'Prazo: <b>'+dateBR(r.due)+'</b>':'Sem prazo definido')+'</p></div><span class="chip '+esc(r.status)+'">'+esc(STATUS[r.status]||r.status)+'</span></div>';
 const items=(r.items||[]).map(it=>{
  const qs=(r.submission?.items||[]).find(s=>s.itemId===it.id)?.questions||[];
  return '<div class="item sent"><div class="item-head"><h3>'+esc(itemLabel(it))+'</h3></div>'+qs.map((q,i)=>{
   const key=questionKey(q,it.id,i),st=reviewOf(r,key),fix=fixes.find(f=>f.key===key);
   if(fix){
    const fi=fixItem(r,fix),check=checkItem(fi,questionsOf(r.id,fi.id));
    const on=itemKey(r.id,fi.id)===fixing;
    return '<div class="fix-box" data-item="'+esc(fi.id)+'" data-number="'+(i+1)+'"><div class="item-head"><h3>Questão '+(i+1)+' – corrija aqui</h3><span class="count '+(check.ok?'ok':'')+'">'+(check.ok?'pronta':'falta ajustar')+'</span></div>'+
     '<p class="message"><b>Observação do professor:</b> '+esc(r.review?.[key]?.note||'')+'</p>'+
     '<div class="preview">'+previewHtml(r,fi,check,on)+'</div>'+
     (on?'<div class="studio-host" data-studio="fix"></div>':'<div class="compose-actions"><button type="button" data-act="open-fix">Editar esta questão</button></div>')+'</div>';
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
// Questão pronta, com o mesmo desenho da prova. marks: a letra é um botão que marca a correta.
function staticQuestion(p,{marks=false}={}){
 const {question:q,assets}=sentToEditor(p,images),html=l=>l.map(b=>renderBlock(b,{assets,diagrams:[]})).join('');
 return '<div class="stmt">'+html(q.statement)+'</div>'+
  (q.options.length?'<ol class="opts">'+q.options.map((o,k)=>{const on=Boolean(p.options[k]?.correct);return '<li class="'+(on?'right':'')+'">'+(marks?'<button type="button" class="letter" data-act="answer" data-k="'+k+'" title="Marcar como correta" aria-pressed="'+on+'">'+LETTERS[k]+'</button>':'<span class="letter static">'+LETTERS[k]+'</span>')+'<div class="opt-text">'+html(o.content)+'</div></li>';}).join('')+'</ol>':'')+
  (p.expected&&!marks?'<p class="muted">Resposta esperada: '+esc(p.expected)+'</p>':'');
}
// brief: só o que falta (a questão está aberta na folha logo abaixo).
function previewHtml(r,it,check,brief=false){
 const qs=questionsOf(r.id,it.id);
 if(!qs.length)return '<p class="muted">Nenhuma questão adicionada ainda. Escreva abaixo e toque em <b>Adicionar questão</b>.</p>';
 if(brief)return check.ok?'':'<p class="problem">'+esc((check.perQuestion[0]||[]).join('; '))+'</p>';
 const fix=String(it.id).startsWith('fix:');
 return qs.map((q,i)=>{
  const probs=check.perQuestion[i]||[],extra=i>=check.want;
  return '<div class="q '+(probs.length||extra?'bad':'good')+'" data-q="'+i+'">'+
   '<div class="q-head"><b>Questão '+(it.number??i+1)+'</b><small>'+(q.type==='essay'?'discursiva':'múltipla escolha')+'</small>'+(fix?'':'<span class="q-tools"><button type="button" class="edit-q" data-act="edit-q" title="Abrir esta questão na folha para editar">Editar</button><button type="button" class="del-q" data-act="del-q" title="Excluir esta questão">Excluir questão</button></span>')+'</div>'+
   (extra?'<p class="problem">Questão a mais: o pedido é de '+check.want+'. Apague esta ou peça para aumentar o pedido.</p>':'')+
   (probs.length?'<p class="problem">'+esc(probs.join('; '))+'</p>':'')+
   staticQuestion(q,{marks:true})+
   (q.type==='essay'?'<label class="expected">Resposta esperada (opcional, só o professor vê)<textarea rows="2" data-act="expected">'+esc(q.expected||'')+'</textarea></label>':'')+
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
   box.querySelector('.preview').innerHTML=previewHtml(r,fi,check,itemKey(r.id,fi.id)===fixing);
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

const where=el=>({rid:el.closest('[data-request]')?.dataset.request,iid:el.closest('[data-item]')?.dataset.item,q:Number(el.closest('[data-q]')?.dataset.q)});

app.addEventListener('input',e=>{
 const t=e.target;if(t.dataset.act!=='expected')return;
 const w=where(t);questionsOf(w.rid,w.iid)[w.q].expected=t.value;touch();
});
app.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b||b.tagName==='TEXTAREA')return;
 for(const s of Object.values(studios))s.flush();
 const act=b.dataset.act,w=where(b);
 if(act==='answer'){
  const k=Number(b.dataset.k),q=questionsOf(w.rid,w.iid)[w.q];
  q.options.forEach((o,i)=>{o.correct=i===k;});if(q.type==='multiple_response')q.type='multiple_choice';
  touch();refresh(w.rid,w.iid);
 }else if(act==='del-q'){
  if(!confirm('Excluir a questão '+(w.q+1)+' deste quadro?'))return;
  const y=scrollY,c=compose[itemKey(w.rid,w.iid)];
  questionsOf(w.rid,w.iid).splice(w.q,1);
  if(c?.editing===w.q)Object.assign(c,{content:blankContent({type:c.content.type}),editing:null});else if(c?.editing>w.q)c.editing--;
  touch();render();scrollTo(0,y);
 }else if(act==='pick'){
  current={rid:b.dataset.rid,iid:b.dataset.iid};render();
  app.querySelector('.editor')?.scrollIntoView({behavior:'smooth',block:'start'});
 }else if(act==='edit-q'){
  const c=compose[itemKey(w.rid,w.iid)],q=questionsOf(w.rid,w.iid)[w.q];if(!q)return;
  if(written(c.content)&&c.editing==null&&!confirm('A folha tem uma questão ainda não adicionada. Trocar pela questão '+(w.q+1)+'?'))return;
  Object.assign(c,{content:sentToContent(q,images),editing:w.q});render();
  app.querySelector('.composer')?.scrollIntoView({behavior:'smooth',block:'start'});studios.compose.focus();
 }else if(act==='compose-cancel'){
  const c=compose[itemKey(w.rid,w.iid)];Object.assign(c,{content:blankContent({type:c.content.type}),editing:null});saveDraft();render();
 }else if(act==='kind'){
  if((studios.compose.content.type==='essay')!==(b.dataset.kind==='essay'))studios.compose.update(c=>changeType(c,b.dataset.kind));
 }else if(act==='open-fix'){
  const y=scrollY;fixing=itemKey(w.rid,w.iid);render();scrollTo(0,y);app.querySelector('[data-studio=fix]')?.scrollIntoView({behavior:'smooth',block:'center'});
 }else if(act==='compose-add')composeAdd(w.rid,w.iid);
 else if(act==='send-all')sendAll();
 else if(act==='send-fix')sendFix(w.rid);
});
addEventListener('beforeunload',()=>{for(const s of Object.values(studios))s.flush();});

function composeAdd(rid,iid){
 const c=compose[itemKey(rid,iid)],list=questionsOf(rid,iid);
 if(!written(c.content)){alert('Escreva a questão na folha antes de adicionar.');studios.compose.focus();return;}
 const editing=c.editing!=null&&list[c.editing],q={...sent(c.content),id:editing?.id||newQid()};
 if(editing)list.splice(c.editing,1,q);else list.push(q);
 Object.assign(c,{content:blankContent({type:c.content.type}),editing:null});studioFor.compose='';
 touch();
 const y=scrollY;render();scrollTo(0,y);
 if(!editing){const qs=app.querySelectorAll('.editor .preview .q');qs[qs.length-1]?.scrollIntoView({behavior:'smooth',block:'center'});}
}
// Envio único: todas as provas de uma vez, numa transação só no servidor (ou tudo, ou nada).
async function sendAll(){
 const p=allProgress();
 if(!p.ok||sendingAll)return;
 const lines=p.list.map(x=>'• '+(x.r.docTitle||'Avaliação')+': '+x.want+(x.want===1?' questão':' questões')).join('\n');
 if(!confirm('Enviar '+p.want+(p.want===1?' questão':' questões')+' para o professor responsável?\n\n'+lines+'\n\nDepois do envio elas ficam travadas; se alguma precisar de ajuste, o professor devolve só ela.'))return;
 const all={};for(const x of p.list)all[x.r.id]=submissionOf(x.r);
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
  if(saved){drafts=saved.drafts||{};images=saved.images||{};compose=saved.compose||{};
   for(const byItem of Object.values(drafts))for(const k of Object.keys(byItem))byItem[k]=migrated(byItem[k]);
   for(const c of Object.values(compose))if(!c.content){const t=c.text||'';c.content=readContent(blankContent({type:hasOptions(t)?'multiple_choice':'essay'}),t);if(!t)c.content.type='multiple_choice';delete c.text;delete c.preview;}
  }
  invite={name:data.name||'',expiresAt:data.expiresAt||null,requests:data.requests||[]};
  for(const r of invite.requests){Object.assign(images,r.submission?.images||{});r.review??={};ensureFixDrafts(r);}
  render();
 }catch(e){error=e.message;render();}
}
start();
