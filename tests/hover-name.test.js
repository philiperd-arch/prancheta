import test from 'node:test';
import assert from 'node:assert/strict';
import {hoverName,wordless} from '../src/hover-name.js';
import {symbolTitle} from '../src/symbol-names.js';
const el=(innerText,label='',more={})=>({innerText,textContent:innerText,title:'',dataset:{},matches:()=>false,querySelector:()=>null,getAttribute:n=>n==='aria-label'?label||null:null,removeAttribute(){this.title='';},...more});
test('botão sem palavra visível',()=>{for(const t of ['','×','‹','A','Ω ▾'])assert.equal(wordless(t),true,t);for(const t of ['OK','85%','Editar'])assert.equal(wordless(t),false,t);});
test('só ícone recebe o nome; com texto ou descrição própria fica como está',()=>{
 const x=el('×','Tirar imagem');hoverName(x);assert.equal(x.title,'Tirar imagem');
 const t=el('Editar','Editar a questão 1');hoverName(t);assert.equal(t.title,'');
 const own=el('×','Fechar',{title:'Fechar (Esc)'});hoverName(own);assert.equal(own.title,'Fechar (Esc)');
 const tip=el('','Atualizar',{dataset:{tip:'Atualizar'}});hoverName(tip);assert.equal(tip.title,'');
});
test('texto escondido por falta de espaço vira descrição, e sai quando o texto volta',()=>{
 const x=el('','',{textContent:'Nova questão'});hoverName(x);assert.equal(x.title,'Nova questão');
 x.innerText='Nova questão';hoverName(x);assert.equal(x.title,'');
});
test('nome que muda acompanha',()=>{let n='Mostrar';const x=el('','',{getAttribute:()=>n});hoverName(x);n='Esconder';hoverName(x);assert.equal(x.title,'Esconder');});
test('símbolos têm nome',()=>{for(const s of 'Ωµ∆Δπαβθλωτφ°±×·÷≤≥≠≈→⇒∞√½²³'.replace('∆',''))assert.match(symbolTitle(s),/^Inserir .{2,} \(.\)$/,s);});
test('todo botão de equação tem nome em português',async()=>{const {readFile}=await import('node:fs/promises');const src=await readFile(new URL('../src/equation-visual.js',import.meta.url),'utf8');
 const groups=new Function('return '+src.match(/FORMULA_GROUPS=(\[[\s\S]*?\n\]);/)[1])();
 for(const [g,list] of groups)for(const [code,,name] of list)assert.ok(name&&/^[A-ZÀ-Ú]/.test(name),g+' '+code);});
