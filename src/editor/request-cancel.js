// Cancelar pedidos: com mais de uma linha, a pessoa escolhe quais turmas; com uma só, basta confirmar.
// Também a lista do que já foi entregue, no fim da tela Editar pedido.
import {esc} from '../render.js';
import {isRecovery,orderedItems} from '../requests.js';
import {extraTitle} from '../extra-requests.js';
import {dropItems,itemsPatch,joinRequests} from '../request-group.js';
import {button,dialog,doc,ui} from './core.js';
import {classTags} from './class-tags.js';
import {countersOf} from './class-progress.js';
import {plural} from './exam-plan.js';
import {paintNav} from './outline.js';
import {show,TO_REQUESTS} from './sheet.js';
import {iconButton} from './tips.js';
import {loadRequests,missingOf,paintReceived,patchRequest,reqCache,showRequests} from './requests-dialog.js';

const rec=it=>isRecovery(it)?' <em class="ic-rec">Recuperação</em>':'';
const byIds=ids=>String(ids).split(',').map(id=>reqCache.requests.find(r=>r.id===id)).filter(Boolean);
const tags=it=>it.classes?.length?classTags(it.classes):'<span class="cp-none">Sem turma</span>';
let list=[];// pedidos da janela aberta
async function drop(ids){
 // A pessoa pode ter enviado com esta janela aberta: vale a situação de agora.
 await loadRequests();
 if(reqCache.error)throw Error(reqCache.error);
 list=list.map(r=>reqCache.requests.find(x=>x.id===r.id)).filter(r=>r?.status==='open');
 const gone=ids.filter(id=>!list.some(r=>r.items.some(it=>r.id+'/'+it.id===id))).length;
 if(gone)ui.centralMsg=(gone===1?'Uma das marcadas já tinha':gone+' das marcadas já tinham')+' sido entregue ou cancelada e não mudou.';
 for(const {request,items} of dropItems(list,ids))await patchRequest(request.id,itemsPatch(items));
 paintNav();paintReceived();showRequests();
}
export async function cancelRequest(ids){
 list=byIds(ids).filter(r=>r.status==='open');if(!list.length)return;
 const rows=joinRequests(list).flatMap(g=>g.items);
 if(rows.length<2){
  if(!confirm('Cancelar este pedido? A pessoa deixa de vê-lo no link dela.'))return;
  try{await drop(rows.map(x=>x.id));}catch(e){alert(e.message);}
  return;
 }
 const subjects=[...new Set(rows.map(x=>x.discipline||'Disciplina'))];
 const line=it=>{
  const [rid,...id]=it.id.split('/'),r=list.find(x=>x.id===rid),c=countersOf(r,r.items.find(x=>x.id===id.join('/'))),draft=Math.max(0,c.drafted-c.received);
  return '<label class="rc-row"><input type="checkbox" name="off" value="'+esc(it.id)+'"><span>'+(subjects.length>1?'<b>'+esc(it.discipline||'Disciplina')+'</b>':'')+tags(it)+rec(it)+'</span><small>'+esc([plural(Number(it.count)||1,'questão','questões'),draft&&draft+' em elaboração'].filter(Boolean).join(' · '))+'</small></label>';
 };
 show('Cancelar pedido','<div class="rc-list"><p class="hint">'+(subjects.length===1?'<b>'+esc(subjects[0])+'</b> · m':'M')+'arque o que não precisa mais. A pessoa deixa de ver no link dela. O que já foi entregue não muda.</p>'+
  '<label class="rc-row rc-all"><input type="checkbox" data-cancel-all><span>Todas</span></label>'+rows.map(line).join('')+
  '<p class="warning" role="status"></p><div class="account-actions">'+button('request-cancel-go','ban','Cancelar as marcadas','class="danger" disabled')+'</div></div>',TO_REQUESTS);
}
const boxes=()=>[...dialog.querySelectorAll('.rc-list [name="off"]')];
export async function cancelMarked(control){
 const ids=boxes().filter(b=>b.checked).map(b=>b.value);if(!ids.length)return;
 control.disabled=true;
 try{await drop(ids);}catch(e){dialog.querySelector('.rc-list .warning').textContent=e.message;control.disabled=false;}
}
export function initRequestCancel(){
 dialog.addEventListener('change',e=>{
  if(!e.target.closest('.rc-list'))return;
  const all=dialog.querySelector('[data-cancel-all]');
  if(e.target===all)for(const b of boxes())b.checked=all.checked;
  const n=boxes().filter(b=>b.checked).length;all.checked=n===boxes().length;all.indeterminate=n>0&&!all.checked;
  dialog.querySelector('[data-action=request-cancel-go]').disabled=!n;
 });
}
// Turmas do quadro que já entregaram e não têm nada em aberto: ver as questões e pedir mais.
export function deliveredList(requests){
 const key=it=>JSON.stringify([it.discipline||'',isRecovery(it),(it.classes||[]).map(c=>c.name).sort()]),open=new Set(requests.filter(r=>r.status==='open').flatMap(r=>r.items||[]).map(key));
 const rows=requests.filter(r=>r.status!=='open').map(r=>({r,items:orderedItems(r.items).filter(it=>r.status==='correction'||!open.has(key(it)))})).filter(x=>x.items.length);
 if(!rows.length)return '';
 return '<div class="rq-done"><b>Já entregues</b>'+rows.map(({r,items})=>{
  const id='data-id="'+esc(r.id)+'"',n=missingOf(r),ask=n?n===1?'Pedir a que falta':'Pedir as '+n+' que faltam':'Pedir mais questões';
  return '<div data-req="'+esc(r.id)+'"><span>'+items.map(it=>tags(it)+rec(it)).join(' ')+'<small>'+esc([extraTitle(items),r.status==='correction'?'correção pedida':n?n===1?'falta 1':'faltam '+n:''].filter(Boolean).join(' · '))+'</small></span><div class="ic-acts">'+
   (r.doc_id===doc().id?iconButton('request-review','eye',r.status==='submitted'?'Revisar questões':'Ver questões',id):'')+iconButton(n?'request-missing':'request-edit','plus',ask,id)+'</div></div>';
 }).join('')+'</div>';
}
