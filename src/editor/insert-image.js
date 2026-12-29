// Editor ampliado: blocos do enunciado e entrada de imagens (arquivo, colar ou arrastar).
import {symbolTitle} from '../symbol-names.js';
import {app,doc,item,pages,store,ui} from './core.js';
import {block,id} from '../models.js';
import {shrinkImage} from '../shrink-image.js';
import {readImage} from '../image-import.js';
import {EMBED} from '../embed.js';
import {paintStatus} from './account.js';
import {render} from './sheet.js';
import {commitInline,finishInline} from './inline-edit.js';
import {currentStatementIndex} from './selection.js';

// ---- Editor ampliado de questão ----

// ---- Enunciado em blocos ----
export const statementTypes={text:'Texto',image:'Imagem',table:'Tabela',math:'Equação'};
export const symbols=['Ω','µ','Δ','°','±','√','π','≤','≥','≠','≈','→','·','×','∞','φ','θ','λ'];
export function formatBar(){
 const tool=(fmt,text,title,extra='')=>'<button type="button" class="fmt-btn'+extra+'" data-fmt="'+fmt+'" title="'+title+'" aria-label="'+title+'">'+text+'</button>';
 return '<div class="fmt-bar" role="toolbar" aria-label="Formatação do texto">'+
  tool('b','<b>B</b>','Negrito (Ctrl+B)')+tool('i','<i>I</i>','Itálico (Ctrl+I)')+tool('u','<u>U</u>','Sublinhado (Ctrl+U)')+
  '<span class="fmt-sep"></span>'+tool('sub','x<sub>2</sub>','Subscrito')+tool('sup','x<sup>2</sup>','Sobrescrito')+
  '<span class="fmt-sep"></span>'+tool('math','<i>ƒ</i>x','Equação',' fmt-wide')+
  '<span class="fmt-sep"></span><details class="fmt-more"><summary class="fmt-btn" title="Símbolos">Ω <span aria-hidden="true">▾</span></summary><div class="fmt-symbols">'+symbols.map(s=>'<button type="button" class="fmt-btn fmt-sym" data-insert="'+s+'" title="'+symbolTitle(s)+'">'+s+'</button>').join('')+'</div></details>'+
  '</div>';
}
export const statementDefaults={text:'',table:'Grandeza | Valor\nTensão | 220 V',math:'P = V \\cdot I'};
// ---- Imagens: arquivo, colar (Ctrl+V) ou arrastar ----
// Com uma questão só, ela vai para o servidor: a imagem entra reduzida (e sem SVG).
const importImage=async f=>EMBED?{id:id(),name:f.name,...await shrinkImage(f)}:readImage(f);
export async function insertImages(files,at,optionId=null){
 const documentId=doc().id,questionId=ui.selected;
 const images=files.filter(f=>/^image\/(png|jpeg|webp|svg\+xml)$/.test(f.type)||/\.(png|jpe?g|webp|svg)$/i.test(f.name||''));
 const showStatus=message=>{if(message){ui.notice=message;paintStatus();}};
 if(!images.length){showStatus('Use imagens PNG, JPG, WEBP ou SVG.');return false;}
 showStatus('Carregando '+(images.length===1?'a imagem':'as imagens')+'…');
 const results=await Promise.allSettled(images.map(f=>importImage(f.name?f:new File([f],'imagem-colada.png',{type:f.type}))));
 const assets=results.filter(r=>r.status==='fulfilled').map(r=>r.value);
 const exists=state=>state.docs.find(d=>d.id===documentId)?.items.find(q=>q.id===questionId);
 if(!exists(store.data))return false;
 if(assets.length){
  store.change(state=>{
   const q=exists(state);
   const made=assets.map(asset=>({...block('image'),assetId:asset.id,alt:asset.name==='imagem-colada.png'?'':asset.name,widthPercent:optionId?40:60,...(optionId?{alignment:'left'}:{})}));
   const opt=optionId&&q.options?.find(o=>o.id===optionId);
   // Alternativa com figura: a imagem entra depois do texto da alternativa.
   if(opt)opt.content.push(...made);
   else{
    const position=at==null?q.statement.length:Math.min(at,q.statement.length);
    q.statement.splice(position,0,...made);
   }
   state.assets.push(...assets);
   q.updatedAt=new Date().toISOString();
  });
  render({preserveInspector:doc().id!==documentId||ui.selected!==questionId});
 }
 if(/^Carregando a/.test(ui.notice)){ui.notice='';paintStatus();}
 showStatus(results.flatMap((r,i)=>r.status==='rejected'?[(images[i].name||'Imagem')+' — '+r.reason.message]:[]).join(' '));
 return assets.length===images.length;// todas entraram
}
// Imagem arrastada do computador para uma questão na folha.
function questionDropTarget(e){
 if(ui.preview||!e.dataTransfer?.types?.includes('Files'))return null;
 const node=e.target.closest?.('#pages [data-item]');
 const q=node&&doc().items.find(i=>i.id===node.dataset.item);
 return q?.kind==='question'?node:null;
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initInsertImage(){
 document.addEventListener('paste',e=>{
  const onSheet=e.target.closest?.('#pages .inline-field');
  if(!(e.target.closest?.('#properties[data-scope="item"]')||onSheet)||item()?.kind!=='question')return;
  const files=[...(e.clipboardData?.files||[])].filter(f=>f.type.startsWith('image/'));
  if(!files.length)return;
  e.preventDefault();
  if(onSheet?.dataset.edit==='option'){insertImages(files,null,onSheet.dataset.optionId);return;}
  const index=onSheet?currentStatementIndex():null;
  insertImages(files,index==null?null:index+1);
 });
 app.addEventListener('dragover',e=>{
  const form=e.target.closest('#properties[data-scope="item"]');
  if(!form||item()?.kind!=='question'||!e.dataTransfer.types.includes('Files'))return;
  e.preventDefault();e.dataTransfer.dropEffect='copy';
  form.classList.add('image-drop-active');
 });
 app.addEventListener('dragleave',e=>{
  const form=e.target.closest('#properties[data-scope="item"]');
  if(form&&!form.contains(e.relatedTarget))form.classList.remove('image-drop-active');
 });
 app.addEventListener('drop',e=>{
  const form=e.target.closest('#properties[data-scope="item"]');
  if(!form||item()?.kind!=='question'||!e.dataTransfer.files.length)return;
  e.preventDefault();
  form.classList.remove('image-drop-active');
  insertImages([...e.dataTransfer.files],null);
 });
 pages.addEventListener('dragover',e=>{
  const node=questionDropTarget(e);
  if(!node)return;
  e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='copy';
  for(const el of pages.querySelectorAll('.image-drop-active'))if(el!==node)el.classList.remove('image-drop-active');
  node.classList.add('image-drop-active');
  const opt=e.target.closest('.answer-option');
  for(const el of pages.querySelectorAll('.img-drop-target'))if(el!==opt)el.classList.remove('img-drop-target');
  opt?.classList.add('img-drop-target');
 },true);
 pages.addEventListener('dragleave',e=>{
  const node=e.target.closest?.('#pages [data-item]');
  if(node&&!node.contains(e.relatedTarget))node.classList.remove('image-drop-active');
 },true);
 pages.addEventListener('drop',e=>{
  const node=questionDropTarget(e);
  if(!node)return;
  e.preventDefault();e.stopPropagation();
  node.classList.remove('image-drop-active');
  for(const el of pages.querySelectorAll('.img-drop-target'))el.classList.remove('img-drop-target');
  const files=[...e.dataTransfer.files].filter(f=>f.type.startsWith('image/')||/\.(png|jpe?g|webp|svg)$/i.test(f.name));
  if(!files.length){ui.notice='Solte um arquivo de imagem (PNG, JPG, WEBP ou SVG).';paintStatus();return;}
  const st=e.target.closest('.statement[data-stmt]');
  const at=st?Number(st.dataset.stmt)+1:null;
  const optEl=e.target.closest('.answer-option');
  const dropQ=doc().items.find(i=>i.id===node.dataset.item);
  const optionId=optEl?dropQ?.options?.[Number(optEl.dataset.option)]?.id:null;
  if(ui.inline&&ui.inline.id!==node.dataset.item)finishInline({silent:true});
  if(ui.inline)commitInline();
  ui.selected=node.dataset.item;
  insertImages(files,at,optionId);
 },true);
}
