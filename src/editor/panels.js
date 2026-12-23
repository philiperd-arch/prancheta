// Painéis laterais com largura ajustável.
import {get} from './core.js';

// ---- Painéis laterais com largura ajustável ----
const panelLimits={left:{min:150,max:420,base:205,css:'--left-w'},right:{min:240,max:560,base:300,css:'--right-w'}};
const workspace=get('.workspace');
function readWidths(){try{return JSON.parse(localStorage.getItem('prancheta.panels')||'{}');}catch{return {};}}
function saveWidths(widths){try{localStorage.setItem('prancheta.panels',JSON.stringify(widths));}catch{}}
const panelWidths={...readWidths()};
function applyWidth(side,value,persist=false){
 const lim=panelLimits[side];
 const width=Math.round(Math.min(lim.max,Math.max(lim.min,value)));
 workspace.style.setProperty(lim.css,width+'px');
 const handle=get('.panel-resizer[data-side="'+side+'"]');
 handle?.setAttribute('aria-valuenow',width);
 panelWidths[side]=width;
 if(persist)saveWidths(panelWidths);
 return width;
}
function resetWidth(side){
 delete panelWidths[side];
 workspace.style.removeProperty(panelLimits[side].css);
 get('.panel-resizer[data-side="'+side+'"]')?.setAttribute('aria-valuenow',panelLimits[side].base);
 saveWidths(panelWidths);
}
const currentWidth=side=>(side==='left'?get('#nav'):get('#inspector')).getBoundingClientRect().width;

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initPanels(){
 for(const side of ['left','right'])if(panelWidths[side])applyWidth(side,panelWidths[side]);
 workspace.addEventListener('pointerdown',e=>{
  const handle=e.target.closest('.panel-resizer');
  if(!handle||e.button!==0)return;
  e.preventDefault();
  const side=handle.dataset.side,startX=e.clientX,startW=currentWidth(side);
  handle.setPointerCapture(e.pointerId);
  handle.classList.add('active');document.body.classList.add('resizing-panels');
  const onMove=ev=>applyWidth(side,startW+(side==='left'?ev.clientX-startX:startX-ev.clientX));
  const onUp=()=>{
   handle.classList.remove('active');document.body.classList.remove('resizing-panels');
   handle.removeEventListener('pointermove',onMove);
   saveWidths(panelWidths);
  };
  handle.addEventListener('pointermove',onMove);
  handle.addEventListener('pointerup',onUp,{once:true});
  handle.addEventListener('pointercancel',onUp,{once:true});
 });
 workspace.addEventListener('dblclick',e=>{
  const handle=e.target.closest('.panel-resizer');
  if(handle)resetWidth(handle.dataset.side);
 });
 workspace.addEventListener('keydown',e=>{
  const handle=e.target.closest('.panel-resizer');
  if(!handle)return;
  const side=handle.dataset.side,step=e.shiftKey?48:16;
  const grow=side==='left'?{ArrowRight:1,ArrowLeft:-1}:{ArrowLeft:1,ArrowRight:-1};
  if(e.key in grow){applyWidth(side,currentWidth(side)+grow[e.key]*step,true);e.preventDefault();}
  else if(e.key==='Home'){applyWidth(side,panelLimits[side].min,true);e.preventDefault();}
  else if(e.key==='End'){applyWidth(side,panelLimits[side].max,true);e.preventDefault();}
  else if(e.key==='Enter'){resetWidth(side);e.preventDefault();}
 });
}
