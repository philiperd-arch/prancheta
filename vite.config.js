import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
import {cssOrder,styleChunk} from './css-order.js';

const page=name=>fileURLToPath(new URL(name,import.meta.url));

// Caminhos relativos: o mesmo build funciona no GitHub Pages (https://usuario.github.io/repositorio/)
// e no computador. Quatro páginas: o editor (index.html), o corretor do celular (corretor.html),
// a página de quem recebe um pedido de questões (convite.html) e o editor de uma questão só, usado dentro dela (questao.html).
export default defineConfig({
 base:'./',
 plugins:[cssOrder()],
 // Corretor no celular (aberto pelo .bat): sem recarregar a página sozinho quando um arquivo muda
 // (o Dropbox mexe nos arquivos e isso fazia a correção sumir da tela).
 server:process.env.PRANCHETA_CORRETOR?{hmr:false,watch:null}:{},
 build:{rollupOptions:{input:{editor:page('index.html'),corretor:page('corretor.html'),convite:page('convite.html'),questao:page('questao.html')},output:{manualChunks:styleChunk}}}
});
