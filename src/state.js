import {load,save} from './database.js';
import {clone,seed} from './models.js';

export async function openWorkspace(onSave,onChange=()=>{}){
 let data=await load()||seed();
 const previous=[],following=[];
 let pending=Promise.resolve();

 function persist(){
  const snapshot=clone(data);
  onSave('Salvando…');
  const write=pending.catch(()=>{}).then(()=>save(snapshot));
  pending=write;
  write.then(()=>onChange(),()=>{});
  write.then(()=>{if(pending===write)onSave('Salvo neste navegador');},()=>{
   if(pending===write)onSave('Falha ao salvar. Use Salvar para tentar novamente.');
  });
  return write;
 }

 return {
  get data(){return data;},
  get canUndo(){return previous.length>0;},
  get canRedo(){return following.length>0;},
  change(edit){
   const next=clone(data);
   edit(next);
   previous.push(data);
   if(previous.length>60)previous.shift();
   following.length=0;
   data=next;
   persist();
  },
  undo(){
   if(!previous.length)return;
   following.push(data);
   data=previous.pop();
   persist();
  },
  redo(){
   if(!following.length)return;
   previous.push(data);
   data=following.pop();
   persist();
  },
  // Alterações vindas de outro computador: entram sem passar pelo Desfazer.
  adopt(edit){
   const next=clone(data);
   edit(next);
   previous.length=0;
   following.length=0;
   data=next;
   persist();
  },
  persist
 };
}