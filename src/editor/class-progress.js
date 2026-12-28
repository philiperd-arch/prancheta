// Progresso dos pedidos, turma por turma: junta o pedido de origem e os adicionais, com o que já foi importado.
import {esc} from '../render.js';
import {dateBR,isRecovery} from '../requests.js';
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
// Na linha da turma: o que já chegou está em "2 / 3" e na barra, então fica só o que falta saber.
const rowText=c=>progressText({...c,imported:0,received:Math.max(0,c.received-c.imported),requested:Math.max(0,c.requested-c.imported),drafted:Math.max(0,c.drafted-c.imported),gone:0});
const isOpen=r=>['open','correction'].includes(r.status),dueOf=r=>String(r.due||'').slice(0,10);
// Um quadro por disciplina (prova, curso e ano), mesmo que cada turma tenha o seu pedido. Um pedido com mais de uma
// disciplina junta as dele no mesmo quadro, para os botões não se repetirem.
function boxes(rows){
 const out=[];
 for(const x of rows){
  const ids=new Set([['d',x.title,x.it.discipline,x.it.course,x.it.year].map(plain).join('|'),...x.requests.filter(isOpen).map(r=>r.id)]);
  const same=out.filter(g=>[...ids].some(k=>g.ids.has(k))),g=same[0]||{ids:new Set(),rows:[]};
  if(!same.length)out.push(g);
  for(const o of same.slice(1)){g.rows.push(...o.rows);for(const k of o.ids)g.ids.add(k);out.splice(out.indexOf(o),1);}
  g.rows.push(x);for(const k of ids)g.ids.add(k);
 }
 return out.map(g=>{const own=rows.filter(x=>g.rows.includes(x));return {rows:own,requests:[...new Set(own.flatMap(x=>x.requests))]};});
}
// {total: barra do conjunto; list: um quadro por disciplina, com os botões no alto e uma linha por turma}.
// acts(pedidos): {top, row(linha)}, os botões do quadro e os de cada linha. due: prazo que o cartão já mostra; na linha só aparece
// o que for diferente dele ("sem prazo", só com os botões à vista).
export function progressHtml(mine,acts,due=''){
 const rows=classRows(mine),sum=sumCounters(rows.map(x=>x.c)),bar=(c,main)=>twoBar(c.received,draftOf(c),c.requested,main),heads=new Set(rows.map(x=>x.title)).size>1;
 const dues=x=>[...new Set(x.requests.filter(isOpen).map(dueOf))].filter(d=>d!==due);
 const said=x=>esc([rowText(x.c),x.requests.some(r=>r.status==='correction')&&'correção pedida',...dues(x).filter(Boolean).map(d=>'prazo '+dateBR(d).slice(0,5))].filter(Boolean).join(' · '))+(dues(x).includes('')?'<span class="cp-when"> · sem prazo</span>':'');
 const lines=(list,btns)=>{let last='',mode=false;
  // A turma já diz o curso e o ano; eles só aparecem se alguma linha estiver sem turma.
  const told=list.every(x=>x.it.classes?.length);return list.map(x=>{
  const head=[heads?x.title:'',x.it.discipline||'Disciplina'].filter(Boolean).join(' · '),where=[x.it.course,x.it.year].filter(Boolean).join(' · '),rec=isRecovery(x.it),k=head+'|'+where,em='<em class="ic-rec">Recuperação</em>';
  // A mesma disciplina não repete o nome: só marca onde começa a recuperação.
  const h=k!==last?'<p class="cp-head"><b>'+esc(head)+'</b>'+(rec?' '+em:'')+(where&&!told?'<small>'+esc(where)+'</small>':'')+'</p>':rec&&!mode?'<p class="cp-head cp-sub">'+em+'</p>':'';last=k;mode=rec;
  return h+'<div class="cp-row"><span class="cp-line">'+(x.it.classes?.length?classTags(x.it.classes):'<span class="cp-none">Sem turma</span>')+'<small>'+said(x)+'</small><b>'+x.c.received+' / '+x.c.requested+'</b></span>'+bar(x.c)+btns(x)+'</div>';
 }).join('');};
 const list=(acts?boxes(rows):[]).map(g=>{const a=acts(g.requests);return '<section class="cp-req">'+a.top+lines(g.rows,a.row)+'</section>';}).join('');
 return {any:sum.received+draftOf(sum)>0,rows:rows.length,list,total:'<div class="cp-total"><div class="cp-line"><small>'+esc(progressText(sum))+'</small><b>'+sum.received+' / '+sum.requested+'</b></div>'+bar(sum,true)+'</div>'};
}
