import test from 'node:test';
import assert from 'node:assert/strict';
import {parse,toLatex,toHtml,indexRows,structure,termBefore,clearPlaceholders,firstEmpty} from '../src/mathvisual.js';

const round=t=>toLatex(parse(t));
test('LaTeX → caixas → LaTeX (ida e volta)',()=>{
 for(const [inp,out] of [
  ['P = \\frac{V^2}{R}','P=\\frac{V^2}{R}'],
  ['\\sqrt[3]{x+1}','\\sqrt[3]{x+1}'],
  ['\\sum_{i=1}^{n} x_i','\\sum_{i=1}^{n}x_i'],
  ['\\int_{a}^{b} f(x)\\,dx','\\int_{a}^{b}f(x)\\,dx'],
  ['\\lim_{x \\to 0} \\frac{\\sin x}{x}','\\lim_{x\\to 0}\\frac{\\sin x}{x}'],
  ['\\left( \\frac{a}{b} \\right)^2','\\left( \\frac{a}{b} \\right)^2'],
  ['\\vec{F} = m \\cdot \\vec{a}','\\vec{F}=m\\cdot\\vec{a}'],
  ['V_{RMS} = \\frac{V_p}{\\sqrt{2}}','V_{RMS}=\\frac{V_p}{\\sqrt{2}}'],
  ['R = 10\\text{ k}\\Omega','R=10\\text{ k}\\Omega'],
  ['\\overline{A \\cdot B}','\\overline{A\\cdot B}'],
  ['\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}','\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}']
 ])assert.equal(round(inp),out,inp);
 // Uma segunda ida e volta não muda mais nada.
 for(const t of ['P = \\frac{V^2}{R}','\\alpha x + \\beta','\\left| x \\right|'])assert.equal(round(round(t)),round(t));
});

test('símbolos Unicode digitados viram comandos',()=>{
 assert.equal(toLatex([{t:'c',v:'Ω'},{t:'c',v:'·'},{t:'c',v:'α'},{t:'c',v:'x'}]),'\\Omega\\cdot\\alpha x');
 assert.equal(toLatex([{t:'c',v:'3'},{t:'c',v:'0'},{t:'c',v:'°'}]),'30^{\\circ}');
});

test('árvore e HTML: caixas vazias, cursor e índice de linhas',()=>{
 const root=parse('\\frac{}{b}');
 const map=indexRows(root);
 assert.equal(map.size,3);
 const ids=new Map();const rid=r=>{if(!ids.has(r))ids.set(r,ids.size);return ids.get(r);};
 const h=toHtml(root,{caret:{row:root[0].a,i:0},rid});
 assert.match(h,/mv-frac/);assert.match(h,/mv-ph/);assert.match(h,/mv-caret/);
});

test('barra de fração à moda do Word e paleta com caixas vazias',()=>{
 const r=parse('2x+ab');
 assert.equal(termBefore(r,5),3);
 assert.equal(termBefore(r,2),0);
 const s=parse('x^2+(a)');assert.equal(termBefore(s,2),0);assert.equal(termBefore(s,3),3);
 const nodes=clearPlaceholders(parse('\\frac{a}{b}'));
 assert.equal(toLatex(nodes),'\\frac{}{}');
 assert.equal(firstEmpty(nodes),nodes[0].a);
 assert.deepEqual(structure('lim').lo,[]);
});
