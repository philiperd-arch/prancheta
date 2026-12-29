// Copiar, recortar e colar questões e blocos.
import {freshItem} from '../models.js';
import {dialog,doc,store,ui} from './core.js';
import {looksLikeQuestions} from '../paste.js';
import {mutate,render} from './sheet.js';
import {paintStatus} from './account.js';
import {categoryById} from './categories.js';
import {askTrash} from './trash.js';
import {finishInline} from './inline-edit.js';
import {typingIn} from './shortcuts.js';
import {goToItem} from './check-find.js';
import {showPaste} from './paste-dialog.js';
import {itemLabel} from './reorder.js';
import {insertImages} from './insert-image.js';

// ---- Copiar, recortar e colar questões e blocos ----
const CLIP_TYPE='application/x-prancheta-item';
let itemClipboard=null;
let left=false;// saiu do editor depois de copiar: pode ter copiado outra coisa lá fora
function itemPayload(itemId){
 const it=doc().items.find(i=>i.id===itemId);
 if(!it||it.type==='answer-card')return null;
 const ids=new Set();
 const walk=blocks=>{for(const b of blocks||[])if(b.assetId)ids.add(b.assetId);};
 walk(it.statement);for(const o of it.options||[])walk(o.content);
 if(it.assetId)ids.add(it.assetId);
 const category=it.categoryId?categoryById(doc(),it.categoryId):null;
 return {kind:'prancheta-item',version:1,items:[structuredClone(it)],assets:store.data.assets.filter(a=>ids.has(a.id)),category:category?structuredClone(category):null};
}
const itemText=it=>{
 const strip=h=>String(h||'').replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').trim();
 if(it.kind!=='question')return strip(it.content);
 return [strip((it.statement||[]).filter(b=>b.type==='text').map(b=>b.content).join('\n')),...(it.options||[]).map((o,i)=>'ABCDEFGH'[i]+') '+strip(o.content.map(b=>b.content).join(' ')))].join('\n');
};
export function copyItem(itemId,clipboardData){
 const payload=itemPayload(itemId);
 if(!payload)return false;
 itemClipboard=payload;left=false;
 const text=itemText(payload.items[0]);
 if(clipboardData){clipboardData.setData('text/plain',text);clipboardData.setData(CLIP_TYPE,JSON.stringify(payload));}
 else navigator.clipboard?.writeText(text).catch(()=>{});
 return true;
}
function pastePayload(payload){
 if(!payload?.items?.length)return;
 if(ui.inline)finishInline({silent:true});
 const copies=payload.items.map(freshItem);
 const after=ui.selected;
 mutate((d,s)=>{
  // imagens que ainda não existem neste espaço de trabalho
  for(const a of payload.assets||[])if(!s.assets.some(x=>x.id===a.id))s.assets.push(structuredClone(a));
  // categoria: usa a desta avaliação com o mesmo nome, ou cria
  if(payload.category){
   d.categories??=[];
   let cat=d.categories.find(c=>c.id===payload.category.id)||d.categories.find(c=>c.name===payload.category.name);
   if(!cat){cat=structuredClone(payload.category);d.categories.push(cat);}
   for(const c of copies)if(c.categoryId)c.categoryId=cat.id;
  }else for(const c of copies)delete c.categoryId;
  const at=after?d.items.findIndex(i=>i.id===after):-1;
  d.items.splice(at<0?d.items.length:at+1,0,...copies);
 });
 ui.selected=copies[0].id;
 render();
 ui.notice=itemLabel(copies[0].id)+' colada.';paintStatus();
 goToItem(copies[0].id);
}
// Imagem copiada: entra no fim do enunciado da questão selecionada.
async function pasteImage(files){
 const target=ui.selected;
 if(doc().items.find(i=>i.id===target)?.kind!=='question'){ui.notice='Selecione uma questão para colar a imagem nela.';paintStatus();return;}
 if(await insertImages(files,null)){ui.notice='Imagem colada: '+itemLabel(target)+'.';paintStatus();}
}
// O que está copiado no aparelho. Sem permissão para ler, vem vazio.
async function readClipboard(){
 const found={text:'',images:[]};
 try{
  for(const c of await navigator.clipboard.read()){
   if(c.types.includes('text/plain'))found.text+=await (await c.getType('text/plain')).text();
   const type=c.types.find(t=>/^image\/(png|jpeg|webp)$/.test(t));
   if(type)found.images.push(new File([await c.getType(type)],'imagem-colada.png',{type}));
  }
 }catch{try{found.text||=await navigator.clipboard.readText();}catch{}}
 return found;
}
export async function pasteFromMenu(){
 if(itemClipboard&&!left){pastePayload(itemClipboard);return;}
 const {text,images}=await readClipboard();
 if(images.length&&!text.trim()){await pasteImage(images);return;}
 if(itemClipboard){pastePayload(itemClipboard);return;}
 if(text&&looksLikeQuestions(text)){showPaste(text);return;}
 ui.notice='Nada para colar: copie antes uma questão ou uma imagem.';paintStatus();
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initClipboard(){
 addEventListener('blur',()=>{left=true;});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)left=true;});
 document.addEventListener('copy',e=>{
  if(ui.preview||ui.inline||typingIn(e.target)||dialog.open)return;
  if(String(getSelection()||'').trim())return;// texto selecionado na página: cópia normal
  if(ui.selected&&copyItem(ui.selected,e.clipboardData)){e.preventDefault();ui.notice=itemLabel(ui.selected)+' copiada. Use Ctrl+V para colar depois da questão selecionada.';paintStatus();}
 });
 document.addEventListener('cut',e=>{
  if(ui.preview||ui.inline||typingIn(e.target)||dialog.open||!ui.selected)return;
  const target=ui.selected;
  if(copyItem(target,e.clipboardData)){e.preventDefault();askTrash(target,{silent:true});ui.notice=itemLabel(target)+' recortada. Use Ctrl+V para colar.';paintStatus();}
 });
 document.addEventListener('paste',e=>{
  if(e.defaultPrevented||ui.preview||ui.inline||typingIn(e.target)||dialog.open)return;
  const data=e.clipboardData;
  let payload=null;
  try{payload=JSON.parse(data.getData(CLIP_TYPE)||'null');}catch{}
  const text=data.getData('text/plain');
  if(!payload&&itemClipboard&&text===itemText(itemClipboard.items[0]))payload=itemClipboard;
  if(payload?.kind==='prancheta-item'){e.preventDefault();pastePayload(payload);return;}
  if(text&&looksLikeQuestions(text)){e.preventDefault();showPaste(text);return;}
  const images=[...data.files].filter(f=>f.type.startsWith('image/'));
  if(images.length&&!text.trim()){e.preventDefault();pasteImage(images);}
 });
}
