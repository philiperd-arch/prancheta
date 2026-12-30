// Descrição dos botões que são só ícone. No computador aparece ao passar o mouse ou chegar pelo teclado;
// no celular, ao segurar o dedo (sem acionar o botão). O ⓘ mostra a explicação também com um toque.
import {button} from './core.js';
import {esc} from '../render.js';
import {icon} from '../icons.js';

// O nome continua no botão, fora da vista: leitores de tela e buscas o encontram. tip: descrição mais longa.
export const iconButton=(action,symbol,name,attrs='',tip=name,tone='')=>button(action,symbol,esc(name),'class="mini icon-only'+(tone?' '+tone:'')+'" data-tip="'+esc(tip)+'" '+attrs);
export const infoTip=text=>'<span class="tip-info" role="button" tabindex="0" data-tip="'+esc(text)+'" aria-label="'+esc(text)+'">'+icon('info')+'</span>';

let box=null,target=null,timer=0,held=false,downAt=0;
export function hideTip(){clearTimeout(timer);box?.remove();target=null;}
function showTip(el){
 if(!el?.isConnected)return;
 target=el;box??=Object.assign(document.createElement('div'),{className:'tip-box'});box.setAttribute('aria-hidden','true');box.textContent=el.dataset.tip;
 (el.closest('dialog')||document.body).append(box);// dentro da janela aberta, senão ficaria atrás dela
 const r=el.getBoundingClientRect(),w=box.offsetWidth,h=box.offsetHeight;
 box.style.left=Math.max(6,Math.min(r.left+r.width/2-w/2,innerWidth-w-6))+'px';
 box.style.top=(r.top-h-7>=6?r.top-h-7:r.bottom+7)+'px';
}
export function initTips(){
 const of=e=>e.target.closest?.('[data-tip]'),later=(el,ms,run)=>{clearTimeout(timer);timer=setTimeout(()=>{run?.();showTip(el);},ms);};
 document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const el=of(e);if(el===target&&el)return;hideTip();if(el)later(el,250);});
 document.addEventListener('focusin',e=>{const el=of(e);if(el?.matches(':focus-visible'))showTip(el);});
 document.addEventListener('focusout',hideTip);
 document.addEventListener('scroll',hideTip,true);
 document.addEventListener('pointerdown',e=>{held=false;downAt=e.timeStamp;hideTip();const el=of(e);if(el&&e.pointerType==='touch')later(el,450,()=>{held=true;});},true);
 for(const t of ['pointerup','pointercancel'])document.addEventListener(t,e=>{
  // Celular ocupado: o aviso de que o dedo saiu chega atrasado. Vale o tempo real do toque, para um toque rápido não ser ignorado.
  if(held&&e.timeStamp-downAt<450){held=false;hideTip();}
  if(!held)clearTimeout(timer);
 },true);
 document.addEventListener('contextmenu',e=>{if(held&&of(e))e.preventDefault();},true);
 // Segurou para ler: soltar o dedo não aciona o botão. E tocar no ⓘ não recolhe a parte em que ele está.
 document.addEventListener('click',e=>{
  const el=of(e),info=el?.classList.contains('tip-info');
  if(el&&(held||info)){e.preventDefault();e.stopImmediatePropagation();if(info)showTip(el);}
  else hideTip();
  held=false;
 },true);
 document.addEventListener('keydown',e=>{const el=of(e);if(el?.classList.contains('tip-info')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();showTip(el);}},true);
}
