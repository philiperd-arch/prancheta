import DOMPurify from 'dompurify';
import {id} from './models.js';

export async function readImage(file){
 const type=file.type||({'png':'image/png','jpg':'image/jpeg','jpeg':'image/jpeg','webp':'image/webp','svg':'image/svg+xml'}[file.name.split('.').pop().toLowerCase()]);
 if(!['image/png','image/jpeg','image/webp','image/svg+xml'].includes(type)){
  throw Error('Use uma imagem PNG, JPEG, WebP ou SVG.');
 }
 const source=type==='image/svg+xml'
  ?new Blob([DOMPurify.sanitize(await file.text(),{
   USE_PROFILES:{svg:true,svgFilters:true},
   FORBID_ATTR:['href','xlink:href','style'],
   FORBID_TAGS:['style','foreignObject']
  })],{type}):file.slice(0,file.size,type);
 const url=await new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result);
  reader.onerror=()=>reject(Error('Não foi possível ler a imagem.'));
  reader.readAsDataURL(source);
 });
 const image=new Image();
 image.src=url;
 await image.decode().catch(()=>{throw Error('Não foi possível abrir a imagem.');});
 return {id:id(),name:file.name,url,width:image.naturalWidth||null,height:image.naturalHeight||null};
}
