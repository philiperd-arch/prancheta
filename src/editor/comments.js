// Comentários nas questões (não saem na impressão).
import {ZONE} from '../clock.js';
import {app,button,client,get,pages,ui} from './core.js';
import {id} from '../models.js';
import {esc} from '../render.js';
import {mutate} from './sheet.js';
import {finishInline} from './inline-edit.js';
import {selectItem} from './selection.js';

// ---- Comentários nas questões (não saem na impressão) ----
const me=()=>client?.user||'Você';
export const shortName=email=>String(email||'').split('@')[0];
export function commentsSection(q){
 const list=q.comments||[];
 const open=list.filter(c=>!c.resolved).length;
 const when=iso=>new Date(iso).toLocaleString('pt-BR',{timeZone:ZONE,dateStyle:'short',timeStyle:'short'});
 return '<section class="comments" id="comments"><h3>Comentários'+(open?' <span class="count">'+open+'</span>':'')+'</h3>'+
  (list.length?'<ul>'+list.map(c=>'<li class="'+(c.resolved?'resolved':'')+'"><div class="c-head"><b>'+esc(shortName(c.author))+'</b><time>'+esc(when(c.at))+'</time></div><p>'+esc(c.text).replace(/\n/g,'<br>')+'</p><div class="c-actions">'+
   button('comment-resolve',null,c.resolved?'Reabrir':'Resolver','data-id="'+esc(c.id)+'" class="mini"')+(c.author===me()||!client?button('comment-delete',null,'Apagar','data-id="'+esc(c.id)+'" class="mini danger"'):'')+'</div></li>').join('')+'</ul>':'<p class="hint">Deixe um recado para quem for revisar esta questão. Os comentários não aparecem na prova impressa.</p>')+
  '<textarea id="comment-text" rows="2" placeholder="Escrever comentário…"></textarea>'+button('comment-add',null,'Comentar','class="mini primary"')+'</section>';
}
export function mutateComments(edit){
 const target=ui.selected;
 if(!target)return;
 const scroll=get('.inspector')?.scrollTop;
 mutate(d=>{const q=d.items.find(i=>i.id===target);if(q){q.comments=edit(q.comments||[]);if(!q.comments.length)delete q.comments;}});
 requestAnimationFrame(()=>{const box=get('.inspector');if(box&&scroll!=null)box.scrollTop=scroll;});
}
export function addComment(){
 const text=get('#comment-text')?.value.trim();
 if(!text)return;
 mutateComments(list=>[...list,{id:id(),author:me(),text,at:new Date().toISOString(),resolved:false}]);
 requestAnimationFrame(()=>get('#comments')?.scrollIntoView({block:'end'}));
}
export function openComments(itemId){
 if(ui.inline&&ui.inline.id!==itemId)finishInline({silent:true});
 selectItem(itemId);
 requestAnimationFrame(()=>{get('#comments')?.scrollIntoView({block:'center',behavior:'smooth'});get('#comment-text')?.focus({preventScroll:true});});
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initComments(){
 pages.addEventListener('click',e=>{
  const tag=e.target.closest('.comment-tag');
  if(tag){e.stopPropagation();openComments(tag.dataset.comments);}
 },true);
 app.addEventListener('keydown',e=>{
  if(e.target.id==='comment-text'&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();addComment();}
 });
}
