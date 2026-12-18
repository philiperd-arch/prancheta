// Sincronização do corretor com a conta online (tabela corretor_items, separada das avaliações).
// Cada turma e cada prova (com as notas) é uma parte; quando o celular e o computador mudam a
// mesma parte, as alterações são juntadas aluno a aluno (merge3 do editor).
import {merge3} from '../sync.js';

const json=v=>v===undefined?undefined:JSON.stringify(v);

export function splitDb(db){
 const parts=new Map();
 for(const c of db.classes||[])parts.set('class:'+c.id,c);
 for(const [id,e] of Object.entries(db.exams||{}))parts.set('exam:'+id,e);
 return parts;
}
export function applyDb(db,changes){
 db.classes??=[];db.exams??={};
 for(const [key,value] of changes){
  if(key.startsWith('class:')){
   const id=key.slice(6),i=db.classes.findIndex(c=>c.id===id);
   if(value===undefined){if(i>=0)db.classes.splice(i,1);}
   else if(i>=0)db.classes[i]=value;else db.classes.push(value);
  }else if(key.startsWith('exam:')){
   const id=key.slice(5);
   if(value===undefined)delete db.exams[id];else db.exams[id]=value;
  }
 }
 if(db.classId&&!db.classes.some(c=>c.id===db.classId))db.classId=db.classes[0]?.id||null;
 if(!db.classId&&db.classes[0])db.classId=db.classes[0].id;
 return db;
}

// base: Map key → {version,json} (última versão combinada com o servidor).
export function createCorretorSync({client,getDb,changed,loadBase,saveBase,onStatus=()=>{}}){
 let base=null,running=false,again=false,timer=null,lastSync=null,lastError=null;
 async function cycle(){
  base??=new Map(loadBase()||[]);
  const list=await client.list();
  const meta=new Map(list.map(r=>[r.key,r]));
  const db=getDb();
  const parts=splitDb(db),changes=new Map();
  const stale=list.filter(r=>base.get(r.key)?.version!==r.version).map(r=>r.key);
  for(const row of stale.length?await client.fetch(stale):[]){
   const b=base.get(row.key),local=parts.get(row.key);
   let value=row.data;
   if(local!==undefined&&json(local)!==(b?.json??json(row.data)))value=merge3(b?JSON.parse(b.json):undefined,local,row.data);
   changes.set(row.key,value);
   base.set(row.key,{version:row.version,json:json(row.data)});
  }
  for(const [key,b] of [...base]){
   if(meta.has(key))continue;// apagado no servidor (por exemplo, no outro aparelho)
   const local=parts.get(key);
   if(local===undefined||json(local)===b.json)changes.set(key,undefined);
   base.delete(key);
  }
  if(changes.size){applyDb(db,changes);changed();}
  for(const [key,value] of splitDb(db)){
   const b=base.get(key),j=json(value);
   if(b&&b.json===j)continue;
   if(!b){
    if(meta.has(key)&&!stale.includes(key)){again=true;continue;}
    const row=await client.insert(key,value).catch(e=>{if(e.status===409){again=true;return null;}throw e;});
    if(row)base.set(key,{version:row.version,json:j});
   }else{
    const row=await client.update(key,value,b.version);
    if(row)base.set(key,{version:row.version,json:j});else again=true;
   }
  }
  const now=splitDb(db);
  for(const [key,b] of [...base]){
   if(now.has(key))continue;
   const row=await client.remove(key,b.version);
   base.delete(key);
   if(!row)again=true;
  }
  saveBase([...base]);
 }
 async function run(){
  if(running){again=true;return;}
  running=true;onStatus('syncing');
  try{
   let n=0;
   do{again=false;await cycle();}while(again&&++n<4);
   lastError=null;lastSync=new Date();onStatus('synced');
  }catch(e){lastError=e;onStatus('error',e);}
  finally{running=false;}
 }
 return {
  run,
  schedule(delay=1500){clearTimeout(timer);timer=setTimeout(run,delay);},
  reset(){base=new Map();saveBase([]);},
  get lastSync(){return lastSync;},
  get lastError(){return lastError;},
  get busy(){return running;}
 };
}
