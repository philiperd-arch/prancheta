// Progresso dos pedidos, turma por turma: junta o pedido de origem e os adicionais, com o que já foi importado.
import {esc} from '../render.js';
import {isRecovery} from '../requests.js';
import {itemCounters,sumCounters} from '../simulado.js';
import {extrasOf} from '../extra-requests.js';
import {classTags} from './class-tags.js';
import {plural,twoBar} from './exam-plan.js';
import {inExam,reqCache,stateOfItem} from './requests-dialog.js';

// Contagem de uma linha. Questão rejeitada não conta como recebida. As que foram repostas por um pedido adicional contam só nele.
export function countersOf(r,it){
 const c=itemCounters(r,it,k=>inExam(r,k));
 if(c.received){const s=stateOfItem(r,it),n=extrasOf(reqCache.requests,r,it).replaces;c.requested=it.waived?s.valid:Math.max(s.valid,c.requested-n);c.received=c.drafted=Math.min(s.valid,c.requested);c.rejected=s.rejected;}
 return c;
}
const plain=v=>String(v||'').trim().toLowerCase(),names=it=>(it.classes||[]).map(c=>c.name).sort().join(', ');
// mine: pedidos em aberto de uma pessoa. Entram também os já entregues por ela na mesma prova e disciplina.
function classRows(mine){
 const key=(r,it)=>r.doc_id+'|'+plain(it.discipline),want=new Set(mine.flatMap(r=>(r.items||[]).map(it=>key(r,it)))),token=mine[0]?.invite_token,by=new Map();
 for(const r of reqCache.requests)if(r.invite_token===token&&r.status!=='cancelled')for(const it of r.items||[]){
  if(!want.has(key(r,it)))continue;
  const k=[key(r,it),isRecovery(it),names(it)].join('|');
  if(!by.has(k))by.set(k,{key:k,title:r.doc_title||'',it,list:[],requests:[]});
  const x=by.get(k);x.list.push(countersOf(r,it));if(!x.requests.includes(r))x.requests.push(r);
 }
 return [...by.values()].map(x=>({...x,c:sumCounters(x.list)})).sort((a,b)=>a.title.localeCompare(b.title,'pt-BR')||plain(a.it.discipline).localeCompare(plain(b.it.discipline),'pt-BR')||isRecovery(a.it)-isRecovery(b.it)||names(a.it).localeCompare(names(b.it),'pt-BR',{numeric:true}));
}
const draftOf=c=>Math.max(0,c.drafted-c.received),lackOf=c=>Math.max(0,c.requested-c.received-draftOf(c));
export const progressText=c=>{const wait=c.received-c.imported,d=draftOf(c),n=lackOf(c);return [c.imported&&plural(c.imported,'importada','importadas'),wait>0&&plural(wait,'recebida','recebidas'),d&&d+' em elaboração',n?(n===1?'falta 1':'faltam '+n):!d&&'completa',c.rejected&&plural(c.rejected,'rejeitada','rejeitadas'),c.gone&&plural(c.gone,'excluída da prova','excluídas da prova')].filter(Boolean).join(' · ');};
// Linhas do mesmo pedido em aberto ficam juntas. Uma turma que está em dois pedidos (o de antes e o adicional) junta os dois.
function byRequest(rows){
 const groups=[];
 for(const x of rows){
  const open=x.requests.filter(r=>['open','correction'].includes(r.status)),ids=new Set(open.length?open.map(r=>r.id):['done:'+x.requests.at(-1).id]);
  const same=groups.filter(g=>[...ids].some(k=>g.ids.has(k))),g=same[0]||{ids:new Set(),rows:[],requests:[]};
  if(!same.length)groups.push(g);
  for(const o of same.slice(1)){g.rows.push(...o.rows);g.requests.push(...o.requests);for(const k of o.ids)g.ids.add(k);groups.splice(groups.indexOf(o),1);}
  g.rows.push(x);g.requests.push(...x.requests);for(const k of ids)g.ids.add(k);
 }
 return groups.map(g=>({rows:rows.filter(x=>g.rows.includes(x)),requests:[...new Set(g.requests)]}));
}
// {total: barra do conjunto; list: um quadro por pedido, com os botões dele uma vez só e uma linha por turma}.
// acts(pedidos, número do quadro ou 0 se é o único, quantos prazos diferentes há).
export function progressHtml(mine,acts){
 const rows=classRows(mine),sum=sumCounters(rows.map(x=>x.c)),bar=(c,main)=>twoBar(c.received,draftOf(c),c.requested,main),heads=new Set(rows.map(x=>x.title)).size>1;
 const lines=list=>{let last='';return list.map(x=>{
  const head=[heads?x.title:'',x.it.discipline||'Disciplina'].filter(Boolean).join(' · '),where=[x.it.course,x.it.year].filter(Boolean).join(' · '),k=head+where+isRecovery(x.it),h=k===last?'':'<p class="cp-head"><b>'+esc(head)+'</b>'+(isRecovery(x.it)?' <em class="ic-rec">Recuperação</em>':'')+(where?'<small>'+esc(where)+'</small>':'')+'</p>';last=k;
  return h+'<div class="cp-row"><span class="cp-line">'+(x.it.classes?.length?classTags(x.it.classes):'<span class="cp-none">Sem turma</span>')+'<small>'+esc(progressText(x.c))+'</small><b>'+x.c.received+' / '+x.c.requested+'</b></span>'+bar(x.c)+'</div>';
 }).join('');};
 const groups=acts?byRequest(rows):[],dues=new Set(mine.map(r=>String(r.due||'').slice(0,10))).size;
 const list=groups.map((g,i)=>'<section class="cp-req">'+acts(g.requests,groups.length>1?i+1:0,dues)+lines(g.rows)+'</section>').join('');
 return {any:sum.received+draftOf(sum)>0,rows:rows.length,list,total:'<div class="cp-total"><div class="cp-line"><small>'+esc(progressText(sum))+'</small><b>'+sum.received+' / '+sum.requested+'</b></div>'+bar(sum,true)+'</div>'};
}
