// Matemática direto no texto: LaTeX no lugar, prévia, atalhos de símbolos e sugestões ao digitar \.
import {pages,ui} from './core.js';
import {esc,mathHtml} from '../render.js';
import {autoReplace,insideMath,latexOf,splitMath,suggest,typedMath} from '../mathtext.js';
import {caretRect,fieldKey} from './inline-edit.js';
import {chipAt,chipIndex,fieldOf,openFormula} from './formula-panel.js';

// ---- Fórmulas: no meio do texto (bloco único no campo) ou equação abaixo, com janela de edição ao lado ----
// ---- Matemática direto no texto ----
// $…$ digitado vira fórmula assim que o segundo $ é digitado; $$…$$, fórmula centralizada.
// O cursor que entra numa fórmula (setas, Backspace, Delete ou clique) mostra o LaTeX ali mesmo, para editar;
// ao sair, ela é desenhada de novo. Fora das fórmulas, atalhos viram símbolos (\alpha → α, -> → →, x^2 → x²),
// e ao digitar \ aparece uma lista de comandos.
export function chipify(f){
 const walker=document.createTreeWalker(f,NodeFilter.SHOW_TEXT);
 const nodes=[];
 while(walker.nextNode()){const n=walker.currentNode;if(/[$\\]/.test(n.data)&&!n.parentElement.closest('.math-chip,.math-src'))nodes.push(n);}
 for(const node of nodes){
  const parts=splitMath(node.data.replace(/\u00ad/g,''));
  if(!parts.some(p=>p.tex!=null))continue;
  const frag=document.createDocumentFragment();
  for(const p of parts)frag.append(p.tex!=null?makeChip(p.tex,p.display):document.createTextNode(p.text));
  node.replaceWith(frag);
 }
}
export function makeChip(tex,display=false){
 const chip=document.createElement('span');
 chip.className='math-chip'+(display?' display':'');chip.contentEditable='false';chip.dataset.tex=tex;
 if(display)chip.dataset.display='';
 chip.title='Clique para editar o LaTeX';
 try{chip.innerHTML=mathHtml(tex,display);}catch{chip.textContent=tex;}
 return chip;
}
export const setCaret=(node,offset)=>{const r=document.createRange();r.setStart(node,offset);r.collapse(true);const s=getSelection();s.removeAllRanges();s.addRange(r);};
// Fórmula → LaTeX editável no lugar (where: 'start' = logo depois do $ de abertura; 'end' = antes do de fechamento).
export function expandChip(chip,where='end'){
 const d=chip.dataset.display!=null?'$$':'$';
 const span=document.createElement('span');
 span.className='math-src'+(d==='$$'?' display':'');
 span.textContent=d+chip.dataset.tex+d;
 chip.replaceWith(span);
 const t=span.firstChild;
 span.closest('.inline-field')?.focus({preventScroll:true});
 setCaret(t,where==='start'?d.length:where==='all'?t.data.length:t.data.length-d.length);
 return span;
}
// LaTeX editável → fórmula de novo (ou texto comum, se o $ foi apagado).
export function collapseSrc(span){
 const parts=splitMath(span.textContent.replace(/\u00ad/g,''));
 const frag=document.createDocumentFragment();
 let first=null;
 for(const p of parts){const n=p.tex?makeChip(p.tex,p.display):document.createTextNode(p.text??'');if(p.tex&&!first)first=n;frag.append(n);}
 span.replaceWith(frag);
 return first;
}
export const srcOf=node=>(node?.nodeType===1?node:node?.parentElement)?.closest?.('.math-src')||null;
// Fórmula encostada no cursor: antes (dir<0) ou depois (dir>0).
function chipBeside(dir){
 const sel=getSelection();
 if(!sel.rangeCount||!sel.isCollapsed)return null;
 let node=sel.focusNode,off=sel.focusOffset,c=null;
 if(!node?.parentElement?.closest?.('.inline-field')&&!node?.classList?.contains('inline-field'))return null;
 if(node.nodeType===3){
  const data=node.data.replace(/\u00ad/g,'');
  const plain=node.data.slice(0,off).replace(/\u00ad/g,'').length;
  if(dir<0?plain>0:plain<data.length)return null;
  c=dir<0?node.previousSibling:node.nextSibling;
 }else c=dir<0?node.childNodes[off-1]:node.childNodes[off];
 while(c&&c.nodeType===3&&!c.data.replace(/\u00ad/g,''))c=dir<0?c.previousSibling:c.nextSibling;
 return c?.classList?.contains('math-chip')&&c.dataset.preview==null?c:null;
}
// ---- Prévia da fórmula enquanto se edita o LaTeX no texto ----
let peek=null;
function paintPeek(){
 const sel=getSelection(),span=ui.inline?srcOf(sel.focusNode):null;
 if(!span||!span.isConnected){if(peek)peek.hidden=true;return;}
 if(!peek){
  peek=document.createElement('div');peek.className='math-peek';peek.setAttribute('aria-live','polite');
  peek.addEventListener('mousedown',e=>e.preventDefault());
  peek.addEventListener('click',e=>{if(e.target.closest('[data-peek=visual]'))openVisualFromSrc();});
  document.body.append(peek);
 }
 const text=span.textContent.replace(/\u00ad/g,''),parts=splitMath(text);
 const p=parts.length===1&&parts[0].tex!=null?parts[0]:null;
 let body;
 if(p&&p.tex){try{body=mathHtml(p.tex.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'),p.display);}catch(err){body='<span class="peek-err">'+esc(err.message)+'</span>';}}
 else{
  // Ainda sem o $ do fim: mostra a fórmula como está até aqui.
  const disp=text.startsWith('$$'),raw=text.replace(/^\$\$?/,'').replace(/\$+$/,'').trim();
  let pic='';
  if(raw)try{pic=mathHtml(raw.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'),disp);}catch{}
  body=(pic||'<span class="peek-err">Fórmula vazia</span>')+(raw?'<div class="peek-err peek-open">Termine com '+(disp?'$$':'$')+' para voltar ao texto</div>':'');
 }
 peek.innerHTML='<div class="peek-math">'+body+'</div><div class="peek-foot"><small>Prévia · sai pelo $ do fim ou com ↑ ↓</small><button type="button" data-peek="visual" title="Montar com botões, sem LaTeX (Alt+=)">Editor visual</button></div>';
 peek.hidden=false;
 const r=span.getBoundingClientRect(),h=peek.offsetHeight,w=peek.offsetWidth;
 let top=r.top-h-8;if(top<70)top=r.bottom+8;
 peek.style.top=top+'px';
 peek.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';
}
// Do LaTeX no texto para o editor visual (para quem não conhece LaTeX).
// Fórmula desenhada → editor visual na própria equação (dois cliques).
export function openVisual(chip){
 if(!chip?.isConnected||chip.classList.contains('mv-host'))return;
 if(peek)peek.hidden=true;
 openFormula({mode:'inline',chip});
}
// Fórmula que o primeiro clique abriu em LaTeX: se vier o segundo, ela vai para o editor visual.
let clicked=null;
function openVisualFromSrc(from=null){
 const span=from||srcOf(getSelection().focusNode)||pages.querySelector('.inline-field .math-src');
 if(!span)return;
 const chip=collapseSrc(span);
 if(peek)peek.hidden=true;
 if(chip)openFormula({mode:'inline',chip});
}
let lastAuto=null;
// Ctrl+Z logo depois de uma troca automática: volta o que foi digitado.
function undoAuto(){
 const a=lastAuto;lastAuto=null;
 const sel=getSelection();
 if(!a||!a.node.isConnected||sel.focusNode!==a.node||sel.focusOffset!==a.at+a.insert.length||a.node.data.slice(a.at,a.at+a.insert.length)!==a.insert)return false;
 a.node.data=a.node.data.slice(0,a.at)+a.original+a.node.data.slice(a.at+a.insert.length);
 setCaret(a.node,a.at+a.original.length);
 a.node.parentElement.closest('.inline-field')?.dispatchEvent(new Event('input',{bubbles:true}));
 return true;
}
// ---- Sugestões ao digitar \ ----
let mathMenu=null;
function closeMathMenu(){if(mathMenu)mathMenu.el.hidden=true;}
function paintMathMenu(){
 const sel=getSelection(),node=sel.focusNode;
 if(!ui.inline||!sel.isCollapsed||node?.nodeType!==3||!node.parentElement.closest('.inline-field')||node.parentElement.closest('.math-chip')){closeMathMenu();return;}
 const off=sel.focusOffset,before=node.data.slice(0,off).replace(/\u00ad/g,'');
 const m=/\\([a-zA-Z]*)$/.exec(before);
 if(!m){closeMathMenu();if(mathMenu)mathMenu.dismissed=null;return;}
 const items=suggest(m[1]);
 const key=m.index+':'+node.data.length;
 if(!items.length||mathMenu?.dismissed===m.index){closeMathMenu();return;}
 const src=srcOf(node);
 const inMath=Boolean(src)||insideMath(before.slice(0,m.index));
 if(!mathMenu){
  const el=document.createElement('div');el.className='math-menu';el.setAttribute('role','listbox');el.hidden=true;
  el.addEventListener('mousedown',ev=>ev.preventDefault());
  el.addEventListener('click',ev=>{const b=ev.target.closest('[data-i]');if(b)acceptMath(Number(b.dataset.i));});
  document.body.append(el);
  mathMenu={el,index:0,dismissed:null};
 }
 const same=mathMenu.items&&mathMenu.items.map(c=>c.name).join()===items.map(c=>c.name).join();
 Object.assign(mathMenu,{items,node,start:off-(before.length-m.index),end:off,inMath,key,index:same?mathMenu.index:0});
 drawMathMenu();
 const rect=caretRect();
 if(rect){
  mathMenu.el.style.left=Math.min(innerWidth-300,Math.max(6,rect.left))+'px';
  const below=rect.bottom+6,h=mathMenu.el.offsetHeight||240;
  mathMenu.el.style.top=(below+h>innerHeight?Math.max(6,rect.top-h-6):below)+'px';
 }
}
const boxes=tex=>tex.replace(/\{\}/g,'{\\square}').replace(/\[\]/g,'[\\square]').replace(/\\to \}/,'\\to \\square}').replace(/\\left\(\s+\\right\)/,'\\left(\\square\\right)').replace(/cases\}\s+\\\\\s+\\end/,'cases}\\square\\\\\\square\\end');
function drawMathMenu(){
 const {el,items,index,inMath}=mathMenu;
 el.innerHTML=items.map((c,i)=>{
  let pic='';try{pic=mathHtml(boxes(latexOf(c)),false);}catch{pic=esc(c.symbol||c.name);}
  return '<button type="button" role="option" data-i="'+i+'" aria-selected="'+(i===index)+'"><span class="mm-pic">'+pic+'</span><span class="mm-name">\\'+esc(c.name)+'</span><small>'+esc(c.label||(c.symbol&&!inMath?'insere '+c.symbol:''))+'</small></button>';
 }).join('')+'<p class="mm-hint">↑↓ escolher · Enter ou Tab inserir · Esc fechar'+(inMath?'':' · estruturas entram como fórmula')+'</p>';
 el.hidden=false;
 el.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'});
}
// Posição do cursor dentro do LaTeX inserido: no primeiro {} (ou no espaço do meio).
const caretIn=latex=>{const a=latex.indexOf('{}');if(a>=0)return a+1;const b=latex.indexOf('[]');if(b>=0)return b+1;const c=latex.indexOf('  ');return c>=0?c+1:latex.length;};
function acceptMath(i){
 const c=mathMenu?.items?.[i];if(!c)return;
 const {node,start,end,inMath}=mathMenu;
 closeMathMenu();
 if(!node.isConnected)return;
 const data=node.data.replace(/\u00ad/g,'');node.data=data;
 if(inMath){
  const latex=latexOf(c)+(c.structure?'':' ');
  node.data=data.slice(0,start)+latex+data.slice(end);
  setCaret(node,start+(c.structure?caretIn(latex):latex.length));
 }else if(!c.structure&&c.symbol){
  node.data=data.slice(0,start)+c.symbol+data.slice(end);
  setCaret(node,start+c.symbol.length);
 }else{
  // Estrutura fora de fórmula: entra como fórmula já aberta, com o cursor dentro.
  const latex=latexOf(c),after=node.splitText(end);
  node.data=data.slice(0,start);
  const span=document.createElement('span');span.className='math-src';span.textContent='$'+latex+'$';
  node.after(span);
  setCaret(span.firstChild,1+caretIn(latex));
 }
 node.parentElement?.closest('.inline-field')?.dispatchEvent(new Event('input',{bubbles:true}));
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initMathInline(){
 // Fonte de fórmula que o cursor deixou: volta a ser fórmula.
 document.addEventListener('selectionchange',()=>{
  if(!ui.inline)return;
  const sel=getSelection();
  let here=srcOf(sel.focusNode);
  // Cursor encostado no $ de fora (fim ou começo da fonte): já está fora da fórmula, que volta a ser desenhada.
  if(here&&sel.isCollapsed){
   const r=document.createRange();r.selectNodeContents(here);r.setEnd(sel.focusNode,sel.focusOffset);
   const pos=r.toString().length,whole=here.textContent,parts=splitMath(whole.replace(/\u00ad/g,''));
   // Entre os dois $ de $$ também conta como fora (não dá para escrever ali).
   const d=parts[0]?.display?2:1,atStart=pos<=d-1,atEnd=pos>=whole.length-(d-1);
   if(parts.length===1&&parts[0].tex&&(atStart||atEnd)){
    const mark=document.createTextNode('');
    here[atStart?'before':'after'](mark);
    collapseSrc(here);setCaret(mark,0);here=null;
   }
  }
  for(const span of pages.querySelectorAll('.inline-field .math-src'))if(span!==here)collapseSrc(span);
  paintMathMenu();paintPeek();
 });
 addEventListener('scroll',()=>{if(peek&&!peek.hidden)paintPeek();},true);
 pages.addEventListener('input',e=>{
  const f=e.target.closest?.('.inline-field');
  if(!f||!ui.inline||e.isComposing)return;
  const sel=getSelection();
  if(!sel.isCollapsed||sel.focusNode?.nodeType!==3){paintMathMenu();return;}
  let node=sel.focusNode,off=sel.focusOffset;
  lastAuto=null;
  if(srcOf(node)){
   // Digitou o $ (ou $$) que fecha a fórmula, com o cursor no fim: ela já volta a ser desenhada.
   const span=srcOf(node),r=document.createRange();
   r.selectNodeContents(span);r.setEnd(node,off);
   const whole=span.textContent.replace(/\u00ad/g,''),parts=splitMath(whole);
   if(e.data?.endsWith('$')&&r.toString().length===span.textContent.length&&parts.length===1&&parts[0].tex){
    const mark=document.createTextNode('');span.after(mark);collapseSrc(span);setCaret(mark,0);
   }
   paintMathMenu();paintPeek();return;
  }
  if(node.parentElement.closest('.math-chip')){paintMathMenu();return;}
  if(e.inputType==='insertText'&&e.data){
   // Hifens opcionais da hifenização ao vivo atrapalham as contas: saem deste trecho (voltam sozinhos).
   if(node.data.includes('\u00ad')){off=node.data.slice(0,off).replace(/\u00ad/g,'').length;node.data=node.data.replace(/\u00ad/g,'');setCaret(node,off);}
   const before=node.data.slice(0,off);
   // "$" (ou "$$") seguido de um caractere: começa uma fórmula, já com o LaTeX à mostra e a prévia acima.
   // R$ 10, R$10 e "$ " não abrem fórmula (o $ vem depois de letra/algarismo ou antes de espaço).
   const opening=/(^|[^\p{L}\p{N}$\\])(\$\$?)([^\s$])$/u.exec(before);
   if(opening&&e.data.length===1&&!insideMath(before.slice(0,opening.index+opening[1].length))){
    const at=opening.index+opening[1].length;
    const after=node.splitText(off);
    const span=document.createElement('span');
    span.className='math-src'+(opening[2]==='$$'?' display':'');
    span.textContent=before.slice(at);
    node.data=before.slice(0,at);
    node.after(span);
    if(!after.data)after.remove();
    setCaret(span.firstChild,span.firstChild.data.length);
    paintMathMenu();paintPeek();
    return;
   }
   const typed=e.data.endsWith('$')?typedMath(before):null;
   if(typed&&typed.tex){
    const after=node.splitText(off);
    node.data=before.slice(0,typed.start);
    const chip=makeChip(typed.tex,typed.display);
    node.after(chip);
    if(!after.data)after.data='';
    setCaret(after,0);
   }else{
    const rep=autoReplace(before);
    if(rep){
     const at=off-rep.remove;
     lastAuto={node,at,insert:rep.insert,original:before.slice(at)};
     node.data=node.data.slice(0,at)+rep.insert+node.data.slice(off);
     setCaret(node,at+rep.insert.length);
    }
   }
  }
  paintMathMenu();
 });
 pages.addEventListener('keydown',e=>{
  if(!ui.inline||!e.target.closest?.('.inline-field'))return;
  if(mathMenu&&!mathMenu.el.hidden){
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();mathMenu.index=(mathMenu.index+(e.key==='ArrowDown'?1:-1)+mathMenu.items.length)%mathMenu.items.length;drawMathMenu();return;}
   if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();e.stopPropagation();acceptMath(mathMenu.index);return;}
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();mathMenu.dismissed=mathMenu.key;closeMathMenu();return;}
  }
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&lastAuto){if(undoAuto()){e.preventDefault();e.stopPropagation();}return;}
  // Alt+= (como no Word): editor visual de equação, para a fórmula em edição ou uma nova no cursor.
  if(e.altKey&&(e.key==='='||e.code==='Equal')){
   e.preventDefault();e.stopPropagation();
   if(srcOf(getSelection().focusNode))openVisualFromSrc();
   else openFormula({mode:'inline',field:e.target.closest('.inline-field')});
   return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey&&e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  const dir={ArrowLeft:-1,Backspace:-1,ArrowRight:1,Delete:1}[e.key];
  if(!dir||e.shiftKey)return;
  const chip=chipBeside(dir);
  if(!chip)return;
  e.preventDefault();e.stopPropagation();
  expandChip(chip,dir<0?'end':'start');
 },true);
 // Um clique na fórmula abre o LaTeX no lugar, com o cursor do lado clicado; dois cliques, o editor visual.
 pages.addEventListener('click',e=>{
  const chip=e.target.closest?.('.math-chip:not([data-preview])');
  if(!chip||!ui.inline||!chip.closest('.inline-field'))return;
  e.preventDefault();e.stopPropagation();
  if(e.detail>1){openVisual(chip);return;}
  const r=chip.getBoundingClientRect();
  clicked={key:fieldKey(fieldOf(chip)),at:chipIndex(chip),time:Date.now(),x:e.clientX,y:e.clientY};
  clicked.span=expandChip(chip,e.clientX<r.left+r.width/2?'start':'end');
 },true);
 // Segundo clique: vale mesmo que o LaTeX, mais largo ou mais estreito que a fórmula, tenha saído de baixo do mouse,
 // ou que a folha tenha sido redesenhada entre os dois (depois de uma alteração).
 // Num LaTeX já aberto antes, dois cliques continuam selecionando a palavra.
 document.addEventListener('mousedown',e=>{
  const c=clicked;clicked=null;
  if(!c||e.button!==0||Date.now()-c.time>600||Math.hypot(e.clientX-c.x,e.clientY-c.y)>8)return;
  const chip=c.span.isConnected?null:chipAt(c.key,c.at);
  if(!chip&&!c.span.isConnected)return;
  e.preventDefault();e.stopPropagation();
  if(chip)openVisual(chip);else openVisualFromSrc(c.span);
 },true);
 addEventListener('scroll',()=>closeMathMenu(),true);
}
