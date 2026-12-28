import test from 'node:test';
import assert from 'node:assert/strict';
import {orderStyles,styleChunk} from '../css-order.js';

const link=n=>'<link rel="stylesheet" crossorigin href="./assets/'+n+'.css">';
const names=html=>[...html.matchAll(/assets\/([a-z-]+)-[A-Z0-9]+\.css/g)].map(m=>m[1]);

test('site publicado: estilos gerais antes dos do editor',()=>{
 const html='<head>\n'+['shrink-image-A1','app-switch-B2','main-C3','styles-D4','katex-E5','questao-F6'].map(link).join('\n')+'\n</head><body></body>';
 const out=orderStyles(html);
 assert.deepEqual(names(out),['katex','styles','main','shrink-image','app-switch','questao']);
 assert.equal(out.length,html.length);
});

test('sem o arquivo de estilos gerais, a publicação para',()=>assert.throws(()=>orderStyles(link('main-C3')+link('base-D4'))));

test('nomes fixos dos estilos gerais',()=>{
 assert.equal(styleChunk('C:\\x\\src\\styles.css'),'styles');assert.equal(styleChunk('/x/node_modules/katex/dist/katex.min.css'),'katex');
 assert.equal(styleChunk('/x/src/editor/props.css'),undefined);
});

test('página sem estilos fica como está',()=>assert.equal(orderStyles('<head></head>'),'<head></head>'));
