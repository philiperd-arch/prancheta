import test from 'node:test';
import assert from 'node:assert/strict';
import {filesIn,isNewer} from '../src/new-version.js';
const html=(...f)=>f.map(x=>x.endsWith('.js')?'<script type="module" crossorigin src="./assets/'+x+'"></script>':'<link rel="stylesheet" crossorigin href="./assets/'+x+'">').join('\n');
test('versão nova: algum arquivo do site mudou de nome',()=>{
 const mine=['main-A1.js','styles-B1.css','extra-C1.js'];
 assert.deepEqual(filesIn(html('main-A1.js','styles-B1.css')),['main-A1.js','styles-B1.css']);
 assert.equal(isNewer(mine,html('main-A1.js','styles-B1.css')),false);
 assert.equal(isNewer(mine,html('main-A2.js','styles-B1.css')),true);
 assert.equal(isNewer(mine,html('main-A1.js','styles-B2.css')),true);
});
test('resposta sem os arquivos do site não é versão nova',()=>{
 for(const x of ['','<h1>404</h1>','<script src="/src/main.js"></script>',null])assert.equal(isNewer(['main-A1.js'],x),false);
});
