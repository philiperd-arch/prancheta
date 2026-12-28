// Conversa com o Worker do dicionário e guarda o resultado de cada palavra.
import {accepted,rareFix} from './words.js';
let worker=null,ready=null,next=0;
const waiting=new Map(),verdict=new Map();
const ask=(type,extra={})=>new Promise((ok,fail)=>{const id=++next;waiting.set(id,[ok,fail]);worker.postMessage({id,type,...extra});});
export function loadSpeller(){
 return ready??=(async()=>{
  worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
  worker.onmessage=({data})=>{const w=waiting.get(data.id);waiting.delete(data.id);if(w)data.error?w[1](Error(data.error)):w[0](data.result);};
  worker.onerror=e=>{for(const [,fail] of waiting.values())fail(Error(e.message||'falha ao carregar'));waiting.clear();};
  const url=n=>new URL('./dicionario/'+n,document.baseURI.split('#')[0]).href;
  await ask('load',{aff:url('pt-BR.aff.txt'),dic:url('pt-BR.dic.txt')});
 })().catch(e=>{worker?.terminate();worker=null;ready=null;throw e;});
}
// Descobre as palavras ainda não verificadas; depois, wrong(palavra) responde na hora.
export async function learn(words){
 const fresh=[...new Set(words)].filter(w=>!verdict.has(w)&&!accepted(w));
 if(!fresh.length)return;
 await loadSpeller();
 const list=await ask('check',{words:fresh});
 fresh.forEach((w,i)=>verdict.set(w,list[i]&&!rareFix(w)));
}
export const wrong=w=>verdict.get(w)===false;
const tips=new Map();
export async function suggestions(word){
 if(!tips.has(word)){const rare=rareFix(word);await loadSpeller();const list=await ask('suggest',{word});tips.set(word,rare?[rare,...list.filter(x=>x!==rare)].slice(0,4):list);}
 return tips.get(word);
}
