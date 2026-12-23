// Editor visual de equações (parecido com o do Word): a equação é uma árvore de caixas
// (fração, raiz, potência, índice, somatório…) com espaços para preencher. Tudo vira LaTeX.
// Este arquivo tem só o modelo: LaTeX → árvore, árvore → LaTeX, árvore → HTML e as operações de edição.
// A tela (teclado, clique) fica em main.js.
//
// Linha (row): lista de nós. Nós:
//  {t:'c',v}            um caractere (letra, algarismo, operador, símbolo Unicode)
//  {t:'cmd',v}          comando sem argumento (\alpha, \cdot, \sin, \,)
//  {t:'frac',a,b}       fração (numerador a, denominador b)
//  {t:'sqrt',a,n}       raiz (n = índice ou null)
//  {t:'sup',a} {t:'sub',a}   potência e índice (presos ao que vem antes)
//  {t:'op',v,lo,hi}     somatório, integral, produtório, limite (lo/hi = limites ou null)
//  {t:'paren',l,r,a}    parênteses que crescem (\left( … \right))
//  {t:'acc',v,a}        acento: \vec, \overline, \hat, \bar, \dot, \underline
//  {t:'text',v}         texto comum dentro da fórmula (\text{…})
//  {t:'raw',v}          trecho que o editor visual não monta (matriz, casos…): fica como LaTeX
import {SYMBOLS} from './mathtext.js';

export const OPS=['\\sum','\\int','\\prod','\\oint','\\iint','\\lim','\\max','\\min'];
export const ACCENTS=['\\vec','\\overline','\\hat','\\bar','\\dot','\\ddot','\\underline','\\tilde','\\widehat'];
const TEXTS=['\\text','\\mathrm','\\textrm','\\textbf','\\mathbf'];
const ONE_ARG_RAW=['\\mathbb','\\mathcal','\\boldsymbol','\\operatorname','\\underbrace','\\overbrace','\\cancel','\\boxed','\\color'];
const FUNCS=['sin','cos','tan','cot','sec','csc','log','ln','exp','arcsin','arccos','arctan','sinh','cosh','tanh','det','dim','deg','arg'];

// ---------- LaTeX → árvore ----------
function tokenize(s){
 const out=[];let i=0;
 while(i<s.length){
  const ch=s[i];
  if(ch==='\\'){
   let j=i+1;
   if(/[a-zA-Z]/.test(s[j]||'')){while(/[a-zA-Z]/.test(s[j]||''))j++;}
   else j++;
   out.push(s.slice(i,j));i=j;continue;
  }
  if(/\s/.test(ch)){while(/\s/.test(s[i]||''))i++;out.push(' ');continue;}
  out.push(ch);i++;
 }
 return out;
}
export function parse(tex){
 const tk=tokenize(String(tex||''));
 let p=0;
 const ws=()=>{while(tk[p]===' ')p++;};
 const peek=()=>{ws();return tk[p];},next=()=>{ws();return tk[p++];};
 // Argumento: grupo {…} ou um único token.
 const arg=()=>{
  if(peek()==='{'){p++;const r=row('}');if(peek()==='}')p++;return r;}
  if(p>=tk.length)return [];
  const t=next();
  return t.startsWith('\\')?[cmdNode(t)]:[{t:'c',v:t}];
 };
 // Texto cru de um grupo (para \text{…} e trechos que ficam como LaTeX).
 const rawGroup=()=>{
  if(peek()!=='{')return next()||'';
  let depth=0,s='';
  do{const t=tk[p++];if(t==='{')depth++;else if(t==='}')depth--;s+=t;}while(p<tk.length&&depth>0);
  return s;
 };
 const cmdNode=t=>{
  const name=t.slice(1);
  if(FUNCS.includes(name))return {t:'cmd',v:t};
  return {t:'cmd',v:t};
 };
 function row(end){
  const r=[];
  while(p<tk.length){
   const t=peek();
   if(t===undefined)break;
   if(t===end)break;
   if(end==='}'&&t===']'&&false)break;
   if(t==='\\right'&&end==='\\right')break;
   p++;
   if(t==='{'){const g=row('}');if(peek()==='}')p++;r.push(...g);continue;}
   if(t==='}'){continue;}
   if(t==='^'||t==='_'){
    const a=arg(),prev=r[r.length-1];
    if(prev&&prev.t==='op'){if(t==='_')prev.lo=a;else prev.hi=a;continue;}
    r.push({t:t==='^'?'sup':'sub',a});continue;
   }
   if(t==='\\frac'||t==='\\dfrac'||t==='\\tfrac'){const a=arg(),b=arg();r.push({t:'frac',a,b});continue;}
   if(t==='\\sqrt'){
    let n=null;
    if(peek()==='['){p++;n=row(']');if(peek()===']')p++;}
    r.push({t:'sqrt',a:arg(),n});continue;
   }
   if(OPS.includes(t)){r.push({t:'op',v:t,lo:null,hi:null});continue;}
   if(t==='\\left'){
    const l=next()||'(';
    const a=row('\\right');
    let rr=')';
    if(peek()==='\\right'){p++;rr=next()||')';}
    r.push({t:'paren',l:l==='\\{'?'\\{':l,r:rr==='\\}'?'\\}':rr,a});continue;
   }
   if(ACCENTS.includes(t)){r.push({t:'acc',v:t,a:arg()});continue;}
   if(TEXTS.includes(t)){const g=rawGroup();r.push({t:'text',v:g.replace(/^\{|\}$/g,''),cmd:t});continue;}
   if(t==='\\begin'){
    // \begin{…} … \end{…}: fica inteiro como LaTeX.
    let s='',depth=0;
    p--;
    while(p<tk.length){const x=tk[p++];s+=x;if(x==='\\begin')depth++;if(x==='\\end'){depth--;s+=rawGroup();if(depth===0)break;}}
    s=s.replace(/ +/g,' ');
    r.push({t:'raw',v:s});continue;
   }
   if(ONE_ARG_RAW.includes(t)){r.push({t:'raw',v:t+(t==='\\color'?rawGroup():'')+rawGroup()});continue;}
   if(t.startsWith('\\'))r.push(cmdNode(t));
   else r.push({t:'c',v:t});
  }
  return r;
 }
 const out=row(null);
 // Sobras (chaves a mais): continuam lendo.
 while(p<tk.length){p++;out.push(...row(null));}
 return out;
}

// ---------- árvore → LaTeX ----------
const UNI={};
for(const [k,v] of Object.entries(SYMBOLS))if(!UNI[v]&&!['deg','degree','circ','ohm','micro','ne','le','ge','dots','varepsilon','varphi','checkmark','to'].includes(k))UNI[v]='\\'+k;
UNI['°']='^{\\circ}';UNI['µ']='\\mu';UNI['−']='-';UNI['·']='\\cdot';UNI['→']='\\rightarrow';
export function toLatex(row){
 let s='';
 const put=x=>{
  if(!x)return;
  // "\alpha" seguido de letra precisa de espaço ("\alpha x").
  if(/\\[a-zA-Z]+$/.test(s)&&/^[a-zA-Z0-9]/.test(x))s+=" ";
  s+=x;
 };
 const grp=r=>'{'+toLatex(r||[])+'}';
 const scr=r=>{const t=toLatex(r||[]);return t.length===1&&/[a-zA-Z0-9]/.test(t)?t:'{'+t+'}';};
 for(const n of row||[]){
  if(n.t==='c'){
   if(UNI[n.v]){put(UNI[n.v]);continue;}
   put(n.v==='{'||n.v==='}'||n.v==='%'||n.v==='#'||n.v==='&'?'\\'+n.v:n.v);
  }
  else if(n.t==='cmd')put(n.v);
  else if(n.t==='frac')put('\\frac'+grp(n.a)+grp(n.b));
  else if(n.t==='sqrt')put('\\sqrt'+(n.n&&n.n.length?'['+toLatex(n.n)+']':'')+grp(n.a));
  else if(n.t==='sup')put('^'+scr(n.a));
  else if(n.t==='sub')put('_'+scr(n.a));
  else if(n.t==='op')put(n.v+(n.lo?'_'+grp(n.lo):'')+(n.hi?'^'+grp(n.hi):''));
  else if(n.t==='paren')put('\\left'+n.l+' '+toLatex(n.a)+' \\right'+n.r);
  else if(n.t==='acc')put(n.v+grp(n.a));
  else if(n.t==='text')put((n.cmd||'\\text')+'{'+n.v+'}');
  else if(n.t==='raw')put(n.v);
 }
 return s;
}

// ---------- caixas de cada nó (para navegar) ----------
export function slots(n){
 if(n.t==='frac')return ['a','b'];
 if(n.t==='sqrt')return n.n?['n','a']:['a'];
 if(n.t==='sup'||n.t==='sub'||n.t==='paren'||n.t==='acc')return ['a'];
 if(n.t==='op')return [n.lo?'lo':null,n.hi?'hi':null].filter(Boolean);
 return [];
}
// Índice de todas as linhas: linha → {node, slot, parent (linha), at (posição do nó na linha-mãe)}.
export function indexRows(root){
 const map=new Map([[root,null]]);
 const walk=row=>row.forEach((n,at)=>{for(const s of slots(n)){map.set(n[s],{node:n,slot:s,parent:row,at});walk(n[s]);}});
 walk(root);
 return map;
}

// ---------- árvore → HTML (editável) ----------
const escH=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const OPSYM={'\\sum':'∑','\\int':'∫','\\prod':'∏','\\oint':'∮','\\iint':'∬','\\lim':'lim','\\max':'max','\\min':'min'};
const ACCSYM={'\\vec':'→','\\hat':'^','\\widehat':'^','\\dot':'·','\\ddot':'¨','\\tilde':'~'};
const DELIM={'(':'(',')':')','[':'[',']':']','\\{':'{','\\}':'}','|':'|','.':'','\\|':'‖','\\langle':'⟨','\\rangle':'⟩'};
// rid(row) dá um código para cada linha; o cursor é desenhado como <i class="mv-caret">.
export function toHtml(root,{caret=null,rid,raw=t=>escH(t)}={}){
 const rowHtml=row=>{
  const id=rid(row);
  let h='<span class="mv-row'+(row.length?'':' empty')+(caret?.row===row?' on':'')+'" data-r="'+id+'">';
  row.forEach((n,i)=>{
   if(caret?.row===row&&caret.i===i)h+='<i class="mv-caret"></i>';
   h+=nodeHtml(n,id,i);
  });
  if(caret?.row===row&&caret.i===row.length)h+='<i class="mv-caret"></i>';
  if(!row.length)h+='<span class="mv-ph" data-r="'+id+'" data-i="0"></span>';
  return h+'</span>';
 };
 const at=(id,i)=>' data-r="'+id+'" data-i="'+i+'"';
 function nodeHtml(n,id,i){
  const a=at(id,i);
  if(n.t==='c'){
   const cls=/[a-zA-Z]/.test(n.v)?'mv-c var':/[0-9.,]/.test(n.v)?'mv-c num':/[=+\-<>≤≥≠≈±×÷·→←⇒⇔∈]/.test(n.v)?'mv-c bin':'mv-c';
   return '<span class="'+cls+'"'+a+'>'+escH(n.v==='-'?'−':n.v==='*'?'∗':n.v)+'</span>';
  }
  if(n.t==='cmd'){
   const name=n.v.slice(1);
   if(FUNCS.includes(name))return '<span class="mv-c fn"'+a+'>'+name+'</span>';
   if(SYMBOLS[name])return '<span class="mv-c'+(/^[α-ωϕϵ]$/.test(SYMBOLS[name])?' var':' bin')+'"'+a+'>'+SYMBOLS[name]+'</span>';
   if(/^\\[,;:! ]$|^\\quad$|^\\qquad$/.test(n.v))return '<span class="mv-c sp"'+a+'> </span>';
   return '<span class="mv-raw"'+a+'>'+raw(n.v)+'</span>';
  }
  if(n.t==='frac')return '<span class="mv-frac"'+a+'><span class="mv-num">'+rowHtml(n.a)+'</span><span class="mv-den">'+rowHtml(n.b)+'</span></span>';
  if(n.t==='sqrt')return '<span class="mv-sqrt"'+a+'>'+(n.n?'<span class="mv-idx">'+rowHtml(n.n)+'</span>':'')+'<span class="mv-radic" aria-hidden="true"><svg viewBox="0 0 10 20" preserveAspectRatio="none"><polyline points="0,12.5 2.5,11 5.2,19.4 9.2,0.75 10,0.75" fill="none" stroke="currentColor" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg></span><span class="mv-rad">'+rowHtml(n.a)+'</span></span>';
  if(n.t==='sup')return '<span class="mv-sup"'+a+'>'+rowHtml(n.a)+'</span>';
  if(n.t==='sub')return '<span class="mv-sub"'+a+'>'+rowHtml(n.a)+'</span>';
  if(n.t==='op'){
   const big=!['\\lim','\\max','\\min'].includes(n.v);
   return '<span class="mv-op'+(big?' big':' word')+'"'+a+'>'+(n.hi?'<span class="mv-hi">'+rowHtml(n.hi)+'</span>':'')+'<span class="mv-opsym">'+OPSYM[n.v]+'</span>'+(n.lo?'<span class="mv-lo">'+rowHtml(n.lo)+'</span>':'')+'</span>';
  }
  if(n.t==='paren')return '<span class="mv-paren"'+a+'><span class="mv-delim">'+escH(DELIM[n.l]??n.l)+'</span>'+rowHtml(n.a)+'<span class="mv-delim">'+escH(DELIM[n.r]??n.r)+'</span></span>';
  if(n.t==='acc'){
   const line=['\\overline','\\bar'].includes(n.v)?' over':n.v==='\\underline'?' under':'';
   return '<span class="mv-acc'+line+'"'+a+'>'+(line?'':'<span class="mv-accsym">'+(ACCSYM[n.v]||'')+'</span>')+rowHtml(n.a)+'</span>';
  }
  if(n.t==='text')return '<span class="mv-text"'+a+'>'+escH(n.v)+'</span>';
  return '<span class="mv-raw"'+a+'>'+raw(n.v)+'</span>';
 }
 return rowHtml(root);
}

// ---------- edição ----------
// Nó novo a partir de um comando (botão da paleta ou \nome digitado).
export function structure(name){
 const e=()=>[];
 switch(name){
  case 'frac':return {t:'frac',a:e(),b:e()};
  case 'sqrt':return {t:'sqrt',a:e(),n:null};
  case 'root':return {t:'sqrt',a:e(),n:e()};
  case 'sup':return {t:'sup',a:e()};
  case 'sub':return {t:'sub',a:e()};
  case 'sum':case 'int':case 'prod':case 'oint':return {t:'op',v:'\\'+name,lo:e(),hi:e()};
  case 'lim':return {t:'op',v:'\\lim',lo:e(),hi:null};
  case 'paren':return {t:'paren',l:'(',r:')',a:e()};
  case 'abs':return {t:'paren',l:'|',r:'|',a:e()};
  case 'brack':return {t:'paren',l:'[',r:']',a:e()};
  case 'vec':case 'hat':case 'dot':case 'tilde':return {t:'acc',v:'\\'+name,a:e()};
  case 'overline':case 'bar':return {t:'acc',v:'\\overline',a:e()};
  case 'underline':return {t:'acc',v:'\\underline',a:e()};
 }
 return null;
}
// Primeira caixa vazia de uma lista de nós (para o cursor entrar depois de inserir).
export function firstEmpty(nodes){
 for(const n of nodes)for(const s of slots(n)){
  if(!n[s].length)return n[s];
  const deep=firstEmpty(n[s]);if(deep)return deep;
 }
 return null;
}
// Para a barra de fração do Word: o "termo" logo antes do cursor vira numerador.
export function termBefore(row,i){
 let j=i;
 if(j>0&&!['c','cmd'].includes(row[j-1].t)){j--;while(j>0&&['sup','sub'].includes(row[j].t))j--;return j;}
 while(j>0&&row[j-1].t==='c'&&/[a-zA-Z0-9.,]/.test(row[j-1].v))j--;
 while(j>0&&['sup','sub'].includes(row[j-1].t)&&j<i)j--;
 return j;
}
// Placeholders da paleta (a, b, x, n…) viram caixas vazias.
export function clearPlaceholders(nodes){
 for(const n of nodes)for(const s of slots(n)){
  const r=n[s];
  if(r.length===1&&r[0].t==='c'&&/^[abxnvAiy]$/.test(r[0].v))r.length=0;
  else if(toLatex(r)==='i=1'||toLatex(r)==='x\\rightarrow 0'||toLatex(r)==='x \\to 0')r.length=0;
  else clearPlaceholders(r);
 }
 return nodes;
}
