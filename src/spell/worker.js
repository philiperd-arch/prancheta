// Carrega o dicionário e verifica as palavras fora da página, para a digitação não travar.
import {createSpeller} from './engine.js';
const CACHE='prancheta-dicionario-1';
// Guarda o dicionário no aparelho: só baixa na primeira vez.
async function file(url){
 let store=null;try{store=await caches.open(CACHE);const hit=await store.match(url);if(hit)return hit.text();}catch{}
 const r=await fetch(url);if(!r.ok)throw Error('dicionário não encontrado');
 try{await store?.put(url,r.clone());}catch{}
 return r.text();
}
let speller=null;
self.onmessage=async({data})=>{
 const {id,type}=data;
 try{
  if(type==='load')speller??=file(data.aff).then(async aff=>createSpeller(aff,await file(data.dic)));
  const s=await speller;
  postMessage({id,result:type==='check'?data.words.map(w=>s.check(w)):type==='suggest'?s.suggest(data.word):true});
 }catch(e){if(type==='load')speller=null;postMessage({id,error:e.message});}
};
