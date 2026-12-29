// Banco de questões.
import {deviceText} from './touch-text.js';
import {ZONE} from '../clock.js';
import {button,client,dialog,doc,get,store,ui} from './core.js';
import {format,id,score,types,freshItem} from '../models.js';
import {esc} from '../render.js';
import {insertAt,oneColumn} from '../document-models.js';
import {mutate,render,show} from './sheet.js';
import {paintStatus} from './account.js';
import {paintOutline} from './outline.js';
import {categoryById} from './categories.js';
import {plain} from './trash.js';
import {commitInline,finishInline} from './inline-edit.js';
import {goToItem} from './check-find.js';
import {itemLabel} from './reorder.js';

// ---- Banco de questões (compartilhado online junto com as avaliações) ----
export const bankText=q=>plain((q.statement||[]).filter(b=>b.type==='text').map(b=>b.content).join(' '));
let bankFilter={query:'',category:'',type:''};
// Banco de questões em lista (compacta) ou em quadro (cartões com enunciado e alternativas).
let bankView=(()=>{try{return localStorage.getItem('prancheta.bankView')==='grid'?'grid':'list';}catch{return 'list';}})();
const bankViewToggle=()=>'<div class="bank-view" role="radiogroup" aria-label="Visualização">'+[['list','Lista'],['grid','Quadro']].map(([k,n])=>'<button type="button" data-bank-view="'+k+'" class="'+(bankView===k?'on':'')+'" aria-pressed="'+(bankView===k)+'">'+n+'</button>').join('')+'</div>';
export function saveToBank(itemId){
 const q=doc().items.find(i=>i.id===itemId);
 if(!q||q.kind!=='question')return;
 if(ui.inline?.id===itemId)commitInline();
 const text=bankText(q);
 if((store.data.bank||[]).some(b=>bankText(b)===text&&text)){
  if(!confirm('Já existe uma questão com o mesmo enunciado no banco. Guardar outra cópia?'))return;
 }
 const copy=freshItem(q);
 const cat=q.categoryId?categoryById(doc(),q.categoryId):null;
 delete copy.categoryId;
 copy.bankMeta={savedAt:new Date().toISOString(),from:doc().title,by:client?.user||'',category:cat?{name:cat.name,color:cat.color}:null};
 store.change(s=>{s.bank??=[];s.bank.unshift(copy);});
 paintOutline();
 ui.notice=itemLabel(itemId)+' guardada no banco de questões.';paintStatus();
}
export function showBank(){
 if(ui.inline)finishInline({silent:true});
 const bank=store.data.bank||[];
 const cats=[...new Map(bank.filter(q=>q.bankMeta?.category).map(q=>[q.bankMeta.category.name,q.bankMeta.category])).values()];
 const usedTypes=[...new Set(bank.map(q=>q.type))];
 show('Banco de questões','<div class="bank" id="bank">'+
  '<div class="bank-filters"><input type="search" id="bank-query" placeholder="Buscar no enunciado e nas alternativas…" value="'+esc(bankFilter.query)+'">'+
  '<select id="bank-category"><option value="">Todas as categorias</option>'+cats.map(c=>'<option value="'+esc(c.name)+'"'+(bankFilter.category===c.name?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select>'+
  '<select id="bank-type"><option value="">Todos os tipos</option>'+usedTypes.map(t=>'<option value="'+t+'"'+(bankFilter.type===t?' selected':'')+'>'+esc(types[t]||t)+'</option>').join('')+'</select>'+bankViewToggle()+'</div>'+
  '<div class="bank-list'+(bankView==='grid'?' grid':'')+'" id="bank-list"></div>'+
  '<div class="account-actions"><span class="hint bank-hint">'+deviceText('Clique com o botão direito numa questão da prova e escolha')+' “Guardar no banco de questões”.</span>'+button('bank-insert-selected','plus','Inserir selecionadas','class="primary" disabled id="bank-insert-many"')+button('close',null,'Fechar')+'</div></div>');
 dialog.dataset.view='bank';
 paintBank();
 requestAnimationFrame(()=>get('#bank-query')?.focus());
}
export function paintBank(){
 const box=get('#bank-list');
 if(!box)return;
 const words=bankFilter.query.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/\s+/).filter(Boolean);
 const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const bank=(store.data.bank||[]).filter(q=>{
  if(bankFilter.category&&q.bankMeta?.category?.name!==bankFilter.category)return false;
  if(bankFilter.type&&q.type!==bankFilter.type)return false;
  const all=norm(bankText(q)+' '+(q.options||[]).map(o=>plain(o.content.map(b=>b.content).join(' '))).join(' '));
  return words.every(w=>all.includes(w));
 });
 const when=iso=>iso?new Date(iso).toLocaleDateString('pt-BR',{timeZone:ZONE}):'';
 box.innerHTML=bank.length?bank.map(q=>{
  const cat=q.bankMeta?.category;
  const right=(q.options||[]).flatMap((o,i)=>q.answer?.correctOptionIds?.includes(o.id)?['ABCDEFGH'[i]]:[]).join(', ');
  const text=bankText(q);
  if(bankView==='grid'){
   const opts=(q.options||[]).map((o,i)=>{const ok=q.answer?.correctOptionIds?.includes(o.id),t=plain(o.content.map(b=>b.content).join(' '));
    return '<li class="'+(ok?'ok':'')+'"><b>'+'ABCDEFGH'[i]+'</b>'+esc(t.slice(0,90))+(t.length>90?'…':'')+'</li>';}).join('');
   return '<label class="bank-card" style="--cat:'+esc(cat?.color||'#c9d6e0')+'"><div class="bank-card-head"><input type="checkbox" value="'+esc(q.id)+'"><small>'+(cat?esc(cat.name)+' · ':'')+esc(types[q.type]||'')+' · '+format(score(q))+' pts</small></div>'+
    '<p>'+esc(text.slice(0,320))+(text.length>320?'…':'')+'</p>'+(opts?'<ol>'+opts+'</ol>':'')+
    '<div class="bank-card-foot"><small>'+(q.bankMeta?.from?'de “'+esc(q.bankMeta.from)+'”':'')+(q.bankMeta?.savedAt?(q.bankMeta?.from?' · ':'')+when(q.bankMeta.savedAt):'')+'</small>'+
    '<div class="bank-actions">'+button('bank-insert','plus','Inserir','class="mini" data-id="'+esc(q.id)+'" title="Inserir na prova, depois da questão selecionada"')+button('bank-delete','trash','','class="mini danger" data-id="'+esc(q.id)+'" aria-label="Tirar do banco" title="Tirar do banco"')+'</div></div></label>';
  }
  return '<label class="bank-item"><input type="checkbox" value="'+esc(q.id)+'"><div class="bank-body"><p>'+esc(text.slice(0,220))+(text.length>220?'…':'')+'</p>'+
   '<small>'+(cat?'<span class="cat-dot" style="--cat:'+esc(cat.color||'#7d91a1')+';background:'+esc(cat.color||'#7d91a1')+'"></span>'+esc(cat.name)+' · ':'')+esc(types[q.type]||'')+' · '+format(score(q))+' pts'+(q.options?.length?' · '+q.options.length+' alternativas'+(right?' (gabarito '+right+')':''):'')+
   (q.bankMeta?.from?' · de “'+esc(q.bankMeta.from)+'”':'')+(q.bankMeta?.savedAt?' · '+when(q.bankMeta.savedAt):'')+'</small></div>'+
   '<div class="bank-actions">'+button('bank-insert','plus','Inserir','class="mini" data-id="'+esc(q.id)+'" title="Inserir na prova, depois da questão selecionada"')+button('bank-delete','trash','','class="mini danger" data-id="'+esc(q.id)+'" aria-label="Tirar do banco" title="Tirar do banco"')+'</div></label>';
 }).join(''):'<p class="hint">'+((store.data.bank||[]).length?'Nenhuma questão encontrada com esses filtros.':'O banco está vazio. '+deviceText('Para guardar uma questão, clique com o botão direito nela e escolha')+' “Guardar no banco de questões”.')+'</p>';
 updateBankButton();
}
function updateBankButton(){
 const n=dialog.querySelectorAll('.bank-list input[type=checkbox]:checked').length,btn=get('#bank-insert-many');
 if(btn){btn.disabled=!n;btn.querySelector('span').textContent=n?'Inserir '+n+(n===1?' questão':' questões'):'Inserir selecionadas';}
}
export function insertFromBank(ids){
 const entries=ids.map(i=>(store.data.bank||[]).find(q=>q.id===i)).filter(Boolean);
 if(!entries.length)return;
 dialog.close();
 if(ui.inline)finishInline({silent:true});
 const copies=entries.map(e=>{const c=freshItem(e);delete c.bankMeta;return {c,cat:e.bankMeta?.category};});
 const after=ui.selected;
 mutate(d=>{
  d.categories??=[];
  for(const {c,cat} of copies){
   if(!cat)continue;
   let found=d.categories.find(x=>x.name===cat.name);
   if(!found){found={id:id(),name:cat.name,color:cat.color};d.categories.push(found);}
   c.categoryId=found.id;
  }
  d.items.splice(insertAt(d.items,after),0,...oneColumn(d,copies.map(x=>x.c)));
 });
 ui.selected=copies.at(-1).c.id;
 render();
 ui.notice=copies.length+(copies.length===1?' questão inserida':' questões inseridas')+' do banco.';paintStatus();
 goToItem(copies[0].c.id);
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initBank(){
 get('#dialog').addEventListener('click',e=>{
  const b=e.target.closest('[data-bank-view]');if(!b)return;
  bankView=b.dataset.bankView;
  try{localStorage.setItem('prancheta.bankView',bankView);}catch{}
  // Mantém as questões já marcadas ao trocar de visualização.
  const checked=new Set([...dialog.querySelectorAll('#bank-list input[type=checkbox]:checked')].map(c=>c.value));
  dialog.querySelectorAll('[data-bank-view]').forEach(x=>{const on=x.dataset.bankView===bankView;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});
  get('#bank-list').classList.toggle('grid',bankView==='grid');
  paintBank();
  dialog.querySelectorAll('#bank-list input[type=checkbox]').forEach(c=>{c.checked=checked.has(c.value);});
  updateBankButton();
 });
 get('#dialog').addEventListener('input',e=>{
  if(!e.target.closest('#bank'))return;
  if(e.target.id==='bank-query')bankFilter.query=e.target.value;
  else if(e.target.id==='bank-category')bankFilter.category=e.target.value;
  else if(e.target.id==='bank-type')bankFilter.type=e.target.value;
  else if(e.target.type==='checkbox'){updateBankButton();return;}
  paintBank();
 });
}
