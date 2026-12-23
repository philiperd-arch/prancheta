// Menu e janela de margens.
import {doc,get,store,ui} from './core.js';
import {esc} from '../render.js';
import {icon} from '../icons.js';
import {input,label} from '../fields.js';
import {cm,marginPresets,pageSize,resolveMargins,sameMargins} from '../margins.js';

export const templateOf=d=>store.data.templates.find(t=>t.id===d.templateId)||store.data.templates.find(t=>t.kind!=='model');
function marginIcon(m,highlight=false){
 const {width,height}=pageSize('portrait'),w=width/10,h=height/10;
 const sheetAt=(x,mm)=>'<rect x="'+(x+.4)+'" y=".4" width="'+(w-.8)+'" height="'+(h-.8)+'" class="mi-page"/>'+
  '<path class="mi-guide" d="M'+(x+mm.left/10)+' .4V'+(h-.4)+'M'+(x+w-mm.right/10)+' .4V'+(h-.4)+'M'+(x+.4)+' '+(mm.top/10)+'H'+(x+w-.4)+'M'+(x+.4)+' '+(h-mm.bottom/10)+'H'+(x+w-.4)+'"/>';
 const star=highlight?'<path class="mi-star" d="M10.5 11.6l1.5 3.1 3.4.5-2.5 2.4.6 3.4-3-1.6-3 1.6.6-3.4-2.5-2.4 3.4-.5z"/>':'';
 if(m.mirror){
  const even={...m,left:m.right,right:m.left};
  return '<svg class="margin-icon wide" viewBox="0 0 '+(w*2)+' '+h+'" aria-hidden="true">'+sheetAt(0,even)+sheetAt(w,m)+'</svg>';
 }
 return '<svg class="margin-icon" viewBox="0 0 '+w+' '+h+'" aria-hidden="true">'+sheetAt(0,m)+star+'</svg>';
}
function marginItem(id,name,m,active,last=false){
 const sides=m.mirror?[['Sup.',m.top],['Inf.',m.bottom],['Int.',m.left],['Ext.',m.right]]:[['Sup.',m.top],['Inf.',m.bottom],['Esq.',m.left],['Dir.',m.right]];
 return '<button type="button" role="menuitemradio" aria-checked="'+active+'" class="margin-item'+(active?' active':'')+'" data-action="set-margins" data-preset="'+id+'"><span class="margin-thumb">'+marginIcon(m,last)+'</span>'+
  '<span class="margin-text"><b>'+esc(name)+'</b><span class="margin-values">'+sides.map(([l,v])=>'<span>'+l+'</span><span>'+cm(v)+'</span>').join('')+'</span></span></button>';
}
export function openMarginMenu(){
 const d=doc(),t=templateOf(d);
 const current=resolveMargins(d,t),last=store.data.settings.lastCustomMargins;
 const items=[];
 if(last)items.push(marginItem('last','Última configuração personalizada',last,Boolean(d.margins)&&sameMargins(current,last)&&!marginPresets.some(p=>p.margins&&sameMargins(p.margins,last)),true));
 for(const p of marginPresets){
  const m=p.margins||resolveMargins({},t);
  items.push(marginItem(p.id,p.margins?p.name:p.name+' ('+t.name+')',m,p.margins?Boolean(d.margins)&&sameMargins(current,p.margins):!d.margins));
 }
 const menu=get('#margin-menu');
 menu.innerHTML=items.join('')+'<div class="margin-footer">'+
  '<button type="button" role="menuitemcheckbox" aria-checked="'+Boolean(store.data.settings.margins)+'" data-action="margins">'+icon(store.data.settings.margins?'check':'layout')+'<span>Mostrar guias de margem</span></button>'+
  '<button type="button" role="menuitem" data-action="custom-margins">'+icon('settings')+'<span>Margens personalizadas…</span></button></div>';
 const button=get('#margin-button'),box=button.getBoundingClientRect();
 menu.hidden=false;
 menu.style.left=Math.max(8,Math.min(box.left,innerWidth-menu.offsetWidth-8))+'px';
 menu.style.top=(box.bottom+6)+'px';
 menu.style.maxHeight=Math.max(200,innerHeight-box.bottom-18)+'px';
 ui.marginMenuOpen=true;
 button.setAttribute('aria-expanded','true');
 (menu.querySelector('.margin-item.active')||menu.querySelector('button'))?.focus();
}
export function closeMarginMenu(){
 ui.marginMenuOpen=false;
 get('#margin-menu').hidden=true;
 get('#margin-button')?.setAttribute('aria-expanded','false');
}
export function marginsForm(){
 const d=doc(),m=resolveMargins(d,templateOf(d));
 const field=(name,text,value)=>label(text,input(name,(Math.round(value*10)/100).toLocaleString('pt-BR',{maximumFractionDigits:2}),'text','inputmode="decimal" pattern="[0-9]+([,.][0-9]{1,2})?" required'));
 return '<form id="margins-form"><p class="hint">Valores em centímetros. As margens valem para todas as páginas desta avaliação.</p>'+
  '<div class="field-grid">'+field('top','Superior',m.top)+field('bottom','Inferior',m.bottom)+field('left','Esquerda (interna)',m.left)+field('right','Direita (externa)',m.right)+'</div>'+
  '<label class="check-field"><input type="checkbox" name="mirror" '+(m.mirror?'checked':'')+'><span>Margens espelhadas para impressão frente e verso: a interna fica do lado da encadernação</span></label>'+
  '<p class="warning" role="status"></p><button class="primary">Aplicar</button></form>';
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initMarginMenu(){
 document.addEventListener('keydown',e=>{
  if(!ui.marginMenuOpen)return;
  if(e.key==='Escape'){closeMarginMenu();get('#margin-button')?.focus();return;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   const items=[...get('#margin-menu').querySelectorAll('button')];
   const i=items.indexOf(document.activeElement);
   items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();
   e.preventDefault();
  }
 });
 window.addEventListener('resize',()=>{if(ui.marginMenuOpen)closeMarginMenu();});
}
