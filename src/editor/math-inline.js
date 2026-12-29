// Matemática direto no texto: fórmulas, atalhos de símbolos e sugestões ao digitar \.
import {pages,ui} from './core.js';
import {esc,mathHtml} from '../render.js';
import {autoReplace,insideMath,latexOf,splitMath,suggest,typedMath} from '../mathtext.js';
import {caretRect} from './inline-edit.js';
import {openFormula} from './formula-panel.js';

// ---- Fórmulas: no meio do texto (bloco único no campo) ou equação abaixo, com janela de edição ao lado ----
// ---- Matemática direto no texto ----
// $…$ digitado vira fórmula assim que o segundo $ é digitado; $$…$$, fórmula centralizada.
// O cursor que entra numa fórmula (setas, Backspace, Delete ou clique) abre o editor visual nela; o LaTeX só aparece
// na janela dele. Fora das fórmulas, atalhos viram símbolos (\alpha → α, -> → →, x^2 → x²),
// e ao digitar \ aparece uma lista de comandos.
export function chipify(f){
 const walker=document.createTreeWalker(f,NodeFilter.SHOW_TEXT);
 const nodes=[];
 while(walker.nextNode()){const n=walker.currentNode;if(/[$\\]/.test(n.data)&&!n.parentElement.closest('.math-chip'))nodes.push(n);}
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
 chip.title='Clique para editar a equação';
 try{chip.innerHTML=mathHtml(tex,display);}catch{chip.textContent=tex;}
 return chip;
}
export const setCaret=(node,offset)=>{const r=document.createRange();r.setStart(node,offset);r.collapse(true);const s=getSelection();s.removeAllRanges();s.addRange(r);};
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
// Fórmula desenhada → editor visual na própria equação.
// caret: 'start', 'end' ou 'empty' (primeira caixa vazia); inTex: começa no campo LaTeX; fresh: criada agora (Esc remove).
export function openVisual(chip,{caret='end',inTex=false,fresh=false}={}){
 if(!chip?.isConnected||chip.classList.contains('mv-host'))return;
 openFormula({mode:'inline',chip,caret,inTex,fresh});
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
 const inMath=insideMath(before.slice(0,m.index));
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
  // Estrutura fora de fórmula: entra como fórmula já aberta no editor visual, na primeira caixa vazia.
  node.splitText(end);
  node.data=data.slice(0,start);
  const chip=makeChip(latexOf(c));
  node.after(chip);
  openVisual(chip,{caret:'empty',fresh:true});
  return;
 }
 node.parentElement?.closest('.inline-field')?.dispatchEvent(new Event('input',{bubbles:true}));
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initMathInline(){
 document.addEventListener('selectionchange',()=>{if(ui.inline)paintMathMenu();});
 pages.addEventListener('input',e=>{
  const f=e.target.closest?.('.inline-field');
  if(!f||!ui.inline||e.isComposing)return;
  const sel=getSelection();
  if(!sel.isCollapsed||sel.focusNode?.nodeType!==3){paintMathMenu();return;}
  let node=sel.focusNode,off=sel.focusOffset;
  lastAuto=null;
  if(node.parentElement.closest('.math-chip')){paintMathMenu();return;}
  if(e.inputType==='insertText'&&e.data){
   // As contas são feitas sem os hifens opcionais da hifenização ao vivo. Eles só saem do texto quando há mesmo uma troca:
   // tirar a cada tecla fazia as linhas do parágrafo mudarem de lugar e voltarem.
   const before=node.data.slice(0,off).replace(/\u00ad/g,'');
   const clean=()=>{if(!node.data.includes('\u00ad'))return;off=before.length;node.data=node.data.replace(/\u00ad/g,'');setCaret(node,off);};
   // "$" (ou "$$") seguido de um caractere: começa uma fórmula no editor visual, com o cursor no campo LaTeX da janela.
   // R$ 10, R$10 e "$ " não abrem fórmula (o $ vem depois de letra/algarismo ou antes de espaço).
   const opening=/(^|[^\p{L}\p{N}$\\])(\$\$?)([^\s$])$/u.exec(before);
   if(opening&&e.data.length===1&&!insideMath(before.slice(0,opening.index+opening[1].length))){
    clean();
    const at=opening.index+opening[1].length;
    const after=node.splitText(off);
    const chip=makeChip(opening[3],opening[2]==='$$');
    node.data=before.slice(0,at);
    node.after(chip);
    if(!after.data)after.remove();
    closeMathMenu();
    openVisual(chip,{inTex:true,fresh:true});
    return;
   }
   const typed=e.data.endsWith('$')?typedMath(before):null;
   if(typed&&typed.tex){
    clean();
    const after=node.splitText(off);
    node.data=before.slice(0,typed.start);
    const chip=makeChip(typed.tex,typed.display);
    node.after(chip);
    if(!after.data)after.data='';
    setCaret(after,0);
   }else{
    const rep=autoReplace(before);
    if(rep){
     clean();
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
  // Alt+= (como no Word): editor visual de equação, com uma equação nova no cursor.
  if(e.altKey&&(e.key==='='||e.code==='Equal')){
   e.preventDefault();e.stopPropagation();
   openFormula({mode:'inline',field:e.target.closest('.inline-field')});
   return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey&&e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  const dir={ArrowLeft:-1,Backspace:-1,ArrowRight:1,Delete:1}[e.key];
  if(!dir||e.shiftKey)return;
  const chip=chipBeside(dir);
  if(!chip)return;
  e.preventDefault();e.stopPropagation();
  openVisual(chip,{caret:dir<0?'end':'start'});
 },true);
 // Um clique na fórmula abre o editor visual nela.
 pages.addEventListener('click',e=>{
  const chip=e.target.closest?.('.math-chip:not([data-preview])');
  if(!chip||!ui.inline||!chip.closest('.inline-field'))return;
  e.preventDefault();e.stopPropagation();
  openVisual(chip);
 },true);
 addEventListener('scroll',()=>closeMathMenu(),true);
}
