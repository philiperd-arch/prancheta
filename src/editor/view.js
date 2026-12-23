// Área de trabalho: painéis à mostra, faixa compacta, modo foco e zoom ajustado.
import {app,doc,get,ui} from './core.js';
import {mutate} from './sheet.js';
import {paintRibbon} from './ribbon.js';
import {placeFormulaPanel} from './formula-panel.js';

// Guardado neste navegador. O modo foco vale só até sair dele ou recarregar a página.
export const view={left:true,right:true,compact:false,...(()=>{try{return JSON.parse(localStorage.getItem('prancheta.view')||'{}');}catch{return {};}})(),focus:false};
export function applyView(){
 app.classList.toggle('no-left',!view.left||view.focus);
 app.classList.toggle('no-right',!view.right||view.focus);
 app.classList.toggle('focus-mode',view.focus);
 const focus=get('#focus-button');
 if(focus){focus.setAttribute('aria-pressed',view.focus);focus.querySelector('span').textContent=view.focus?'Sair do modo foco':'';}
 get('#rail [data-action="view-left"]')?.setAttribute('aria-pressed',view.left&&!view.focus);
}
export function toggleView(key,value=!view[key]){
 // No modo foco os painéis estão escondidos: pedir um deles sai do modo foco e mostra o painel.
 if(key!=='focus'&&key!=='compact'&&view.focus){view.focus=false;value=true;}
 view[key]=value;
 const {focus,...saved}=view;
 try{localStorage.setItem('prancheta.view',JSON.stringify(saved));}catch{}
 applyView();paintRibbon();
 setTimeout(placeFormulaPanel,380);// depois que os painéis terminam de deslizar
}
export function setZoom(value){
 mutate((_,s)=>{s.settings.zoom=Math.min(150,Math.max(35,Math.round(value)));});
}
export function zoomToWidth(){
 const width=(doc().orientation==='landscape'?297:210)*96/25.4;
 setZoom((get('#canvas').clientWidth-60)/width*100);
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initView(){
 applyView();
 document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||!e.shiftKey||e.key.toLowerCase()!=='f'||ui.preview||app.inert)return;
  e.preventDefault();e.stopImmediatePropagation();toggleView('focus');
 },true);
}
