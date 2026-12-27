// Progresso dos pedidos, turma por turma: junta o pedido de origem e os adicionais, com o que já foi importado.
import {doc} from './core.js';
import {esc} from '../render.js';
import {isRecovery} from '../requests.js';
import {itemCounters,sumCounters} from '../simulado.js';
import {extrasOf} from '../extra-requests.js';
import {classTags} from './class-tags.js';
import {plural,twoBar} from './exam-plan.js';
import {reqCache,stateOfItem,stillInDoc} from './requests-dialog.js';

// Contagem de uma linha. As que foram repostas por um pedido adicional contam só nele.
export function countersOf(r,it){
 const c=itemCounters(r,it,k=>r.doc_id!==doc().id||stillInDoc(r,k));
 if(c.received){const s=stateOfItem(r,it),n=extrasOf(reqCache.requests,r,it).replaces;c.requested=Math.max(s.valid,c.requested-n);if(n)c.received=c.drafted=Math.min(c.received,c.requested);}
 return c;
}
const plain=v=>String(v||'').trim().toLowerCase(),names=it=>(it.classes||[]).map(c=>c.name).sort().join(', ');
// mine: pedidos em aberto de uma pessoa. Entram também os já entregues por ela na mesma prova e disciplina.
function classRows(mine){
 const key=(r,it)=>r.doc_id+'|'+plain(it.discipline),want=new Set(mine.flatMap(r=>(r.items||[]).map(it=>key(r,it)))),token=mine[0]?.invite_token,by=new Map();
 for(const r of reqCache.requests)if(r.invite_token===token&&r.status!=='cancelled')for(const it of r.items||[]){
  if(!want.has(key(r,it)))continue;
  const k=[key(r,it),isRecovery(it),names(it)].join('|');
  if(!by.has(k))by.set(k,{title:r.doc_title||'',it,list:[]});
  by.get(k).list.push(countersOf(r,it));
 }
 return [...by.values()].map(x=>({...x,c:sumCounters(x.list)})).sort((a,b)=>a.title.localeCompare(b.title,'pt-BR')||plain(a.it.discipline).localeCompare(plain(b.it.discipline),'pt-BR')||isRecovery(a.it)-isRecovery(b.it)||names(a.it).localeCompare(names(b.it),'pt-BR',{numeric:true}));
}
const draftOf=c=>Math.max(0,c.drafted-c.received),lackOf=c=>Math.max(0,c.requested-c.received-draftOf(c));
const detail=c=>{const wait=c.received-c.imported,d=draftOf(c),n=lackOf(c);return [c.imported&&plural(c.imported,'importada','importadas'),wait>0&&plural(wait,'recebida','recebidas'),d&&d+' em elaboração',n?(n===1?'falta 1':'faltam '+n):!d&&'completa'].filter(Boolean).join(' · ');};
// {total: barra do conjunto, sempre à vista; list: uma barra por turma, se houver mais de uma}.
export function progressHtml(mine){
 const rows=classRows(mine);if(!rows.length)return {total:'',list:'',any:false};
 const sum=sumCounters(rows.map(x=>x.c)),bar=(c,main)=>twoBar(c.received,draftOf(c),c.requested,main),heads=new Set(rows.map(x=>x.title)).size>1;
 let last='';
 const list=rows.map(x=>{
  const head=[heads?x.title:'',x.it.discipline||'Disciplina'].filter(Boolean).join(' · '),k=head+isRecovery(x.it),h=k===last?'':'<p class="cp-head"><b>'+esc(head)+'</b>'+(isRecovery(x.it)?' <em class="ic-rec">Recuperação</em>':'')+'</p>';last=k;
  return h+'<div class="cp-row"><div class="cp-line">'+(x.it.classes?.length?classTags(x.it.classes):'<span class="cp-none">Sem turma</span>')+'<small>'+esc(detail(x.c))+'</small><b>'+x.c.received+' / '+x.c.requested+'</b></div>'+bar(x.c)+'</div>';
 }).join('');
 return {any:sum.received+draftOf(sum)>0,list:rows.length>1?list:'',total:'<div class="cp-total"><div class="cp-line"><small>'+esc(detail(sum))+'</small><b>'+sum.received+' / '+sum.requested+'</b></div>'+bar(sum,true)+'</div>'};
}
