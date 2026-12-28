// Sublinhado vermelho nas palavras erradas, na página toda, e a janelinha com as sugestões ao clicar numa delas.
// Pinta com CSS Custom Highlight: não muda o texto nem a impressão. Usado no editor, na Central e nos links dos professores.
import './spell.css';
import {learn,loadSpeller,suggestions,wrong} from './client.js';
import {same,tokens} from './words.js';

export const canUnderline=()=>typeof CSS!=='undefined'&&Boolean(CSS.highlights)&&typeof Worker!=='undefined';
const KEY='prancheta.sublinhar',WORDS='prancheta.palavras';
export const underlineOn=()=>{try{return localStorage.getItem(KEY)!=='0';}catch{return true;}};
const read=()=>{try{return JSON.parse(localStorage.getItem(WORDS))||[];}catch{return [];}};
const SKIP='.katex,.math-chip,.math-display,.mv-editor,svg,button,select,input,textarea,sub,sup,script,style,.letter,.spell-mirror,.spell-pop';
const BLOCK=/^(DIV|P|LI|UL|OL|TD|TH|TR|TABLE|H[1-6]|BR|ASIDE|SECTION|FIGURE|FIGCAPTION|HEADER|FOOTER)$/;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');

let opts=null,timer=0,marks=[],lastInput=0,pop=null,failed=false,running=false,again=false;
const mirrors=new Map();

// Texto de um pedaço da página, com o nó e a posição de cada letra (sem os hífens opcionais).
function collect(root,skip){
 const text=[],at=[],walk=n=>{
  if(n.nodeType===3){for(let i=0;i<n.data.length;i++)if(n.data[i]!=='\u00ad'){text.push(n.data[i]);at.push([n,i]);}return;}
  if(n.nodeType!==1)return;
  if(n!==root&&n.matches(skip)){text.push('\n');at.push(null);return;}
  const block=BLOCK.test(n.tagName);
  if(block){text.push('\n');at.push(null);}
  for(const c of n.childNodes)walk(c);
  if(block){text.push('\n');at.push(null);}
 };
 walk(root);
 return {text:text.join(''),at};
}
function rangeOf(at,t){const a=at[t.start],b=at[t.end-1];if(!a||!b)return null;const r=document.createRange();r.setStart(a[0],a[1]);r.setEnd(b[0],b[1]+1);return r;}

// Campo de texto comum: um espelho transparente por cima recebe o sublinhado.
const COPY=['fontFamily','fontSize','fontWeight','fontStyle','fontVariant','letterSpacing','wordSpacing','lineHeight','textAlign','textIndent','textTransform','tabSize','paddingTop','paddingRight','paddingBottom','paddingLeft','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth'];
function mirrorOf(ta){
 let m=mirrors.get(ta);
 if(!m||!m.isConnected){
  m=document.createElement('div');m.className='spell-mirror';m.setAttribute('aria-hidden','true');ta.after(m);
  if(!mirrors.has(ta)){ta.addEventListener('scroll',()=>{const x=mirrors.get(ta);if(x)x.scrollTop=ta.scrollTop;},{passive:true});new ResizeObserver(()=>schedule(60)).observe(ta);}
  mirrors.set(ta,m);
 }
 const c=getComputedStyle(ta),bar=ta.offsetWidth-ta.clientWidth-parseFloat(c.borderLeftWidth)-parseFloat(c.borderRightWidth);
 for(const k of COPY)if(m.style[k]!==c[k])m.style[k]=c[k];
 const box={left:ta.offsetLeft+'px',top:ta.offsetTop+'px',width:ta.offsetWidth-Math.max(0,bar)+'px',height:ta.offsetHeight+'px'};
 for(const k in box)if(m.style[k]!==box[k])m.style[k]=box[k];
 if(m.firstChild?.data!==ta.value+'\n')m.textContent=ta.value+'\n';
 // A posição calculada pode não bater (janela rolada, por exemplo): acerta pela diferença medida.
 const p=ta.getBoundingClientRect(),q=m.getBoundingClientRect(),dx=p.left-q.left,dy=p.top-q.top;
 m.style.maxWidth='calc(100vw - '+Math.max(0,Math.ceil(p.left))+'px)';// a tela estreitou: não empurra a página
 if(Math.abs(dx)>.5)m.style.left=parseFloat(m.style.left)+dx+'px';
 if(Math.abs(dy)>.5)m.style.top=parseFloat(m.style.top)+dy+'px';
 m.scrollTop=ta.scrollTop;
 return m;
}
const visible=e=>e.isConnected&&e.checkVisibility();
// O corretor do próprio navegador sai de cena enquanto o nosso está ligado, para não riscar duas vezes.
const native=(el,on)=>{if(el.spellcheck!==on)el.spellcheck=on;};
const fields=()=>[...document.querySelectorAll('textarea[spellcheck],[contenteditable=true][spellcheck]')].filter(e=>e.dataset.spell||e.getAttribute('spellcheck')==='true').map(e=>{e.dataset.spell='1';return e;});

function clear(){
 marks=[];CSS.highlights.delete('ortografia');
 for(const m of mirrors.values())m.remove();mirrors.clear();
 for(const f of fields())native(f,true);
}
const accepted=()=>new Set([...read(),...(opts.words?.()||[])].map(w=>w.toLowerCase()));
async function scan(){
 if(running){again=true;return;}
 running=true;
 try{
  if(!underlineOn()||failed||opts.paused?.()){clear();return;}
  const skip=SKIP+(opts.skip?','+opts.skip:''),all=fields(),found=[];
  const gather=()=>{
   found.length=0;
   for(const [ta,m] of mirrors)if(!visible(ta)){m.remove();mirrors.delete(ta);}
   for(const root of document.querySelectorAll(opts.roots))if(visible(root)){const c=collect(root,skip);found.push({root,...c,list:tokens(c.text)});}
   for(const ta of all)if(ta.tagName==='TEXTAREA'&&visible(ta)){const m=mirrorOf(ta),node=m.firstChild,text=ta.value;found.push({ta,text,at:Array.from({length:text.length},(_,i)=>[node,i]),list:tokens(text)});}
  };
  gather();
  await learn(found.flatMap(f=>f.list.map(t=>t.word)));
  if(!underlineOn())return clear();
  gather();// a página pode ter mudado durante a espera
  for(const f of all)native(f,false);
  const own=accepted(),sel=getSelection(),typing=Date.now()-lastInput<1100,act=document.activeElement;
  marks=[];
  for(const f of found)for(const t of f.list){
   if(!wrong(t.word)||own.has(t.word.toLowerCase()))continue;
   const range=rangeOf(f.at,t);if(!range)continue;
   // Palavra ainda sendo escrita: espera a pausa.
   if(typing&&(f.ta?act===f.ta&&f.ta.selectionStart===t.end:sel.isCollapsed&&sel.focusNode===range.endContainer&&sel.focusOffset===range.endOffset))continue;
   marks.push({...t,range,root:f.root,ta:f.ta});
  }
  if(typing)schedule(1200);
  CSS.highlights.set('ortografia',new Highlight(...marks.map(m=>m.range)));
 }catch(e){failed=true;setTimeout(()=>{failed=false;},60000);clear();console.warn('Corretor de texto:',e.message);}
 finally{running=false;if(again){again=false;schedule();}}
}
export function schedule(ms=180){if(!opts)return;clearTimeout(timer);timer=setTimeout(scan,ms);}
export function setUnderline(on){try{localStorage.setItem(KEY,on?'1':'0');}catch{}closePop();schedule(0);}
export function keepWord(word){try{localStorage.setItem(WORDS,JSON.stringify([...new Set([...read(),word])].slice(-2000)));}catch{}schedule(0);}

// ---- Janelinha com as sugestões ----
export function closePop(){pop?.remove();pop=null;}
const hit=(x,y)=>marks.find(m=>m.range.startContainer.isConnected&&[...m.range.getClientRects()].some(r=>x>=r.left-1&&x<=r.right+1&&y>=r.top-1&&y<=r.bottom+3));
function write(m,text){
 if(m.ta){
  const t=tokens(m.ta.value).find(t=>t.start===m.start&&same(t.word,m.word));if(!t)return;
  m.ta.focus();m.ta.setSelectionRange(t.start,t.end);
  if(!document.execCommand('insertText',false,text)){m.ta.setRangeText(text,t.start,t.end,'end');m.ta.dispatchEvent(new Event('input',{bubbles:true}));}
  return;
 }
 const c=collect(m.root,SKIP+(opts.skip?','+opts.skip:'')),t=tokens(c.text).filter(t=>same(t.word,m.word)).sort((a,b)=>Math.abs(a.start-m.start)-Math.abs(b.start-m.start))[0],r=t&&rangeOf(c.at,t);
 const field=r&&(r.startContainer.parentElement.closest('[contenteditable=true]'));
 if(!field)return;
 field.focus({preventScroll:true});const s=getSelection();s.removeAllRanges();s.addRange(r);document.execCommand('insertText',false,text);
}
async function openPop(m,rect){
 closePop();
 const el=m.ta||m.range.startContainer.parentElement,editable=m.ta||el.closest('[contenteditable=true]'),own=opts.actions?.(el,m.word)||{},fix=editable?x=>write(m,x):own.fix;
 const box=pop=document.createElement('div');box.className='spell-pop';box.setAttribute('role','dialog');box.setAttribute('aria-label','Sugestões para '+m.word);
 const rest='<div class="spell-more"><button type="button" data-spell="ignore" title="Não sublinhar mais esta palavra'+(own.ignoreTip?' '+own.ignoreTip:'')+'">Ignorar</button>'+(own.add?'<button type="button" data-spell="add" title="Aceitar esta palavra em todas as avaliações">Adicionar ao dicionário</button>':'')+'</div>';
 const paint=body=>{box.innerHTML=body+rest;place();};
 const place=()=>{const w=box.offsetWidth,h=box.offsetHeight;box.style.left=Math.max(6,Math.min(rect.left,innerWidth-w-6))+'px';box.style.top=(rect.bottom+6+h>innerHeight&&rect.top-h-6>0?rect.top-h-6:rect.bottom+6)+'px';};
 (el.closest('dialog[open]')||document.body).append(box);paint('<p>Procurando…</p>');
 for(const type of ['pointerdown','mousedown'])box.addEventListener(type,e=>{if(type==='mousedown')e.preventDefault();e.stopPropagation();});// o cursor continua no texto, que segue em edição
 box.addEventListener('click',e=>{
  e.stopPropagation();const b=e.target.closest('button');if(!b)return;closePop();
  if(b.dataset.fix!==undefined)fix(b.dataset.fix);
  else if(b.dataset.spell==='add')own.add();
  else if(own.ignore)own.ignore();else keepWord(m.word);
  schedule(60);
 });
 const list=await suggestions(m.word).catch(()=>[]);
 if(pop!==box)return;
 paint(list.length?(fix?'<div class="spell-list">'+list.map(x=>'<button type="button" data-fix="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div>'+(own.hint&&!editable?'<small>'+esc(own.hint)+'</small>':''):'<p>Sugestões: <b>'+list.map(esc).join('</b>, <b>')+'</b></p>'):'<p>Sem sugestões para “'+esc(m.word)+'”.</p>');
}

// roots: onde está o texto a verificar; skip: partes dele que ficam de fora; words(): palavras aceitas;
// paused(): sem sublinhado agora; actions(elemento,palavra): {fix,hint,ignore,ignoreTip,add} para o texto que não está em edição.
export function startUnderline(options){
 opts=options;if(!canUnderline())return;
 const inside=n=>n.nodeType===1?n:n.parentElement;
 new MutationObserver(list=>{if(list.some(x=>!inside(x.target)?.closest?.('.spell-mirror,.spell-pop')&&![...x.addedNodes,...x.removedNodes].some(n=>n.classList?.contains('spell-mirror')||n.classList?.contains('spell-pop'))))schedule();}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','open','class']});
 document.addEventListener('input',e=>{lastInput=Date.now();closePop();const m=mirrors.get(e.target);if(m&&m.firstChild)m.textContent=e.target.value+'\n';schedule(e.target.tagName==='TEXTAREA'?60:180);},true);
 document.addEventListener('click',e=>{
  if(e.target.closest?.('.spell-pop'))return;
  closePop();schedule();
  if(!marks.length||e.target.closest?.('button,a,summary'))return;
  const m=hit(e.clientX,e.clientY);if(!m)return;
  const s=getSelection();if(!m.ta&&s&&!s.isCollapsed)return;
  const rect=[...m.range.getClientRects()].find(r=>e.clientY<=r.bottom+3&&e.clientY>=r.top-1)||m.range.getBoundingClientRect(),keep={...m};
  setTimeout(()=>openPop(keep,rect),0);
 },true);
 document.addEventListener('dblclick',closePop,true);
 document.addEventListener('scroll',e=>{if(!e.target.closest?.('.spell-pop,.spell-mirror'))closePop();},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pop){e.preventDefault();e.stopImmediatePropagation();closePop();}},true);
 addEventListener('resize',()=>{closePop();for(const m of mirrors.values())m.style.width='0';schedule();});
 // O dicionário vem depois de a página abrir, para não atrasar.
 const go=()=>{if(underlineOn())loadSpeller().then(()=>schedule(0)).catch(()=>{});};
 globalThis.requestIdleCallback?requestIdleCallback(go,{timeout:2500}):setTimeout(go,1200);
}
