// Avisar professores: quem ainda precisa ser avisado dos pedidos, quem já foi avisado e ainda não entregou, e os links de acesso.
// Todo aviso a professor sai daqui; a aba Questões pedidas cuida só das questões da prova aberta.
// Visual inspirado em projetos abertos: iniciais em círculo e aviso de lista vazia (tabler/tabler), etiquetas de
// situação e barra de envio dos marcados (satnaing/shadcn-admin). O desenho e o código são daqui.
import {SHIFTS} from '../linking.js';
import {button,client,dialog,doc,get,ui} from './core.js';
import {esc} from '../render.js';
import {icon} from '../icons.js';
import {dateBR,groupItems,inviteStatus,isRecovery} from '../requests.js';
import {dueNote,initials} from '../simulado.js';
import {show} from './sheet.js';
import {needLogin,pendingTeachers,plural,reqTabs} from './exam-plan.js';
import {loadRequests,reqCache,showInviteMail} from './requests-dialog.js';

const today=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-');};
const STATUS={sent:'Ainda não abriu o convite',accessed:'Abriu, não começou',editing:'Está escrevendo',expired:'Link vencido'};
const dueOf=r=>String(r.due||'').slice(0,10);
const isOn=g=>!ui.centralOff.has(g.invite.token);
const face=(name,tone)=>'<span class="ic-face '+tone+'" aria-hidden="true">'+esc(initials(name))+'</span>';
const pill=(tone,text)=>'<span class="ic-pill '+tone+'">'+esc(text)+'</span>';
// Uma linha por disciplina: as turmas do mesmo pedido ficam juntas, cada uma na cor do turno.
function requestLines(g){
 return g.requests.flatMap(r=>groupItems(r.items).map(x=>{
  const each=x.items.length>1?plural(Number(x.count)||1,'questão','questões')+' por turma':'';
  return '<li><div><b>'+esc(x.discipline||'Disciplina')+(isRecovery(x)?' <em class="ic-rec">Recuperação</em>':'')+'</b>'+
   (x.classes.length?'<span class="ic-classes">'+x.classes.map(c=>'<i class="'+(SHIFTS[c.shift]?esc(c.shift):'')+'"'+(SHIFTS[c.shift]?' title="'+SHIFTS[c.shift]+'"':'')+'>'+esc(c.name)+'</i>').join('')+'</span>':'')+
   '</div><span class="ic-count"><b>'+plural(x.total,'questão','questões')+'</b>'+(each?'<small>'+each+'</small>':'')+'</span>'+
   '<small class="ic-where">'+esc([x.course,x.year,r.doc_id!==doc().id||!x.course?r.doc_title:''].filter(Boolean).join(' · '))+'</small></li>';
 })).join('');
}
function pendingCard(g,open){
 const {invite:i}=g,again=!!i.sent_at;
 return '<article class="ic-card'+(isOn(g)?' on':'')+'"><label class="ic-who"><input type="checkbox" data-central="'+esc(i.token)+'"'+(isOn(g)?' checked':'')+'>'+face(i.name,'todo')+
  '<span class="ic-name"><b>'+esc(i.name)+'</b><small>'+esc(i.email)+'</small></span>'+
  '<span class="ic-tags">'+(again?pill('info','Pedido novo'):'')+pill('todo',plural(g.total,'questão','questões'))+'</span></label>'+
  '<details'+(open?' open':'')+'><summary>O que foi pedido</summary><ul>'+requestLines(g)+'</ul></details></article>';
}
// Já avisados: professor, situação, prazo mais próximo e quanto falta entregar.
function waitingList(groups){
 const busy=new Set(groups.map(g=>g.invite.token)),now=today();
 return reqCache.invites.filter(i=>i.active!==false&&i.sent_at&&!busy.has(i.token)).map(i=>{
  const mine=reqCache.requests.filter(r=>r.invite_token===i.token&&['open','correction'].includes(r.status));
  return {i,mine,total:mine.filter(r=>r.status==='open').flatMap(r=>r.items||[]).reduce((n,x)=>n+(Number(x.count)||0),0),due:mine.map(dueOf).filter(Boolean).sort()[0]||'',fix:mine.some(r=>r.status==='correction'),st:inviteStatus(i,reqCache.requests,now)};
 }).filter(x=>x.mine.length).sort((a,b)=>(a.due||'9')<(b.due||'9')?-1:(a.due||'9')>(b.due||'9')?1:a.i.name.localeCompare(b.i.name,'pt-BR'));
}
function waitingRow(x){
 const n=dueNote(x.due,today());
 return '<article class="ic-row">'+face(x.i.name,'wait')+'<div class="ic-name"><b>'+esc(x.i.name)+'</b><small>'+(x.total?plural(x.total,'questão pedida','questões pedidas')+' · ':'')+'avisado em '+dateBR(x.i.sent_at)+'</small></div>'+
  '<div class="ic-tags">'+(x.fix?pill('todo','Correção pedida'):'')+(STATUS[x.st]&&!(x.fix&&!x.total)?pill({sent:'todo',editing:'ok',expired:'late'}[x.st]||'info',STATUS[x.st]):'')+(n?pill(n.tone,n.text):'')+'</div>'+
  button('request-mail','mail','Avisar de novo','class="mini" data-token="'+esc(x.i.token)+'" title="Abrir a mensagem com o link para '+esc(x.i.name)+'"')+'</article>';
}
// Todas as pessoas já convidadas: validade do link, link novo e cancelar o acesso. Quem não está nas listas de cima pode receber o link de novo.
let linksOpen=false;
function linksBox(listed){
 const l=[...reqCache.invites].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));if(!l.length)return '';
 return '<details class="ic-links"'+(linksOpen?' open':'')+'><summary>Links de acesso ('+l.length+')</summary><p>Cada professor entra por um link só dele. Aqui você muda até quando o link vale, troca o link ou cancela o acesso.</p><div class="ic-list">'+l.map(i=>{
  const st=inviteStatus(i,reqCache.requests,today()),t=' data-token="'+esc(i.token)+'"';
  return '<div class="ic-link"><div class="ic-name"><b>'+esc(i.name)+'</b><small>'+esc(i.email)+(i.last_access_at?' · último acesso em '+dateBR(i.last_access_at):'')+'</small></div>'+
   (st==='revoked'?pill('late','Acesso cancelado')+button('invite-renew',null,'Reativar com link novo','class="mini primary"'+t):
    (st==='expired'?pill('late','Link vencido'):'')+'<label>Vale até<input type="date" value="'+esc(String(i.expires_at||'').slice(0,10))+'" data-exp="'+esc(i.token)+'"></label>'+
    (listed.has(i.token)?'':button('request-mail','mail','Enviar link','class="mini"'+t))+button('invite-renew',null,'Trocar link','class="mini" title="Gera um link novo; o antigo para de funcionar"'+t)+button('invite-revoke',null,'Cancelar acesso','class="mini danger"'+t))+'</div>';
 }).join('')+'</div></details>';
}
const heading=(tone,title,n,text)=>'<header class="ic-head '+tone+'"><h3>'+title+' <span>'+n+'</span></h3><p>'+text+'</p></header>';
export function showCentral(){
 if(needLogin())return;
 if(!reqCache.loaded&&!reqCache.error)loadRequests();
 if(!ui.centralOff)ui.centralOff=new Set();
 const msg=ui.centralMsg;ui.centralMsg='';
 const groups=pendingTeachers(),wait=waitingList(groups),dues=[...new Set(groups.flatMap(g=>g.requests).map(dueOf))];
 show('Pedidos de questões',reqTabs()+'<div class="central">'+(msg?'<p class="req-ok" role="status">'+esc(msg)+'</p>':'')+
  (reqCache.error?'<p class="warning">'+esc(reqCache.error)+'</p>':!reqCache.loaded?'<p class="hint">Carregando os pedidos…</p>':
  (groups.length?'<section>'+heading('todo','Falta avisar',groups.length,'Estes professores têm pedidos que ainda não foram enviados a eles. Marque quem você quer avisar agora.')+
   (groups.length>1?'<label class="ic-all"><input type="checkbox" data-central-all> Marcar todos</label>':'')+
   groups.map(g=>pendingCard(g,groups.length<=3)).join('')+
   '<div class="ic-send"><label>Prazo para entregar <small>(opcional)</small><input type="date" id="central-due" value="'+esc(dues.length===1?dues[0]:'')+'"></label>'+
    '<div class="ic-sum" role="status"></div>'+button('central-send','mail','Avisar','class="primary"')+
    '<p id="central-tip" data-mixed="'+(dues.length>1?1:'')+'"></p></div></section>':
   '<section class="ic-empty">'+icon('circleCheck')+'<b>'+(wait.length?'Todos os professores já foram avisados':'Nenhum convite para enviar')+'</b><p>'+(wait.length?'Quando você fizer um pedido novo, o professor aparece aqui.':'Faça um pedido na aba Questões pedidas e o professor aparece aqui, pronto para ser avisado.')+'</p></section>')+
  (wait.length?'<section>'+heading('wait','Aguardando as questões',wait.length,'Já foram avisados e ainda não entregaram. Quem tem o prazo mais próximo vem primeiro.')+'<div class="ic-list">'+wait.map(waitingRow).join('')+'</div></section>':'')+linksBox(new Set([...groups.map(g=>g.invite.token),...wait.map(x=>x.i.token)])))+
  '</div>');
 dialog.dataset.view='central';paintSend();
 const tabs=dialog.querySelector('.req-tabs'),tab=tabs?.querySelector('[aria-selected=true]');if(tab)tabs.scrollLeft=tab.offsetLeft-tabs.offsetLeft-12;// no celular as abas não cabem todas
}
// Marcou um professor ou mudou o prazo: só o resumo do envio muda, sem redesenhar a lista.
function paintSend(){
 const box=dialog.querySelector('.ic-send');if(!box)return;
 const groups=pendingTeachers(),on=groups.filter(isOn),all=dialog.querySelector('[data-central-all]'),due=box.querySelector('#central-due').value,tip=box.querySelector('#central-tip'),send=box.querySelector('[data-action=central-send]');
 for(const c of dialog.querySelectorAll('[data-central]')){c.checked=!ui.centralOff.has(c.dataset.central);c.closest('.ic-card').classList.toggle('on',c.checked);}
 if(all){all.checked=on.length===groups.length;all.indeterminate=on.length>0&&!all.checked;}
 box.querySelector('.ic-sum').innerHTML=on.length?'<b>'+plural(on.length,'professor','professores')+'</b> · <b>'+plural(on.reduce((n,g)=>n+g.total,0),'questão','questões')+'</b>':'Marque ao menos um professor';
 send.disabled=!on.length;send.lastChild.textContent=on.length>1?'Avisar '+on.length+' professores':'Avisar professor';
 const late=due&&due<today();tip.classList.toggle('late',!!late);
 tip.textContent=late?'Atenção: este prazo já passou.':(tip.dataset.mixed&&!due?'Os pedidos têm prazos diferentes; em branco, cada um mantém o seu. ':'')+(on.length>1?'As mensagens abrem uma de cada vez, já escritas, e você envia pelo seu e-mail.':'A mensagem abre já escrita, e você envia pelo seu e-mail.');
}
export async function startCentralSend(){
 const groups=pendingTeachers().filter(isOn);
 if(!groups.length)return;
 const due=dialog.querySelector('#central-due')?.value||null;
 if(due)try{
  for(const r of groups.flatMap(g=>g.requests))if(dueOf(r)!==due){const u=await client.updateRequest(r.id,{due});if(u)reqCache.requests=reqCache.requests.map(x=>x.id===r.id?{...x,...u}:x);}
 }catch(e){alert('Não foi possível salvar o prazo: '+e.message);return;}
 ui.sendQueue={tokens:groups.map(g=>g.invite.token),i:0};
 showInviteMail(ui.sendQueue.tokens[0]);
}
export function initInviteCenter(){
 get('#dialog').addEventListener('toggle',e=>{if(e.target.classList?.contains('ic-links'))linksOpen=e.target.open;},true);
 get('#dialog').addEventListener('change',e=>{
  const t=e.target,off=ui.centralOff;if(!off||!t.closest?.('.central'))return;
  if(t.dataset.central){if(t.checked)off.delete(t.dataset.central);else off.add(t.dataset.central);}
  else if('centralAll' in t.dataset)for(const g of pendingTeachers()){if(t.checked)off.delete(g.invite.token);else off.add(g.invite.token);}
  paintSend();
 });
}
