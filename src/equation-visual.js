// Editor visual de equações (como o do Word): cursor, teclado e caixas. O modelo fica em mathvisual.js.
// Usado na janela da equação do editor de provas (editor/formula-panel.js) e na dos pedidos avulsos (equation-dialog.js).
import {esc,mathHtml} from './render.js';
import {clearPlaceholders,firstEmpty,indexRows,parse as mvParse,slots as mvSlots,structure as mvStructure,termBefore,toHtml as mvHtml,toLatex as mvLatex} from './mathvisual.js';

// Botões da janela: [LaTeX, rótulo, nome].
export const FORMULA_GROUPS=[
 ['Estruturas',[['\\frac{a}{b}','a⁄b','Fração'],['\\sqrt{x}','√x','Raiz quadrada'],['\\sqrt[n]{x}','ⁿ√x','Raiz de índice n'],['x^{2}','x²','Potência'],['x_{i}','xᵢ','Índice'],['x_{i}^{2}','xᵢ²','Índice e potência'],['\\sum_{i=1}^{n}','Σ','Somatório'],['\\int_{a}^{b}','∫','Integral'],['\\lim_{x \\to 0}','lim','Limite'],['\\left( x \\right)','( )','Parênteses que crescem'],['\\left| x \\right|','|x|','Módulo'],['\\overline{x}','x̄','Barra'],['\\vec{v}','v⃗','Vetor'],['\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}','[ ]','Matriz 2×2'],['\\text{ texto}','T','Texto dentro da fórmula']]],
 ['Gregas',[['\\alpha','α','Alfa (\\alpha)'],['\\beta','β','Beta (\\beta)'],['\\gamma','γ','Gama (\\gamma)'],['\\delta','δ','Delta minúsculo (\\delta)'],['\\Delta','Δ','Delta maiúsculo (variação) (\\Delta)'],['\\epsilon','ε','Épsilon (\\epsilon)'],['\\theta','θ','Teta (\\theta)'],['\\lambda','λ','Lambda (\\lambda)'],['\\mu','μ','Mi (micro) (\\mu)'],['\\pi','π','Pi (\\pi)'],['\\rho','ρ','Rô (\\rho)'],['\\sigma','σ','Sigma (\\sigma)'],['\\tau','τ','Tau (\\tau)'],['\\phi','φ','Fi (\\phi)'],['\\varphi','ϕ','Fi (outra forma) (\\varphi)'],['\\omega','ω','Ômega minúsculo (\\omega)'],['\\Omega','Ω','Ômega maiúsculo (ohm) (\\Omega)']]],
 ['Operadores',[['\\cdot','·','Vezes (ponto) (\\cdot)'],['\\times','×','Vezes (\\times)'],['\\div','÷','Dividido (\\div)'],['\\pm','±','Mais ou menos (\\pm)'],['=','=','Igual'],['\\neq','≠','Diferente (\\neq)'],['\\approx','≈','Aproximadamente igual (\\approx)'],['\\equiv','≡','Equivalente (\\equiv)'],['<','<','Menor que'],['>','>','Maior que'],['\\leq','≤','Menor ou igual (\\leq)'],['\\geq','≥','Maior ou igual (\\geq)'],['\\propto','∝','Proporcional a (\\propto)'],['\\infty','∞','Infinito (\\infty)'],['\\partial','∂','Derivada parcial (\\partial)'],['\\%','%','Por cento']]],
 ['Setas',[['\\rightarrow','→','Seta para a direita (\\rightarrow)'],['\\leftarrow','←','Seta para a esquerda (\\leftarrow)'],['\\Rightarrow','⇒','Implica (\\Rightarrow)'],['\\Leftrightarrow','⇔','Se e somente se (\\Leftrightarrow)'],['\\uparrow','↑','Seta para cima (\\uparrow)'],['\\downarrow','↓','Seta para baixo (\\downarrow)'],['\\land','∧','E (conjunção) (\\land)'],['\\lor','∨','Ou (disjunção) (\\lor)'],['\\neg','¬','Não (negação) (\\neg)'],['\\overline{A}','Ā','Negação com barra'],['\\oplus','⊕','Ou exclusivo (XOR) (\\oplus)'],['\\forall','∀','Para todo (\\forall)'],['\\exists','∃','Existe (\\exists)'],['\\in','∈','Pertence a (\\in)']]],
 ['Elétrica',[['\\Omega','Ω','Ômega maiúsculo (ohm) (\\Omega)'],['\\mu','µ','Mi (micro) (\\mu)'],['^{\\circ}','°','Grau'],['\\angle','∠','Ângulo (fasor) (\\angle)'],['\\text{ V}','V','Volt'],['\\text{ A}','A','Ampère'],['\\text{ W}','W','Watt'],['\\text{ k}\\Omega','kΩ','Quilo-ohm'],['\\text{ Hz}','Hz','Hertz'],['V_{RMS}','Vrms','Tensão eficaz (RMS)'],['P = V \\cdot I','P=VI','Potência elétrica'],['V = R \\cdot I','V=RI','Lei de Ohm'],['\\cos\\varphi','cos φ','Fator de potência'],['\\sqrt{3}','√3','Raiz de três (trifásico)']]]
];

// mv: a equação aberta. O resto é preenchido por quem abre a janela.
export const visual={mv:null,
 changed(){},// (latex) a cada mudança
 finish(){},// ('before'|'after') Enter, ou seta na ponta de uma equação do texto
 inText:()=>false,// a equação está no meio de um texto (a seta na ponta sai dela)
 opened:0};

// ---- Editor visual de equações (como o do Word): caixas para preencher, sem precisar de LaTeX ----
// Digite normalmente; ^ abre a potência, _ o índice, / transforma o que vem antes em fração,
// \nome + espaço vira símbolo ou estrutura. Setas e Tab andam entre as caixas. Tudo vira LaTeX.
export function mvMount(el,tex){
 visual.mv={el,root:mvParse(tex),undo:[]};
 visual.mv.caret={row:visual.mv.root,i:visual.mv.root.length};
 mvPaint(false);
}
// LaTeX digitado no campo da janela: as caixas acompanham.
export function mvLoad(tex){
 if(!visual.mv)return;
 mvSnap();
 visual.mv.root=mvParse(tex);
 visual.mv.caret={row:visual.mv.root,i:visual.mv.root.length};
 mvPaint(false);
}
export function mvPaint(sync=true){
 if(!visual.mv)return;
 const ids=new Map(),rows=[];
 const rid=r=>{if(!ids.has(r)){ids.set(r,rows.length);rows.push(r);}return ids.get(r);};
 visual.mv.el.innerHTML=mvHtml(visual.mv.root,{caret:visual.mv.caret,rid,raw:t=>{try{return mathHtml(t,false);}catch{return esc(t);}}});
 visual.mv.el.classList.toggle('empty',!visual.mv.root.length);
 visual.mv.rows=rows;
 if(sync)visual.changed(mvLatex(visual.mv.root));
}
function mvSnap(){visual.mv.undo.push(mvLatex(visual.mv.root));if(visual.mv.undo.length>200)visual.mv.undo.shift();}
function mvInsert(nodes){
 mvSnap();
 const {row,i}=visual.mv.caret;
 row.splice(i,0,...nodes);
 const empty=firstEmpty(nodes);
 visual.mv.caret=empty?{row:empty,i:0}:{row,i:i+nodes.length};
 mvPaint();
}
export function mvInsertCode(code){
 if(!visual.mv)return;
 visual.mv.el.focus();
 if(code==='x^{2}')return mvInsert([mvStructure('sup')]);
 if(code==='x_{i}')return mvInsert([mvStructure('sub')]);
 if(code==='x_{i}^{2}')return mvInsert([mvStructure('sub'),mvStructure('sup')]);
 if(code.startsWith('\\text{')){
  const t=prompt('Texto dentro da fórmula:',code.slice(6,-1).trim());
  if(t!=null&&t.trim())mvInsert([{t:'text',v:(code.startsWith('\\text{ ')?' ':'')+t.trim()}]);
  return;
 }
 mvInsert(clearPlaceholders(mvParse(code)));
}
export function mvCaret(where){
 if(!visual.mv)return;
 const empty=where==='empty'&&firstEmpty(visual.mv.root);
 visual.mv.caret=empty?{row:empty,i:0}:{row:visual.mv.root,i:where==='start'?0:visual.mv.root.length};
 mvPaint(false);
}
// Seta na ponta da equação: conclui e volta para o texto, antes ou depois dela.
function mvLeave(dir){
 if(!visual.inText())return false;
 mvCommand();visual.finish(dir<0?'before':'after');
 return true;
}
// Movimento do cursor entre as caixas.
function mvLeft(){
 const {row,i}=visual.mv.caret;
 if(i>0){
  const n=row[i-1],sl=mvSlots(n);
  if(sl.length){const r=n[sl.at(-1)];visual.mv.caret={row:r,i:r.length};}else visual.mv.caret={row,i:i-1};
  return;
 }
 const info=indexRows(visual.mv.root).get(row);if(!info)return;
 const sl=mvSlots(info.node),k=sl.indexOf(info.slot);
 if(k>0){const r=info.node[sl[k-1]];visual.mv.caret={row:r,i:r.length};}
 else visual.mv.caret={row:info.parent,i:info.at};
}
function mvRight(){
 const {row,i}=visual.mv.caret;
 if(i<row.length){
  const n=row[i],sl=mvSlots(n);
  if(sl.length)visual.mv.caret={row:n[sl[0]],i:0};else visual.mv.caret={row,i:i+1};
  return;
 }
 mvExit(1);
}
// Sai da caixa atual: para a próxima caixa da mesma estrutura ou para depois dela.
function mvExit(dir){
 const {row}=visual.mv.caret,info=indexRows(visual.mv.root).get(row);
 if(!info){visual.mv.caret={row,i:dir>0?row.length:0};return;}
 const sl=mvSlots(info.node),k=sl.indexOf(info.slot),j=k+dir;
 if(j>=0&&j<sl.length){const r=info.node[sl[j]];visual.mv.caret={row:r,i:dir>0?0:r.length};}
 else visual.mv.caret={row:info.parent,i:info.at+(dir>0?1:0)};
}
function mvVertical(up){
 const info=indexRows(visual.mv.root).get(visual.mv.caret.row);if(!info)return false;
 const n=info.node,pairs={frac:['a','b'],op:['hi','lo'],sqrt:['n','a']}[n.t];
 if(pairs){
  const [top,bottom]=pairs,to=up?top:bottom;
  if(info.slot!==to&&n[to]){visual.mv.caret={row:n[to],i:Math.min(visual.mv.caret.i,n[to].length)};return true;}
 }
 if((n.t==='sup'&&!up)||(n.t==='sub'&&up)){visual.mv.caret={row:info.parent,i:info.at+1};return true;}
 return false;
}
function mvBackspace(){
 const {row,i}=visual.mv.caret;
 if(i>0){
  const n=row[i-1],sl=mvSlots(n);
  if(sl.length&&sl.some(s=>n[s].length)){const r=n[sl.at(-1)];visual.mv.caret={row:r,i:r.length};mvPaint(false);return;}
  mvSnap();row.splice(i-1,1);visual.mv.caret={row,i:i-1};mvPaint();return;
 }
 const info=indexRows(visual.mv.root).get(row);if(!info)return;
 const n=info.node;
 if(mvSlots(n).every(s=>!n[s].length)){mvSnap();info.parent.splice(info.at,1);visual.mv.caret={row:info.parent,i:info.at};mvPaint();return;}
 visual.mv.caret={row:info.parent,i:info.at};mvPaint(false);
}
function mvDelete(){
 const {row,i}=visual.mv.caret;
 if(i>=row.length)return;
 const n=row[i],sl=mvSlots(n);
 if(sl.length&&sl.some(s=>n[s].length)){visual.mv.caret={row:n[sl[0]],i:0};mvPaint(false);return;}
 mvSnap();row.splice(i,1);mvPaint();
}
// "\nome" digitado logo antes do cursor: vira estrutura ou símbolo.
function mvCommand(){
 const {row,i}=visual.mv.caret;
 let j=i;
 while(j>0&&row[j-1].t==='c'&&/[a-zA-Z]/.test(row[j-1].v))j--;
 if(j===i||j===0||row[j-1].t!=='c'||row[j-1].v!=='\\')return false;
 const name=row.slice(j,i).map(n=>n.v).join('');
 const st=mvStructure(name);
 const nodes=st?[st]:[{t:'cmd',v:'\\'+name}];
 mvSnap();
 row.splice(j-1,i-j+1,...nodes);
 const empty=firstEmpty(nodes);
 visual.mv.caret=empty?{row:empty,i:0}:{row,i:j-1+nodes.length};
 mvPaint();
 return true;
}
export function mvType(ch){
 const {row,i}=visual.mv.caret;
 if(ch===' '){mvCommand();return;}
 if(!/[a-zA-Z]/.test(ch))mvCommand();
 if(ch==='^'||ch==='_'){mvInsert([mvStructure(ch==='^'?'sup':'sub')]);return;}
 if(ch==='/'){
  const c=visual.mv.caret;
  mvSnap();
  const j=termBefore(c.row,c.i),num=c.row.splice(j,c.i-j),f={t:'frac',a:num,b:[]};
  c.row.splice(j,0,f);
  visual.mv.caret={row:num.length?f.b:f.a,i:0};
  mvPaint();return;
 }
 mvInsert([{t:'c',v:ch==='*'?'·':ch}]);
}
export function mvKey(e){
 if(!visual.mv)return;
 const k=e.key;
 if(e.ctrlKey||e.metaKey){
  if(k.toLowerCase()==='z'){e.preventDefault();const prev=visual.mv.undo.pop();if(prev!=null){visual.mv.root=mvParse(prev);visual.mv.caret={row:visual.mv.root,i:visual.mv.root.length};mvPaint();}}
  return;
 }
 const moves={ArrowLeft:mvLeft,ArrowRight:mvRight,Home:()=>{visual.mv.caret.i=0;},End:()=>{visual.mv.caret.i=visual.mv.caret.row.length;},Tab:()=>mvExit(e.shiftKey?-1:1)};
 const {row,i}=visual.mv.caret;
 if(row===visual.mv.root&&(k==='ArrowLeft'&&i===0||k==='ArrowRight'&&i===row.length)&&visual.inText()){e.preventDefault();mvLeave(k==='ArrowLeft'?-1:1);return;}
 if(moves[k]){e.preventDefault();moves[k]();mvPaint(false);return;}
 if(k==='ArrowUp'||k==='ArrowDown'){e.preventDefault();if(mvVertical(k==='ArrowUp'))mvPaint(false);else mvLeave(k==='ArrowUp'?-1:1);return;}
 if(k==='Backspace'){e.preventDefault();mvBackspace();return;}
 if(k==='Delete'){e.preventDefault();mvDelete();return;}
 if(k==='Enter'){e.preventDefault();mvCommand();visual.finish('after');return;}
 if(k.length===1&&!e.altKey){e.preventDefault();mvType(k);}
}
export function mvClick(e){
 visual.mv.el.focus();
 const t=e.target.closest('[data-r]');
 if(!t||!visual.mv.el.contains(t)){
  // Clique na borda do quadro: começo ou fim, conforme o lado mais próximo.
  const r=visual.mv.el.getBoundingClientRect();
  visual.mv.caret={row:visual.mv.root,i:e.clientX<r.left+r.width/2?0:visual.mv.root.length};mvPaint(false);return;
 }
 const row=visual.mv.rows[Number(t.dataset.r)];
 if(!row)return;
 if(t.dataset.i==null){
  // Clique na linha (fora de um símbolo): o cursor vai para o ponto mais próximo na horizontal.
  const kids=[...t.querySelectorAll(':scope > [data-i]')];
  let i=row.length;
  for(const k of kids){const r=k.getBoundingClientRect();if(e.clientX<r.left+r.width/2){i=Number(k.dataset.i);break;}}
  visual.mv.caret={row,i};
 }
 else if(t.classList.contains('mv-ph'))visual.mv.caret={row,i:0};
 else{
  const i=Number(t.dataset.i),r=t.getBoundingClientRect();
  // Dois cliques num texto da fórmula: muda o texto.
  if(e.detail===2&&Date.now()-visual.opened>700&&row[i]?.t==='text'){const v=prompt('Texto dentro da fórmula:',row[i].v.trim());if(v!=null){mvSnap();row[i].v=(row[i].v.startsWith(' ')?' ':'')+v.trim();mvPaint();}return;}
  visual.mv.caret={row,i:e.clientX>r.left+r.width/2?i+1:i};
 }
 mvPaint(false);
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initMathVisualEditor(){
 document.addEventListener('paste',e=>{
  if(!visual.mv||!e.target.closest?.('.mv-editor'))return;
  e.preventDefault();
  const t=e.clipboardData.getData('text/plain').trim().replace(/^\$+|\$+$/g,'');
  if(t)mvInsert(mvParse(t));
 });
}
