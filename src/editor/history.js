// Histórico de versões neste navegador.
import {deviceText} from './touch-text.js';
import {ZONE} from '../clock.js';
import {button,client,dialog,doc,get,store,ui} from './core.js';
import {id} from '../models.js';
import {esc} from '../render.js';
import {load as loadStored,save as saveStored} from '../database.js';
import {paintStatus} from './account.js';
import {render,show} from './sheet.js';
import {finishInline} from './inline-edit.js';
import {shortName} from './comments.js';

// ---- Histórico de versões ----
// Neste navegador: uma cópia de cada avaliação a cada 10 minutos de trabalho (até 40 por avaliação).
let localHistory=null;
async function loadLocalHistory(){if(!localHistory)localHistory=(await loadStored('history').catch(()=>null))||{};return localHistory;}
export async function snapshotLocal(){
 const d=doc();
 if(!d)return;
 const all=await loadLocalHistory();
 const list=all[d.id]||[];
 const json=JSON.stringify(d);
 const last=list[0];
 if(last&&(Date.now()-new Date(last.at)<600000||last.json===json))return;
 list.unshift({at:new Date().toISOString(),json,by:client?.user||''});
 all[d.id]=list.slice(0,40);
 saveStored(all,'history').catch(()=>{});
}
export async function showHistory(){
 if(ui.inline)finishInline({silent:true});
 const d=doc();
 show('Histórico de versões','<div class="history" id="history"><p class="hint">Carregando versões…</p></div>');
 dialog.dataset.view='history';
 const local=((await loadLocalHistory())[d.id]||[]).map((v,i)=>({source:'local',ref:String(i),at:v.at,by:v.by,summary:summarize(JSON.parse(v.json))}));
 let online=[],note='';
 if(client?.user){
  try{online=(await client.history('doc:'+d.id)).map(v=>({source:'online',ref:String(v.id),at:v.updated_at,by:v.updated_by}));}
  catch(e){note=e.status===404||e.code==='PGRST205'?'O histórico online ainda não foi ativado: rode de novo o arquivo supabase.sql no Supabase.':e.message;}
 }
 const all=[...online,...local].sort((a,b)=>new Date(b.at)-new Date(a.at));
 const when=iso=>new Date(iso).toLocaleString('pt-BR',{timeZone:ZONE,dateStyle:'medium',timeStyle:'short'});
 const box=get('#history');
 if(!box)return;
 box.innerHTML='<p class="hint">Versões anteriores de “'+esc(d.title)+'”. Restaurar substitui a avaliação atual ('+deviceText('dá para desfazer com Ctrl+Z')+'); “Como cópia” cria uma avaliação nova.</p>'+
  (note?'<p class="warning">'+esc(note)+'</p>':'')+
  (all.length?'<ul>'+all.map(v=>'<li><div><b>'+esc(when(v.at))+'</b><small>'+(v.source==='online'?'online'+(v.by?' · '+esc(shortName(v.by)):''):'neste navegador')+(v.summary?' · '+esc(v.summary):'')+'</small></div><div class="h-actions">'+
   button('history-restore',null,'Restaurar','class="mini" data-source="'+v.source+'" data-ref="'+esc(v.ref)+'"')+button('history-copy',null,'Como cópia','class="mini" data-source="'+v.source+'" data-ref="'+esc(v.ref)+'"')+'</div></li>').join('')+'</ul>':'<p class="hint">Ainda não há versões anteriores. Elas são guardadas automaticamente enquanto você trabalha (no máximo uma a cada 10 minutos).</p>');
}
function summarize(d){
 const n=(d.items||[]).filter(i=>i.kind==='question').length;
 return n+(n===1?' questão':' questões');
}
export async function restoreVersion(source,ref,asCopy){
 let data=null;
 try{
  if(source==='local')data=JSON.parse((await loadLocalHistory())[doc().id][Number(ref)].json);
  else data=await client.historyVersion(ref);
 }catch(e){alert('Não foi possível abrir essa versão: '+e.message);return;}
 if(!data)return;
 const current=doc();
 if(asCopy){
  const copy={...structuredClone(data),id:id(),title:(data.title||'Avaliação')+' (versão anterior)'};
  store.change(s=>{s.docs.push(copy);s.active=copy.id;});
  ui.selected=null;dialog.close();render();
  ui.notice='Versão aberta como cópia: “'+copy.title+'”.';paintStatus();
  return;
 }
 if(!confirm('Substituir a avaliação atual por esta versão?\n\n'+deviceText('Dá para desfazer com Ctrl+Z.')))return;
 snapshotLocal();
 store.change(s=>{const i=s.docs.findIndex(x=>x.id===current.id);if(i>=0)s.docs[i]={...structuredClone(data),id:current.id};});
 ui.selected=null;dialog.close();render();
 ui.notice='Versão restaurada.';paintStatus();
}
