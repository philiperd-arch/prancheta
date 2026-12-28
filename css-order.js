// Ordem dos arquivos de estilo nas páginas prontas. Ao gerar o site, o Vite separa styles.css (usado por mais de uma página) e
// pode ligá-lo depois do arquivo do editor. Aí as regras gerais ganham das específicas (celular, Propriedades, Editar pedido) e a
// tela quebra só no site publicado. Aqui a ordem volta a ser a do começo de src/main.js: KaTeX, styles, main e o resto.
const FIRST=['katex-','styles-','main-'];
const rank=link=>{const name=link.match(/href="[^"]*\/([^"/]+)"/)?.[1]||'',i=FIRST.findIndex(x=>name.startsWith(x));return i<0?FIRST.length:i;};
// Nomes fixos para os dois arquivos gerais; sem isto o Vite escolhe o nome, e ele muda conforme quem os usa.
export const styleChunk=id=>/katex\.min\.css$/.test(id)?'katex':/\/src\/styles\.css$/.test(id.replaceAll('\\','/'))?'styles':undefined;
export function orderStyles(html){
 const all=/<link rel="stylesheet"[^>]*href="[^"]*\.css"[^>]*>/g,sorted=(html.match(all)||[]).map((link,i)=>({link,i})).sort((a,b)=>rank(a.link)-rank(b.link)||a.i-b.i);
 // Melhor não publicar do que publicar com a tela quebrada.
 if(sorted.some(x=>rank(x.link)===2)&&!sorted.some(x=>rank(x.link)===1))throw new Error('css-order: não achei o arquivo styles-*.css para pôr antes do main-*.css.');
 return html.replace(all,()=>sorted.shift().link);
}
export const cssOrder=()=>({name:'css-order',apply:'build',transformIndexHtml:{order:'post',handler:orderStyles}});
