// Presença: quem está editando o quê.
import {client,doc,pages,ui} from './core.js';
import {esc} from '../render.js';
import {paintOutline} from './outline.js';
import {shortName} from './comments.js';

// ---- Presença: quem está editando o quê (online) ----
let presence=[],presenceOk=true,presenceSent='';
export function sendPresence(force=false){
 if(!client?.user||!presenceOk)return;
 const now=Math.floor(Date.now()/20000);
 const where=[doc()?.id||'',ui.inline?.id||'',now].join('|');
 if(!force&&where===presenceSent)return;
 presenceSent=where;
 client.setPresence(doc()?.id,ui.inline?.id||null).catch(e=>{if(e.status===404||e.code==='PGRST205')presenceOk=false;});
}
export async function pollPresence(){
 if(!client?.user||!presenceOk)return;
 try{
  const rows=await client.listPresence();
  const mine=client.user.toLowerCase();
  const next=rows.filter(r=>r.email&&r.email.toLowerCase()!==mine&&r.item_id&&Date.now()-new Date(r.updated_at)<90000);
  const changed=JSON.stringify(next.map(r=>[r.email,r.item_id]))!==JSON.stringify(presence.map(r=>[r.email,r.item_id]));
  presence=next;
  if(changed){paintOutline();paintPresence();}
 }catch(e){if(e.status===404||e.code==='PGRST205')presenceOk=false;}
}
const editingBy=itemId=>presence.filter(r=>r.item_id===itemId&&r.doc_id===doc()?.id).map(r=>shortName(r.email));
export function navBadges(q){
 const who=editingBy(q.id);
 const open=(q.comments||[]).filter(c=>!c.resolved).length;
 return (open?'<em class="nav-comments" title="'+open+(open===1?' comentário aberto':' comentários abertos')+'">💬'+open+'</em>':'')+
  (who.length?'<em class="nav-presence" title="'+esc(who.join(', '))+' editando agora">✎ '+esc(who[0])+'</em>':'');
}
export function paintPresence(){
 for(const el of pages.querySelectorAll('.comment-tag'))el.remove();
 if(!ui.preview)for(const q of doc().items){
  const open=(q.comments||[]).filter(c=>!c.resolved).length;
  if(!open)continue;
  const el=pages.querySelector('[data-item="'+CSS.escape(q.id)+'"]');
  el?.insertAdjacentHTML('beforeend','<button type="button" class="comment-tag" data-comments="'+esc(q.id)+'" title="Ver comentários">💬 '+open+'</button>');
 }
 for(const el of pages.querySelectorAll('.presence-tag'))el.remove();
 for(const el of pages.querySelectorAll('.sheet-item.others-editing'))el.classList.remove('others-editing');
 for(const r of presence){
  if(r.doc_id!==doc()?.id)continue;
  const el=pages.querySelector('[data-item="'+CSS.escape(r.item_id)+'"]');
  if(!el)continue;
  el.classList.add('others-editing');
  el.insertAdjacentHTML('beforeend','<span class="presence-tag" title="'+esc(r.email)+' está editando esta questão">✎ '+esc(shortName(r.email))+'</span>');
 }
}
