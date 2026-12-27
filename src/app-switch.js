// Botão "Editor | Corretor" do cabeçalho: alterna entre as duas páginas (index.html e corretor.html).
// Usado pelo editor e pelo corretor; não depende de nenhuma parte dos dois.
import './app-switch.css';
const svg=d=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const PAGES=[
 ['editor','Editor','./','Editor de avaliações',svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>')],
 ['corretor','Corretor','./corretor.html','Corretor de cartões-resposta',svg('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>')]
];
export const appSwitch=now=>'<nav class="app-switch" aria-label="Alternar entre editor e corretor">'+PAGES.map(([key,name,href,tip,ic])=>
 '<a href="'+href+'" data-app="'+key+'" title="'+(key===now?tip+' (aberto)':'Ir para o '+tip)+'" aria-label="'+tip+'"'+(key===now?' aria-current="page"':'')+'>'+ic+'<span>'+name+'</span></a>').join('')+'</nav>';

// before: o que precisa terminar antes de sair da página (guardar o texto que está sendo escrito).
// Ctrl+clique e botão do meio continuam abrindo em outra aba.
export function initAppSwitch(root,before=()=>{}){
 root.addEventListener('click',async e=>{
  const a=e.target.closest?.('.app-switch a');
  if(!a)return;
  if(a.hasAttribute('aria-current')){e.preventDefault();return;}
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.button)return void before();
  e.preventDefault();
  try{await before();}catch{if(!confirm('Não foi possível salvar as últimas alterações neste navegador. Trocar de página mesmo assim?'))return;}
  location.href=a.href;
 });
}
