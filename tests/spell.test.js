import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSpeller} from '../src/spell/engine.js';
import {accepted,fixHtml,fixItem,fixText,plainMap,rareFix,tokens,wordsOf} from '../src/spell/words.js';
const file=n=>readFileSync(new URL('../public/dicionario/'+n,import.meta.url),'utf8');
const s=createSpeller(file('pt-BR.aff.txt'),file('pt-BR.dic.txt'));
const words=t=>tokens(t).map(x=>x.word);
test('aceita palavras certas, flexões e termos técnicos',()=>{
 for(const w of 'corrente correntes relé projeto ideia trifásicos disjuntores calcule encontra-se fazê-lo curto-circuito Brasil TENSÃO Determine solenoides eletropneumática autotransformador'.split(' '))assert.ok(s.check(w),w);
 for(const w of ['soft-starter','Kirchhoff','IGBT','rpm'])assert.ok(accepted(w),w);
});
test('acusa palavras erradas',()=>{for(const w of 'correnti eletrico resistensia desjuntor voçe análize idéia trifazico'.split(' '))assert.ok(!s.check(w),w);});
test('sugere a forma certa',()=>{
 for(const [a,b] of [['eletrico','elétrico'],['desjuntor','disjuntor'],['Resistensia','Resistência'],['INDUÇAO','INDUÇÃO'],['concerteza','com certeza'],['voçe','você'],['frequencia','frequência']])assert.equal(s.suggest(a)[0],b,a);
 assert.ok(s.suggest('correnti').includes('corrente'));assert.equal(rareFix('Tenção'),'Tensão');
});
test('ficam de fora fórmulas, siglas, unidades, códigos, letras soltas e endereços',()=>{
 assert.deepEqual(words('A tensão $V_{ef}=\\sqrt{2}$ do CLP é 220V, 10 kWh, bobina K1M e µF; veja www.abcd.com.br ![Figura xyzw] x~efg~'),['tensão','do','bobina','veja']);
});
test('hífen opcional, formatação no meio da palavra e índices',()=>{
 assert.deepEqual(words(plainMap('dis\u00adjun<b>tor</b> V<sub>pico</sub>&nbsp;alto').text),['disjuntor','alto']);
});
test('corrige sem tocar na formatação nem nas fórmulas',()=>{
 assert.deepEqual(fixHtml('O <b>desjun</b>tor e $desjuntor$ &amp; desjuntor',"desjuntor",'disjuntor'),{html:'O <b>disjuntor</b> e $desjuntor$ &amp; disjuntor',count:2});
 assert.equal(fixText('A) desjuntor desjuntores','desjuntor','disjuntor').text,'A) disjuntor desjuntores');
});
test('questão: enunciado, alternativas e tabela entram; equação não',()=>{
 const q={id:'q',kind:'question',statement:[{type:'text',content:'Um erru aqui'},{type:'math',content:'erru'},{type:'table',content:'erru | b'}],options:[{content:[{type:'text',content:'erru'}]}],subitems:[]};
 assert.deepEqual(wordsOf([q]).filter(x=>x.word==='erru').map(x=>x.where),['enunciado','enunciado','alternativa A']);
 assert.equal(fixItem(q,'erru','erro'),3);assert.equal(q.statement[1].content,'erru');assert.equal(q.statement[0].content,'Um erro aqui');
});
