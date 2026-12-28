// Sincronização do espaço de trabalho com o banco online.
// O espaço é dividido em partes (uma por avaliação + banco de questões, imagens etc.).
// Cada parte tem uma versão no servidor; quando os dois lados mudam a mesma parte,
// as alterações são juntadas item a item (questões, blocos, alternativas) pelo ID.

export const SHARED=['bank','templates','assets','diagrams','disciplines','topics','trash','catalog','spelling'];
const json=v=>v===undefined?undefined:JSON.stringify(v);
const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const idList=a=>Array.isArray(a)&&a.every(x=>isObj(x)&&typeof x.id==='string');

export function split(data){
 const parts=new Map();
 for(const d of data.docs||[])parts.set('doc:'+d.id,d);
 for(const k of SHARED)if(data[k]!==undefined)parts.set(k,data[k]);
 return parts;
}

// Aplica partes ao espaço (valor undefined = apagar a parte).
export function applyParts(data,changes){
 data.docs??=[];
 for(const [key,value] of changes){
  if(key.startsWith('doc:')){
   const id=key.slice(4),i=data.docs.findIndex(d=>d.id===id);
   if(value===undefined){if(i>=0)data.docs.splice(i,1);}
   else if(i>=0)data.docs[i]=value;
   else data.docs.push(value);
  }else if(SHARED.includes(key)){
   if(value===undefined)delete data[key];else data[key]=value;
  }
 }
 if(data.docs.length&&!data.docs.some(d=>d.id===data.active))data.active=data.docs[0].id;
 return data;
}

// Junção de três vias: base = última versão sincronizada.
export function merge3(base,local,remote){
 const b=json(base),l=json(local),r=json(remote);
 if(l===r||r===b)return local;
 if(l===b)return remote;
 if(Array.isArray(local)&&Array.isArray(remote)){
  const old=Array.isArray(base)?base:[];
  if(idList(local)&&idList(remote)&&idList(old))return mergeById(old,local,remote);
  if(old.length===local.length&&old.length===remote.length)return local.map((x,i)=>merge3(old[i],x,remote[i]));
  return mergeList(old,local,remote);
 }
 if(isObj(local)&&isObj(remote)){
  const old=isObj(base)?base:{},out={};
  for(const k of new Set([...Object.keys(remote),...Object.keys(local)])){
   const v=merge3(old[k],local[k],remote[k]);
   if(v!==undefined)out[k]=v;
  }
  return out;
 }
 return local;// mesmo campo alterado dos dois lados: vale a alteração deste navegador
}

function mergeById(base,local,remote){
 const B=new Map(base.map(x=>[x.id,x])),L=new Map(local.map(x=>[x.id,x])),R=new Set(remote.map(x=>x.id));
 const out=[];
 for(const x of remote){
  if(L.has(x.id))out.push(merge3(B.get(x.id),L.get(x.id),x));
  else if(B.has(x.id)&&json(B.get(x.id))===json(x))continue;// apagado aqui e intocado lá
  else out.push(x);
 }
 local.forEach((x,i)=>{
  if(R.has(x.id))return;
  if(B.has(x.id)&&json(B.get(x.id))===json(x))return;// apagado lá e intocado aqui
  let pos=0;
  for(let j=i-1;j>=0;j--){const k=out.findIndex(o=>o.id===local[j].id);if(k>=0){pos=k+1;break;}}
  out.splice(pos,0,x);
 });
 // Se só este navegador mudou a ordem, mantém a ordem dele.
 const order=a=>a.map(x=>x.id).filter(id=>B.has(id)&&L.has(id)&&R.has(id)).join();
 if(order(local)!==order(base)&&order(remote)===order(base)){
  const at=new Map(local.map((x,i)=>[x.id,i]));
  const placed=out.filter(x=>at.has(x.id)).sort((a,b)=>at.get(a.id)-at.get(b.id));
  let p=0;
  return out.map(x=>at.has(x.id)?placed[p++]:x);
 }
 return out;
}

function mergeList(base,local,remote){
 const bs=new Set(base.map(json)),ls=new Set(local.map(json)),rs=new Set(remote.map(json));
 const out=remote.filter(x=>!(bs.has(json(x))&&!ls.has(json(x))));
 for(const x of local)if(!bs.has(json(x))&&!rs.has(json(x)))out.push(x);
 return out;
}

// Exemplo inicial (criado automaticamente em um navegador novo) não deve ir para o espaço compartilhado.
const VOLATILE=new Set(['id','sourceId','createdAt','updatedAt','correctOptionIds','active']);
const strip=v=>Array.isArray(v)?v.map(strip):isObj(v)?Object.fromEntries(Object.entries(v).filter(([k])=>!VOLATILE.has(k)).map(([k,x])=>[k,strip(x)])):v;
export const sameContent=(a,b)=>json(strip(a))===json(strip(b));

// Motor: lê/grava no servidor e aplica no espaço local.
export function createSync({client,getData,adopt,loadBase,saveBase,seed,onStatus=()=>{},onAuthLost=()=>{},onMeta=()=>{}}){
 let base=null,running=false,again=false,timer=null,lastError=null,lastSync=null;
 const meta=new Map();

 async function cycle(){
  if(!base)base=new Map(await loadBase()||[]);
  const first=base.size===0;
  const list=await client.list();
  meta.clear();
  for(const r of list)meta.set(r.key,r);
  onMeta(meta);
  let parts=split(getData());
  const snapshot=new Map([...parts].map(([k,v])=>[k,json(v)]));
  const changes=new Map(),nextBase=new Map(base);

  // Navegador novo entrando num espaço que já tem avaliações: descarta o exemplo inicial.
  if(first&&seed&&list.some(r=>r.key.startsWith('doc:'))){
   for(const [key,value] of parts){
    if(key.startsWith('doc:')&&seed.docs.some(s=>sameContent(s,value)))changes.set(key,undefined);
    if(key==='bank'&&Array.isArray(value)){
     const kept=value.filter(q=>!seed.bank.some(s=>sameContent(s,q)));
     if(kept.length!==value.length)changes.set(key,kept);
    }
   }
  }

  const stale=list.filter(r=>base.get(r.key)?.version!==r.version).map(r=>r.key);
  const rows=stale.length?await client.fetch(stale):[];
  for(const row of rows){
   const b=base.get(row.key);
   const local=changes.has(row.key)?changes.get(row.key):parts.get(row.key);
   let value=row.data;
   if(local!==undefined&&b&&json(local)!==b.json)value=merge3(JSON.parse(b.json),local,row.data);
   else if(local!==undefined&&!b&&json(local)!==json(row.data))value=merge3(undefined,local,row.data);
   changes.set(row.key,value);
   nextBase.set(row.key,{version:row.version,json:json(row.data)});
  }
  for(const [key,b] of base){
   if(meta.has(key))continue;// apagado no servidor
   const local=parts.get(key);
   if(local===undefined||json(local)===b.json)changes.set(key,undefined);
   nextBase.delete(key);
  }

  if(changes.size){
   adopt(data=>{
    // Ignora partes que a pessoa alterou enquanto a sincronização rodava (voltam no próximo ciclo).
    const now=split(data),apply=new Map();
    for(const [key,value] of changes){
     if(json(now.get(key))!==snapshot.get(key)){
      again=true;
      if(base.has(key))nextBase.set(key,base.get(key));else nextBase.delete(key);
      continue;
     }
     apply.set(key,value);
    }
    applyParts(data,apply);
   });
   parts=split(getData());
  }
  base=nextBase;

  for(const [key,value] of parts){
   const b=base.get(key),j=json(value);
   if(b&&b.json===j)continue;
   if(!b){
    if(meta.has(key)){again=true;continue;}
    const row=await client.insert(key,value).catch(e=>{if(e.status===409){again=true;return null;}throw e;});
    if(row)base.set(key,{version:row.version,json:j});
   }else{
    const row=await client.update(key,value,b.version);
    if(row)base.set(key,{version:row.version,json:j});else again=true;
   }
  }
  for(const [key,b] of [...base]){
   if(parts.has(key))continue;
   const row=await client.remove(key,b.version);
   base.delete(key);
   if(!row)again=true;
  }
  await saveBase([...base]);
 }

 async function run(){
  if(running){again=true;return;}
  running=true;
  onStatus('syncing');
  try{
   let n=0;
   do{again=false;await cycle();}while(again&&++n<4);
   lastError=null;lastSync=new Date();
   onStatus('synced');
  }catch(e){
   lastError=e;
   if(e.status===401)onAuthLost(e);
   onStatus('error',e);
  }finally{running=false;}
 }

 return {
  run,
  schedule(delay=1200){clearTimeout(timer);timer=setTimeout(run,delay);},
  async reset(){base=new Map();await saveBase([]);},
  get meta(){return meta;},
  get lastSync(){return lastSync;},
  get lastError(){return lastError;},
  get busy(){return running;}
 };
}
