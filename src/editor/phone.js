// Editor no celular: menu de baixo e painéis por cima da folha. O arranjo da tela está em phone.css (mesma condição).
import {app,button,get,ui} from './core.js';
import {render} from './sheet.js';
import {applyView,fitPhone,phone,phoneQuery,view} from './view.js';

export function initPhone(){
 get('.workspace').insertAdjacentHTML('afterend','<nav class="phone-bar" aria-label="Menu do celular">'+
  button('view-left','listTree','Estrutura')+button('add-question','plus','Nova questão')+button('view-right','gear','Propriedades')+button('view-more','ellipsis','Mais')+'</nav>');
 const close=()=>{if(view.drawer){view.drawer='';applyView();}};
 app.addEventListener('click',e=>{
  if(!phone()||!view.drawer)return;
  const t=e.target;
  // Escolheu uma questão na estrutura, uma opção de Mais ou outra ação do menu: o painel sai da frente.
  if(view.drawer==='left'&&t.closest('#nav [data-select]')&&!t.closest('.nav-check'))close();
  else if(t.closest('.phone-bar [data-action=add-question],#nav [data-action=add-question],#rail button'))close();
  else if(view.drawer!=='left'&&t.closest('.main,.ribbon,.app-bar'))close();
 },true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&phone()&&view.drawer&&!document.querySelector('dialog[open]')){e.preventDefault();e.stopImmediatePropagation();close();}},true);
 // Com o cursor num texto da folha, as barras que não servem para escrever dão lugar à folha.
 const writing=()=>app.classList.toggle('writing',Boolean(document.activeElement?.closest?.('#pages [contenteditable=true],#pages .inline-field')));
 document.addEventListener('focusin',writing);document.addEventListener('focusout',()=>setTimeout(writing,60));
 phoneQuery.addEventListener('change',()=>{view.drawer='';render();});
 // Virou o aparelho: a folha volta a caber na largura.
 let width=innerWidth;
 addEventListener('resize',()=>{if(innerWidth===width)return;width=innerWidth;if(phone()&&!ui.preview)fitPhone();});
}
