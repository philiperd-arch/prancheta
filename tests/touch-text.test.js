import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// O módulo só depende da tela para saber se é celular; aqui entram as funções puras.
const src=readFileSync(new URL('../src/editor/touch-text.js',import.meta.url),'utf8').replace(/^import.*$/m,'const phone=()=>true;');
const {forTouch,noticeTime}=await import('data:text/javascript,'+encodeURIComponent(src));
test('avisos do celular não citam o teclado',()=>{
 assert.equal(forTouch('Alternativa B excluída. Ctrl+Z desfaz.'),'Alternativa B excluída. Use Desfazer para voltar.');
 assert.equal(forTouch('Para guardar uma questão, clique com o botão direito nela e escolha'),'Para guardar uma questão, toque na questão, depois em “⋯”, e escolha');
 assert.equal(forTouch('Equação inserida. Clique nela para editar.'),'Equação inserida. Toque nela para editar.');
});
test('erros e tarefas em andamento não somem sozinhos',()=>{
 assert.equal(noticeTime('Carregando a imagem…'),0);
 assert.equal(noticeTime('Falha ao exportar: x'),0);
 assert.equal(noticeTime('Desfeito.'),5000);
});
