// Imagem selecionada: tamanho, alças e corte.
import {get,pages,store,ui} from './core.js';
import {block} from '../models.js';
import {esc,imageFrame} from '../render.js';
import {icon} from '../icons.js';
import {letters} from '../services.js';
import {render} from './sheet.js';
import {inlineItem} from './inline-edit.js';
import {markBlock,mutateItem} from './selection.js';
import {paintRibbon,ribbonButton} from './ribbon.js';

// ---- Imagem: largura, altura e corte ----
// O tamanho guardado é a largura (% da largura do texto) e heightScale (1 = proporção original).
// O corte (cropTop/Right/Bottom/Left em % da imagem original) remove de fato a área cortada.
const CSS_CM=96/2.54;
export const pageScale=el=>{const sheet=el.closest('.sheet')||el;return sheet.getBoundingClientRect().width/(sheet.offsetWidth||1)||1;};
// Onde está a imagem selecionada: um bloco do enunciado ({stmt}) ou de uma alternativa ({o,b}).
export const imageKey=()=>ui.inline?.optImage?'o'+ui.inline.optImage.o+':'+ui.inline.optImage.b:ui.inline?.block!=null?'s'+ui.inline.block:null;
const blockAt=(q,at)=>at?.stmt!=null?q.statement?.[at.stmt]:q.options?.[at?.o]?.content?.[at?.b];
export const currentImage=()=>{
 const it=inlineItem();
 if(it?.kind!=='question')return null;
 const at=ui.inline.optImage?{o:ui.inline.optImage.o,b:ui.inline.optImage.b}:ui.inline.block!=null?{stmt:ui.inline.block}:null;
 const b=at&&blockAt(it,at);
 if(b?.type!=='image')return null;
 const sel=at.stmt!=null?'.statement[data-stmt="'+at.stmt+'"]':'.answer-option[data-option="'+at.o+'"] .option-block[data-opt-block="'+at.b+'"]';
 const pic=pages.querySelector('[data-item="'+CSS.escape(ui.inline.id)+'"] '+sel+' .asset-picture');
 return {it,at,b,pic,asset:store.data.assets.find(a=>a.id===b.assetId)};
};
// Remove a imagem da alternativa selecionada (Delete ou botão na faixa).
export function removeOptionImage(){
 const cur=currentImage();
 if(!cur||cur.at.stmt!=null)return false;
 const {o,b}=cur.at;
 ui.inline.optImage=null;
 mutateItem(q=>{q.options[o]?.content.splice(b,1);if(!q.options[o].content.some(x=>x.type==='text'))q.options[o].content.unshift(block('text',''));},null);
 ui.notice='Imagem da alternativa '+letters(o)+' removida. Ctrl+Z desfaz.';
 return true;
}
// Imagens antigas não guardavam o tamanho original: lê da própria <img>.
export const naturalSize=(asset,pic)=>{
 if(asset?.width&&asset?.height)return {width:asset.width,height:asset.height};
 const img=pic?.querySelector('img');
 return img?.naturalWidth?{width:img.naturalWidth,height:img.naturalHeight}:null;
};
export const cropFractions=b=>{
 const f=n=>Math.max(0,Math.min(90,Number(n)||0))/100;
 let t=f(b.cropTop),r=f(b.cropRight),bo=f(b.cropBottom),l=f(b.cropLeft);
 if(l+r>.9)r=Math.max(0,.9-l);
 if(t+bo>.9)bo=Math.max(0,.9-t);
 return {t,r,b:bo,l};
};
export function mutateImage(at,edit,size){
 mutateItem((q,s)=>{
  const b=blockAt(q,at);if(!b)return;
  edit(b);
  const a=s.assets.find(a=>a.id===b.assetId);
  if(a&&size&&!(a.width&&a.height)){a.width=size.width;a.height=size.height;}
 },null);
}
export function paintImageSize(){
 // Os campos da faixa e os do painel da direita mostram o mesmo tamanho.
 const fields=['rb','bp'].flatMap(p=>[[get('#'+p+'-img-w'),'width'],[get('#'+p+'-img-h'),'height']]).filter(([el])=>el);
 if(!fields.length)return;
 const cur=currentImage();
 const box=cur?.pic?.querySelector('.crop');
 if(!box)return;
 const k=pageScale(box),r=box.getBoundingClientRect();
 for(const [el,side] of fields)if(document.activeElement!==el)el.value=(r[side]/k/CSS_CM).toFixed(2).replace('.',',');
}
export const readCm=v=>Number(String(v).replace(',','.'));
// Caixa de Largura/Altura da barra (em cm, como no Word).
export function setImageSize(dim,cm){
 const cur=currentImage();
 const box=cur?.pic?.querySelector('.crop');
 if(!cur||!box||!(cm>0))return paintImageSize();
 const size=naturalSize(cur.asset,cur.pic);
 const k=pageScale(box),r=box.getBoundingClientRect();
 const W=r.width/k,H=r.height/k,avail=cur.pic.parentElement.getBoundingClientRect().width/k;
 const lock=cur.b.lockRatio!==false,px=cm*CSS_CM,stretch=Number(cur.b.heightScale)||1;
 let newW=W,newStretch=stretch;
 if(dim==='w'){newW=px;if(!lock)newStretch=stretch*W/px;}
 else{if(lock)newW=W*px/H;else newStretch=stretch*px/H;}
 const percent=Math.max(5,Math.min(100,newW/avail*100));
 if(percent!==newW/avail*100&&lock&&dim==='h')ui.notice='A imagem não pode passar da largura do texto.';
 mutateImage(cur.at,b=>{b.widthPercent=Math.round(percent*10)/10;b.heightScale=Math.max(.1,Math.min(10,newStretch));if(b.heightScale===1)delete b.heightScale;},size);
}
// Ferramenta Cortar: mostra a imagem inteira, com a parte cortada esmaecida, e alças pretas para ajustar.
export function toggleCrop(on=!ui.cropMode){
 const cur=currentImage();
 if(on&&cur?.pic){
  const size=naturalSize(cur.asset,cur.pic);
  if(!size){ui.notice='Aguarde a imagem carregar para cortar.';render();return;}
  ui.cropMode={id:ui.inline.id,key:imageKey(),size,crop:cropFractions(cur.b)};
  markBlock();paintRibbon();
 }else if(ui.cropMode)applyCrop();
}
export function startCropView(pic){
 const cur=currentImage();if(!cur)return;
 const {t,r,b,l}=ui.cropMode.crop,fw0=1-cropFractions(cur.b).l-cropFractions(cur.b).r;
 const size=ui.cropMode.size,stretch=Number(cur.b.heightScale)||1;
 // Largura da imagem inteira, mantendo a escala atual da parte visível.
 ui.cropMode.fullPercent=100/fw0;
 ui.cropMode.base={...cropFractions(cur.b)};
 const ratio=size.height/size.width*stretch;
 const frame=pic.querySelector('.crop');
 frame.style.visibility='hidden';
 const stage=document.createElement('div');
 stage.className='crop-stage';
 stage.style.cssText='width:'+(100/fw0)+'%;aspect-ratio:1 / '+ratio+';left:'+(-ui.cropMode.base.l/fw0*100)+'%;top:0';
 const src=esc(pic.querySelector('img')?.src||''),filter=cur.b.gray?' style="filter:grayscale(1)"':'';
 stage.innerHTML='<img class="crop-dim" src="'+src+'" alt=""'+filter+'><img class="crop-lit" src="'+src+'" alt=""'+filter+'><div class="crop-box">'+['nw','n','ne','e','se','s','sw','w'].map(h=>'<span class="crop-handle c-'+h+'" data-c="'+h+'"></span>').join('')+'</div>';
 pic.classList.add('cropping');
 pic.append(stage);
 // Alinha verticalmente: o topo visível continua no mesmo lugar.
 const fh0=1-ui.cropMode.base.t-ui.cropMode.base.b;
 stage.style.top=(-ui.cropMode.base.t/fh0*frame.getBoundingClientRect().height/pageScale(pic))+'px';
 paintCropBox();
}
function paintCropBox(){
 const box=pages.querySelector('.crop-stage .crop-box');
 if(!box)return;
 const {t,r,b,l}=ui.cropMode.crop;
 Object.assign(box.style,{left:l*100+'%',top:t*100+'%',right:r*100+'%',bottom:b*100+'%'});
 const lit=box.parentElement.querySelector('.crop-lit');
 if(lit)lit.style.clipPath='inset('+[t,r,b,l].map(n=>n*100+'%').join(' ')+')';
}
function applyCrop(cancel=false){
 const mode=ui.cropMode;ui.cropMode=null;
 if(!mode)return;
 const cur=currentImage();
 if(cancel||!cur){markBlock();paintRibbon();return;}
 const {t,r,b,l}=mode.crop,base=mode.base;
 const same=['t','r','b','l'].every(k=>Math.abs(mode.crop[k]-base[k])<.001);
 if(same){markBlock();paintRibbon();return;}
 // Mantém a escala: a largura visível muda na mesma proporção do corte.
 const oldW=Number(cur.b.widthPercent)||70,fw0=1-base.l-base.r,fw=1-l-r;
 let percent=oldW*fw/fw0;
 if(percent>100)percent=100;
 const round=n=>Math.round(n*1000)/10;
 mutateImage(cur.at,x=>{
  x.cropTop=round(t);x.cropRight=round(r);x.cropBottom=round(b);x.cropLeft=round(l);
  x.widthPercent=Math.max(5,Math.round(percent*10)/10);
 },mode.size);
 ui.notice='Imagem cortada. Ctrl+Z desfaz.';
}
export const focusedSubitem=()=>{
 const f=document.activeElement;
 return f?.classList?.contains('inline-field')&&f.dataset.edit==='subitem'?Number(f.dataset.index):null;
};
export function insertGroup(enabled=true){
 const kinds=[['text','plus','Texto','Novo parágrafo de texto no enunciado'],['image','image','Imagem','Imagem do computador. Com o cursor numa alternativa, a figura entra na alternativa. Também dá para colar com Ctrl+V ou arrastar para a folha'],['table','table','Tabela','Tabela no enunciado'],['math','sigma','Equação','Equação numa linha própria, centralizada (ou no meio do texto)'],['support','notebook','Texto de apoio','Texto de apoio em caixa (trecho, notícia, situação-problema), logo depois do título "Questão N" (se já houver um, entra depois do bloco atual)']];
 return kinds.map(([type,ic,name,title])=>ribbonButton('rb-insert',icon(ic)+'<span>'+name+'</span>',type==='support'?title:title+' — entra depois do bloco atual','data-type="'+type+'"'+(enabled?'':' disabled'))).join('');
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initImageTools(){
 // Alças da imagem: cantos mudam o tamanho mantendo a proporção; laterais mudam só a largura; topo/base só a altura.
 pages.addEventListener('pointerdown',e=>{
  const handle=e.target.closest('.img-handle');
  if(!handle||!ui.inline)return;
  e.preventDefault();e.stopPropagation();
  const cur=currentImage();if(!cur?.pic)return;
  const {pic,at,b}=cur,size=naturalSize(cur.asset,pic);
  if(!size)return;
  // Garante a caixa exata (com proporção) para poder esticar.
  if(!pic.querySelector('.crop-exact')){
   pic.querySelector('.crop')?.remove();
   pic.insertAdjacentHTML('afterbegin',imageFrame(b,{...cur.asset,...size}));
  }
  const box=pic.querySelector('.crop'),k=pageScale(pic);
  const r0=box.getBoundingClientRect(),avail=pic.parentElement.getBoundingClientRect().width/k;
  const W=r0.width/k,H=r0.height/k,x0=e.clientX,y0=e.clientY,h=handle.dataset.h;
  const centered=pic.style.marginInline==='auto';
  const stretch=Number(b.heightScale)||1;
  let next=null;
  handle.setPointerCapture?.(e.pointerId);
  document.body.classList.add('img-resizing');
  const moveTo=ev=>{
   const dx=(ev.clientX-x0)/k*(h.includes('w')?-1:1)*(centered?2:1),dy=(ev.clientY-y0)/k*(h.includes('n')?-1:1);
   let w=W,ht=H;
   if(h.length===2){
    // Cantos: proporção mantida, segue o maior deslocamento.
    const sc=Math.max((W+dx)/W,(H+dy)/H);
    w=W*sc;ht=H*sc;
   }else if(h==='e'||h==='w')w=W+dx;
   else ht=H+dy;
   w=Math.max(avail*.05,Math.min(avail,w));ht=Math.max(8,ht);
   if(h.length===2)ht=w*H/W;
   next={percent:w/avail*100,stretch:stretch*(ht/H)/(w/W)};
   pic.style.width=next.percent+'%';
   box.style.aspectRatio=w+' / '+ht;
   handle.dataset.size=(w/CSS_CM).toFixed(1).replace('.',',')+' × '+(ht/CSS_CM).toFixed(1).replace('.',',')+' cm';
  };
  const stop=()=>{
   window.removeEventListener('pointermove',moveTo);
   window.removeEventListener('pointerup',stop);
   document.body.classList.remove('img-resizing');
   if(next)mutateImage(at,x=>{
    x.widthPercent=Math.round(next.percent*10)/10;
    const st=Math.max(.1,Math.min(10,next.stretch));
    if(Math.abs(st-1)<.005)delete x.heightScale;else x.heightScale=Math.round(st*1000)/1000;
   },size);
  };
  window.addEventListener('pointermove',moveTo);
  window.addEventListener('pointerup',stop);
 });
 pages.addEventListener('pointerdown',e=>{
  const handle=e.target.closest('.crop-handle');
  const stage=e.target.closest('.crop-stage');
  if(!ui.cropMode||!stage)return;
  e.preventDefault();e.stopPropagation();
  const rect=stage.getBoundingClientRect(),c0={...ui.cropMode.crop},x0=e.clientX,y0=e.clientY;
  const h=handle?.dataset.c||'move';
  const moveTo=ev=>{
   const dx=(ev.clientX-x0)/rect.width,dy=(ev.clientY-y0)/rect.height,c={...c0};
   const min=.05;
   if(h==='move'){
    const mx=Math.max(-c0.l,Math.min(c0.r,dx)),my=Math.max(-c0.t,Math.min(c0.b,dy));
    c.l=c0.l+mx;c.r=c0.r-mx;c.t=c0.t+my;c.b=c0.b-my;
   }else{
    if(h.includes('w'))c.l=Math.max(0,Math.min(1-c0.r-min,c0.l+dx));
    if(h.includes('e'))c.r=Math.max(0,Math.min(1-c0.l-min,c0.r-dx));
    if(h.includes('n'))c.t=Math.max(0,Math.min(1-c0.b-min,c0.t+dy));
    if(h.includes('s'))c.b=Math.max(0,Math.min(1-c0.t-min,c0.b-dy));
   }
   ui.cropMode.crop=c;paintCropBox();
  };
  const stop=()=>{window.removeEventListener('pointermove',moveTo);window.removeEventListener('pointerup',stop);};
  window.addEventListener('pointermove',moveTo);
  window.addEventListener('pointerup',stop);
 },true);
 document.addEventListener('keydown',e=>{
  if(!ui.cropMode)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();applyCrop(true);}
  else if(e.key==='Enter'){e.preventDefault();e.stopPropagation();applyCrop();}
 },true);
 // Clicar fora da imagem conclui o corte.
 document.addEventListener('pointerdown',e=>{
  if(ui.cropMode&&!e.target.closest('.crop-stage,#rb-crop,#ribbon'))applyCrop();
 },true);
}
