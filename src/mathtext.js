// Matemática digitada direto no texto: regras usadas pelo editor, pela folha e pela exportação.
//  - $…$ no meio do texto vira fórmula; $$…$$ vira fórmula centralizada.
//    Para "R$ 10 e R$ 20" não virar fórmula: o $ de abertura não pode vir seguido de espaço,
//    nem logo depois de letra ou algarismo (R$10); o de fechamento não pode vir depois de espaço nem antes de algarismo.
//  - Fora das fórmulas, atalhos viram símbolos: \alpha → α, -> → →, x^2 → x², H_2 → H₂.
//  - Ao digitar \, aparecem sugestões de comandos (símbolos e estruturas).

// Trechos de fórmula (para dividir um texto): $$…$$, \(…\) e $…$.
export const MATH_SPLIT=/(\$\$[^$\n]+?\$\$|\\\([\s\S]*?\\\)|(?<![\p{L}\p{N}])\$(?=[^\s$])[^$\n]*?[^\s$]\$(?!\d))/gu;
// Fórmula completa logo antes do cursor (enquanto se digita): $…$ ou $$…$$ terminando no fim do texto.
const TYPED=/(\$\$([^$\n]+?)\$\$|(?<![\p{L}\p{N}])\$(?=[^\s$])([^$\n]*?[^\s$])\$)$/u;
export function typedMath(before){
 const m=TYPED.exec(before);
 if(!m)return null;
 const display=m[1].startsWith('$$');
 // "$$x$" ainda não está completo (falta o último $ da centralizada).
 if(!display&&before.slice(0,m.index).endsWith('$'))return null;
 return {start:m.index,tex:(display?m[2]:m[3]).trim(),display};
}
// O cursor está numa fórmula ainda não fechada? ("… $V = R \cdot" ou "$$P = V")
export function insideMath(before){
 const rest=String(before||'').replace(MATH_SPLIT,'');
 return /(^|[^\p{L}\p{N}$])\$\$?(?=[^\s$])[^$]*$/u.test(rest);
}
// Divide o texto salvo em pedaços: {text} e {tex, display}.
export function splitMath(value){
 const out=[];
 String(value??'').split(MATH_SPLIT).forEach((p,i)=>{
  if(!p)return;
  if(i%2===0){out.push({text:p});return;}
  if(p.startsWith('$$'))out.push({tex:p.slice(2,-2).trim(),display:true});
  else if(p.startsWith('\\('))out.push({tex:p.slice(2,-2),display:false});
  else out.push({tex:p.slice(1,-1),display:false});
 });
 return out;
}

// ---------- Símbolos ----------
export const SYMBOLS={
 alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ε',varepsilon:'ε',zeta:'ζ',eta:'η',theta:'θ',iota:'ι',kappa:'κ',lambda:'λ',mu:'μ',nu:'ν',xi:'ξ',pi:'π',rho:'ρ',sigma:'σ',tau:'τ',phi:'φ',varphi:'φ',chi:'χ',psi:'ψ',omega:'ω',
 Gamma:'Γ',Delta:'Δ',Theta:'Θ',Lambda:'Λ',Xi:'Ξ',Pi:'Π',Sigma:'Σ',Phi:'Φ',Psi:'Ψ',Omega:'Ω',
 cdot:'·',times:'×',div:'÷',pm:'±',mp:'∓',neq:'≠',ne:'≠',leq:'≤',le:'≤',geq:'≥',ge:'≥',approx:'≈',equiv:'≡',sim:'∼',propto:'∝',ll:'≪',gg:'≫',
 infty:'∞',partial:'∂',nabla:'∇',sum:'∑',prod:'∏',int:'∫',oint:'∮',sqrt:'√',
 deg:'°',degree:'°',circ:'°',ohm:'Ω',micro:'µ',angle:'∠',perp:'⊥',parallel:'∥',prime:'′',
 to:'→',rightarrow:'→',leftarrow:'←',leftrightarrow:'↔',Rightarrow:'⇒',Leftarrow:'⇐',Leftrightarrow:'⇔',uparrow:'↑',downarrow:'↓',
 in:'∈',notin:'∉',subset:'⊂',supset:'⊃',cup:'∪',cap:'∩',emptyset:'∅',forall:'∀',exists:'∃',land:'∧',lor:'∨',neg:'¬',oplus:'⊕',
 therefore:'∴',because:'∵',ldots:'…',dots:'…',cdots:'⋯',checkmark:'✓'
};
// Atalhos de dois caracteres, trocados assim que o segundo é digitado.
export const PAIRS=[['<->','↔'],['->','→'],['<-','←'],['=>','⇒'],['<=','≤'],['>=','≥'],['!=','≠'],['+-','±'],['~=','≈']];
const SUP={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':'⁺','-':'⁻','n':'ⁿ'};
const SUB={'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉','+':'₊','-':'₋'};
// Troca automática fora das fórmulas, olhando o texto antes do cursor (que já inclui o caractere digitado).
// Devolve {remove, insert}: quantos caracteres apagar antes do cursor e o que pôr no lugar; ou null.
export function autoReplace(before){
 // Dentro de uma fórmula ainda aberta ($ ou $$ sem par antes do cursor), nada muda: é LaTeX.
 if(insideMath(before))return null;
 // \nome seguido de espaço ou pontuação: o espaço/pontuação fica.
 let m=/\\([a-zA-Z]+)([\s.,;:!?)\]])$/.exec(before);
 if(m&&SYMBOLS[m[1]])return {remove:m[0].length,insert:SYMBOLS[m[1]]+m[2].replace(/\u00a0/g,' ')};
 for(const [from,to] of PAIRS)if(before.endsWith(from)){
  // "<-" seguido de ">" vira ↔ (o "←" já trocado volta junto).
  return {remove:from.length,insert:to};
 }
 if(before.endsWith('←>'))return {remove:2,insert:'↔'};
 // x^2 → x², H_2 → H₂ (só logo depois de letra, algarismo ou parêntese: não mexe em "^" solto).
 m=/([\p{L}\p{N})\]])([\^_])([0-9+\-n])$/u.exec(before);
 if(m){
  const table=m[2]==='^'?SUP:SUB,ch=table[m[3]];
  if(ch&&!(m[2]==='_'&&m[3]==='n'))return {remove:2,insert:ch};
 }
 return null;
}

// ---------- Sugestões ao digitar \ ----------
// [comando, LaTeX inserido dentro da fórmula, descrição]. Estruturas têm {} e o cursor vai para o primeiro.
const STRUCTURES=[
 ['frac','\\frac{}{}','Fração'],['sqrt','\\sqrt{}','Raiz quadrada'],['sqrt[n]','\\sqrt[]{}','Raiz de índice n'],
 ['sum','\\sum_{}^{}','Somatório'],['int','\\int_{}^{}','Integral'],['lim','\\lim_{x \\to }','Limite'],
 ['overline','\\overline{}','Barra em cima (negação)'],['vec','\\vec{}','Vetor'],['hat','\\hat{}','Chapéu'],['dot','\\dot{}','Ponto em cima'],
 ['text','\\text{}','Texto dentro da fórmula'],['mathrm','\\mathrm{}','Letra reta'],['left(','\\left(  \\right)','Parênteses que crescem'],
 ['begin{cases}','\\begin{cases}  \\\\  \\end{cases}','Sistema / casos'],['underbrace','\\underbrace{}_{}','Chave embaixo']
];
const NAMES={alpha:'alfa',beta:'beta',gamma:'gama',delta:'delta',Delta:'Delta (variação)',epsilon:'épsilon',theta:'teta',lambda:'lambda',mu:'mi (micro)',pi:'pi',rho:'rô',sigma:'sigma',tau:'tau',phi:'fi',omega:'ômega',Omega:'Ômega (ohm)',
 cdot:'multiplicação (ponto)',times:'multiplicação (×)',div:'divisão',pm:'mais ou menos',neq:'diferente',leq:'menor ou igual',geq:'maior ou igual',approx:'aproximadamente',equiv:'idêntico',propto:'proporcional',infty:'infinito',
 deg:'grau',angle:'ângulo',to:'seta',rightarrow:'seta para a direita',Rightarrow:'implica',Leftrightarrow:'se e somente se',partial:'derivada parcial',nabla:'nabla',therefore:'portanto'};
export const COMMANDS=[
 ...STRUCTURES.map(([name,latex,label])=>({name,latex,label,structure:true})),
 ...Object.entries(SYMBOLS).filter(([k])=>!['ne','le','ge','circ','degree','dots','ohm','micro','checkmark','varepsilon','varphi'].includes(k)).map(([name,symbol])=>({name,latex:'\\'+name,symbol,label:NAMES[name]||''}))
];
// LaTeX que o KaTeX desenha para uma unidade fora da fórmula (\deg e \ohm não existem no LaTeX).
export const latexOf=cmd=>({deg:'^{\\circ}',ohm:'\\Omega',micro:'\\mu'}[cmd.name]??cmd.latex);
// Comandos que começam com o que foi digitado depois da \ (exatos primeiro, depois os mais curtos).
export function suggest(prefix,limit=8){
 const p=String(prefix||'');
 if(!p)return COMMANDS.filter(c=>c.structure).slice(0,limit);
 const lower=p.toLowerCase();
 const hits=COMMANDS.filter(c=>c.name.toLowerCase().startsWith(lower)||(c.label&&c.label.toLowerCase().startsWith(lower)&&p.length>=3));
 hits.sort((a,b)=>(b.name===p)-(a.name===p)||(b.name.startsWith(p))-(a.name.startsWith(p))||a.name.length-b.name.length);
 return hits.slice(0,limit);
}
