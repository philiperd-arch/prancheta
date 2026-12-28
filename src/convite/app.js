// Página do convidado: a pessoa abre o link pessoal (convite.html#chave), vê os pedidos de questões
// de todas as provas, escreve ou cola as questões, marca o gabarito, põe imagens e envia.
// Não há conta: o servidor só aceita leitura e envio pelas funções que conferem a chave.
import {symbolTitle} from '../symbol-names.js';
import '../hover-name.js';
import {startUnderline} from '../spell/underline.js';
import {requestChanges,extraTitle,isExtra,splitExtra,joinExtras,sentBefore} from '../extra-requests.js';
import {ZONE} from '../clock.js';
import './convite.css';
import cloudConfig from '../cloud-config.js';
import {publicRpc} from '../cloud.js';
import 'katex/dist/katex.min.css';
import {questionSets,readyParts} from './question-sets.js';
import {twinEdits,twinState} from './twins.js';
import {STATUS,asType,classTotals,Q_STATUS,itemLabel,dateBR,checkItem,checkQuestion,checkSubmission,classNames,groupItems,isRecovery,orderedItems,regularFirst,sameSent,imageRefs,questionKey,reviewOf,parseMarked,sentFromContent,sentToEditor} from '../requests.js';
import {htmlToSource,trimOptions} from '../question-text.js';
import {esc,renderBlock} from '../render.js';
import {shrinkImage} from '../shrink-image.js';
import {insideMath} from '../mathtext.js';
import {icon} from '../icons.js';
import {SHIFTS} from '../linking.js';
import {openEquation} from '../equation-dialog.js';
import {overdue} from '../linking.js';
import {emptyPack,mergePacks,packDraft,packRefs,same,samePack,unpackDraft} from './draft-merge.js';
import {equationHtml,htmlToText,sourceToHtml,supportHtml,tableHtml} from './live-preview.js';

const app=document.getElementById('app');
const LETTERS='ABCDEFGH';
const token=decodeURIComponent(location.hash.slice(1)).trim();
let invite=null,drafts={},images={},error='',busy={},sentMsg={},sendingAll=false,allMsg='',touched=false;
// Turma aberta para elaborar (pedido e linha; null = tela inicial), prova escolhida no topo e o quadro "Colar questão em texto" de cada linha.
let current=null,examPick='',compose={};
// Questões prontas ficam recolhidas; aqui, as que a pessoa abriu (código da questão).
const opened=new Set();

// ---------- Ferramentas do quadro de texto ----------
const WRAP={b:['**','texto'],i:['_','texto'],u:['__','texto'],sup:['^','2'],sub:['~','2']};
const BLOCKS={table:'| Grandeza | Valor |\n| Tensão | 220 V |\n| Corrente | 10 A |',support:'> Escreva aqui o texto de apoio.\n> Fonte: autor, obra, ano.',list:'- primeiro item\n- segundo item'};
const SYMBOLS=['Ω','µ','Δ','π','α','β','θ','λ','ω','τ','φ','°','±','×','·','÷','≤','≥','≠','≈','→','⇒','∞','½','²','³'];
const TOOLS=[['undo','↶','Desfazer'],['redo','↷','Refazer'],['b','<b>N</b>','Negrito'],['i','<i>I</i>','Itálico'],['u','<u>S</u>','Sublinhado'],['sup','x²','Sobrescrito'],['sub','x₂','Subscrito'],['clear','A<small>✕</small>','Limpar a formatação do trecho selecionado'],['symbols','Ω','Símbolos'],['eq','∑ Equação','Equação: monte com botões. Com o cursor numa equação do texto, abre essa equação'],['list','• Lista','Lista'],['table','▦ Tabela','Tabela'],['img',icon('image')+' Imagem','Imagem no enunciado ou numa alternativa'],['support','❝ Texto de apoio','Texto de apoio']];
const toolbar=()=>'<div class="fmt" role="toolbar" aria-label="Formatação">'+TOOLS.map(([k,label,title])=>'<button type="button" data-act="fmt" data-fmt="'+k+'" title="'+title+'" aria-label="'+title+'">'+label+'</button>').join('')+'</div><div class="fmt symbols" hidden>'+SYMBOLS.map(x=>'<button type="button" data-act="symbol" data-v="'+x+'" title="'+symbolTitle(x)+'">'+x+'</button>').join('')+'</div><div class="fmt img-to" hidden></div>';
// insertText mantém o Desfazer do navegador.
function put(ta,text,from=ta.selectionStart,to=ta.selectionEnd){
 ta.focus({preventScroll:true});ta.setSelectionRange(from,to);
 if(!(text?document.execCommand('insertText',false,text):from===to||document.execCommand('delete'))){ta.setRangeText(text,from,to,'end');ta.dispatchEvent(new Event('input',{bubbles:true}));}
}
function putBlock(ta,text){
 const before=ta.value.slice(0,ta.selectionEnd),after=ta.value.slice(ta.selectionEnd);
 // No meio de uma linha, o bloco vai para a linha de baixo.
 const eol=ta.selectionEnd+(after.indexOf('\n')<0?after.length:after.indexOf('\n')),empty=!before.slice(before.lastIndexOf('\n')+1).trim()&&!after.split('\n')[0].trim();
 // Com o cursor bem no começo do texto, entra antes dele.
 const at=empty||!before?ta.selectionEnd:eol,start=empty||!before?'':'\n';
 put(ta,start+text+(empty&&ta.value[at]==='\n'||at===eol&&!empty&&before&&after?'':'\n'),at,at);
 return at+start.length;
}
// Equação do texto onde está o cursor: {from, to, tex, display}.
function equationAt(text,a,b){
 for(const m of text.matchAll(/\$\$([^$\n]+)\$\$|\$([^$\n]+)\$/g))if(a>=m.index&&b<=m.index+m[0].length&&(a>m.index||b>a)&&(a<m.index+m[0].length||b>a))return {from:m.index,to:m.index+m[0].length,tex:(m[1]??m[2]).trim(),display:m[1]!=null};
 return null;
}
function equation(ta){
 const a=ta.selectionStart,b=ta.selectionEnd,at=equationAt(ta.value,a,b),line=ta.value.slice(ta.value.lastIndexOf('\n',a-1)+1,a);
 openEquation({tex:at?.tex||'',display:at?.display||false,editing:Boolean(at),onCancel(){ta.focus({preventScroll:true});ta.setSelectionRange(a,b);},onDone({tex,display}){
  const from=at?at.from:a,to=at?at.to:b;
  if(!tex)put(ta,'',from,at?to:from);
  else if(!display)put(ta,'$'+tex+'$',from,to);
  else{
   // Em linha própria: separa do texto que houver antes e depois.
   const before=ta.value.slice(0,from),after=ta.value.slice(to);
   if(/^\s*\(?[a-e][).]/i.test(line)&&!at)put(ta,'$'+tex+'$',from,to);// numa alternativa ela fica na linha
   else put(ta,(before&&!before.endsWith('\n')?'\n':'')+'$$'+tex+'$$'+(after.startsWith('\n')?'':'\n'),from,to);
  }
  showPreview(ta);
 }});
}
const plainMarks=t=>t.replace(/\*\*([^*\n]+)\*\*/g,'$1').replace(/(^|[^_])__([^_\n]+)__(?!_)/g,'$1$2').replace(/(^|[^_\w])_([^_\n]+)_(?![_\w])/g,'$1$2').replace(/\^([^^\n]+)\^/g,'$1').replace(/~([^~\n]+)~/g,'$1');
function applyFormat(ta,kind){
 const a=ta.selectionStart,b=ta.selectionEnd,sel=ta.value.slice(a,b);
 if(kind==='undo'||kind==='redo'){ta.focus({preventScroll:true});document.execCommand(kind);}
 else if(kind==='symbols'){const box=ta.parentElement.querySelector('.symbols');box.hidden=!box.hidden;}
 else if(kind==='eq')equation(ta);
 else if(kind==='clear'){if(sel)put(ta,sel.split(/(\$[^$\n]+\$)/g).map((p,i)=>i%2?p:plainMarks(p)).join(''));else ta.focus({preventScroll:true});}
 else if(kind==='list'&&sel.trim())put(ta,sel.split('\n').map(l=>l.trim()?'- '+l.replace(/^\s*[-•]\s+/,''):l).join('\n'));
 else if(BLOCKS[kind]){const at=putBlock(ta,BLOCKS[kind]);if(kind!=='table')ta.setSelectionRange(at+2,at+BLOCKS[kind].split('\n')[0].length);showPreview(ta);}
 else if(WRAP[kind]&&!insideMath(ta.value.slice(0,a))){
  const [m,sample]=WRAP[kind];
  // Já está marcado: tira. Espaços das pontas e quebras de linha ficam fora da marca.
  if(sel.startsWith(m)&&sel.endsWith(m)&&sel.length>2*m.length){put(ta,sel.slice(m.length,-m.length));return;}
  const text=(sel.trim()?sel:sample).split('\n').map(l=>l.replace(/^(\s*)(.*?)(\s*)$/,(_,x,y,z)=>y?x+m+y+m+z:l)).join('\n');
  put(ta,text);
  if(!sel.trim())ta.setSelectionRange(a+m.length,a+m.length+sample.length);
 }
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
function saveDraft(){keepDraft();pushProgress();lastChange=Date.now();queueSync(1600);}
function keepDraft(){
 clearTimeout(saveTimer);
 saveTimer=setTimeout(async()=>{const db=await idb;if(!db)return;try{db.transaction('drafts','readwrite').objectStore('drafts').put({drafts,images,compose,sync:{rev:sync.rev,base:sync.base,at:sync.at}},token);}catch{}},400);
}
// ---------- O mesmo rascunho em todos os aparelhos que abrem o link ----------
// Cada aparelho guarda a última versão em comum (base) e junta as mudanças dos dois lados (draft-merge.js).
const sync={rev:0,base:emptyPack(),at:{},last:null,state:'',off:false};
let syncTimer=null,syncing=null,lastChange=0,lastCheck=0;
const SYNC_TEXT={ok:'Rascunho salvo online: continue em qualquer aparelho com este mesmo link.',busy:'Salvando o rascunho…',offline:'Sem conexão: o rascunho está guardado neste aparelho e será enviado depois.',local:'O rascunho fica guardado só neste aparelho até o envio.'};
const syncNote=()=>'<p class="sync-note" data-state="'+sync.state+'" role="status">'+(SYNC_TEXT[sync.state]||'')+'</p>';
function syncState(s){if(sync.state===s)return;sync.state=s;const n=app.querySelector('.sync-note');if(n)n.outerHTML=syncNote();}
const activeRid=rid=>invite.requests.some(r=>r.id===rid&&(r.status==='open'||r.status==='correction'));
function packNow(){
 const p=packDraft(drafts,compose,activeRid),was=sync.last;
 if(was)for(const part of ['items','boxes'])for(const k of new Set([...Object.keys(p[part]),...Object.keys(was[part])]))if(!same(p[part][k],was[part][k]))sync.at[k]=Date.now();
 sync.last=p;p.at={...sync.at};
 return p;
}
// Não troca o texto debaixo de quem está digitando, com uma janela aberta ou durante um envio.
const occupied=()=>Date.now()-lastChange<1500||Boolean(document.querySelector('dialog[open]'))||sendingAll||Object.values(busy).some(Boolean);
function queueSync(ms){if(sync.off||!invite)return;clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,ms);}
const syncNow=()=>syncing??=syncOnce().catch(e=>{
 if(e.status===404){sync.off=true;syncState('local');}// o servidor ainda não tem esta parte: vale o rascunho do navegador
 else{syncState(e.status?'local':'offline');queueSync(15000);}
}).finally(()=>{syncing=null;});
async function syncOnce(){
 if(sync.off||!invite)return;
 for(let turn=0;turn<4;turn++){
  const got=await publicRpc(cloudConfig,'invite_draft_get',{p_token:token,p_rev:sync.rev});
  if(!got){sync.off=true;syncState('local');return;}
  if(got.rev!==sync.rev){
   if(got.data){
    const theirs={...emptyPack(),...got.data},want=packRefs(theirs).filter(k=>!images[k]);
    // Os pedidos também podem ter mudado (enviados no outro aparelho).
    const [now,pics]=await Promise.all([publicRpc(cloudConfig,'invite_get',{p_token:token}),want.length?publicRpc(cloudConfig,'invite_draft_pics_get',{p_token:token,p_refs:want}):{}]);
    if(!now?.requests)return;
    if(occupied()){queueSync(1600);return;}
    Object.assign(images,pics||{});
    const before=screenState();
    adopt(now);
    const merged=mergePacks(sync.base,packNow(),theirs);
    unpackDraft(merged,drafts,compose,activeRid);
    dropAllSent();
    for(const r of invite.requests)ensureFixDrafts(r);
    seeTwins();
    sync.base=theirs;sync.rev=got.rev;sync.at=merged.at;sync.last=packDraft(drafts,compose,activeRid);
    repaint(before);
   }else{sync.rev=got.rev;sync.base=emptyPack();}
   keepDraft();
  }
  const mine=packNow(),refs=packRefs(mine),lost=refs.filter(k=>!images[k]);
  // Imagem que ainda estava subindo no outro aparelho quando o texto chegou.
  if(lost.length){const pics=await publicRpc(cloudConfig,'invite_draft_pics_get',{p_token:token,p_refs:lost});if(Object.keys(pics||{}).length){Object.assign(images,pics);if(!occupied())repaint('');keepDraft();}}
  if(samePack(mine,sync.base)&&!sync.pics){syncState('ok');return;}
  syncState('busy');
  const res=await publicRpc(cloudConfig,'invite_draft_save',{p_token:token,p_rev:sync.rev,p_data:mine,p_refs:refs});
  if(res.conflict)continue;
  sync.rev=res.rev;sync.base=mine;sync.pics=true;keepDraft();
  for(const k of res.missing||[])if(images[k])await publicRpc(cloudConfig,'invite_draft_pic_save',{p_token:token,p_ref:k,p_pic:images[k]}).catch(e=>{if(!e.status)throw e;});// recusada pelo servidor: segue com as outras
  sync.pics=false;syncState('ok');return;
 }
 queueSync(3000);
}
// O que está à vista: só redesenha se isso mudou, e devolve o cursor ao lugar.
function screenState(){
 if(!current)return '';
 const k=itemKey(current.rid,current.iid),c=compose[k];
 return JSON.stringify([invite.requests.find(r=>r.id===current.rid)||null,drafts[current.rid]?.[current.iid]?.list||[],c?.text||'',c?.editing??null,imageRefs(c?.base||{})]);
}
function repaint(before){
 if(before&&before===screenState()){updateProgress();return;}
 const a=document.activeElement,item=a?.closest?.('[data-item]')?.dataset.item,act=a?.tagName==='TEXTAREA'?a.dataset.act:'',at=act?[a.selectionStart,a.selectionEnd]:null,y=scrollY;
 pvRange=null;render();
 const back=act&&[...app.querySelectorAll('textarea[data-act="'+act+'"]')].find(t=>t.closest('[data-item]')?.dataset.item===item);
 if(back){back.focus({preventScroll:true});back.setSelectionRange(...at);}
 scrollTo(0,y);
}
// De volta à página (ou de tempos em tempos com ela à vista): busca o que foi feito no outro aparelho.
const look=e=>{
 if(document.hidden||Date.now()-lastCheck<=2000)return;
 lastCheck=Date.now();if(occupied())return;
 queueSync(0);
 // Sem ninguém mexendo, não consulta os pedidos: a consulta conta como acesso, e o editor entenderia que a pessoa os viu.
 if(Date.now()-lastLoad>(e?4000:45000)&&(e||Date.now()-lastChange<180000))checkRequests();
};
// O pedido pode mudar com a página aberta (questão dispensada, quantidade nova): mostra o que mudou, sem perder o que foi escrito.
let lastLoad=Date.now(),known='',news='';
async function checkRequests(){
 if(!invite)return;lastLoad=Date.now();
 const now=await publicRpc(cloudConfig,'invite_get',{p_token:token}).catch(()=>null);
 if(!now?.requests||JSON.stringify(now.requests)===known)return;
 if(occupied()){lastLoad=0;return;}
 const before=screenState(),had=current&&itemKey(current.rid,current.iid),text=requestChanges(invite.requests,now.requests).map(x=>{
  const what=(x.it.discipline||'Disciplina')+(className(x.it)?' – '+className(x.it):''),many=n=>plural(n,'questão','questões');
  return x.kind==='off'?'Não precisa mais fazer: '+what+' ('+many(x.was)+').':x.kind==='new'?'Pedido novo: '+what+' ('+many(x.n)+').':what+': agora são '+many(x.n)+' (eram '+x.was+').';
 });
 if(text.length)news=text.join('\n');
 adopt(now);repaint(text.length?'':before);
 if(had&&!current)scrollTo(0,0);
}
let partMsg='';// depois de enviar só uma parte
const newsHtml=()=>(partMsg?'<div class="news sent" role="status"><p>'+esc(partMsg)+'</p><button type="button" data-act="part-ok">Entendi</button></div>':'')+newsText();
const newsText=()=>news?'<div class="news" role="status"><p><b>O pedido mudou.</b><br>'+esc(news).replace(/\n/g,'<br>')+'</p><button type="button" data-act="news-ok">Entendi</button></div>':'';
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(invite&&!sync.off)syncNow();}else look(true);});
addEventListener('focus',look);addEventListener('online',()=>queueSync(0));
setInterval(()=>look(),12000);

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
// Questão → texto do quadro (o mesmo formato de colar questões).
const questionText=(q,marks=false)=>(q.statement||'')+(q.options||[]).map((o,k)=>'\n'+'abcdefgh'[k]+') '+o.text+(marks&&o.correct?' *':'')).join('');
// Texto do quadro "Colar questão em texto" → questões (uma questão sem número também vale).
function parseCompose(text,type){
 const t=String(text||'').trim();if(!t)return [];
 let list=parseMarked(t);
 if(!list.length||!/^\s*(\d+\s*[).:-]|quest)/i.test(t))list=parseMarked('1) '+t);
 return list.map(p=>asType({type:p.options.length?p.type:'essay',statement:p.statement,images:[],options:p.options.map(o=>({text:o.text,correct:!!o.correct,image:null})),expected:''},type));
}
const itemOf=(rid,iid)=>{const r=invite.requests.find(x=>x.id===rid);return (r?.items||[]).find(x=>x.id===iid)||(r&&String(iid).startsWith('fix:')?fixesOf(r).map(f=>fixItem(r,f)).find(x=>x.id===iid):null);};
// Texto mudado: imagens, resposta esperada e código continuam os da questão de antes.
const merged=(q,base)=>base?{...q,images:base.images||[],expected:base.expected||'',options:q.options.map((o,k)=>({...o,image:base.options?.[k]?.image||null})),...(base.rich?{rich:base.rich}:{}),...(base.id?{id:base.id}:{})}:q;
// Como merged, mas alternativa que só tem imagem (sem texto no quadro) também entra.
function withPics(q,base,type){
 if(!base)return q;
 const out=merged(q,base);
 if(type!=='essay')(base.options||[]).forEach((o,k)=>{if(o?.image&&k>=out.options.length)for(let i=out.options.length;i<=k;i++)out.options.push({text:'',correct:Boolean(base.options[i]?.correct),image:base.options[i]?.image||null});});
 if(out.options.length&&out.type==='essay')out.type='multiple_choice';
 return out;
}
function submissionOf(r,listOf=it=>questionsOf(r.id,it.id)){
 // Cada questão tem um código fixo (id): é por ele que o editor aprova, rejeita ou devolve.
 const items=(r.items||[]).map(it=>({itemId:it.id,questions:listOf(it)}));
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
// Prazo vencido sem envio (late, visto ao carregar): o pedido se encerra e volta a abrir se o prazo for prorrogado.
const openRequests=()=>(invite?.requests||[]).filter(r=>r.status==='open'&&!r.late);
const isClosed=r=>r.status==='imported'||Boolean(r.late);
function itemProgress(check){return {done:Math.min(check.want,check.perQuestion.filter((p,i)=>!p.length&&i<check.want).length),want:check.want};}
function requestProgress(r){
 const c=checkSubmission(r,submissionOf(r),barred);
 const parts=c.items.map(itemProgress);
 return {done:parts.reduce((a,p)=>a+p.done,0),want:parts.reduce((a,p)=>a+p.want,0),ok:c.ok,items:c.items.map((x,k)=>({item:x.item,...parts[k]}))};
}
function allProgress(){
 const rs=openRequests().map(r=>({r,...requestProgress(r)}));
 return {list:rs,done:rs.reduce((a,x)=>a+x.done,0),want:rs.reduce((a,x)=>a+x.want,0),ok:rs.length>0&&rs.every(x=>x.ok)};
}
const bar=(done,want,attr='')=>'<div class="progress" '+attr+'><div class="bar"><i style="width:'+(want?Math.round(done/want*100):0)+'%"></i></div><span>'+done+' de '+want+'</span></div>';
// Questões prontas de uma turma. A que está aberta no quadro para edição espera: a mudança ainda não foi salva.
function readyOf(r,it){const list=questionsOf(r.id,it.id),bad=checkItem(it,list,barred).perQuestion,open=compose[itemKey(r.id,it.id)]?.editing;return list.filter((q,i)=>!bad[i].length&&i!==open);}
// O que dá para enviar agora (invite.parts: 0 = só pedidos inteiros; 1 = turmas completas; 2 = qualquer questão pronta).
// only: só uma turma ({rid,iid}) ou só a prova regular ('regular').
function partsNow(p,only=null){
 const all=p.list.flatMap(x=>x.items.map(i=>({...i,r:x.r,ready:readyOf(x.r,i.item)}))),go=readyParts(all,invite.parts>1),whole=r=>all.filter(x=>x.r===r).every(x=>go.some(y=>y.r===r&&y.item===x.item));
 const list=go.filter(x=>(invite.parts||whole(x.r))&&(!only||(only==='regular'?!isRecovery(x.item):x.r.id===only.rid&&x.item.id===only.iid))),rest=all.filter(x=>!list.some(y=>y.whole&&y.r===x.r&&y.item===x.item));
 return {list,rest,n:list.reduce((a,x)=>a+x.n,0),regular:list.length>0&&list.every(x=>x.whole&&!isRecovery(x.item))&&rest.every(x=>isRecovery(x.item))};
}
function partButton(p){
 const x=partsNow(p);if(p.ok||!x.list.length)return '';
 // Regular completa e recuperação pela metade: dá para mandar tudo o que está pronto ou só a regular.
 const reg=x.regular?null:partsNow(p,'regular');
 return '<button class="primary" data-act="send-part" '+(sendingAll?'disabled':'')+'>'+(sendingAll?'Enviando…':x.regular?'Enviar a prova regular ('+plural(x.n,'questão','questões')+')':x.n===1?'Enviar a questão pronta':'Enviar as '+x.n+' questões prontas')+'</button>'+
  (reg?.regular?'<button data-act="send-part" data-only="regular" '+(sendingAll?'disabled':'')+'>Enviar só a prova regular ('+plural(reg.n,'questão','questões')+')</button>':'')+
  '<small class="muted">'+(x.regular?'A recuperação continua aberta aqui para você terminar e enviar depois.':'O resto continua aberto aqui para você terminar e enviar depois.')+'</small>';
}
// Uma informação por linha: disciplina, curso e, embaixo, cada turma. O ano só aparece em pedido sem turma.
function summaryHtml(items){
 const by=new Map();
 for(const x of regularFirst(items,x=>x.item)){const it=x.item,course=[it.course,it.classes?.length?'':it.year].filter(Boolean).join(' · '),k=JSON.stringify([it.discipline,course]);if(!by.has(k))by.set(k,{it,course,rows:[]});by.get(k).rows.push(x);}
 return '<div class="sum-grid">'+[...by.values()].map(({it,course,rows})=>'<div class="sum-group"><b>'+esc(it.discipline||'Disciplina')+'</b>'+(course?'<span>'+esc(course)+'</span>':'')+'<ul>'+rows.map(x=>'<li class="'+(x.done>=x.want?'ok':'')+'"><span class="sum-class">'+esc(classNames({...x.item,modality:''}).join(', ')||'Todas as turmas')+'</span>'+shiftChip(x.item)+(isRecovery(x.item)?'<span class="rec">Recuperação</span>':'')+'<b>'+x.done+'/'+x.want+'</b></li>').join('')+'</ul></div>').join('')+'</div>';
}
function sendAllCard(){
 const p=allProgress(),part=partButton(p);
 if(!p.list.length)return allMsg?'<section class="card"><p class="saved">'+esc(allMsg)+'</p></section>':'';
 return '<section class="card send-all" id="send-all"><h2>'+icon('clipboardCheck')+'Enviar</h2>'+
  titlesOf(p.list.map(x=>x.r)).map(e=>'<h3 class="sum-exam">'+esc(e.docTitle||'Avaliação')+'</h3>'+summaryHtml(p.list.filter(x=>(x.r.docTitle||'Avaliação')===(e.docTitle||'Avaliação')).flatMap(x=>x.items))).join('')+
  '<p class="sum-total">Total <b>'+p.done+'/'+p.want+'</b></p>'+
  (part||'<button class="primary" data-act="send-all" '+(p.ok&&!sendingAll?'':'disabled')+'>'+(sendingAll?'Enviando…':'Enviar todas as questões')+'</button>')+
  (p.ok||part?'':'<small class="muted">'+(invite.parts>1?'Dá para enviar as questões prontas a qualquer hora, sem esperar o resto.':invite.parts?'O botão libera quando uma turma estiver completa. O resto pode ir depois.':'O botão libera quando todas as questões pedidas, de todas as provas, estiverem completas.')+'</small>')+'</section>';
}
function updateProgress(){
 if(!current){const y=scrollY;render();scrollTo(0,y);return;}
 const t=app.querySelector('.class-tabs');if(t)t.outerHTML=tabsHtml();
 const n=app.querySelector('.next-step');if(n)n.outerHTML=nextHtml();
}

// ---------- Tela ----------
const logo='<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 3 7.5 12 12l9-4.5L12 3Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/></svg>';
const plural=(n,one,many)=>n+' '+(n===1?one:many);
const pct=(done,want)=>want?Math.round(done/want*100):0;
const typeText=it=>it.type==='essay'?'Discursiva':it.type&&it.type!=='any'?'Múltipla escolha':'Livre';
const SHIFT_ICON={M:'sun',V:'sunset',N:'moon',I:'sun'};
const shiftOf=it=>{const l=[...new Set((it.classes||[]).map(c=>c.shift||''))];return l.length===1?l[0]:'';};
const shiftChip=it=>{const x=shiftOf(it);return SHIFTS[x]?'<span class="shift '+x+'">'+SHIFTS[x]+'</span>':'';};
const className=it=>classNames(it).join(', ')||'Todas as turmas'+(it.course?' de '+it.course:'');
const classHtml=it=>esc(className(it)).replaceAll('(recuperação)','<span class="rec-t">(recuperação)</span>');
const stateOf=p=>p.done>=p.want?['done','Concluída','circleCheck']:p.done?['editing','Em elaboração','pencil']:['pending','Pendente','circleAlert'];
// Cópia, em outra turma, de uma questão que saiu da prova: não conta, e a próxima que entrar fica no lugar dela.
const sentIn=(it,out)=>invite.requests.flatMap(r=>r.status==='open'?[]:(r.items||[]).filter(y=>(y.discipline||'')===(it.discipline||'')).flatMap(y=>((r.submission?.items||[]).find(s=>s.itemId===y.id)?.questions||[]).filter((q,i)=>isGone(r,y,q,i)===out)));
const isDropped=(q,it)=>!String(it.id).startsWith('fix:')&&sentIn(it,true).some(x=>sameSent(x,q))&&!sentIn(it,false).some(x=>sameSent(x,q));
const barred=(q,it)=>isDropped(q,it)?'Esta questão foi excluída da prova e não conta. A próxima que você adicionar entra no lugar dela':'';
const keptOf=(rid,it)=>questionsOf(rid,it.id).filter(q=>!isDropped(q,it));
const dropDropped=(rid,it)=>{const l=questionsOf(rid,it.id);for(let i=l.length-1;i>=0;i--)if(isDropped(l[i],it))l.splice(i,1);};
const progressOf=(rid,it)=>itemProgress(checkItem(it,questionsOf(rid,it.id),barred));
// O mesmo pedido (disciplina, curso, ano, tipo) em várias turmas: um quadro com um cartão por turma.
// Os adicionais do mesmo curso e ano ficam juntos; x.list traz cada turma com o pedido dela.
const groupsOf=rs=>regularFirst(joinExtras(rs.flatMap(r=>groupItems(r.items).map(g=>({r,g})))),x=>x.g,x=>x.r.docTitle);
const titlesOf=rs=>[...new Map(rs.map(r=>[r.docTitle||'Avaliação',r])).values()];
function helpHtml(){
 return '<dialog id="help"><div class="dlg-head"><h2>Como escrever as questões</h2><button type="button" data-act="close" aria-label="Fechar">×</button></div><ul>'+
   '<li>Toque em <b>Elaborar questões</b> na turma, escreva ou cole no quadro e toque em <b>Adicionar questão</b>. Dá para enviar as questões prontas a qualquer hora: o que faltar continua aberto aqui. Com tudo pronto, volte à tela inicial e toque em <b>Enviar todas as questões</b>.</li>'+
   '<li>Numere as questões: <code>1)</code>, <code>2)</code> ou <code>Questão 3</code>.</li>'+
   '<li>Alternativas com letras: <code>a)</code> <code>b)</code> <code>c)</code>… O tipo de cada questão é definido por quem pediu: nas discursivas, <code>a)</code> e <code>b)</code> são itens do enunciado.</li>'+
   '<li>Gabarito: toque na letra da alternativa correta (ou escreva <code>Resposta: B</code>).</li>'+
   '<li>Equações: toque em <b>∑ Equação</b> e monte com os botões. Para mudar uma equação, ponha o cursor nela no texto e toque em <b>∑ Equação</b> de novo.</li>'+
   '<li>Imagens: ao escrever, use o botão <b>Imagem</b> e escolha o enunciado ou a alternativa. Também dá para colar ou arrastar a imagem, ou usar <b>+ Imagem</b> na questão pronta. Diagramas e circuitos entram como imagem.</li>'+
   '<li>Formatação: selecione um trecho e toque no botão. As marcas que aparecem no texto (<code>**negrito**</code>, <code>__sublinhado__</code>, <code>H~2~O</code>) somem na questão pronta: confira na <b>Prévia</b>, junto do quadro. Nela também dá para escrever direto, sem marcas.</li>'+
   '<li>A questão pronta fica recolhida: toque nela para abrir, pôr imagens ou excluir. Para mudar o texto, toque em <b>Editar</b>.</li>'+
   '<li>A mesma questão pode servir a turmas do mesmo turno: na segunda turma, toque em <b>Usar as questões da…</b>. Turmas de turnos diferentes precisam de questões diferentes. Na recuperação, dá para usar as questões da prova regular do <b>outro</b> turno. Se você corrigir uma questão usada em mais de uma turma, a mudança vale para todas; para mudar só uma, toque em <b>Mudar só nesta turma</b> no aviso que aparece.</li>'+
   '<li>O rascunho fica guardado enquanto você não envia. Para continuar em outro aparelho, abra nele este mesmo link e veja se aparece <b>Rascunho salvo online</b>.</li>'+
   '<li>Depois do envio, as questões ficam travadas. Se o professor pedir correção de alguma, só ela volta a abrir aqui.</li></ul></dialog>';
}
// Quantas questões cada turma já tem, por disciplina.
function matrixHtml(){
 const groups=groupsOf(openRequests());
 return '<dialog id="matrix"><div class="dlg-head"><h2>Matriz de Cobertura</h2><button type="button" data-act="close" aria-label="Fechar">×</button></div><p class="muted">Questões prontas de cada turma. Toque numa linha para elaborar.</p>'+groups.map(({r,g,list})=>
  '<table class="matrix"><caption>'+esc(g.discipline||'Disciplina')+(isRecovery(g)?' <span class="rec-t">(recuperação)</span>':'')+' <small>'+esc([g.course,g.year,titlesOf(openRequests()).length>1?r.docTitle:''].filter(Boolean).join(' · '))+'</small></caption><thead><tr><th>Turma</th><th>Turno</th><th>Questões</th><th>Situação</th></tr></thead><tbody>'+
  list.map(({r,it})=>{const p=progressOf(r.id,it),st=stateOf(p);return '<tr data-act="pick" data-rid="'+esc(r.id)+'" data-iid="'+esc(it.id)+'"><th><button type="button" class="link">'+esc(className({...it,modality:''}))+'</button></th><td>'+(shiftChip(it)||'—')+'</td><td>'+p.done+' / '+p.want+'</td><td><span class="chip '+st[0]+'">'+st[1]+'</span></td></tr>';}).join('')+'</tbody></table>').join('')+'</dialog>';
}
function render(){
 const rs=openRequests(),exams=titlesOf(rs),title=exams.length===1?exams[0].docTitle:exams.length?plural(exams.length,'prova','provas'):'';
 const head='<header class="top"><div class="brand"><span class="logo">'+logo+'</span><div><b>Prancheta</b><small>Colaboração de avaliações</small></div></div>'+
  '<div class="top-what">'+icon('quote')+'<div><b>Pedido de questões</b>'+(title?'<small>'+esc(title)+'</small>':'')+'</div></div>'+
  (exams.length>1&&!current?'<label class="exam-pick">'+icon('calendar')+'<select data-act="exam" aria-label="Prova"><option value="">Todas as provas</option>'+exams.map(r=>'<option'+(examPick===(r.docTitle||'Avaliação')?' selected':'')+'>'+esc(r.docTitle||'Avaliação')+'</option>').join('')+'</select></label>':'')+
  (rs.length?'<button type="button" class="help" data-act="help">'+icon('help')+'<span>Ajuda</span></button>':'')+'</header>';
 if(error){app.innerHTML=head+'<main><section class="card"><h2>Não foi possível abrir</h2><p class="error">'+esc(error)+'</p></section></main>';return;}
 if(!invite){app.innerHTML=head+'<main><section class="card center"><div class="spinner"></div><p class="muted">Carregando os pedidos…</p></section></main>';return;}
 checkCurrent();
 app.innerHTML=head+'<main>'+(current?editorHtml():homeHtml())+'</main><input type="file" id="pick" accept="image/png,image/jpeg,image/webp" hidden>'+(rs.length?helpHtml()+'<dialog id="sent"></dialog>':'');
}
// ---------- Tela inicial: o que foi pedido, uma turma por cartão ----------
const openItems=()=>regularFirst(openRequests().flatMap(r=>orderedItems(r.items).map(it=>({r,it}))),x=>x.it,x=>x.r.docTitle);
function checkCurrent(){
 if(current&&!openItems().some(x=>x.r.id===current.rid&&x.it.id===current.iid))current=null;
 if(examPick&&!openRequests().some(r=>(r.docTitle||'Avaliação')===examPick))examPick='';
}
function homeHtml(){
 const open=openRequests(),groups=groupsOf(open.filter(r=>!examPick||(r.docTitle||'Avaliação')===examPick));
 const waiting=openItems().filter(({r,it})=>{const p=progressOf(r.id,it);return p.done<p.want;}),classes=waiting.every(x=>x.it.classes?.length)&&classTotals(waiting.map(x=>x.it)).size;// a recuperação não é outra turma
 const live=invite.requests.some(r=>!isClosed(r));
 return newsHtml()+'<section class="hello"><span class="avatar">'+icon('user')+'</span><div><h1>Olá'+(invite.name?', '+esc(invite.name.split(/\s+/)[0]):'')+'!</h1>'+
  '<p>'+(extraTitle(open.flatMap(r=>r.items||[]))?'<b>'+extraTitle(open.flatMap(r=>r.items||[]))+': há um pedido para você.</b> As que você já enviou continuam com o professor: faça só as que aparecem abaixo.':open.length?'Abaixo estão as questões pedidas a você. Toque em uma turma para elaborar as questões dela.':live?'Suas questões já foram enviadas. Veja a situação abaixo.':'Não há pedidos em aberto para você agora.')+'</p>'+(invite.expiresAt?'<p class="muted">Este link vale até '+dateBR(invite.expiresAt)+'.</p>':'')+(open.length||invite.requests.some(r=>r.status==='correction')?syncNote():'')+'</div>'+
  (open.length?'<span class="waiting'+(waiting.length?'':' ok')+'">'+icon(waiting.length?'users':'circleCheck')+'<span>'+(waiting.length?'<b>'+(classes?plural(classes,'turma','turmas'):plural(waiting.length,'pedido','pedidos'))+'</b> aguardando questões':'<b>Tudo pronto</b> para enviar')+'</span></span>':'')+'</section>'+
  pairsOf(groups).map(x=>groupHtml(x,open.length>1)).join('')+
  (open.length?'<div class="two">'+tipsHtml()+overallHtml()+'</div>':'')+
  sendAllCard()+invite.requests.filter(r=>r.status!=='open'&&!isClosed(r)).map(sentCard).join('')+closedHtml()+(open.length?matrixHtml():'');
}
// A prova regular e a recuperação da mesma disciplina, curso e ano ficam num quadro só, lado a lado.
function pairsOf(groups){
 const same=(a,b)=>['discipline','course','year'].every(k=>(a.g[k]||'')===(b.g[k]||''))&&isExtra(a.g)===isExtra(b.g),left=groups.filter(x=>isRecovery(x.g)),out=[];
 for(const x of groups.filter(x=>!isRecovery(x.g))){
  const fit=left.filter(y=>same(x,y)),rec=fit.find(y=>y.r===x.r)||fit[0];
  if(rec)left.splice(left.indexOf(rec),1);
  out.push({x,rec});
 }
 const alone=left.map(x=>({x})),at=p=>groups.indexOf(p.x);
 return [...out,...alone].sort((a,b)=>at(a)-at(b));
}
const typeTag=g=>'<span class="due">'+icon('clipboardCheck')+'Tipo: '+typeText(g)+'</span>',dueTag=r=>'<span class="due">'+icon('calendar')+(r.due?'Prazo: '+dateBR(r.due):'Sem prazo definido')+'</span>';
const byHtml=r=>r.requestedBy?'<p class="muted asked-by" title="'+esc(r.requestedBy)+'">Pedido por '+esc(r.requestedBy)+'</p>':'';
const messageHtml=r=>r.message?'<p class="message">'+esc(r.message).replace(/\n/g,'<br>')+'</p>':'',notesHtml=g=>g.notes?'<p class="notes"><b>Observação:</b> '+esc(g.notes)+'</p>':'';
// Etiquetas do quadro: o que falta do pedido anterior separado do que é a mais.
const extraTags=l=>{const x=l.filter(isExtra).map(splitExtra);return (x.some(y=>y.lack)?' <span class="rec lack">'+icon('history')+'Faltam do pedido anterior</span>':'')+(x.some(y=>y.more)?' <span class="rec extra">Questões adicionais</span>':'');};
function groupHtml(pair,exams){
 // Adicionais: o que já foi enviado aparece no cartão da turma, bloqueado; turma sem nada a mais ganha um cartão só de consulta.
 // Se só a outra avaliação (regular ou recuperação) tem enviadas, ela ganha a coluna dela.
 // A que ainda tem questão a fazer em outro quadro (parte enviada antes do resto) não ganha cartão de consulta aqui.
 const mine=[...pair.x.list,...(pair.rec?.list||[])],before=sentOf(mine).filter(b=>mine.some(m=>m.it.id===b.item.id)||!openItems().some(o=>o.it.id===b.item.id)),none={...pair.x,list:[]};let {x,rec}=pair;
 if(!rec&&before.some(b=>isRecovery(b.item)!==isRecovery(x.g)))[x,rec]=isRecovery(x.g)?[none,x]:[x,none];
 const {r,g}=x,title=r=>r.docTitle||'Avaliação';
 // O que é igual nas duas fica no alto do quadro; o que muda vai para a coluna de cada uma. De pedidos diferentes, sem repetir.
 // Prazos diferentes no mesmo quadro: cada turma mostra o seu.
 const dues=y=>new Set(y.list.map(m=>m.r.due||'')).size>1;
 const each=f=>y=>[...new Set(y.list.map(f))].join(''),parts=[y=>byHtml(y.r),y=>typeTag(y.g),y=>dueTag(y.r),y=>messageHtml(y.r),y=>notesHtml(y.g)].map(each).map((f,k)=>k===2?y=>dues(y)?'':f(y):f).map(f=>({f,both:!rec||!x.list.length||!rec.list.length||f(x)===f(rec)})),top=k=>parts[k].both?parts[k].f(x.list.length?x:rec):'';
 const own=y=>(sets&&title(r)!==title(rec.r)?'<p class="muted">'+esc(title(y.r))+'</p>':'')+parts.filter(p=>!p.both).map(p=>p.f(y)).join('');
 // A mesma turma pode estar em dois pedidos adicionais: cada um tem a sua linha no quadro (n: 1º, 2º…).
 const name=it=>className({...it,modality:''}),cards=(rec?[x,rec]:[x]).flatMap((y,col)=>y.list.map((m,i)=>({r:m.r,item:m.it,col,name:name(m.it),n:y.list.slice(0,i).filter(o=>name(o.it)===name(m.it)).length,list:keptOf(m.r.id,m.it)})));
 for(const b of before){
  const col=rec&&isRecovery(b.item)?1:0,at=name(b.item);let c=cards.find(c=>c.col===col&&c.name===at&&!c.n);
  if(!c)cards.push(c={r:b.request,item:b.item,col,name:at,n:0,locked:true,list:[]});
  (c.sent??=[]).push(b);(c.locked?c.list:c.ready??=[]).push(...goodSent(b.request,b.item));
 }
 cards.sort((a,b)=>a.col-b.col||(before.length?a.name.localeCompare(b.name,'pt-BR',{numeric:true}):0));
 const rowOf=c=>c.name+'|'+c.n,rows=[...new Map([...cards].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR',{numeric:true})||a.n-b.n).map(c=>[rowOf(c),1])).keys()];
 // As letras (questões A, B…) valem para o primeiro pedido de cada turma; no outro, as questões são só dele.
 const more=cards.filter(c=>c.n),sum=f=>more.reduce((n,c)=>n+f(c),0),want=c=>Number(c.item.count)||1;
 const found=rec&&questionSets(cards.filter(c=>!c.n&&(!c.locked||shiftOf(c.item)))),sets=found&&{...found,asked:found.asked+sum(want),make:found.make+sum(c=>Math.max(want(c),c.list.length)),made:found.made+sum(c=>c.list.length)},span=5+(sets?1:0)+(before.length?1:0);
 // Quadro com os dois tipos: cada cartão diz o que falta do pedido anterior e o que é a mais. Com um tipo só, a etiqueta do alto basta.
 const asked=cards.filter(c=>isExtra(c.item)&&!c.locked).map(c=>splitExtra(c.item)),kinds=asked.some(y=>y.lack)&&asked.some(y=>y.more);
 const cardOf=(c,place,due)=>{const set=sets&&!c.n&&sets.of(c)||null,band=set?setBand(set):sets?'<div class="set-band">'+(c.locked?'Já enviadas':'Outro pedido')+'</div>':'';return c.locked?lockedCard(c,place,set,band):classCard(c.r,c.item,place,set,due,c.sent,band,kinds);};
 const column=(y,n,label)=>'<div class="mode-head" style="grid-area:1/'+n+'"><h3'+(n===2?' class="rec-t"':'')+'>'+label+'</h3>'+own(y)+'</div>'+cards.filter(c=>c.col===n-1).map(c=>cardOf(c,'grid-area:'+(rows.indexOf(rowOf(c))*span+2)+'/'+n+'/span '+span+';--rows:'+span,dues(y))).join('');
 return '<section class="ask"><header>'+icon('quote')+'<b>Solicitação</b>'+(exams&&(!rec||title(r)===title(rec.r))?'<small>'+esc(title(r))+'</small>':'')+'</header><div class="ask-body"><div class="ask-head"><div><h2>'+esc(g.discipline||'Disciplina')+(!rec&&isRecovery(g)?' <span class="rec">Recuperação</span>':'')+extraTags([...pair.x.list,...(pair.rec?.list||[])].map(m=>m.it))+'</h2><p>'+esc([g.course,g.year].filter(Boolean).join(' • ')||'Curso a combinar')+'</p>'+top(0)+'</div>'+
  '<div class="ask-tags">'+top(1)+top(2)+'</div></div>'+top(3)+top(4)+
  (rec?'<div class="class-cards pair">'+column(x,1,'Prova regular')+column(rec,2,'Recuperação')+'</div>'+(sets?'<div class="set-sum"><div><span>Questões solicitadas</span><b>'+sets.asked+'</b></div><div><span>Questões a elaborar</span><b>'+sets.make+'</b>'+(sets.made?'<small>'+plural(sets.made,'já escrita','já escritas')+'</small>':'')+'</div></div>':''):'<div class="class-cards">'+cards.map(c=>cardOf(c,'',dues(x))).join('')+'</div>')+'</div></section>';
}
// Pedido adicional: as questões já enviadas da mesma disciplina, só para consultar. Tocar numa abre a questão inteira.
const firstLine=q=>{const l=String(q.statement||'').split('\n').map(x=>x.replace(/\*\*|__|[$~^]/g,'').trim()).find(Boolean)||'';return l||'Questão com imagem';};
const setBand=set=>'<div class="set-band t-'+set.tone+'">Questões '+set.letter+'</div>';
// Enviadas que dá para usar em outra turma: menos as rejeitadas e as devolvidas.
const goodSent=(r,it)=>((r.submission?.items||[]).find(s=>s.itemId===it.id)?.questions||[]).filter((q,i)=>!['rejected','correction'].includes(reviewOf(r,questionKey(q,it.id,i)))&&!isGone(r,it,q,i));
// Importada e depois excluída da prova (o editor anota na revisão).
const isGone=(r,it,q,i)=>Boolean(r.review?.[questionKey(q,it.id,i)]?.gone);
const sentChip=(r,it,q,i)=>{const st=reviewOf(r,questionKey(q,it.id,i));return isGone(r,it,q,i)?'<em class="qchip gone">Excluída da prova</em>':'<em class="qchip '+esc(st)+'">'+esc(st==='pending'?'Enviada':Q_STATUS[st]||st)+'</em>';};
const sentOf=items=>[...new Map(items.flatMap(m=>sentBefore(invite.requests,m.r,m.it)).map(x=>[x.request.id+'/'+x.item.id,x])).values()],sentCount=l=>l.reduce((n,x)=>n+x.questions.length,0);
const sentList=(list,open='')=>list.map(x=>'<p class="before-for"><b>'+esc(className({...x.item,modality:''}))+'</b>'+shiftChip(x.item)+(isRecovery(x.item)?'<span class="rec">Recuperação</span>':'')+'</p>'+
  x.questions.map((q,i)=>'<details class="before-q"'+open+'><summary><b>'+(i+1)+'</b><span>'+esc(firstLine(q))+'</span>'+sentChip(x.request,x.item,q,i)+'</summary>'+staticQuestion(q)+'</details>').join('')).join('');
function beforeHtml(items){
 const list=sentOf(items),n=sentCount(list);
 return n?'<section class="before"><h3>'+icon('lock')+'Já enviadas nesta disciplina <span>'+n+'</span></h3>'+sentList(list)+'</section>':'';
}
// No cartão da turma: abre as enviadas numa janela, só para ler.
const sentButton=list=>{const n=sentCount(list);return '<button type="button" class="see-sent" data-act="sent" data-sent="'+esc(list.map(x=>x.request.id+'/'+x.item.id).join(' '))+'">'+icon('lock')+'<span>Ver '+(n===1?'a enviada':'as '+n+' enviadas')+'</span></button>';};
function showSent(keys){
 const list=invite.requests.flatMap(r=>(r.items||[]).filter(it=>keys.includes(r.id+'/'+it.id)).map(it=>({request:r,item:it,questions:(r.submission?.items||[]).find(s=>s.itemId===it.id)?.questions||[]}))),d=app.querySelector('#sent');if(!d||!list.length)return;
 d.innerHTML='<div class="dlg-head"><h2>'+esc(list[0].item.discipline||'Questões')+'</h2><button type="button" data-act="close" aria-label="Fechar">×</button></div><p class="muted">Questões já enviadas: não dá para mudar por aqui.'+(list.some(x=>x.questions.some((q,i)=>isGone(x.request,x.item,q,i)))?' Se for preciso repor a que foi excluída da prova, ela aparece como questão que falta.':'')+'</p><div class="before">'+sentList(list,' open')+'</div>';d.showModal();
}
const cardHead=(it,x,chip)=>'<div class="cc-head"><span class="cc-icon '+x+'">'+icon(SHIFT_ICON[x]||'users')+'</span><b>'+esc(isRecovery(it)?className({...it,modality:''}):className(it))+'</b>'+shiftChip(it)+chip+'</div>';
// Turma sem questões a mais: o cartão mostra o que ela já tem, sem botão de escrever.
function lockedCard(c,place,set,band){
 // As excluídas da prova e as rejeitadas não contam; as repostas por um pedido adicional contam só nele.
 const all=sentCount(c.sent),gone=c.sent.reduce((a,b)=>a+b.questions.filter((q,i)=>isGone(b.request,b.item,q,i)).length,0);
 const bad=c.sent.reduce((a,b)=>a+b.questions.filter((q,i)=>reviewOf(b.request,questionKey(q,b.item.id,i))==='rejected').length,0),n=all-gone-bad;
 const want=Math.max(n,c.sent.reduce((a,b)=>a+(b.item.waived?0:(Number(b.item.count)||1)-(Number(b.item.replaces)||0)),0)),full=pct(n,want),lack=want-n;
 return '<article class="class-card locked"'+(place?' style="'+place+'"':'')+'>'+band+cardHead(c.item,shiftOf(c.item),lack?'<span class="chip pending">'+icon('circleAlert')+(lack===1?'Falta 1':'Faltam '+lack)+'</span>':'<span class="chip sent">'+icon('lock')+'Enviada</span>')+
  '<p class="cc-exam">'+(isRecovery(c.item)&&!place?'<b class="rec-t">Recuperação</b> · ':'')+(set&&set.role!=='own'?esc(setText(set)):gone||bad?'':'Nada a fazer aqui')+(gone?'<b class="gone-t">'+plural(gone,'excluída da prova','excluídas da prova')+'</b>':'')+(bad?'<b class="gone-t">'+plural(bad,'rejeitada','rejeitadas')+'</b>':'')+(lack?'<span class="not-yet">'+(lack===1?'Outra ainda não foi pedida.':'Outras ainda não foram pedidas.')+'</span>':'')+'</p>'+(want?'<div class="cc-count"><span><b>'+n+' / '+want+'</b> '+(want===1?'questão':'questões')+'</span><small>'+full+'% concluído</small></div><div class="bar"><i style="width:'+full+'%"></i></div>':'')+sentButton(c.sent)+'</article>';
}
// Faixa e frase do cartão: quais turmas usam as mesmas questões (question-sets.js).
const setName=c=>className({...c.item,modality:''})+(isRecovery(c.item)?' recuperação':' regular');
const setText=s=>s.role==='own'?'Só para esta turma':s.role==='main'?'Servem também para '+s.mates.map(setName).join(' e '):(s.role==='part'?'Em parte, as mesmas da ':'As mesmas da ')+setName(s.main);
function goButton(r,it,set){
 const p=progressOf(r.id,it),list=keptOf(r.id,it),gone=questionsOf(r.id,it.id).length-list.length,ids='data-rid="'+esc(r.id)+'" data-iid="'+esc(it.id)+'"',free=p.want-list.length;
 if(set&&free>0&&['same','part'].includes(set.role)){
  const mates=[set.main,...set.mates],can=others(r.id,it),from=mates.flatMap(c=>[...(c.sent||[]).map(b=>[b.request.id,b.item.id]),[c.r.id,c.item.id]]).map(([a,b])=>can.find(o=>o.r.id===a&&o.it.id===b)).find(o=>o&&reusable(o,r.id,it).length),write='<button type="button" class="link" data-act="pick" '+ids+'>'+(list.length?'Continuar escrevendo':'Escrever outras')+'</button>';
  if(from)return '<div class="go-box"><button type="button" class="go use" data-act="reuse" '+ids+' data-from="'+esc(from.it.id)+'" data-from-req="'+esc(from.r.id)+'">'+icon('copy')+'<span>Usar questões '+set.letter+'</span></button>'+write+'</div>';
  if((!list.length||gone)&&!set.main.locked&&set.main.item!==it)return '<div class="go-box"><p class="go wait"><span>Aguardando questões '+set.letter+'</span></p>'+write+'</div>';
 }
 return '<button type="button" class="go" data-act="pick" '+ids+'>'+icon('pencil')+'<span>'+(p.done>=p.want?'Ver ou mudar<i> as questões</i>':p.done?'Continuar<i> as questões</i>':'Elaborar<i> questões</i>')+'</span></button>';
}
// O que falta do pedido anterior leva sempre a etiqueta, igual à do alto do quadro; o que é a mais, só quando há os dois tipos.
const kindTags=(it,both)=>{if(!isExtra(it))return '';const {lack,more}=splitExtra(it);return (lack?'<span class="kind-line"><span class="rec lack">'+icon('history')+(lack===1?'Falta 1':'Faltam '+lack)+' do pedido anterior</span></span>':'')+(more&&(both||lack)?'<b class="kind-t">'+plural(more,'adicional','adicionais')+'</b>':'');};
function classCard(r,it,place='',set=null,due=false,sent=null,band='',kind=false){
 const p=progressOf(r.id,it),st=stateOf(p),x=shiftOf(it),n=pct(p.done,p.want),gone=questionsOf(r.id,it.id).length-keptOf(r.id,it).length;
 return '<article class="class-card '+st[0]+'"'+(place?' style="'+place+'"':'')+'>'+band+cardHead(it,x,'<span class="chip '+st[0]+'">'+icon(st[2])+st[1]+'</span>')+
  '<p class="cc-exam">'+(set?esc(setText(set)):(isRecovery(it)&&!place?'<b class="rec-t">Recuperação</b> · ':'')+esc(r.docTitle||'Avaliação'))+kindTags(it,kind)+(due?' · <b>'+(r.due?'Prazo: '+dateBR(r.due):'Sem prazo')+'</b>':'')+(gone?'<b class="gone-t">'+plural(gone,'excluída da prova','excluídas da prova')+'</b>':'')+'</p><div class="cc-count"><span><b>'+p.done+' / '+p.want+'</b> '+(p.want===1?'questão':'questões')+'</span><small>'+n+'% concluído</small></div>'+
  '<div class="bar"><i style="width:'+n+'%"></i></div>'+goButton(r,it,set)+(sent?sentButton(sent):'')+'</article>';
}
function overallHtml(){
 const p=allProgress(),n=pct(p.done,p.want),items=openItems().map(x=>x.it),by=classTotals(items),each=new Set(by.values());
 const st=p.ok?'done':p.done?'editing':'pending';
 return '<section class="overall"><h2>'+icon('chart')+'Progresso geral</h2><div class="overall-top"><b class="big" data-total>'+p.done+' / '+p.want+'</b><span class="chip '+st+'">'+(p.ok?'Pronto para enviar':n+'% concluído')+'</span></div><div class="bar"><i style="width:'+n+'%"></i></div>'+
  '<p>'+(each.size===1&&by.size>1&&items.every(it=>it.classes?.length===1)?plural([...each][0],'questão','questões')+' para cada turma · '+p.want+' no total.':plural(p.want,'questão','questões')+' no total.')+'</p></section>';
}
function tipsHtml(){
 const li=t=>'<li>'+icon('circleCheck')+'<span>'+t+'</span></li>';
 return '<section class="tips"><div><h2>'+icon('info')+'Dicas importantes</h2><ul>'+li('A mesma questão pode ser usada em turmas do mesmo turno. Em turnos diferentes, use questões diferentes.')+(openItems().some(x=>isRecovery(x.it))?li('Na recuperação, dá para usar questões da prova regular do outro turno. Não repita as do mesmo turno.'):'')+li('Antes de enviar, veja se todas as turmas foram atendidas.')+li('Em caso de dúvida, consulte a Matriz de Cobertura.')+'</ul></div>'+
  '<button type="button" class="matrix-btn" data-act="matrix">'+icon('layoutGrid')+'<span>Ver Matriz de Cobertura</span></button></section>';
}
// ---------- Uma turma: questões adicionadas e o quadro para colar ----------
const itemKey=(rid,iid)=>rid+'|'+iid;
const siblings=()=>groupsOf(openRequests()).find(x=>x.list.some(m=>m.r.id===current.rid&&m.it.id===current.iid));
function tabsHtml(){
 const {list}=siblings();
 return '<div class="class-tabs" role="tablist">'+(list.length<2?'':list.map(({r,it})=>{const p=progressOf(r.id,it),on=r.id===current.rid&&it.id===current.iid;
  return '<button type="button" role="tab" aria-selected="'+on+'" class="'+(on?'on':'')+'" data-act="pick" data-rid="'+esc(r.id)+'" data-iid="'+esc(it.id)+'">'+classHtml(it)+' <span class="count '+(p.done>=p.want?'ok':p.done?'part':'zero')+'">'+p.done+'/'+p.want+'</span></button>';}).join(''))+'</div>';
}
// Turma completa: leva à próxima que falta ou à tela de envio.
function nextHtml(){
 const it=itemOf(current.rid,current.iid),p=progressOf(current.rid,it);
 if(p.done<p.want){
  const n=invite.parts>1?readyOf({id:current.rid},it).length:0;
  return '<div class="next-step'+(n?' part':'')+'">'+(n?'<button type="button" data-act="send-part" data-rid="'+esc(current.rid)+'" data-iid="'+esc(current.iid)+'" '+(sendingAll?'disabled':'')+'>'+icon('clipboardCheck')+'<span>'+(sendingAll?'Enviando…':n===1?'Enviar agora a questão pronta':'Enviar agora as '+n+' prontas')+'</span></button><small class="muted">'+(p.want-n===1?'A outra continua':'As outras continuam')+' aqui para enviar depois.</small>':'')+'</div>';
 }
 const list=openItems(),i=list.findIndex(x=>x.r.id===current.rid&&x.it.id===current.iid);
 const next=[...list.slice(i+1),...list.slice(0,i)].find(x=>{const q=progressOf(x.r.id,x.it);return q.done<q.want;});
 return '<div class="next-step on">'+icon('circleCheck')+'<span>'+(it.classes?.length===1?'Turma completa.':'Pedido completo.')+'</span>'+(next?'<button type="button" class="primary" data-act="pick" data-rid="'+esc(next.r.id)+'" data-iid="'+esc(next.it.id)+'">Próxima: '+esc([className(next.it),next.it.discipline!==it.discipline?next.it.discipline:''].filter(Boolean).join(' · '))+'</button>':'<button type="button" class="primary" data-act="home">Voltar para enviar</button>')+'</div>';
}
// Turmas do mesmo turno, com o mesmo pedido, podem receber a mesma questão; de turnos diferentes, não.
const sameShift=(a,b)=>!shiftOf(a)||!shiftOf(b)||shiftOf(a)===shiftOf(b);
// Entre a prova regular e a recuperação é o contrário: só de turnos diferentes (mesma regra da Central, em linking.js).
const canShare=(a,b)=>isRecovery(a)===isRecovery(b)?sameShift(a,b):Boolean(shiftOf(a)&&shiftOf(b)&&shiftOf(a)!==shiftOf(b));
const clash=(a,b)=>isRecovery(a)===isRecovery(b)?!sameShift(a,b):Boolean(shiftOf(a)&&shiftOf(a)===shiftOf(b));
const alike=(a,b)=>['discipline','course','year','type'].every(k=>String(a[k]??'')===String(b[k]??''));
// De onde dá para aproveitar: as outras turmas do mesmo pedido e, entre regular e recuperação, também os outros pedidos
// da pessoa, inclusive os já enviados (menos as questões rejeitadas ou devolvidas).
function others(rid,it){
 const x=groupsOf(openRequests()).find(x=>x.list.some(m=>m.r.id===rid&&m.it.id===it.id)),own=className(it),mine=invite.requests.find(r=>r.id===rid);
 // Outro pedido da mesma turma e avaliação não serve: a questão sairia duas vezes para ela.
 const out=(x?.list||[]).filter(m=>(m.r.id!==rid||m.it.id!==it.id)&&(m.r.id===rid||className(m.it)!==own)).map(m=>({r:m.r,it:m.it,list:keptOf(m.r.id,m.it)}));
 for(const r of invite.requests)for(const y of r.items||[])if(alike(y,it)&&(isRecovery(y)!==isRecovery(it)||r.status!=='open'&&isExtra(it)&&r.docTitle===mine?.docTitle&&className(y)!==own)){
  const list=r.status==='open'?(r.late?[]:keptOf(r.id,y)):goodSent(r,y);
  out.push({r,it:y,list});
 }
 return out;
}
const reusable=(from,rid,it)=>from.list.filter(q=>!questionsOf(rid,it.id).some(x=>sameSent(x,q)));
function reuseHtml(r,it){
 const free=(Number(it.count)||1)-keptOf(r.id,it).length;if(free<=0)return '';
 return others(r.id,it).filter(o=>canShare(o.it,it)).map(o=>{const n=Math.min(free,reusable(o,r.id,it).length);return n?'<button type="button" class="reuse" data-act="reuse" data-from="'+esc(o.it.id)+'" data-from-req="'+esc(o.r.id)+'">'+icon('copy')+'<span>Usar '+(n===1?'a questão':'as '+n+' questões')+' da '+esc(className(o.it)+(isRecovery(it)&&!isRecovery(o.it)?' (prova regular)':''))+'</span>'+shiftChip(o.it)+'</button>':'';}).join('');
}
function editorHtml(){
 if(!current)return '';
 const r=invite.requests.find(x=>x.id===current.rid),it=(r?.items||[]).find(x=>x.id===current.iid);
 if(!it)return '';
 const check=checkItem(it,questionsOf(r.id,it.id),barred),p=itemProgress(check);
 const c=compose[itemKey(r.id,it.id)]??={text:'',editing:null};
 return newsHtml()+syncNote()+
  '<button type="button" class="back" data-act="home">← Voltar</button><section class="card editor" data-request="'+esc(r.id)+'" data-item="'+esc(it.id)+'">'+
  '<div class="req-head"><div><h2>'+esc(it.discipline||'Disciplina')+(it.classes?.length?' <span class="for-line"><span class="for">'+classHtml(it)+'</span>'+shiftChip(it)+'</span>':'')+'</h2>'+[esc([it.course,it.year].filter(Boolean).join(' · ')),r.docTitle?'<b>'+esc(r.docTitle)+'</b>':'','Questões solicitadas: <b>'+check.want+'</b>'+' '+kindTags(it,true),it.type&&it.type!=='any'?'Tipo: <b>'+typeText(it)+'</b> (definido por quem pediu)':'',r.due?'Prazo: <b>'+dateBR(r.due)+'</b>':''].filter(Boolean).map(l=>'<p class="muted">'+l+'</p>').join('')+'</div></div>'+tabsHtml()+
  bar(p.done,p.want,'data-progress="item"')+
  (r.message?'<p class="message">'+esc(r.message).replace(/\n/g,'<br>')+'</p>':'')+
  (it.notes?'<p class="notes">'+esc(it.notes)+'</p>':'')+
  '<h3 class="added-title">Questões adicionadas</h3><div class="preview">'+previewHtml(r,it,check)+'</div>'+
  composerHtml(it,c)+nextHtml()+beforeHtml([{r,it}])+'</section>';
}
// A prévia já vem aberta. Quem a esconder continua sem ela neste aparelho.
const PREVIEW_KEY='prancheta:convite-previa';
let previewOn=true;try{previewOn=localStorage.getItem(PREVIEW_KEY)!=='0';}catch{}
const previewLabel=()=>previewOn?'Ocultar prévia':'Mostrar prévia';
function composerHtml(it,c){
 const editing=c.editing!=null,want=Number(it.count)||1,have=keptOf(current.rid,it).length,n=editing?c.editing+1:have+1;
 // Todas adicionadas: o quadro só volta para editar uma delas (ou se já havia texto nele).
 if(!editing&&have>=want&&!c.text.trim()&&!c.cleared&&!hasPics(c))return '<div class="composer full"><p class="muted">'+(want===1?'A questão pedida já foi adicionada.':'As '+want+' questões pedidas já foram adicionadas.')+' Para mudar alguma, toque em <b>Editar</b> nela.</p></div>';
 return '<div class="composer'+(editing?' editing':'')+'"><div class="now"><span class="now-n">'+(editing?'Editando a questão '+n:n<=want?'Questão '+n:'Questão a mais')+(n<=want?' de '+want:'')+'</span><label for="compose-ta">'+(editing?'Mude o texto e salve':'Escreva ou cole aqui')+'</label></div><div class="tools">'+toolbar()+'</div>'+
  '<textarea id="compose-ta" rows="8" spellcheck="true" data-act="compose" placeholder="'+esc(placeholder(it))+'">'+esc(c.text)+'</textarea>'+
  '<div class="compose-pics">'+composePics(c)+'</div><div class="compose-preview"'+(previewOn?'>'+composePreview(c.text,it):' hidden>')+'</div>'+
  '<div class="compose-actions"><button type="button" class="clear" data-act="compose-clear">Limpar</button>'+(c.cleared?'<button type="button" class="unclear" data-act="compose-unclear">Desfazer limpar</button>':'')+'<button type="button" data-act="compose-cancel">Cancelar</button>'+
  '<button type="button" data-act="compose-preview">'+previewLabel()+'</button>'+
  '<button type="button" class="primary" data-act="compose-add">'+(editing?'Salvar questão '+n:'Adicionar questão'+(n<=want?' '+n:''))+'</button></div>'+
  '<p class="muted small">Dá para colar várias questões numeradas de uma vez. '+(it.type==='essay'?'':'Gabarito: um * depois da alternativa correta, ou toque na letra, na prévia. ')+'Imagens: use o botão <b>Imagem</b>, acima do quadro.</p></div>';
}
// Imagens da questão que está no quadro: ficam em c.base (na edição, até a primeira mudança, valem as da questão).
const basePics=(c,at=current)=>c.base||(c.editing!=null&&at?questionsOf(at.rid,at.iid)[c.editing]:null)||null;
const hasPics=c=>imageRefs(c.base||{}).length>0;
const ownBase=(c,at)=>c.base??=structuredClone(basePics(c,at)||{images:[],options:[],expected:''});
const picThumb=(ref,label)=>images[ref]?'<span class="thumb">'+(label?'<small>'+label+'</small>':'')+'<img src="'+esc(images[ref].url)+'" alt=""><button type="button" class="x" data-act="cp-del" data-ref="'+esc(ref)+'" aria-label="Tirar imagem">×</button></span>':'';
const composePics=c=>{const b=basePics(c);return b?(b.images||[]).map(ref=>picThumb(ref,'Enunciado')).join('')+(b.options||[]).map((o,k)=>o?.image?picThumb(o.image,'Alternativa '+LETTERS[k]):'').join(''):'';};
function paintPics(){
 const box=app.querySelector('.composer');if(!box||!current)return;
 const el=box.querySelector('.compose-pics');if(!el)return;
 el.innerHTML=composePics(compose[itemKey(current.rid,current.iid)]);paintCompose(box);
}
// Botão Imagem: abre as opções de lugar; na discursiva, vai direto para o enunciado.
function imageMenu(b){
 const box=b.closest('.composer,.fix-box'),menu=box.querySelector('.img-to'),w=where(b),fix=box.classList.contains('fix-box'),it=itemOf(w.rid,w.iid);
 const n=fix?questionsOf(w.rid,w.iid)[0]?.options?.length||0:it?.type==='essay'?0:5;
 if(!n){menu.hidden=true;pickImage(b,null);return;}
 menu.innerHTML='<span>Onde colocar?</span><button type="button" data-act="img-to">Enunciado</button>'+[...LETTERS].slice(0,n).map((L,k)=>'<button type="button" data-act="img-to" data-k="'+k+'" aria-label="Alternativa '+L+'">'+L+'</button>').join('');
 menu.hidden=!menu.hidden;
}
function pickImage(b,opt){
 const w=where(b),fix=Boolean(b.closest('.fix-box'));
 picking=fix?{...w,q:0,qid:questionsOf(w.rid,w.iid)[0]?.id,opt}:{...w,compose:true,opt};
 const pick=document.getElementById('pick');pick.value='';pick.click();
}
// Prévia editável: a questão como fica pronta. Escrever aqui muda o texto do quadro, e vice-versa.
const shownProblems=(q,it)=>checkQuestion(q,it.type).filter(x=>!/gabarito/.test(x)).join('; ');
function composePreview(text,it){
 const found=parseCompose(text,it.type),blank={type:it.type==='essay'?'essay':'multiple_choice',statement:'',options:[]},list=found.length?found:[blank],base=basePics(compose[itemKey(current.rid,current.iid)]);
 list[0]=withPics(list[0],base,it.type);
 const field=(part,k,html,label,hint)=>'<div class="pv-field" contenteditable="true" role="textbox" spellcheck="true" data-pv="'+part+'"'+(k==null?'':' data-k="'+k+'"')+' aria-label="'+label+'" data-hint="'+hint+'">'+html+'</div>';
 return list.map((q,i)=>{
  const probs=found.length||imageRefs(q).length?shownProblems(q,it):'',objective=q.type!=='essay'&&it.type!=='essay'||it.type==='multiple_choice',options=q.options.length||!objective?q.options:[1,2,3,4,5].map(()=>({text:''}));
  return '<div class="q pv '+(probs?'bad':'good')+'" data-type="'+q.type+'"><div class="q-head"><b>'+(list.length>1?'Questão '+(i+1):'Prévia')+'</b><small>toque no texto para editar</small></div><p class="problem"'+(probs?'':' hidden')+'>'+esc(probs)+'</p>'+
   field('st',null,sourceToHtml(q.statement),'Enunciado','Escreva o enunciado')+(q.images?.length?'<div class="pics">'+q.images.map(ref=>picThumb(ref)).join('')+'</div>':'')+
   (objective?'<ol class="opts">'+options.map((o,k)=>pvOption(o,k)).join('')+'</ol><button type="button" class="add-img pv-add" data-act="pv-add"'+(options.length>=5?' hidden':'')+'>+ Alternativa</button>':'')+'</div>';
 }).join('');
}
const pvOption=(o,k)=>'<li class="'+(o.correct?'right':'')+'"><button type="button" class="letter" data-act="pv-answer" title="Marcar como correta" aria-pressed="'+Boolean(o.correct)+'">'+LETTERS[k]+'</button><div class="pv-field opt-text" contenteditable="true" role="textbox" spellcheck="true" data-pv="opt" aria-label="Alternativa '+LETTERS[k]+'" data-hint="Alternativa '+LETTERS[k]+'">'+sourceToHtml(o.text)+'</div>'+(o.image?picThumb(o.image):'')+'<button type="button" class="pv-x" data-act="pv-del" aria-label="Tirar a alternativa '+LETTERS[k]+'">×</button></li>';
// Prévia → texto do quadro. O que está na tela não é redesenhado, para o cursor não sair do lugar.
function readPreview(box){
 if(!box?.isConnected)return;// campo que acabou de sair da tela
 const c=compose[itemKey(current.rid,current.iid)],it=itemOf(current.rid,current.iid),cards=[...box.querySelectorAll('.pv')];
 const list=cards.map(el=>{
  const options=[...el.querySelectorAll('.opts li')].map(li=>({text:htmlToText(li.querySelector('.pv-field')).replace(/\s*\n\s*/g,' '),correct:li.classList.contains('right')}));
  while(options.length&&!options.at(-1).text&&!options.at(-1).correct)options.pop();
  return {type:el.dataset.type,statement:htmlToText(el.querySelector('[data-pv=st]')),options};
 });
 c.text=list.some(q=>q.statement||q.options.length)?list.map((q,i)=>(list.length>1?(i+1)+') ':'')+questionText(q,true)).join('\n\n'):'';
 box.querySelector('#compose-ta').value=c.text;
 const base=basePics(c);
 cards.forEach((el,i)=>{const p=c.text?shownProblems(i?list[i]:withPics(list[i],base,it.type),it):'',n=el.querySelector('.problem');n.textContent=p;n.hidden=!p;el.classList.toggle('bad',Boolean(p));el.classList.toggle('good',!p);});
 touch();
}
const pvField=()=>{const f=document.activeElement?.closest?.('.pv-field');return f||null;};
let pvRange=null;// último lugar do cursor na prévia
// A barra de botões é uma só: age na prévia quando o cursor esteve lá por último.
const inPreview=box=>Boolean(box&&pvRange&&box.contains(pvRange.startContainer));
app.addEventListener('focusin',e=>{if(e.target.id==='compose-ta')pvRange=null;});
function pvInsert(html){document.execCommand('insertHTML',false,html);}
function applyRich(box,kind){
 let f=pvField();
 if(!f){f=pvRange&&box.contains(pvRange.startContainer)?(pvRange.startContainer.nodeType===1?pvRange.startContainer:pvRange.startContainer.parentElement).closest('.pv-field'):box.querySelector('.pv-field');if(!f)return;
  const keep=pvRange&&f.contains(pvRange.startContainer)?pvRange.cloneRange():null;f.focus({preventScroll:true});if(keep){const s=getSelection();s.removeAllRanges();s.addRange(keep);}}
 const command={b:'bold',i:'italic',u:'underline',sup:'superscript',sub:'subscript',undo:'undo',redo:'redo',clear:'removeFormat'}[kind];
 if(command)document.execCommand(command);
 else if(kind==='symbols'){const x=box.querySelector('.symbols');x.hidden=!x.hidden;return;}
 else if(kind==='eq')return pvEquation(f,null);
 else if(f.dataset.pv==='opt')return;// lista, tabela e texto de apoio são do enunciado
 else if(kind==='list')pvInsert((htmlToText(f)?'<br>':'')+'• ');
 else if(kind==='table')pvInsert(tableHtml(BLOCKS.table.split('\n').map(l=>l.replace(/^\||\|$/g,'').split('|').map(x=>x.trim())))+'<br>');
 else if(kind==='support')pvInsert(supportHtml(BLOCKS.support.split('\n').map(l=>l.slice(2)))+'<br>');
 readPreview(box);
}
// Equação na prévia: nova no cursor, ou a que foi tocada (at).
function pvEquation(f,at){
 const box=f.closest('.composer'),sel=getSelection(),range=!at&&sel.rangeCount&&f.contains(sel.anchorNode)?sel.getRangeAt(0).cloneRange():null,option=f.dataset.pv==='opt';
 openEquation({tex:at?.dataset.tex||'',display:Boolean(at?.dataset.display),editing:Boolean(at),onDone({tex,display}){
  const t=document.createElement('template');t.innerHTML=tex?equationHtml(tex,display&&!option)+'\u200b':'';
  const last=t.content.lastChild;
  if(at)at.replaceWith(t.content);
  else if(last){if(range){range.deleteContents();range.insertNode(t.content);}else f.append(t.content);}
  f.focus({preventScroll:true});
  if(last){const r=document.createRange();r.setStartAfter(last);r.collapse(true);sel.removeAllRanges();sel.addRange(r);}
  readPreview(box);
 },onCancel(){f.focus({preventScroll:true});if(range){sel.removeAllRanges();sel.addRange(range);}}});
}
function relabel(list){
 [...list.children].forEach((li,k)=>{const L=LETTERS[k];li.querySelector('.letter').textContent=L;li.querySelector('.pv-x').setAttribute('aria-label','Tirar a alternativa '+L);const f=li.querySelector('.pv-field');f.dataset.hint='Alternativa '+L;f.setAttribute('aria-label','Alternativa '+L);});
 list.nextElementSibling.hidden=list.children.length>=5;
}
const touch=()=>{if(!touched){touched=true;publicRpc(cloudConfig,'invite_touch',{p_token:token}).catch(()=>{});}spreadTwins();saveDraft();};
// ---------- A mesma questão em mais de uma turma: a mudança vale para todas (twins.js) ----------
let twinsBefore=new Map(),twinMsg=null,twinTimer=null;
function twinEntries(){
 const places=[...openItems(),...invite.requests.filter(r=>r.status==='correction').flatMap(r=>fixesOf(r).map(f=>({r,it:fixItem(r,f)})))];
 return places.flatMap(({r,it})=>questionsOf(r.id,it.id).map((q,i)=>{const place=itemKey(r.id,it.id);return {key:place+'|'+(q.id||i),place,rid:r.id,iid:it.id,item:it,q,i};}));
}
const seeTwins=()=>{twinsBefore=twinState(twinEntries());};
function putTwin({rid,iid,i,q:was},next){
 const d=draftOf(rid,iid),c=compose[itemKey(rid,iid)],q={...structuredClone(next),id:was.id};if(!was.id)delete q.id;
 // A cópia está aberta no quadro, sem mudanças: o quadro acompanha.
 if(c?.editing===i&&c.text.trim()===questionText(was,true).trim())c.text=questionText(q,true);
 d.list[i]=q;d.base=null;
 delete d.text;
 const ta=app.querySelector('[data-request="'+CSS.escape(rid)+'"] [data-item="'+CSS.escape(iid)+'"] textarea[data-act=text]');if(ta)ta.value=fixText(rid,iid);
}
function spreadTwins(){
 const {edits,waiting}=twinEdits(twinsBefore,twinEntries(),(a,b)=>alike(a,b)&&canShare(a,b)),held=waiting.map(k=>[k,twinsBefore.get(k)]);
 for(const {from,to} of edits)putTwin(to,from.q);
 seeTwins();for(const [k,q] of held)twinsBefore.set(k,q);
 if(!edits.length)return;
 for(const {to} of edits)if(String(to.iid).startsWith('fix:'))refresh(to.rid,to.iid);
 // Várias mudanças seguidas na mesma questão: "só nesta turma" volta a cópia para como estava antes da primeira.
 const from=edits[0].from.key,had=twinMsg?.from===from?twinMsg.list:[];
 twinMsg={from,list:[...had,...edits.filter(x=>!had.some(y=>y.key===x.to.key)).map(x=>({key:x.to.key,item:x.to.item,old:x.old}))]};
 showTwinMsg();
}
function showTwinMsg(){
 let box=document.getElementById('twin-msg');
 if(!box){box=document.body.appendChild(document.createElement('div'));box.id='twin-msg';box.setAttribute('role','status');box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.twin==='undo')undoTwins();hideTwinMsg();});}
 box.innerHTML='<span>A mesma questão também foi atualizada na '+esc([...new Set(twinMsg.list.map(x=>className(x.item)))].join(' e na '))+'.</span><button type="button" data-twin="undo">Mudar só nesta turma</button><button type="button" data-twin="ok" aria-label="Fechar aviso">×</button>';
 box.hidden=false;clearTimeout(twinTimer);twinTimer=setTimeout(hideTwinMsg,15000);
}
function hideTwinMsg(){clearTimeout(twinTimer);twinMsg=null;const box=document.getElementById('twin-msg');if(box)box.hidden=true;}
function undoTwins(){
 const now=twinEntries();
 for(const {key,old} of twinMsg?.list||[]){const e=now.find(x=>x.key===key);if(e)putTwin(e,old);}
 seeTwins();saveDraft();const y=scrollY;render();scrollTo(0,y);
}
function setPreview(box,on){
 previewOn=on;box.querySelector('.compose-preview').hidden=!on;box.querySelector('[data-act=compose-preview]').textContent=previewLabel();paintCompose(box);
}
function showPreview(ta){
 const box=ta.closest('.composer');if(!box)return;
 setPreview(box,true);
}
function paintCompose(box){
 const c=compose[itemKey(current.rid,current.iid)],it=invite.requests.find(x=>x.id===current.rid)?.items.find(x=>x.id===current.iid);
 pvRange=null;if(previewOn)box.querySelector('.compose-preview').innerHTML=composePreview(c.text,it||{});
}
// Pedidos que não esperam mais nada: atendidos (revisão terminada) ou expirados (prazo vencido sem envio). Um toque abre.
function closedHtml(){
 const list=invite.requests.filter(isClosed).reverse();
 if(!list.length)return '';
 return '<section class="card closed"><h2>'+icon('clipboardCheck')+'Solicitações encerradas</h2>'+list.map(r=>{
  const p=r.late?requestProgress(r):null,what=groupItems(r.items||[]).map(g=>[g.discipline||'Disciplina',g.course,g.year,g.items.flatMap(classNames).join(', ')].filter(Boolean).join(' · '));
  const day=x=>new Date(x).toLocaleDateString('pt-BR',{timeZone:ZONE}),when=[r.createdAt&&'Recebida em '+day(r.createdAt),r.late?'Não entregue · prazo até '+dateBR(r.due):r.submittedAt&&'Entregue em '+day(r.submittedAt)].filter(Boolean);
  return '<details class="closed-one"><summary><span class="closed-what"><b>'+esc(r.docTitle||'Avaliação')+'</b>'+what.map(x=>'<small>'+esc(x)+'</small>').join('')+when.map(x=>'<small class="closed-when">'+esc(x)+'</small>').join('')+'</span><span class="chip '+(r.late?'late':'done')+'">'+(r.late?'Expirada':'Atendida')+'</span></summary>'+
   (r.requestedBy?'<p class="muted asked-by">Pedido por '+esc(r.requestedBy)+'</p>':'')+
   (r.late?'<p>O prazo terminou em <b>'+dateBR(r.due)+'</b> e as questões não foram enviadas'+(p.done?' ('+p.done+' de '+p.want+(p.done===1?' ficou pronta':' ficaram prontas')+')':'')+'.</p><p class="muted">Para ainda enviar, peça a prorrogação do prazo a quem fez o pedido: a solicitação volta a abrir aqui'+(p.done?', com o que você já escreveu':'')+'.</p>'
    :'<p class="saved">O professor terminou a revisão. Obrigado pelas questões!</p>'+sentItems(r))+'</details>';
 }).join('')+'</section>';
}
// Questões enviadas, travadas, com a situação de cada uma; as devolvidas (fixes) abrem para edição.
function sentItems(r,fixes=[]){
 return orderedItems(r.items).map(it=>{
  const qs=(r.submission?.items||[]).find(s=>s.itemId===it.id)?.questions||[];
  return '<div class="item sent"><div class="item-head"><h3>'+esc(itemLabel(it))+'</h3></div>'+qs.map((q,i)=>{
   const key=questionKey(q,it.id,i),st=reviewOf(r,key),fix=fixes.find(f=>f.key===key);
   if(fix){
    const fi=fixItem(r,fix),check=checkItem(fi,questionsOf(r.id,fi.id));
    return '<div class="fix-box" data-item="'+esc(fi.id)+'"><div class="item-head"><h3>Questão '+(i+1)+' – corrija aqui</h3><span class="count '+(check.ok?'ok':'')+'">'+(check.ok?'pronta':'falta ajustar')+'</span></div>'+
     '<p class="message"><b>Observação do professor:</b> '+esc(r.review?.[key]?.note||'')+'</p>'+
     toolbar()+'<textarea rows="7" spellcheck="true" data-act="text">'+esc(fixText(r.id,fi.id))+'</textarea><div class="preview">'+previewHtml(r,fi,check)+'</div></div>';
   }
   return '<div class="q locked"><div class="q-head"><b>Questão '+(i+1)+'</b><small>'+(q.type==='essay'?'discursiva':'múltipla escolha')+'</small>'+sentChip(r,it,q,i)+'</div>'+staticQuestion(q)+'</div>';
  }).join('')+'</div>';
 }).join('');
}
// Pedido já enviado: tudo travado, com a situação de cada questão; só as devolvidas abrem para edição.
function sentCard(r){
 const fixes=r.status==='correction'?fixesOf(r):[];
 const head='<div class="req-head"><div><h2>'+esc(r.docTitle||'Avaliação')+'</h2><p class="muted">'+(r.requestedBy?'Pedido por '+esc(r.requestedBy)+' · ':'')+(r.due?'Prazo: <b>'+dateBR(r.due)+'</b>':'Sem prazo definido')+'</p></div><span class="chip '+esc(r.status)+'">'+esc(STATUS[r.status]||r.status)+'</span></div>';
 const items=sentItems(r,fixes);
 let foot='';
 if(r.status==='correction'){
  const ok=fixesReady(r);
  foot='<div class="send">'+(sentMsg[r.id]?'<p class="saved">'+esc(sentMsg[r.id])+'</p>':'')+'<p class="muted">'+(fixes.length===1?'Só a questão devolvida pode ser alterada.':'Só as questões devolvidas podem ser alteradas.')+' As outras já estão com o professor.</p>'+
   '<button class="primary" data-act="send-fix" '+(ok&&!busy[r.id]?'':'disabled')+'>'+(busy[r.id]?'Enviando…':'Reenviar '+(fixes.length===1?'a questão corrigida':'as questões corrigidas'))+'</button></div>';
 }else{
  foot=(sentMsg[r.id]?'<p class="saved">'+esc(sentMsg[r.id])+'</p>':'')+'<p class="muted">Enviado em '+(r.submittedAt?new Date(r.submittedAt).toLocaleString('pt-BR',{timeZone:ZONE,dateStyle:'short',timeStyle:'short'}):'')+'. As questões estão com o professor para revisão; se alguma precisar de ajuste, ela volta a abrir aqui e você recebe um aviso.</p>';
 }
 return '<section class="card request" data-request="'+esc(r.id)+'">'+head+(r.message?'<p class="message">'+esc(r.message).replace(/\n/g,'<br>')+'</p>':'')+items+foot+'</section>';
}
const fixText=(rid,iid)=>{const d=draftOf(rid,iid);return d.text??questionText(d.list[0]||{});};
// Questão pronta, com o mesmo desenho da prova. marks: a letra é um botão que marca a correta.
function staticQuestion(p,{marks=false}={}){
 // Com marks, as imagens ficam à parte, com os botões de tirar e colocar.
 const {question:q,assets}=sentToEditor(p,marks?{}:images),html=l=>l.map(b=>renderBlock(b,{assets,diagrams:[]})).join('');
 const thumb=(ref,act,extra='')=>images[ref]?'<span class="thumb"><img src="'+esc(images[ref].url)+'" alt=""><button type="button" class="x" data-act="'+act+'" '+extra+' aria-label="Tirar imagem">×</button></span>':'';
 return '<div class="stmt">'+(p.statement||!marks?html(q.statement):'<span class="muted">sem texto</span>')+'</div>'+
  (marks?'<div class="pics">'+(p.images||[]).map((ref,k)=>thumb(ref,'del-st','data-k="'+k+'"')).join('')+'<button type="button" class="add-img" data-act="img-st">+ Imagem no enunciado</button></div>':'')+
  (q.options.length?'<ol class="opts">'+q.options.map((o,k)=>{const from=p.options[k],on=Boolean(from.correct);return '<li class="'+(on?'right':'')+'">'+(marks?'<button type="button" class="letter" data-act="answer" data-k="'+k+'" title="Marcar como correta" aria-pressed="'+on+'">'+LETTERS[k]+'</button>':'<span class="letter static">'+LETTERS[k]+'</span>')+
   '<div class="opt-text">'+(marks&&!from.text?'<span class="muted">vazia</span>':html(o.content))+'</div>'+(marks?from.image&&images[from.image]?thumb(from.image,'del-opt','data-k="'+k+'"'):'<button type="button" class="add-img small" data-act="img-opt" data-k="'+k+'" title="Imagem nesta alternativa">+ Imagem</button>':'')+'</li>';}).join('')+'</ol>':'')+
  (p.expected&&!marks?'<p class="muted">Resposta esperada: '+esc(p.expected)+'</p>':'');
}
const placeholder=it=>it.type==='essay'?'Explique o funcionamento de …':'Qual dispositivo protege o motor contra sobrecarga?\na) Contator\nb) Relé térmico\nc) Botoeira\nd) Fusível\ne) Temporizador';
function previewHtml(r,it,check){
 const qs=questionsOf(r.id,it.id);
 const fix=String(it.id).startsWith('fix:'),reuse=fix?'':reuseHtml(r,it),away=fix?[]:others(r.id,it).filter(o=>clash(o.it,it)).sort((a,b)=>(isRecovery(a.it)===isRecovery(it))-(isRecovery(b.it)===isRecovery(it)));
 if(!qs.length)return reuse+'<p class="muted">Nenhuma questão adicionada ainda. Escreva a primeira no quadro abaixo.</p>';
 return qs.map((q,i)=>{
  const probs=check.perQuestion[i]||[],extra=i>=check.want,twin=away.find(o=>o.list.some(x=>sameSent(x,q)));
  // Pronta: recolhida numa linha. Incompleta fica aberta até ser resolvida.
  const ready=!fix&&!probs.length&&!extra,fold=ready&&!opened.has(q.id),right=(q.options||[]).findIndex(o=>o.correct);
  const twinNote=twin?'<p class="problem">Esta questão também está na '+esc(className(twin.it))+(isRecovery(twin.it)===isRecovery(it)?', que é de outro turno':isRecovery(it)?', na prova regular do mesmo turno':', do mesmo turno')+'. O ideal é usar questões diferentes.</p>':'';
  const title=ready?'<button type="button" class="fold" data-act="fold" aria-expanded="'+!fold+'"><i aria-hidden="true">'+(fold?'▸':'▾')+'</i><b>Questão '+(i+1)+'</b></button>':'<b>Questão '+(it.number??i+1)+'</b>';
  if(fold)return '<div class="q good folded" data-q="'+i+'"><div class="q-head">'+title+'<small>'+(right>=0?'Gabarito '+LETTERS[right]:q.type==='essay'?'discursiva':'')+'</small><span class="q-tools"><button type="button" class="edit-q" data-act="edit-q">Editar</button><button type="button" class="del-q" data-act="del-q" title="Excluir esta questão">Excluir</button></span></div><p class="q-short" data-act="fold">'+esc(plainMarks((q.statement||'').replace(/\$\$?[^$\n]+\$\$?/g,'[equação]').replace(/^\s*\|.*(\n\s*\|.*)*/gm,'[tabela]').replace(/^\s*>\s?/gm,'')).replace(/!\[[^\]]*\]/g,'').replace(/\s+/g,' ').trim()||'(só imagem)')+'</p>'+twinNote+'</div>';
  return '<div class="q '+(probs.length||extra?'bad':'good')+'" data-q="'+i+'">'+
   '<div class="q-head">'+title+'<small>'+(q.type==='essay'?'discursiva':'múltipla escolha')+'</small>'+(fix?'':'<span class="q-tools"><button type="button" class="edit-q" data-act="edit-q" title="Carregar esta questão no quadro para editar">Editar</button><button type="button" class="del-q" data-act="del-q" title="Excluir esta questão">Excluir</button></span>')+'</div>'+
   (extra?'<p class="problem">Questão a mais: o pedido é de '+check.want+'. Apague esta ou peça para aumentar o pedido.</p>':'')+
   (probs.length?'<p class="problem">'+esc(probs.join('; '))+'</p>':'')+
   twinNote+
   staticQuestion(q,{marks:true})+
   (q.type==='essay'?'<label class="expected">Resposta esperada (opcional, só o professor vê)<textarea rows="2" data-act="expected">'+esc(q.expected||'')+'</textarea></label>':'')+
   '</div>';
 }).join('')+reuse;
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
  const check=checkItem(it,questionsOf(r.id,it.id),barred),p=itemProgress(check);
  card.querySelector('.preview').innerHTML=previewHtml(r,it,check);
  const b=card.querySelector('[data-progress="item"]');if(b)b.outerHTML=bar(p.done,p.want,'data-progress="item"');
 }
 updateProgress();
}

// ---------- Imagens ----------
let picking=null;
async function addImage(file,target){
 try{
  if(target.compose){
   const pic={...await shrinkImage(file),name:file.name},c=compose[itemKey(target.rid,target.iid)];if(!c)return;
   const ref='img'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),base=ownBase(c,target);images[ref]=pic;
   if(target.opt==null)(base.images??=[]).push(ref);
   else{const l=base.options??=[];while(l.length<=target.opt)l.push({text:'',correct:false,image:null});if(l[target.opt].image)dropImage(base,l[target.opt].image,target.opt);l[target.opt].image=ref;}
   touch();if(current?.rid===target.rid&&current.iid===target.iid)paintPics();
   return;
  }
  // Pelo código da questão: a lista pode mudar enquanto a imagem é escolhida e reduzida.
  const find=()=>questionsOf(target.rid,target.iid).find((x,i)=>target.qid?x.id===target.qid:i===target.q);
  let q=find();if(!q)return;
  opened.add(q.id);
  const ref='img'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  images[ref]={...await shrinkImage(file),name:file.name};
  q=find();if(!q)return;
  draftOf(target.rid,target.iid).base=null;
  if(target.opt!=null)q.options[target.opt].image=ref;else(q.images??=[]).push(ref);
  touch();refresh(target.rid,target.iid);
 }catch(e){alert(e.message);}
}
// Tira a imagem da questão e da formatação guardada com ela.
function dropImage(q,ref,opt=null){
 const keep=l=>(l||[]).filter(b=>b?.image!==ref);
 if(opt==null)q.images=q.images.filter(x=>x!==ref);else q.options[opt].image=null;
 if(q.rich)q.rich=opt==null?{...q.rich,statement:keep(q.rich.statement)}:{...q.rich,options:(q.rich.options||[]).map((l,i)=>i===opt?keep(l):l)};
}
const where=el=>({rid:el.closest('[data-request]')?.dataset.request,iid:el.closest('[data-item]')?.dataset.item,q:Number(el.closest('[data-q]')?.dataset.q)});

app.addEventListener('input',e=>{
 const t=e.target,act=t.dataset.act;
 if(t.closest('.pv-field')){readPreview(t.closest('.composer'));return;}
 if(act==='compose'){compose[itemKey(current.rid,current.iid)].text=t.value;paintCompose(t.closest('.composer'));touch();return;}
 if(act!=='text'&&act!=='expected')return;
 const w=where(t),d=draftOf(w.rid,w.iid);
 if(act==='text'){const q=parseCompose(t.value,itemOf(w.rid,w.iid)?.type)[0];d.text=t.value;d.base??=d.list[0];
  const next=merged(q||{type:itemOf(w.rid,w.iid)?.type==='multiple_choice'?'multiple_choice':'essay',statement:'',images:[],options:[],expected:''},d.base);
  // O gabarito marcado nas letras continua valendo, a não ser que o texto marque outro.
  if(next.options.length&&!next.options.some(o=>o.correct)&&d.base.options?.some(o=>o.correct)){next.options.forEach((o,k)=>{o.correct=Boolean(d.base.options[k]?.correct);});next.type=d.base.type;}
  d.list=[next];refresh(w.rid,w.iid);}
 else{d.list[w.q].expected=t.value;if(d.base)d.base={...d.base,expected:t.value};}
 touch();
});
// Enter na prévia: quebra de linha no enunciado; nas alternativas, vai para a próxima.
app.addEventListener('beforeinput',e=>{
 const f=e.target.closest?.('.pv-field');if(!f||!['insertParagraph','insertLineBreak'].includes(e.inputType))return;
 if(f.dataset.pv==='opt'){e.preventDefault();const next=f.closest('li').nextElementSibling?.querySelector('.pv-field');if(next){next.focus();getSelection().selectAllChildren(next);getSelection().collapseToEnd();}return;}
 if(e.inputType==='insertParagraph'){e.preventDefault();document.execCommand('insertLineBreak');}
});
app.addEventListener('paste',e=>{
 const f=e.target.closest?.('.pv-field');if(!f)return;
 e.preventDefault();
 const html=e.clipboardData.getData('text/html'),plain=e.clipboardData.getData('text/plain'),text=((html&&htmlToSource(html))||plain).trim();
 if(!text)return;
 pvInsert(sourceToHtml(f.dataset.pv==='opt'?text.replace(/\s*\n\s*/g,' '):text));
 // Colou a questão inteira no enunciado: as alternativas coladas ficam no lugar das que havia.
 const box=f.closest('.composer'),whole=f.dataset.pv==='st'&&parseCompose(text,'multiple_choice')[0]?.options.length>1;
 if(whole)f.closest('.pv').querySelector('.opts')?.replaceChildren();
 readPreview(box);if(whole)paintCompose(box);
});
// Imagem copiada (um recorte de tela, por exemplo), colada no quadro ou na prévia: entra na questão.
app.addEventListener('paste',e=>{
 const box=e.target.closest?.('.composer'),file=[...(e.clipboardData?.files||[])].find(f=>f.type.startsWith('image/'));
 if(!box||!file||e.clipboardData.getData('text/plain').trim())return;
 e.preventDefault();const li=e.target.closest('.opts li');
 addImage(file,{...where(box),compose:true,opt:li?[...li.parentNode.children].indexOf(li):null});
});
// Texto do Word ou de uma página: negrito, itálico, tabelas e índices viram as marcas do quadro.
app.addEventListener('paste',e=>{
 const t=e.target;if(!['compose','text'].includes(t.dataset?.act))return;
 const html=e.clipboardData.getData('text/html'),text=e.clipboardData.getData('text/plain');
 if(!/<(table|b|strong|i|em|u|sup|sub)\b/i.test(html))return;
 const rich=htmlToSource(html);if(!rich||rich===text)return;
 e.preventDefault();put(t,rich);
});
// O botão Equação só fica marcado quando o cursor está numa equação do texto.
document.addEventListener('selectionchange',()=>{
 const t=document.activeElement,s=getSelection();if(t?.closest?.('.pv-field')&&s.rangeCount)pvRange=s.getRangeAt(0).cloneRange();if(!['compose','text'].includes(t?.dataset?.act))return;
 t.closest('.composer,.fix-box')?.querySelector('[data-fmt=eq]')?.setAttribute('aria-pressed',Boolean(equationAt(t.value,t.selectionStart,t.selectionEnd)));
});
// Tocar numa ferramenta não tira a seleção do texto nem fecha o teclado do celular.
app.addEventListener('mousedown',e=>{if(e.target.closest('.fmt button'))e.preventDefault();});
app.addEventListener('click',async e=>{
 const eqn=e.target.closest('.pv-eq');if(eqn){pvEquation(eqn.closest('.pv-field'),eqn);return;}
 const b=e.target.closest('[data-act]');if(!b||b.tagName==='TEXTAREA')return;
 const act=b.dataset.act,w=where(b);if(act==='exam')return;
 if(act==='answer'){
  const k=Number(b.dataset.k),q=questionsOf(w.rid,w.iid)[w.q];draftOf(w.rid,w.iid).base=null;
  opened.add(q.id);q.options.forEach((o,i)=>{o.correct=i===k;});if(q.type==='multiple_response')q.type='multiple_choice';
  touch();refresh(w.rid,w.iid);
 }else if(act==='img-st'||act==='img-opt'){
  picking={...w,qid:questionsOf(w.rid,w.iid)[w.q]?.id,opt:act==='img-opt'?Number(b.dataset.k):null};
  const pick=document.getElementById('pick');pick.value='';pick.click();
 }else if(act==='del-st'||act==='del-opt'){
  const q=questionsOf(w.rid,w.iid)[w.q],k=Number(b.dataset.k);
  draftOf(w.rid,w.iid).base=null;
  if(act==='del-st')dropImage(q,q.images[k]);else dropImage(q,q.options[k].image,k);
  touch();refresh(w.rid,w.iid);
 }else if(act==='fmt'&&b.dataset.fmt==='img'){imageMenu(b);
 }else if(act==='img-to'){
  const opt=b.dataset.k==null?null:Number(b.dataset.k);b.closest('.img-to').hidden=true;pickImage(b,opt);
 }else if(act==='cp-del'){
  const base=ownBase(compose[itemKey(w.rid,w.iid)],w),ref=b.dataset.ref,k=(base.options||[]).findIndex(o=>o?.image===ref);
  dropImage(base,ref,k<0?null:k);touch();paintPics();
 }else if(act.startsWith('pv-')){
  const list=b.closest('.pv').querySelector('.opts'),li=b.closest('li');
  if(act==='pv-answer')for(const x of list.children){const on=x===li;x.classList.toggle('right',on);x.querySelector('.letter').setAttribute('aria-pressed',on);}
  else if(act==='pv-del'){if(list.children.length<=2)return;
   // As imagens das alternativas seguintes acompanham a letra nova.
   const c=compose[itemKey(w.rid,w.iid)],k=[...list.children].indexOf(li);
   if(b.closest('.pv')===b.closest('.compose-preview').querySelector('.pv')&&imageRefs(basePics(c,w)||{}).length){const base=ownBase(c,w);base.options?.splice(k,1);if(base.rich?.options)base.rich.options.splice(k,1);}
   li.remove();relabel(list);const box=app.querySelector('.compose-pics');if(box)box.innerHTML=composePics(c);}
  else{list.insertAdjacentHTML('beforeend',pvOption({text:''},list.children.length));relabel(list);list.lastElementChild.querySelector('.pv-field').focus();}
  readPreview(app.querySelector('.composer'));
 }else if((act==='fmt'||act==='symbol')&&inPreview(b.closest('.composer'))){
  const box=b.closest('.composer');
  if(act==='symbol'){applyRich(box,'focus-only');if(pvField()){document.execCommand('insertText',false,b.dataset.v);readPreview(box);}}else applyRich(box,b.dataset.fmt);
 }else if(act==='fmt'||act==='symbol'){
  const ta=b.closest('.composer,.fix-box').querySelector('textarea[data-act=compose],textarea[data-act=text]');
  if(act==='symbol')put(ta,b.dataset.v);else applyFormat(ta,b.dataset.fmt);
 }else if(act==='fold'){
  const q=questionsOf(w.rid,w.iid)[w.q];if(!opened.delete(q.id))opened.add(q.id);refresh(w.rid,w.iid);
 }else if(act==='del-q'){
  if(!confirm('Excluir a questão '+(w.q+1)+'? Não dá para desfazer.'))return;
  const y=scrollY,c=compose[itemKey(w.rid,w.iid)];
  questionsOf(w.rid,w.iid).splice(w.q,1);
  if(c?.editing===w.q)Object.assign(c,{text:'',editing:null,cleared:''});else if(c?.editing>w.q)c.editing--;
  touch();render();scrollTo(0,y);
 }else if(act==='pick'){
  openItem({rid:b.dataset.rid,iid:b.dataset.iid});
 }else if(act==='part-ok'){partMsg='';render();
 }else if(act==='news-ok'){news='';render();
 }else if(act==='home'){
  goHome();
 }else if(act==='help'||act==='matrix')app.querySelector('#'+act)?.showModal();
 else if(act==='sent')showSent(b.dataset.sent.split(' '));
 else if(act==='close')b.closest('dialog').close();
 else if(act==='reuse'){
  if(b.dataset.rid)Object.assign(w,{rid:b.dataset.rid,iid:b.dataset.iid});// botão do cartão, na tela inicial
  const it=itemOf(w.rid,w.iid),from=others(w.rid,it).find(o=>o.r.id===b.dataset.fromReq&&o.it.id===b.dataset.from),list=questionsOf(w.rid,w.iid),free=(Number(it.count)||1)-keptOf(w.rid,it).length;
  if(!from)return;dropDropped(w.rid,it);list.push(...reusable(from,w.rid,it).slice(0,free).map(q=>({...structuredClone(q),id:newQid()})));
  touch();const y=scrollY;render();scrollTo(0,y);
 }else if(act==='edit-q'){
  const c=compose[itemKey(w.rid,w.iid)],q=questionsOf(w.rid,w.iid)[w.q];if(!q)return;
  if((c.text.trim()||hasPics(c))&&c.editing!==w.q&&!confirm('O quadro tem uma questão ainda não adicionada. Trocar pelo texto da questão '+(w.q+1)+'?'))return;
  Object.assign(c,{text:questionText(q,true),editing:w.q,base:null,cleared:''});render();
  const ta=app.querySelector('#compose-ta');ta?.scrollIntoView({behavior:'smooth',block:'center'});ta?.focus({preventScroll:true});
 }else if(act==='compose-cancel'){// questão nova: volta para a página das turmas; edição: volta para a questão como estava
  const c=compose[itemKey(w.rid,w.iid)],old=c.editing!=null?questionsOf(w.rid,w.iid)[c.editing]:null;
  if(old?c.text.trim()!==questionText(old,true).trim()||(c.base&&String(imageRefs(c.base))!==String(imageRefs(old))):c.text.trim()||hasPics(c)){
   if(!confirm(old?'Deseja mesmo cancelar? As mudanças na questão '+(c.editing+1)+' serão perdidas.':'Deseja mesmo cancelar? Esta questão será apagada.'))return;
  }
  Object.assign(c,{text:'',editing:null,base:null,cleared:''});saveDraft();
  if(old){const y=scrollY;render();scrollTo(0,y);}else goHome();
 }else if(act==='compose-clear'||act==='compose-unclear'){// o texto apagado fica guardado até a questão ser adicionada
  const c=compose[itemKey(w.rid,w.iid)],y=scrollY;
  if(act==='compose-clear')Object.assign(c,{cleared:c.text,text:''});else Object.assign(c,{text:c.cleared,cleared:''});
  pvRange=null;touch();render();scrollTo(0,y);
 }else if(act==='compose-preview'){
  setPreview(b.closest('.composer'),!previewOn);try{localStorage.setItem(PREVIEW_KEY,previewOn?'1':'0');}catch{}
 }else if(act==='compose-add')composeAdd(w.rid,w.iid);
 else if(act==='send-all')sendAll();
 else if(act==='send-part')sendAll(true,b.dataset.only||(b.dataset.rid?{rid:b.dataset.rid,iid:b.dataset.iid}:null));
 else if(act==='send-fix')sendFix(w.rid);
});
// Cada turma aberta é uma página para o botão Voltar do celular; a turma fica no histórico e volta ao recarregar.
function goHome(){if(history.state?.rid&&history.state.pushed)history.back();else{history.replaceState(null,'');current=null;render();scrollTo(0,0);}}
function openItem(to){
 const inside=Boolean(current);
 history[inside?'replaceState':'pushState']({...to,pushed:inside?Boolean(history.state?.pushed):true},'');
 opened.clear();current=to;render();scrollTo(0,0);
}
addEventListener('popstate',e=>{if(!invite)return;current=e.state?.rid?{rid:e.state.rid,iid:e.state.iid}:null;checkCurrent();render();scrollTo(0,0);});
app.addEventListener('change',e=>{
 if(e.target.dataset.act==='exam'){examPick=e.target.value;render();return;}
 if(e.target.id==='pick'&&e.target.files[0]&&picking){addImage(e.target.files[0],picking);}
});
// Arrastar uma imagem para cima da questão: entra no enunciado (ou na alternativa, se cair nela).
app.addEventListener('dragover',e=>{const el=e.target.closest?.('.q,.composer');if(el&&[...e.dataTransfer.items].some(i=>i.kind==='file')){e.preventDefault();el.classList.add('drop');}});
app.addEventListener('dragleave',e=>{e.target.closest?.('.q,.composer')?.classList.remove('drop');});
app.addEventListener('drop',e=>{
 const q=e.target.closest?.('.q,.composer');if(!q)return;
 if(![...e.dataTransfer.items].some(i=>i.kind==='file'))return;// texto arrastado: como sempre
 e.preventDefault();q.classList.remove('drop');
 const file=[...e.dataTransfer.files].find(f=>f.type.startsWith('image/'));if(!file)return;
 const li=e.target.closest('.opts li'),k=li?[...li.parentNode.children].indexOf(li):null;
 addImage(file,{...where(q),compose:Boolean(q.closest('.composer')),opt:k});
});

function composeAdd(rid,iid){
 const c=compose[itemKey(rid,iid)],fresh=parseCompose(c.text,itemOf(rid,iid)?.type),list=questionsOf(rid,iid);
 const editing=c.editing!=null&&list[c.editing],type=itemOf(rid,iid)?.type;
 if(!fresh.length&&hasPics(c))fresh.push(asType({type:'essay',statement:'',images:[],options:[],expected:''},type));// só imagem
 if(!fresh.length){alert('Não reconheci nenhuma questão. Escreva o enunciado e, se for de múltipla escolha, as alternativas a) b) c)…');return;}
 fresh[0]=withPics(fresh[0],c.base&&editing?{...c.base,id:editing.id,expected:editing.expected}:c.base||editing,type);
 for(const q of fresh)q.id??=newQid();
 if(editing)list.splice(c.editing,1,...fresh);else{dropDropped(rid,itemOf(rid,iid));list.push(...fresh);}
 Object.assign(c,{text:'',editing:null,base:null,cleared:''});
 opened.clear();
 touch();
 const y=scrollY;render();scrollTo(0,y);
 // Falta algo na questão que entrou: mostra ela. Pronta: segue para o quadro da próxima.
 const at=editing?list.indexOf(fresh[0]):list.length-fresh.length,card=app.querySelectorAll('.editor .preview .q')[at];
 (card&&!card.classList.contains('folded')?card:app.querySelector('.composer'))?.scrollIntoView({behavior:'smooth',block:'center'});
}
// Envio único: todas as provas de uma vez, numa transação só no servidor (ou tudo, ou nada).
// part: só o que está pronto; o resto do pedido continua aberto, com o rascunho.
async function sendAll(part=false,only=null){
 if(sendingAll)return;
 // Traz antes o que foi escrito em outro aparelho (sem travar o envio se a internet estiver ruim).
 if(!sync.off){lastChange=0;await Promise.race([syncNow(),new Promise(ok=>setTimeout(ok,5000))]);}
 const p=allProgress(),some=part&&!p.ok?partsNow(p,only):null;
 if(sendingAll||(some?!some.list.length:!p.ok))return;
 const n=some?some.n:p.want,lines=(some?[...some.list.reduce((m,x)=>{const k=(x.item.discipline||'Disciplina')+(isRecovery(x.item)?' (recuperação)':' (prova regular)');return m.set(k,[...(m.get(k)||[]),...classNames({...x.item,modality:''}).map(c=>c+(x.whole?'':' ('+x.n+' de '+x.want+')'))]);},new Map())].map(([k,l])=>'• '+k+(l.length?': '+[...new Set(l)].join(', '):'')):p.list.map(x=>'• '+(x.r.docTitle||'Avaliação')+': '+plural(x.want,'questão','questões'))).join('\n');
 if(!confirm('Enviar '+plural(n,'questão','questões')+' para o professor responsável?\n\n'+lines+'\n\n'+(some?'O resto do pedido continua aberto para você terminar.\n\n':'')+'Depois do envio elas ficam travadas; se alguma precisar de ajuste, o professor devolve só ela.'))return;
 const all={};
 if(some)for(const r of new Set(some.list.map(x=>x.r))){const mine=some.list.filter(x=>x.r===r);all[r.id]=submissionOf({...r,items:mine.map(x=>x.item)},it=>mine.find(x=>x.item===it).ready);}
 else for(const x of p.list)all[x.r.id]=submissionOf(x.r);
 keepDraft();sendingAll=true;updateProgress();
 try{
  // Quem pediu pode ter mudado o pedido (turmas, quantidade) com esta página aberta: mostra o novo antes de enviar.
  const now=await publicRpc(cloudConfig,'invite_get',{p_token:token}),shape=l=>JSON.stringify((l||[]).filter(r=>r.status==='open').map(r=>[r.id,r.items]).sort());
  if(now?.requests&&shape(now.requests)!==shape(invite.requests)){
   sendingAll=false;adopt(now);render();
   alert('O pedido foi alterado por quem pediu enquanto esta página estava aberta. Confira o que falta e envie de novo. O que você escreveu continua guardado.');return;
  }
  if(some){
   await publicRpc(cloudConfig,invite.parts?'invite_submit_parts':'invite_submit_many',{p_token:token,p_all:all});
   // O que foi sai do rascunho; o que falta continua como estava.
   for(const x of some.list)if(x.whole){delete drafts[x.r.id]?.[x.item.id];delete compose[itemKey(x.r.id,x.item.id)];}else dropSent(x.r.id,x.item.id,new Set(x.ready.map(q=>q.id)));
   const fresh=await publicRpc(cloudConfig,'invite_get',{p_token:token}).catch(()=>null);
   if(fresh?.requests)adopt(fresh);
   else for(const x of some.list)x.r.items=x.r.items.flatMap(i=>i!==x.item?[i]:x.whole?[]:[{...i,count:x.want-x.n}]);
   allMsg='';partMsg=plural(some.n,'questão enviada','questões enviadas')+'. '+(some.regular?'Agora falta a recuperação.':'O resto continua aberto abaixo.');
   sendingAll=false;saveDraft();render();scrollTo(0,0);return;
  }
  const res=await publicRpc(cloudConfig,'invite_submit_many',{p_token:token,p_all:all});
  for(const x of p.list){Object.assign(x.r,{status:'submitted',submittedAt:res?.submittedAt||new Date().toISOString(),submission:all[x.r.id],review:{}});sentMsg[x.r.id]='Questões enviadas! O professor recebe um aviso na prova.';}
  partMsg='';allMsg='Tudo enviado. Obrigado!';
 }catch(err){alert('Não foi possível enviar: '+err.message);}
 sendingAll=false;saveDraft();render();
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
// Tira do rascunho as questões que já foram (códigos em sent). A que está em edição continua no quadro.
function dropSent(rid,iid,sent){
 const d=drafts[rid]?.[iid];if(!d?.list?.some(q=>sent.has(q.id)))return;
 const c=compose[itemKey(rid,iid)],open=c?.editing==null?null:d.list[c.editing];
 d.list=d.list.filter(q=>!sent.has(q.id));
 if(open)c.editing=d.list.includes(open)?d.list.indexOf(open):null;
}
// Enviadas antes do resto, talvez em outro aparelho: a parte que foi tem o mesmo código de linha.
function dropAllSent(){
 const by=new Map();
 for(const r of invite.requests)if(r.status!=='open')for(const s of r.submission?.items||[])by.set(s.itemId,[...(by.get(s.itemId)||[]),...(s.questions||[]).map(q=>q.id).filter(Boolean)]);
 for(const r of invite.requests)if(r.status==='open')for(const it of r.items||[])if(by.has(it.id))dropSent(r.id,it.id,new Set(by.get(it.id)));
}
function adopt(data){
 known=JSON.stringify(data.requests||[]);
 invite={name:data.name||'',expiresAt:data.expiresAt||null,parts:Number(data.parts)||0,requests:data.requests||[]};
 for(const r of invite.requests){Object.assign(images,r.submission?.images||{});r.review??={};r.late=r.status==='open'&&overdue(r.due);
  // Correção já reenviada (talvez em outro aparelho): o rascunho dela não serve para a próxima.
  const fixing=new Set(r.status==='correction'?fixesOf(r).map(f=>'fix:'+f.key):[]);
  for(const k of Object.keys(drafts[r.id]||{}))if(k.startsWith('fix:')&&!fixing.has(k))delete drafts[r.id][k];
  ensureFixDrafts(r);}
 dropAllSent();
 seeTwins();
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
   for(const c of Object.values(compose)){
    // Questão começada na folha (versão de 24/12/2026): vira texto; as imagens continuam com ela.
    if(c.content){const q=sentFromContent(trimOptions(c.content),(name,img)=>{const ref='img'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);images[ref]={...img,name};return ref;});c.text=questionText(q,true);c.base=q;delete c.content;}
    c.text??='';delete c.preview;
   }
  }
  if(saved?.sync)Object.assign(sync,{rev:saved.sync.rev||0,base:saved.sync.base||emptyPack(),at:saved.sync.at||{}});
  adopt(data);
  packNow();
  if(history.state?.rid)current={rid:history.state.rid,iid:history.state.iid};
  render();
  queueSync(0);
 }catch(e){error=e.message;render();}
}
start();
// Ortografia: sublinha em vermelho no quadro de escrever, na prévia e nas questões prontas.
startUnderline({roots:'.pv-field,.preview .q',skip:'.q-head,.problem,.pv-eq,.muted,small'});
