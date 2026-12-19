// Página do convidado: a pessoa abre o link pessoal (convite.html#chave), vê os pedidos de questões
// de todas as provas, escreve ou cola as questões, marca o gabarito, põe imagens e envia.
// Não há conta: o servidor só aceita leitura e envio pelas funções que conferem a chave.
import './convite.css';
import cloudConfig from '../cloud-config.js';
import {publicRpc} from '../cloud.js';
import {parseQuestions} from '../paste.js';
import {STATUS,itemLabel,dateBR,checkSubmission} from '../requests.js';

const app=document.getElementById('app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LETTERS='ABCDEFGH';
const token=decodeURIComponent(location.hash.slice(1)).trim();
let invite=null,drafts={},images={},error='',busy={},sentMsg={};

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
 saveTimer=setTimeout(async()=>{const db=await idb;if(!db)return;try{db.transaction('drafts','readwrite').objectStore('drafts').put({drafts,images},token);}catch{}},400);
}

// ---------- Questões de um item: texto reconhecido + gabarito, imagens e resposta esperada ----------
const blankDraft=()=>({text:'',answers:{},pics:{},expected:{}});
const draftOf=(rid,iid)=>((drafts[rid]??={})[iid]??=blankDraft());
function questionsOf(rid,iid){
 const d=draftOf(rid,iid);
 return parseQuestions(d.text).map((p,i)=>{
  const pics=d.pics[i]||{};
  const options=p.options.map((o,k)=>({text:o.text,correct:d.answers[i]!=null?d.answers[i]===k:o.correct,image:pics.opt?.[k]||null}));
  const type=!options.length?'essay':p.type==='multiple_response'&&d.answers[i]!=null?'multiple_choice':p.type;
  return {type,statement:p.statement,images:[...(pics.st||[])],options,expected:d.expected[i]||''};
 });
}
function submissionOf(r){
 const items=(r.items||[]).map(it=>({itemId:it.id,questions:questionsOf(r.id,it.id)}));
 const used={};
 for(const it of items)for(const q of it.questions){for(const ref of q.images)used[ref]=images[ref];for(const o of q.options)if(o.image)used[o.image]=images[o.image];}
 for(const k of Object.keys(used))if(!used[k])delete used[k];
 return {version:1,items,images:used};
}
// Envio já feito em outro aparelho: refaz o texto e as marcações a partir dele.
function draftFromSubmission(r){
 for(const s of r.submission?.items||[]){
  const d=draftOf(r.id,s.itemId);
  if(d.text)continue;
  d.text=(s.questions||[]).map((q,i)=>(i+1)+') '+(q.statement||'')+(q.options||[]).map((o,k)=>'\n'+'abcdefgh'[k]+') '+o.text).join('')).join('\n\n');
  (s.questions||[]).forEach((q,i)=>{
   const right=(q.options||[]).findIndex(o=>o.correct);if(right>=0)d.answers[i]=right;
   const opt={};(q.options||[]).forEach((o,k)=>{if(o.image)opt[k]=o.image;});
   d.pics[i]={st:[...(q.images||[])],opt};
   if(q.expected)d.expected[i]=q.expected;
  });
 }
 Object.assign(images,r.submission?.images||{});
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
  '<p>'+(open.length?'Abaixo estão as questões pedidas a você. Para cada pedido, escreva ou cole as questões no quadro e confira como ficaram. Quando tudo estiver completo, toque em <b>Enviar</b>.':'Não há pedidos em aberto para você agora.')+'</p>'+
  (open.length?'<details><summary>Como escrever as questões</summary><ul>'+
   '<li>Numere as questões: <code>1)</code>, <code>2)</code> ou <code>Questão 3</code>.</li>'+
   '<li>Alternativas com letras: <code>a)</code> <code>b)</code> <code>c)</code>… Questão sem alternativas é discursiva.</li>'+
   '<li>Gabarito: toque na letra da alternativa correta (ou escreva <code>Resposta: B</code>).</li>'+
   '<li>Imagens: use os botões <b>+ Imagem</b> do enunciado ou de cada alternativa, ou arraste a imagem para a questão.</li>'+
   '<li>O rascunho fica guardado neste navegador enquanto você não envia.</li></ul></details>':'')+
  '</section>'+
  invite.requests.map(requestCard).join('')+
  '</main><input type="file" id="pick" accept="image/png,image/jpeg,image/webp" hidden>';
}
function requestCard(r){
 const done=r.status==='imported';
 const check=done?null:checkSubmission(r,submissionOf(r));
 return '<section class="card request" data-request="'+esc(r.id)+'">'+
  '<div class="req-head"><div><h2>'+esc(r.docTitle||'Avaliação')+'</h2><p class="muted">'+(r.requestedBy?'Pedido por '+esc(r.requestedBy)+' · ':'')+(r.due?'Prazo: <b>'+dateBR(r.due)+'</b>':'Sem prazo definido')+'</p></div><span class="chip '+esc(r.status)+'">'+esc(STATUS[r.status]||r.status)+'</span></div>'+
  (r.message?'<p class="message">'+esc(r.message).replace(/\n/g,'<br>')+'</p>':'')+
  (done?'<p class="saved">Suas questões já foram importadas para a prova. Obrigado!</p>':
   (r.items||[]).map((it,k)=>itemBlock(r,it,check.items[k])).join('')+
   '<div class="send">'+(sentMsg[r.id]?'<p class="saved">'+esc(sentMsg[r.id])+'</p>':'')+
   (r.status==='submitted'&&r.submittedAt&&!sentMsg[r.id]?'<p class="muted">Enviado em '+new Date(r.submittedAt).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})+'. Você ainda pode corrigir e enviar de novo até o professor importar.</p>':'')+
   '<button class="primary" data-act="send" '+(check.ok&&!busy[r.id]?'':'disabled')+'>'+(busy[r.id]?'Enviando…':r.status==='submitted'?'Enviar de novo':'Enviar questões')+'</button>'+
   (check.ok?'':'<small class="muted">O botão libera quando todas as questões pedidas estiverem completas.</small>')+'</div>')+
  '</section>';
}
function itemBlock(r,it,check){
 const d=draftOf(r.id,it.id);
 return '<div class="item" data-item="'+esc(it.id)+'">'+
  '<div class="item-head"><h3>'+esc(itemLabel(it))+'</h3><span class="count '+(check.ok?'ok':'')+'">'+Math.min(check.have,check.want)+' de '+check.want+'</span></div>'+
  (it.notes?'<p class="notes">'+esc(it.notes)+'</p>':'')+
  '<textarea rows="'+Math.min(14,4+3*check.want)+'" spellcheck="true" data-act="text" placeholder="'+esc(placeholder(it))+'">'+esc(d.text)+'</textarea>'+
  '<div class="preview">'+previewHtml(r,it,check)+'</div></div>';
}
const placeholder=it=>it.type==='essay'?'1) Explique o funcionamento de …':'1) Qual dispositivo protege o motor contra sobrecarga?\na) Contator\nb) Relé térmico\nc) Botoeira\nd) Fusível';
function previewHtml(r,it,check){
 const qs=questionsOf(r.id,it.id);
 if(!qs.length)return '<p class="muted">As questões reconhecidas aparecem aqui, como vão ficar na prova.</p>';
 const thumb=(ref,act,extra)=>images[ref]?'<span class="thumb"><img src="'+esc(images[ref].url)+'" alt=""><button type="button" class="x" data-act="'+act+'" '+extra+' aria-label="Tirar imagem">×</button></span>':'';
 return qs.map((q,i)=>{
  const probs=check.perQuestion[i]||[];
  const extra=i>=check.want;
  return '<div class="q '+(probs.length||extra?'bad':'good')+'" data-q="'+i+'">'+
   '<div class="q-head"><b>Questão '+(i+1)+'</b><small>'+(q.type==='essay'?'discursiva':'múltipla escolha')+'</small></div>'+
   (extra?'<p class="problem">Questão a mais: o pedido é de '+check.want+'. Apague esta ou peça para aumentar o pedido.</p>':'')+
   (probs.length?'<p class="problem">'+esc(probs.join('; '))+'</p>':'')+
   '<div class="stmt">'+(q.statement?esc(q.statement).replace(/\n/g,'<br>'):'<span class="muted">sem texto</span>')+'</div>'+
   '<div class="pics">'+q.images.map((ref,k)=>thumb(ref,'del-st','data-k="'+k+'"')).join('')+'<button type="button" class="add-img" data-act="img-st">+ Imagem no enunciado</button></div>'+
   (q.options.length?'<ol class="opts">'+q.options.map((o,k)=>'<li class="'+(o.correct?'right':'')+'"><button type="button" class="letter" data-act="answer" data-k="'+k+'" title="Marcar como correta" aria-pressed="'+o.correct+'">'+LETTERS[k]+'</button><span class="opt-text">'+(o.text?esc(o.text):'<span class="muted">vazia</span>')+'</span>'+
    (o.image?thumb(o.image,'del-opt','data-k="'+k+'"'):'<button type="button" class="add-img small" data-act="img-opt" data-k="'+k+'" title="Imagem nesta alternativa">+ Imagem</button>')+'</li>').join('')+'</ol>':
    '<label class="expected">Resposta esperada (opcional, só o professor vê)<textarea rows="2" data-act="expected">'+esc(draftOf(r.id,it.id).expected[i]||'')+'</textarea></label>')+
   '</div>';
 }).join('');
}
// Atualiza só a prévia e o rodapé do pedido (o quadro de texto continua com o cursor onde estava).
function refresh(rid,iid){
 const r=invite.requests.find(x=>x.id===rid),card=app.querySelector('[data-request="'+CSS.escape(rid)+'"]');
 if(!r||!card)return;
 const check=checkSubmission(r,submissionOf(r));
 (r.items||[]).forEach((it,k)=>{
  if(iid&&it.id!==iid)return;
  const box=card.querySelector('[data-item="'+CSS.escape(it.id)+'"]');
  box.querySelector('.preview').innerHTML=previewHtml(r,it,check.items[k]);
  const c=box.querySelector('.count');c.textContent=Math.min(check.items[k].have,check.items[k].want)+' de '+check.items[k].want;c.classList.toggle('ok',check.items[k].ok);
 });
 const send=card.querySelector('[data-act="send"]');
 if(send){send.disabled=!check.ok||busy[rid];const hint=card.querySelector('.send small');if(hint)hint.hidden=check.ok;}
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
 if(act!=='text'&&act!=='expected')return;
 const w=where(t),d=draftOf(w.rid,w.iid);
 if(act==='text'){d.text=t.value;refresh(w.rid,w.iid);}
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
 }else if(act==='send')send(w.rid);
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

async function send(rid){
 const r=invite.requests.find(x=>x.id===rid);
 const submission=submissionOf(r);
 if(!checkSubmission(r,submission).ok)return;
 busy[rid]=true;refresh(rid);
 const btn=app.querySelector('[data-request="'+CSS.escape(rid)+'"] [data-act="send"]');if(btn)btn.textContent='Enviando…';
 try{
  const res=await publicRpc(cloudConfig,'invite_submit',{p_token:token,p_request:rid,p_submission:submission});
  r.status='submitted';r.submittedAt=res?.submittedAt||new Date().toISOString();r.submission=submission;
  sentMsg[rid]='Questões enviadas! O professor recebe um aviso na prova. Se precisar corrigir algo, edite aqui e envie de novo.';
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
  if(saved){drafts=saved.drafts||{};images=saved.images||{};}
  invite={name:data.name||'',requests:data.requests||[]};
  for(const r of invite.requests)if(r.submission)draftFromSubmission(r);
  render();
 }catch(e){error=e.message;render();}
}
start();
