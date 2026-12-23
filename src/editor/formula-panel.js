// Janela flutuante da equação e a prévia dela na folha.
import {get,pages,store,ui} from './core.js';
import {block} from '../models.js';
import {esc,mathHtml,renderBlock} from '../render.js';
import {paintStatus} from './account.js';
import {commitInline,fieldKey,inlineFields,inlineItem} from './inline-edit.js';
import {mutateItem} from './selection.js';
import {previewMath} from './ribbon.js';
import {makeChip,openVisual} from './math-inline.js';
import {mvCaret,mvClick,mvInsertCode,mvKey,mvLoad,mvMount,mvPaint} from './math-visual-editor.js';

const formulaGroups=[
 ['Estruturas',[['\\frac{a}{b}','a⁄b','Fração'],['\\sqrt{x}','√x','Raiz quadrada'],['\\sqrt[n]{x}','ⁿ√x','Raiz de índice n'],['x^{2}','x²','Potência'],['x_{i}','xᵢ','Índice'],['x_{i}^{2}','xᵢ²','Índice e potência'],['\\sum_{i=1}^{n}','Σ','Somatório'],['\\int_{a}^{b}','∫','Integral'],['\\lim_{x \\to 0}','lim','Limite'],['\\left( x \\right)','( )','Parênteses que crescem'],['\\left| x \\right|','|x|','Módulo'],['\\overline{x}','x̄','Barra'],['\\vec{v}','v⃗','Vetor'],['\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}','[ ]','Matriz 2×2'],['\\text{ texto}','T','Texto dentro da fórmula']]],
 ['Gregas',[['\\alpha','α'],['\\beta','β'],['\\gamma','γ'],['\\delta','δ'],['\\Delta','Δ'],['\\epsilon','ε'],['\\theta','θ'],['\\lambda','λ'],['\\mu','μ'],['\\pi','π'],['\\rho','ρ'],['\\sigma','σ'],['\\tau','τ'],['\\phi','φ'],['\\varphi','ϕ'],['\\omega','ω'],['\\Omega','Ω']]],
 ['Operadores',[['\\cdot','·'],['\\times','×'],['\\div','÷'],['\\pm','±'],['=','='],['\\neq','≠'],['\\approx','≈'],['\\equiv','≡'],['<','<'],['>','>'],['\\leq','≤'],['\\geq','≥'],['\\propto','∝'],['\\infty','∞'],['\\partial','∂'],['\\%','%']]],
 ['Setas',[['\\rightarrow','→'],['\\leftarrow','←'],['\\Rightarrow','⇒'],['\\Leftrightarrow','⇔'],['\\uparrow','↑'],['\\downarrow','↓'],['\\land','∧'],['\\lor','∨'],['\\neg','¬'],['\\overline{A}','Ā'],['\\oplus','⊕'],['\\forall','∀'],['\\exists','∃'],['\\in','∈']]],
 ['Elétrica',[['\\Omega','Ω'],['\\mu','µ'],['^{\\circ}','°'],['\\angle','∠'],['\\text{ V}','V'],['\\text{ A}','A'],['\\text{ W}','W'],['\\text{ k}\\Omega','kΩ'],['\\text{ Hz}','Hz'],['V_{RMS}','Vrms'],['P = V \\cdot I','P=VI'],['V = R \\cdot I','V=RI'],['\\cos\\varphi','cos φ'],['\\sqrt{3}','√3']]]
];
export let formula=null,lastFieldPos=null;
// Posições guardadas como "campo + deslocamento no texto", porque a folha pode ser redesenhada
// enquanto a janela está aberta (um Range do navegador ficaria apontando para o lugar errado).
export const fieldOf=n=>n&&(n.nodeType===1?n:n.parentElement)?.closest?.('.inline-field');
const fieldByKey=k=>inlineFields().find(f=>f.classList.contains('inline-field')&&fieldKey(f)===k);
function textPos(field,node,offset){const r=document.createRange();r.selectNodeContents(field);r.setEnd(node,offset);return r.toString().length;}
function pointAt(field,off){
 const nodes=[];const w=document.createTreeWalker(field,NodeFilter.SHOW_TEXT);while(w.nextNode())nodes.push(w.currentNode);
 let left=off;
 for(let i=0;i<nodes.length;i++){
  const n=nodes[i],chip=n.parentElement.closest('.math-chip');
  if(chip){
   const len=chip.textContent.length;
   if(left===0)return {before:chip};
   if(left<len)return {after:chip};
   left-=len;
   while(i+1<nodes.length&&chip.contains(nodes[i+1]))i++;
   if(left===0)return {after:chip};
   continue;
  }
  if(left<=n.data.length)return {node:n,offset:left};
  left-=n.data.length;
 }
 return {end:true};
}
function rangeAt(field,start,end=start){
 const r=document.createRange();
 r.selectNodeContents(field);r.collapse(false);
 const set=(p,which)=>{
  if(p.node)r['set'+which](p.node,p.offset);
  else if(p.before)r['set'+which+'Before'](p.before);
  else if(p.after)r['set'+which+'After'](p.after);
 };
 const a=pointAt(field,start),b=pointAt(field,end);
 if(!a.end)set(a,'Start');
 if(!b.end)set(b,'End');
 return r;
}
function selectionPos(){
 const sel=getSelection();
 if(!sel.rangeCount)return null;
 const r=sel.getRangeAt(0),f=fieldOf(r.startContainer);
 if(!f||f!==fieldOf(r.endContainer)||!f.isConnected)return null;
 return {key:fieldKey(f),start:textPos(f,r.startContainer,r.startOffset),end:textPos(f,r.endContainer,r.endOffset)};
}
export const chipIndex=chip=>[...fieldOf(chip).querySelectorAll('.math-chip:not([data-preview])')].indexOf(chip);
export const chipAt=(key,at)=>fieldByKey(key)?.querySelectorAll('.math-chip:not([data-preview])')[at]||null;
const formulaChip=(f=formula)=>f?.chipKey?chipAt(f.chipKey,f.chipAt):null;
export function openFormula(opts){
 closeFormula(false);
 let pos=null,tex='';
 const chip=opts.chip||null;
 if(chip){tex=chip.dataset.tex;}
 else{
  const cur=selectionPos();
  pos=cur&&(!opts.field||cur.key===fieldKey(opts.field))?cur:(lastFieldPos&&fieldByKey(lastFieldPos.key)?lastFieldPos:null);
  if(!pos&&opts.field?.classList.contains('inline-field')){const n=opts.field.textContent.length;pos={key:fieldKey(opts.field),start:n,end:n};}
  if(pos&&pos.end>pos.start&&opts.mode==='inline'){const f=fieldByKey(pos.key);if(f)tex=rangeAt(f,pos.start,pos.end).toString().replace(/\u00ad/g,'');}
 }
 const it=inlineItem();
 if(opts.edit!=null)tex=it?.statement[opts.edit]?.content??'';
 formula={mode:opts.mode,edit:opts.edit,at:opts.at,pos,itemId:ui.inline?.id,
  chipKey:chip?fieldKey(fieldOf(chip)):null,chipAt:chip?chipIndex(chip):null,start:tex,opened:Date.now(),fresh:!!opts.fresh};
 const isNew=!chip&&opts.edit==null;
 const panel=document.createElement('div');
 panel.id='formula-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Editor de equação');
 panel.innerHTML='<div class="fx-head"><b>Equação</b>'+
  (isNew?'<div class="fx-mode" role="radiogroup"><button type="button" data-mode="inline"'+(pos?'':' disabled title="Clique antes num texto da questão"')+'>No texto</button><button type="button" data-mode="block">Equação abaixo</button></div>':'<span class="fx-kind">'+(chip?'No texto':'Equação abaixo')+'</span>')+
  '<button type="button" class="fx-close" title="Cancelar (Esc)" aria-label="Cancelar">×</button></div>'+
  '<div class="mv-editor" tabindex="0" role="textbox" aria-label="Equação (editor visual)"></div>'+
  '<p class="mv-help">Digite direto. <kbd>^</kbd> potência · <kbd>_</kbd> índice · <kbd>/</kbd> fração · <kbd>\\</kbd>nome + espaço (\\alpha, \\sqrt…) · setas e <kbd>Tab</kbd> andam entre as caixas · <kbd>Enter</kbd> conclui</p>'+
  '<div class="fx-tabs">'+formulaGroups.map(([name],i)=>'<button type="button" data-tab="'+i+'"'+(i?'':' class="on"')+'>'+name+'</button>').join('')+'</div>'+
  '<div class="fx-palette"></div>'+
  '<label class="fx-code">LaTeX<textarea class="fx-tex" spellcheck="false" rows="2" placeholder="Digite em LaTeX, por exemplo: P = \\frac{V^2}{R}"></textarea></label>'+
  '<div class="fx-foot"><small>A equação na folha muda enquanto você edita · Enter ou clicar fora conclui · Esc cancela</small>'+(isNew?'':'<button type="button" class="fx-remove">Remover</button>')+'<button type="button" class="fx-ok primary">Concluir</button></div>';
 document.body.append(panel);
 formula.panel=panel;
 const ta=panel.querySelector('.fx-tex');
 ta.value=tex;
 if(formula.mode==='inline'&&!pos&&!chip)formula.mode='block';
 setFormulaMode(formula.mode);
 paintPalette(0);
 mountVisual();
 placeFormulaPanel();
 if(opts.inTex){ta.focus({preventScroll:true});ta.setSelectionRange(ta.value.length,ta.value.length);}
 else if(opts.caret&&opts.caret!=='end')mvCaret(opts.caret);
}
// A folha foi redesenhada (o texto em volta mudou): o editor visual volta para a equação nova, com o mesmo estado.
export function reattachInplace(){
 if(!formula||!ui.mv||!formula.inplace||formula.inplace.isConnected)return;
 const host=formulaChip()||(formula.live?.classList.contains('math-chip')?formula.live:null);
 if(!host)return;
 host.classList.add('mv-host');host.innerHTML='';host.append(formula.inplace);
 mvPaint(false);
 (formula.inTex?formula.panel.querySelector('.fx-tex'):formula.inplace).focus({preventScroll:true});
}
// Monta o editor visual. O LaTeX fica num campo embaixo dos botões; os dois mudam juntos.
function mountVisual(){
 const p=formula.panel;
 formula.inplace=null;formula.inTex=false;p.classList.remove('inplace');
 updateFormulaPreview();
 // Na própria equação: a fórmula da folha vira o editor visual (caixas), sem quadro à parte.
 const host=formulaChip()||(formula.live?.classList.contains('math-chip')?formula.live:null);
 let el=p.querySelector('.mv-editor');
 if(host){
  el=document.createElement('span');
  el.className='mv-editor mv-inplace';el.tabIndex=0;el.setAttribute('role','textbox');el.setAttribute('aria-label','Equação (editor visual)');
  host.classList.add('mv-host');host.innerHTML='';host.append(el);
  formula.inplace=el;p.classList.add('inplace');
 }
 mvMount(el,p.querySelector('.fx-tex').value);
 ui.mv.el.focus({preventScroll:true});
 updateFormulaPreview();
 placeFormulaPanel();
}
function setFormulaMode(mode){
 formula.mode=mode;
 for(const b of formula.panel.querySelectorAll('.fx-mode button'))b.classList.toggle('on',b.dataset.mode===mode);
 updateFormulaPreview();
}
function paintPalette(i){
 for(const b of formula.panel.querySelectorAll('.fx-tabs button'))b.classList.toggle('on',Number(b.dataset.tab)===i);
 formula.panel.querySelector('.fx-palette').innerHTML=formulaGroups[i][1].map(([code,label,title])=>'<button type="button" data-code="'+esc(code)+'" title="'+esc(title||code)+'">'+label+'</button>').join('');
}
// Prévia em tempo real na própria folha, enquanto se digita na janela.
export function updateFormulaPreview(){
 if(!formula)return;
 const tex=formula.panel.querySelector('.fx-tex').value;
 const html=t=>{try{return mathHtml(t,false);}catch{return esc(t);}};
 const disp=t=>{try{return mathHtml(t,true);}catch{return esc(t);}};
 const empty='<span class="fx-empty">equação</span>';
  if(formula.inplace?.isConnected){placeFormulaPanel({keep:true});return;}
  if(formula.chipKey){const c=formulaChip();if(c){c.classList.remove('mv-host');c.classList.add('editing');c.innerHTML=tex.trim()?(c.dataset.display!=null?disp(tex):html(tex)):empty;}return;}
 if(formula.edit!=null){
  const st=pages.querySelector('[data-item="'+CSS.escape(formula.itemId)+'"] .statement[data-stmt="'+formula.edit+'"]');
  if(st){st.classList.add('fx-editing');st.innerHTML=tex.trim()?disp(tex):empty;}
  return;
 }
 // Nova: um marcador temporário no lugar onde ela vai entrar.
 const field=formula.pos&&fieldByKey(formula.pos.key);
 if(formula.mode==='inline'&&field&&formula.live?.isConnected&&formula.live.classList.contains('math-chip')){formula.live.classList.remove('mv-host');formula.live.innerHTML=tex.trim()?html(tex):empty;return;}
 removeLive();
 if(formula.mode==='inline'&&field){
  const chip=document.createElement('span');
  chip.className='math-chip editing';chip.contentEditable='false';chip.dataset.preview='';
  chip.innerHTML=tex.trim()?html(tex):empty;
  const r=rangeAt(field,formula.pos.end);
  try{r.insertNode(chip);formula.live=chip;}catch{}
 }else{
  const art=pages.querySelector('[data-item="'+CSS.escape(formula.itemId)+'"]');
  const atBlock=formula.at!=null?art?.querySelector('.statement[data-stmt="'+(formula.at-1)+'"]'):null;
  const after=atBlock||field?.closest('.statement')||[...(art?.querySelectorAll('.statement[data-stmt]')||[])].pop();
  if(after){
   const div=document.createElement('div');
   div.className='statement fx-live';
   div.innerHTML=tex.trim()?disp(tex):empty;
   after.after(div);formula.live=div;
  }
 }
}
function removeLive(){
 if(formula?.live){formula.live.remove();formula.live=null;}
}
// Marca na folha a equação que está aberta no editor (contorno + etiqueta "Editando").
function markFormulaTarget(anchor){
 for(const m of pages.querySelectorAll('.fx-target'))if(m!==anchor)m.classList.remove('fx-target');
 if(anchor&&(anchor.classList.contains('math-chip')||anchor.classList.contains('statement')))anchor.classList.add('fx-target');
}
function formulaAnchor(){
 const art=pages.querySelector('[data-item="'+CSS.escape(formula?.itemId||'')+'"]');
 return {art,anchor:formulaChip()||(formula.edit!=null?art?.querySelector('.statement[data-stmt="'+formula.edit+'"]'):null)||formula.live||(formula.pos&&fieldByKey(formula.pos.key))||art};
}
// Retângulo só da equação: a centralizada ocupa a linha toda, mas a janela fica ao lado da fórmula em si.
function equationRect(anchor){
 const inner=[...anchor.querySelectorAll('.mv-inplace [data-i], .katex-html .base')].map(n=>n.getBoundingClientRect()).filter(r=>r.width);
 const box=anchor.getBoundingClientRect();
 if(!inner.length)return anchor.dataset.display!=null||anchor.classList.contains('statement')?{left:box.left+box.width/2,right:box.left+box.width/2,top:box.top,bottom:box.bottom}:box;
 // 14: borda do quadro de edição em volta da fórmula.
 return {left:Math.max(box.left,Math.min(...inner.map(r=>r.left))-14),right:Math.min(box.right,Math.max(...inner.map(r=>r.right))+14),top:box.top,bottom:box.bottom};
}
// Fora da caixa da questão: à direita dela, na altura do topo (questão comprida: na altura da equação).
// Sem espaço à direita, vai para a esquerda da questão; sem espaço dos dois lados, abaixo ou acima da equação.
// keep: só sai do lugar se a equação cresceu e chegou à janela.
export function placeFormulaPanel({keep=false}={}){
 if(!formula)return;
 const {art,anchor}=formulaAnchor();
 markFormulaTarget(anchor);
 if(formula.dragged)return;
 const panel=formula.panel;
 const w=panel.offsetWidth,h=panel.offsetHeight,vw=innerWidth,vh=innerHeight;
 const isEquation=anchor&&anchor!==art&&(anchor.classList.contains('math-chip')||anchor.classList.contains('statement'));
 const r=isEquation?equationRect(anchor):(anchor||art)?.getBoundingClientRect();
 if(keep){
  const p=panel.getBoundingClientRect();
  if(!r||r.right+4<=p.left||r.left>=p.right||r.bottom<=p.top||r.top>=p.bottom)return;
 }
 const inside=t=>Math.max(70,Math.min(vh-h-10,t));
 // A questão pode estar dividida entre colunas ou páginas: vale o pedaço onde está a equação.
 const q=(anchor?.closest?.('[data-item]')||art)?.getBoundingClientRect(),out=20;
 let left=vw-w-8,top=inside(80);
 if(q&&r){
  const right=q.right+out,before=q.left-out-w;
  if(right+w<=vw-8||before>=8){
   left=right+w<=vw-8?right:before;
   top=inside(Math.max(q.top-8,r.bottom+20-h));
  }
  else top=r.bottom+10+h<=vh-8?r.bottom+10:r.top-h-10>=8?r.top-h-10:inside(r.top-20);
 }
 panel.style.left=left+'px';panel.style.top=top+'px';
}
function insertCode(code){
 const ta=formula.panel.querySelector('.fx-tex');
 const start=ta.selectionStart,end=ta.selectionEnd,sel=ta.value.slice(start,end);
 let text=code,caret=code.length;
 const brace=code.indexOf('{}');
 if(brace>=0){text=code.slice(0,brace+1)+sel+code.slice(brace+1);caret=brace+1+sel.length;}
 else if(/\{[a-z0-9 ]{1,6}\}/i.test(code)&&sel){const m=code.match(/\{([a-z0-9 ]{1,6})\}/i);text=code.replace(m[0],'{'+sel+'}');caret=text.length;}
 const pad=/^\\[a-zA-Z]+$/.test(code)&&/[a-zA-Z]/.test(ta.value[end]||'')?' ':'';
 ta.setRangeText(text+pad,start,end,'end');
 // Seleciona o primeiro marcador (a, b, x, n…) para digitar por cima.
 const m=/\{([a-z]|n|i=1|x \\to 0|a & b \\\\ c & d)\}/i.exec(text);
 if(m&&!sel){const at=start+m.index+1;ta.setSelectionRange(at,at+m[1].length);}
 else ta.setSelectionRange(start+caret+pad.length,start+caret+pad.length);
 ta.focus();mvLoad(ta.value);updateFormulaPreview();
}
// back: de volta ao texto pelo teclado ou pelos botões, com o cursor logo antes ou depois da equação.
export function closeFormula(apply,back=null){
 if(!formula)return;
 const f=formula;
 removeLive();
 formula=null;ui.mv=null;
 for(const h of pages.querySelectorAll('.mv-host'))h.classList.remove('mv-host');
 for(const h of pages.querySelectorAll('.fx-target'))h.classList.remove('fx-target');
 // Sem quebra de linha nem $ solto: eles fechariam a fórmula no meio do texto.
 const tex=f.panel.querySelector('.fx-tex').value.replace(/\s*\n\s*/g,' ').replace(/(^|[^\\])\$+/g,'$1').trim();
 f.panel.remove();
 const chip=formulaChip(f);
 chip?.classList.remove('editing');
 for(const el of pages.querySelectorAll('.fx-editing'))el.classList.remove('fx-editing');
 const restore=()=>{
  const field=f.pos&&fieldByKey(f.pos.key);
  if(!field)return;
  field.focus({preventScroll:true});
  const sel=getSelection();sel.removeAllRanges();sel.addRange(rangeAt(field,f.pos.start,f.pos.end));
 };
 const toText=()=>{
  const field=back&&ui.inline&&chip?.closest('.inline-field');
  if(!field)return;
  const mark=document.createTextNode('');
  chip[back](mark);
  field.focus({preventScroll:true});
  const r=document.createRange();r.setStart(mark,0);
  // Centralizada: ocupa a linha toda; o cursor vai para a linha seguinte (ou a anterior), se houver texto nela.
  if(chip.dataset.display!=null){
   const step=back==='after'?'nextSibling':'previousSibling';
   let n=mark[step];while(n?.nodeType===3&&!n.data)n=n[step];
   if(n?.nodeType===3){
    if(back==='after')r.setStart(n,n.data.startsWith('\n')?1:0);
    else r.setStart(n,n.data.length-(n.data.endsWith('\n')?1:0));
   }else if(n?.nodeName==='BR')r[back==='after'?'setStartAfter':'setStartBefore'](n);
  }
  r.collapse(true);
  const sel=getSelection();sel.removeAllRanges();sel.addRange(r);
 };
 // Cancelado: a folha volta ao que era.
 if(!apply||!ui.inline||ui.inline.id!==f.itemId){
  if(chip){try{chip.innerHTML=mathHtml(chip.dataset.tex,chip.dataset.display!=null);}catch{}}
  if(f.edit!=null&&ui.inline){const st=pages.querySelector('[data-item="'+CSS.escape(f.itemId)+'"] .statement[data-stmt="'+f.edit+'"]');const b=inlineItem()?.statement[f.edit];if(st&&b)try{st.innerHTML=renderBlock(b,store.data);}catch{}}
  if(!apply){
   restore();toText();
   // Equação que acabou de ser começada: cancelar tira do texto.
   if(f.fresh&&chip){chip.remove();commitInline();}
  }
  return;
 }
 if(f.chipKey){
  if(!chip)return;
  toText();
  if(!tex)chip.remove();
  else{chip.dataset.tex=tex;try{chip.innerHTML=mathHtml(tex,chip.dataset.display!=null);}catch{}}
  commitInline();
  return;
 }
 if(f.edit!=null){
  if(!tex)return;
  mutateItem(q=>{const b=q.statement[f.edit];if(b?.type==='math')b.content=tex;},null);
  return;
 }
 if(!tex){restore();return;}
 const field=f.pos&&fieldByKey(f.pos.key);
 if(f.mode==='inline'&&field){
  field.focus({preventScroll:true});
  const r=rangeAt(field,f.pos.start,f.pos.end);r.deleteContents();
  const c=makeChip(tex);r.insertNode(c);
  const after=document.createRange();after.setStartAfter(c);after.collapse(true);
  const sel=getSelection();sel.removeAllRanges();sel.addRange(after);
  commitInline();
  ui.notice='Equação inserida no texto. Clique nela para editar.';paintStatus();
  return;
 }
 // Equação abaixo: entra depois do bloco do texto onde estava o cursor (ou na posição pedida).
 const it=inlineItem();
 let at=f.at;
 if(at==null){const id=field?.dataset.block;const i=it.statement.findIndex(b=>b.id===id);at=i>=0?i+1:it.statement.length;}
 ui.inline.block=at;
 mutateItem(q=>{q.statement.splice(Math.min(at,q.statement.length),0,{...block('math',tex)});},null);
 ui.notice='Equação inserida. Clique nela para editar.';paintStatus();
}
export function insertLatex(code){
 const input=get('#rb-math');
 if(!input)return;
 const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;
 const sel=input.value.slice(start,end);
 // Se houver texto selecionado, ele entra no primeiro {…} da estrutura.
 let text=code,caret=code.length;
 const brace=code.indexOf('{');
 if(brace>=0){const close=code.indexOf('}',brace);text=code.slice(0,brace+1)+(sel||code.slice(brace+1,close))+code.slice(close);caret=brace+1+(sel||code.slice(brace+1,close)).length;}
 input.value=input.value.slice(0,start)+text+(/[a-z]$/i.test(text)&&!sel?' ':'')+input.value.slice(end);
 input.focus();
 input.setSelectionRange(start+(brace>=0?brace+1:caret+1),start+(brace>=0?caret:caret+1));
 previewMath(input.value);
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initFormulaPanel(){
 // Lembra onde estava o cursor no texto em edição, para a equação entrar ali mesmo depois de usar a janela.
 document.addEventListener('selectionchange',()=>{if(!formula){const p=selectionPos();if(p)lastFieldPos=p;}});
 document.addEventListener('click',e=>{
  if(!formula)return;
  const p=formula.panel;
  if(!p.contains(e.target))return;
  if(e.target.closest('.mv-editor')){mvClick(e);return;}
  const code=e.target.closest('[data-code]');
  if(code){if(formula.inTex)insertCode(code.dataset.code);else mvInsertCode(code.dataset.code);return;}
  const tab=e.target.closest('[data-tab]');
  if(tab){paintPalette(Number(tab.dataset.tab));return;}
  const mode=e.target.closest('.fx-mode button');
  if(mode&&!mode.disabled){setFormulaMode(mode.dataset.mode);mountVisual();return;}
  if(e.target.closest('.fx-close'))closeFormula(false,'after');
  else if(e.target.closest('.fx-ok'))closeFormula(true,'after');
  else if(e.target.closest('.fx-remove')){
   const f=formula;
   if(f.chipKey){f.panel.querySelector('.fx-tex').value='';closeFormula(true,'after');}
   else if(f.edit!=null){closeFormula(false);ui.inline.block=null;mutateItem(q=>{q.statement.splice(f.edit,1);if(!q.statement.length)q.statement.push(block('text',''));},null);}
  }
 });
 document.addEventListener('input',e=>{if(formula&&e.target.classList?.contains('fx-tex')){mvLoad(e.target.value);updateFormulaPreview();}});
 // Onde se está escrevendo: no LaTeX ou nas caixas. Os botões da paleta inserem ali.
 document.addEventListener('focusin',e=>{if(formula&&e.target.closest?.('.fx-tex,.mv-editor'))formula.inTex=e.target.classList.contains('fx-tex');});
 document.addEventListener('keydown',e=>{
  if(!formula||!(formula.panel.contains(e.target)||e.target.closest?.('.mv-inplace')))return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeFormula(false,'after');}
  // O $ do fim conclui a equação, como quem escreve $…$ (ou $$…$$, se for centralizada).
  else if(e.key==='$'&&!e.isComposing){
   e.preventDefault();e.stopPropagation();
   if(formulaChip()?.dataset.display!=null&&!formula.dollar)formula.dollar=true;
   else closeFormula(true,'after');
  }
  else if(e.key==='Enter'&&!e.isComposing&&(e.ctrlKey||e.metaKey||e.target.classList.contains('fx-tex'))){e.preventDefault();e.stopPropagation();closeFormula(true,'after');}
  else{if(ui.mv&&e.target.closest?.('.mv-editor'))mvKey(e);e.stopPropagation();}
 },true);
 // Clicar fora da janela (e fora da faixa) conclui a fórmula.
 document.addEventListener('pointerdown',e=>{
  if(!formula)return;
  if(e.target.closest?.('.mv-inplace')){e.preventDefault();return;}
  if(formula.panel.contains(e.target)||e.target.closest('#ribbon'))return;
  // Outra equação da mesma questão: conclui esta e segue no editor visual, agora na outra.
  const other=e.button===0&&e.target.closest?.('.inline-field .math-chip:not([data-preview])');
  const key=other&&fieldKey(fieldOf(other)),at=other&&chipIndex(other);
  // Sem isto, o navegador levaria o teclado para o texto em volta.
  if(other)e.preventDefault();
  closeFormula(true);
  // Concluir pode redesenhar a folha: procura a equação de novo.
  const next=other&&(other.isConnected?other:chipAt(key,at));
  if(next&&ui.inline)openVisual(next);
 },true);
 // Clique dentro da equação em edição (editor visual na folha): move o cursor entre as caixas.
 document.addEventListener('click',e=>{
  if(!formula||!ui.mv||!e.target.closest?.('.mv-inplace'))return;
  e.preventDefault();e.stopPropagation();mvClick(e);
 },true);
 // A janela da equação é flutuante: arraste pelo título.
 document.addEventListener('pointerdown',e=>{
  const head=formula&&e.target.closest?.('#formula-panel .fx-head');
  if(!head||e.target.closest('button'))return;
  e.preventDefault();
  const p=formula.panel,r=p.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;
  head.setPointerCapture(e.pointerId);
  const move=ev=>{
   const left=Math.max(0,Math.min(innerWidth-r.width,ev.clientX-dx)),top=Math.max(0,Math.min(innerHeight-40,ev.clientY-dy));
   p.style.left=left+'px';p.style.top=top+'px';formula.dragged=true;
  };
  const up=()=>{head.removeEventListener('pointermove',move);head.removeEventListener('pointerup',up);};
  head.addEventListener('pointermove',move);head.addEventListener('pointerup',up);
 });
 addEventListener('resize',()=>placeFormulaPanel());
 get('#canvas').addEventListener('scroll',()=>placeFormulaPanel(),{passive:true});
}
