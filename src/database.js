import {EMBED} from './embed.js';
const database=EMBED?null:new Promise((resolve,reject)=>{
 const request=indexedDB.open('prancheta-editor',1);
 request.onupgradeneeded=()=>request.result.createObjectStore('workspace');
 request.onsuccess=()=>resolve(request.result);
 request.onerror=()=>reject(request.error);
});
export async function load(name='current'){
 if(EMBED)return undefined;
 const db=await database;
 return new Promise((resolve,reject)=>{
  const request=db.transaction('workspace').objectStore('workspace').get(name);
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
 });
}
export async function save(state,name='current'){
 if(EMBED)return;
 const db=await database;
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('workspace','readwrite');
  tx.objectStore('workspace').put(state,name);
  tx.oncomplete=resolve;
  tx.onabort=tx.onerror=()=>reject(tx.error);
 });
}