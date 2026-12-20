import test from 'node:test';
import assert from 'node:assert/strict';
import {typedMath,splitMath,autoReplace,suggest} from '../src/mathtext.js';

test('fórmula digitada: fecha no segundo $; dinheiro não vira fórmula',()=>{
 assert.deepEqual(typedMath('A lei é $V = R \\cdot I$'),{start:8,tex:'V = R \\cdot I',display:false});
 assert.deepEqual(typedMath('$x$'),{start:0,tex:'x',display:false});
 assert.deepEqual(typedMath('Potência: $$P = V I$$'),{start:10,tex:'P = V I',display:true});
 assert.equal(typedMath('Potência: $$P = V I$'),null);
 assert.equal(typedMath('Custa R$ 10 e R$'),null);
 assert.equal(typedMath('de $ 5 a $'),null);
 assert.equal(typedMath('R$10,00 e R$'),null);
 assert.equal(typedMath('sem fórmula'),null);
});

test('texto salvo dividido em texto e fórmulas',()=>{
 assert.deepEqual(splitMath('Se $R=2$ e $$P=VI$$ então R$ 10 e R$ 20.'),[{text:'Se '},{tex:'R=2',display:false},{text:' e '},{tex:'P=VI',display:true},{text:' então R$ 10 e R$ 20.'}]);
 assert.deepEqual(splitMath('custa $5 e $10'),[{text:'custa $5 e $10'}]);
 assert.deepEqual(splitMath('R$10 e R$20'),[{text:'R$10 e R$20'}]);
});

test('atalhos de símbolos fora da fórmula',()=>{
 assert.deepEqual(autoReplace('ângulo \\alpha '),{remove:7,insert:'α '});
 assert.deepEqual(autoReplace('R = 10 \\Omega.'),{remove:7,insert:'Ω.'});
 assert.equal(autoReplace('\\naoexiste '),null);
 assert.deepEqual(autoReplace('A -> '.slice(0,4)),{remove:2,insert:'→'});
 assert.deepEqual(autoReplace('x <='),{remove:2,insert:'≤'});
 assert.deepEqual(autoReplace('a ←>'),{remove:2,insert:'↔'});
 assert.deepEqual(autoReplace('x^2'),{remove:2,insert:'²'});
 assert.deepEqual(autoReplace('H_2'),{remove:2,insert:'₂'});
 assert.equal(autoReplace('nota ^2'),null);
 assert.equal(autoReplace('dentro $\\alpha '),null);
 assert.equal(autoReplace('dentro $a -> '),null);
 assert.deepEqual(autoReplace('fora $x$ \\pi '),{remove:4,insert:'π '});
});

test('sugestões ao digitar \\',()=>{
 assert.equal(suggest('fr')[0].name,'frac');
 assert.equal(suggest('alpha')[0].symbol,'α');
 assert.ok(suggest('Om').some(c=>c.symbol==='Ω'));
 assert.ok(suggest('').every(c=>c.structure));
 assert.ok(suggest('raiz').some(c=>c.name==='sqrt'));
});

test('fórmula aberta: nada de troca automática dentro dela',()=>{
 assert.equal(autoReplace('$$P = V \\cdot '),null);
 assert.equal(autoReplace('texto $x -> '.slice(0,11)),null);
 assert.deepEqual(autoReplace('R$ 10 \\pi '),{remove:4,insert:'π '});
 assert.deepEqual(autoReplace('feito $$a$$ e \\pi '),{remove:4,insert:'π '});
});
