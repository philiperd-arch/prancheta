// Botão "Editor | Simulados | Corretor" do cabeçalho: alterna entre o editor e a Central de simulados (index.html) e o corretor (corretor.html).
// Usado nas três telas; não depende de nenhuma parte delas. Em tela estreita vira um botão só, que abre a lista.
import './app-switch.css';
const svg=d=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const PAGES=[
 ['editor','Editor','./','Editor de avaliações',svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>')],
 ['simulados','Simulados','./#matriz','Central de simulados',svg('<path d="M21 12h-8M21 6H8M21 18h-8M3 6v4c0 1.1.9 2 2 2h3M3 10v6c0 1.1.9 2 2 2h3"/>')],
 ['corretor','Corretor','./corretor.html','Corretor de cartões-resposta',svg('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>')]
];
export const appSwitch=now=>{
 const [,name,,,ic]=PAGES.find(p=>p[0]===now);
 return '<nav class="app-switch" aria-label="Alternar entre editor, simulados e corretor">'+
  '<button type="button" class="app-switch-btn" aria-expanded="false" title="Trocar de tela" aria-label="Trocar de tela ('+name+' aberto)">'+ic+'<span>'+name+'</span>'+svg('<path d="m6 9 6 6 6-6"/>')+'</button>'+
  '<div class="app-switch-list">'+PAGES.map(([key,name,href,tip,ic])=>
   '<a href="'+href+'" data-app="'+key+'" title="'+tip+(key===now?' (aberto)':'')+'"'+(key===now?' aria-current="page"':'')+'>'+ic+'<span>'+name+'</span></a>').join('')+'</div></nav>';
};

const open=(nav,on)=>{nav.classList.toggle('open',on);nav.querySelector('.app-switch-btn').setAttribute('aria-expanded',on);};
// before: o que precisa terminar antes de sair da página (guardar o texto que está sendo escrito).
// here: telas que ficam nesta mesma página, com o que fazer para mostrar cada uma.
// Ctrl+clique e botão do meio continuam abrindo em outra aba.
export function initAppSwitch({before=()=>{},here={}}={}){
 document.addEventListener('click',async e=>{
  const nav=e.target.closest?.('.app-switch');
  for(const n of document.querySelectorAll('.app-switch.open'))if(n!==nav)open(n,false);
  if(!nav)return;
  if(e.target.closest('.app-switch-btn'))return open(nav,!nav.classList.contains('open'));
  const a=e.target.closest('a');
  if(!a)return;
  open(nav,false);
  if(a.hasAttribute('aria-current')){e.preventDefault();return;}
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.button)return void before();
  e.preventDefault();
  if(here[a.dataset.app])return here[a.dataset.app]();
  try{await before();}catch{if(!confirm('Não foi possível salvar as últimas alterações neste navegador. Trocar de página mesmo assim?'))return;}
  location.href=a.href;
 });
 addEventListener('keydown',e=>{
  const nav=e.key==='Escape'&&document.querySelector('.app-switch.open');
  if(!nav)return;
  e.preventDefault();e.stopImmediatePropagation();open(nav,false);nav.querySelector('.app-switch-btn').focus();
 },true);
}
