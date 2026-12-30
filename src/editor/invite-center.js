// Janela Pedidos de questões: no topo, o resumo da prova aberta; embaixo, uma aba para cada coisa a fazer: revisar o que chegou, repor o que falta, avisar os professores
// e acompanhar quem está escrevendo; a última aba tem os links de acesso.
// Visual inspirado em projetos abertos: iniciais em círculo e aviso de lista vazia (tabler/tabler), etiquetas de
// situação e barra de envio dos marcados (satnaing/shadcn-admin). O desenho e o código são daqui.
import {listOpen} from '../select-menu.js';
import {classTags} from './class-tags.js';
import {progressHtml} from './class-progress.js';
import {dayOf} from '../clock.js';
import {SHIFTS} from '../linking.js';
import {button,client,dialog,doc,get,store,ui} from './core.js';
import {esc} from '../render.js';
import {classTotals,dateBR,inviteStatus,isRecovery} from '../requests.js';
import {dueNote,initials} from '../simulado.js';
import {render,show} from './sheet.js';
import {paintStatus} from './account.js';
import {examSummary,needLogin,pendingTeachers,plural} from './exam-plan.js';
import {autoMail,loadMailer,mailerOn} from './auto-mail.js';
import {cardFor} from './invite-view.js';
import {joinRequests} from '../request-group.js';
import {extraText,extraTitle,isExtra,splitExtra} from '../extra-requests.js';
import {iconButton,infoTip} from './tips.js';
import {againTotal,lackBox,unmetBox} from './unmet.js';
import {inviteMessage,inviteOf,loadRequests,missingButton,missingOf,reqCache,reqForDoc,markInviteSent,requestWarning,reviewSummary,showInviteMail} from './requests-dialog.js';

const today=()=>dayOf();
const STATUS={sent:'Ainda não abriu o convite',accessed:'Abriu, não começou',editing:'Está escrevendo',expired:'Link vencido',revoked:'Acesso cancelado'};
const dueOf=r=>String(r.due||'').slice(0,10);
const isOn=g=>!ui.centralOff.has(g.invite.token);
const face=(name,tone)=>'<span class="ic-face '+tone+'" aria-hidden="true">'+esc(initials(name))+'</span>';
const pill=(tone,text)=>'<span class="ic-pill '+tone+'">'+esc(text)+'</span>';
// Detalhes que se abrem: continuam como a pessoa deixou quando a janela se atualiza.
const opened=new Map();
// Detalhes de um professor: a seta fica no canto da linha dele, sem ocupar outra linha.
const corner=(key,tip,html,open=false)=>'<details class="ic-corner" data-fold="'+esc(key)+'"'+(opened.get(key)??open?' open':'')+'><summary data-tip="'+esc(tip)+'" aria-label="'+esc(tip)+'"></summary>'+html+'</details>';
// De qual prova são os pedidos. O nome é o de agora, se a prova está neste navegador.
const examName=r=>store.data.docs.find(d=>d.id===r.doc_id)?.title||r.doc_title||'Avaliação sem título';
const examLine=list=>{const l=[...new Map(list.map(r=>[r.doc_id,examName(r)])).values()].sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true}));return '<small class="ic-exam">'+(l.length>1?'Provas':'Prova')+': <b>'+l.map(esc).join('</b>, <b>')+'</b></small>';};
// O cartão com pedido da prova escolhida no alto tem a borda azul.
const ofExam=list=>list.some(r=>r.doc_id===doc().id)?'of-exam':'';
const subjects=list=>[...new Set(list.flatMap(r=>r.items||[]).map(x=>x.discipline).filter(Boolean))].join(', ');
// Botões de um pedido.
function actsOf(r,title,edit=true){
 const here=r.doc_id===doc().id,id='data-id="'+esc(r.id)+'"';
 return '<div class="ic-reqhead"><p class="ic-doc">'+title+'</p><div class="ic-acts">'+(r.status==='correction'&&here?iconButton('request-review','eye','Ver questões',id):'')+(edit&&['open','correction'].includes(r.status)?iconButton('request-edit','pencil','Editar',id,'Editar pedido'):'')+
  (r.status==='open'?iconButton('request-cancel','ban','Cancelar pedido',id,'Cancelar pedido','danger'):'')+'</div></div>';
}
// Botões de um quadro de "Aguardando", iguais para um pedido ou vários: editar abre todas as turmas numa tela só; cancelar
// pergunta quais. Só com algo a corrigir ou já entregue, não há o que cancelar. alone: é o único quadro do professor; o
// Editar do cartão já é o dele.
function groupActs(requests,alone=false){
 const open=requests.filter(r=>['open','correction'].includes(r.status)),warn=[...new Set(open.map(requestWarning).filter(Boolean))].map(w=>'<p class="warning">'+esc(w)+'</p>').join('');
 if(requests.length===1&&open.length)return '<div class="cp-acts">'+actsOf(open[0],'',!alone)+'</div>'+warn;
 const ids=l=>'data-id="'+esc(l.map(r=>r.id).join())+'"',off=open.filter(r=>r.status==='open');
 return '<div class="cp-acts"><div class="ic-acts">'+(alone?'':iconButton('request-edit','pencil','Editar',ids(requests),'Editar só estes pedidos'))+(off.length?iconButton('request-cancel','ban','Cancelar pedido',ids(off),'Cancelar pedido','danger'):'')+'</div></div>'+warn;
}
// Um pedido: uma linha por disciplina (as turmas do mesmo pedido ficam juntas, cada uma na cor do turno) e os botões.
// edit: falso quando o Editar do cartão já é o deste pedido.
// title: no lugar do nome da prova, quando o cartão já diz qual é.
function requestBlock(r,edit=true,title=examName(r)){
 const warn=requestWarning(r);
 // A turma já diz o curso e o ano: a mesma disciplina de cursos diferentes fica numa linha só.
 let last=null;const lines=joinRequests([r]).map(x=>{const named=x.items.every(y=>y.classes?.length),again=isRecovery(x)&&last===x.discipline;last=x.discipline;
  const each=x.items.length>1?plural(Number(x.count)||1,'questão','questões')+' por turma':'';
  return '<li'+(again?' class="more"':'')+'><div><b>'+(again?'':esc(x.discipline||'Disciplina'))+(isRecovery(x)?' <em class="ic-rec">Recuperação</em>':'')+(isExtra(x)?' <em class="'+(splitExtra(x.items[0]).lack?'ic-lack':'ic-extra')+'">'+(x.items.some(y=>splitExtra(y).lack)?extraText(x.items):'Adicionais')+'</em>':'')+'</b>'+
   classTags(x.classes)+
   '</div><span class="ic-count"><b>'+plural(x.total,'questão','questões')+'</b>'+(each?'<small>'+each+'</small>':'')+'</span>'+
   (!named&&(x.course||x.year)?'<small class="ic-where">'+esc([x.course,x.year].filter(Boolean).join(' · '))+'</small>':'')+'</li>';
 }).join('');
 return '<div class="ic-req" data-req="'+esc(r.id)+'">'+actsOf(r,[esc(title),r.due&&'prazo '+dateBR(r.due),r.status==='correction'&&'correção pedida'].filter(Boolean).join(' · '),edit)+'<ul>'+lines+'</ul>'+(warn?'<p class="warning">'+esc(warn)+'</p>':'')+'</div>';
}
// Link vencido: escolhe-se a nova validade ali mesmo; o endereço continua o mesmo.
const plusDays=n=>dayOf(new Date(Date.now()+n*864e5));
const extendBox=(i,due,closed)=>{const t=' data-token="'+esc(i.token)+'"',date=due>today()?due:plusDays(7);
 return '<div class="ic-extend"'+(closed?' hidden':'')+'><label>Link vale até<input type="date" min="'+today()+'" value="'+esc(date)+'"></label>'+button('link-extend',null,closed?'Salvar':'Renovar link','class="mini primary"'+t)+iconButton('link-forever','infinity','Deixar sem validade',t,'Deixar o link sem validade')+infoTip('O endereço do link não muda: o professor usa o mesmo de antes.')+'</div>';};
export async function extendLink(control,forever){
 const t=control.dataset.token,v=forever?null:control.closest('.ic-extend').querySelector('input').value;
 if(!forever&&(!v||v<today())){alert('Escolha uma data de hoje em diante.');return;}
 control.disabled=true;
 try{const u=await client.updateInvite(t,{expires_at:v});if(u)reqCache.invites=reqCache.invites.map(i=>i.token===t?u:i);
  ui.centralMsg='Link de '+(u?.name||'professor')+' renovado'+(v?': vale até '+dateBR(v):', sem data de validade')+'. É o mesmo endereço de antes.';showCentral();}
 catch(e){control.disabled=false;alert(e.message);}
}
// Prazo de um professor, no próprio cartão. Vencido, o campo já vem aberto. Muda só os pedidos vencidos; sem nenhum
// vencido, todos os que ele tem. Link que venceria antes do novo prazo é prorrogado junto.
const isLate=r=>Boolean(dueOf(r))&&dueOf(r)<today();
const dueTargets=t=>{const fresh=new Set(pendingTeachers().flatMap(g=>g.requests).map(r=>r.id)),l=reqCache.requests.filter(r=>r.invite_token===t&&['open','correction'].includes(r.status)&&!fresh.has(r.id)),late=l.filter(isLate);return late.length?late:l;};
function dueBox(x){
 const late=x.mine.some(isLate),t=' data-token="'+esc(x.i.token)+'"';
 return '<div class="ic-extend ic-due'+(late?'':' calm')+'"'+(late?'':' hidden')+'><label>Novo prazo<input type="date" min="'+today()+'" value="'+esc(late||!x.due?plusDays(7):x.due)+'"></label>'+button('waiting-due-save',null,late?'Estender prazo':'Salvar prazo','class="mini primary"'+t)+
  infoTip('Vale para '+(late?'todos os pedidos vencidos':'todos os pedidos em aberto')+' deste professor. Se o link vencer antes, ele passa a valer até a mesma data. Para mudar um pedido só, use o lápis dele.')+'</div>';
}
export async function saveWaitingDue(control){
 const t=control.dataset.token,v=control.closest('.ic-extend').querySelector('input').value,i=inviteOf(t),name=i?.name||'professor';
 if(!v||v<today()){alert('Escolha uma data de hoje em diante.');return;}
 control.disabled=true;
 try{
  const exp=String(i?.expires_at||'').slice(0,10),link=Boolean(exp)&&exp<v;
  if(link){const u=await client.updateInvite(t,{expires_at:v});if(u)reqCache.invites=reqCache.invites.map(y=>y.token===t?u:y);}
  for(const r of dueTargets(t))if(dueOf(r)!==v){const u=await client.updateRequest(r.id,{due:v});if(u)reqCache.requests=reqCache.requests.map(y=>y.id===r.id?{...y,...u}:y);}
  ui.centralMsg='Prazo de '+name+': até '+dateBR(v)+'.'+(link?' O link também passou a valer até essa data.':'')+' Para avisar, use o botão do envelope.';showCentral();
 }catch(e){control.disabled=false;alert('Não foi possível salvar o prazo: '+e.message);}
}
function pendingCard(g){
 const {invite:i}=g,again=!!i.sent_at,late=inviteStatus(i,reqCache.requests,today())==='expired',pr=progressHtml(g.requests),exams=new Set(g.requests.map(r=>r.doc_id)).size;
 return '<article class="ic-card '+ofExam(g.requests)+(isOn(g)?' on':'')+'"><label class="ic-who"><input type="checkbox" data-central="'+esc(i.token)+'"'+(isOn(g)?' checked':'')+'>'+face(i.name,'todo')+
  '<span class="ic-name"><b>'+esc(i.name)+'</b><small>'+esc(subjects(g.requests)||i.email)+'</small>'+examLine(g.requests)+classTags(g.requests.flatMap(r=>r.items||[]).flatMap(x=>x.classes||[]))+'</span>'+
  '<span class="ic-tags">'+(g.requests.every(r=>(r.items||[]).some(isExtra))?pill('info',extraTitle(g.requests.flatMap(r=>r.items||[]))):again?pill('info','Pedido novo'):'')+(late?pill('late','Link vencido'):'')+pill('todo',plural(g.total+againTotal(i.token),'questão','questões'))+'</span></label><div class="ic-two ic-edit">'+iconButton('request-edit','pencil','Editar','data-id="'+esc(g.requests.map(r=>r.id).join())+'"','Editar os pedidos deste professor')+'</div>'+
  (late?extendBox(i,g.requests.map(dueOf).filter(Boolean).sort().at(-1)||''):'')+(pr.any?'<div class="cp in-card">'+pr.total+'</div>':'')+
  unmetBox(i.token)+corner('p'+i.token,'O que foi pedido: ver ou cancelar',(exams>1?'<p class="ic-mail">'+esc(i.email)+'</p>':'')+g.requests.map((r,n)=>requestBlock(r,g.requests.length>1,exams>1?examName(r):n?'':i.email)).join(''))+'</article>';
}
// Já avisados: professor, situação, prazo mais próximo e quanto falta entregar. Quem também tem pedido novo aparece nas duas partes.
function waitingList(groups){
 const fresh=new Set(groups.flatMap(g=>g.requests).map(r=>r.id)),busy=new Set(groups.map(g=>g.invite.token)),now=today();
 return reqCache.invites.map(i=>{
  const mine=reqCache.requests.filter(r=>r.invite_token===i.token&&['open','correction'].includes(r.status)&&!fresh.has(r.id));
  return {i,mine,busy:busy.has(i.token),total:mine.filter(r=>r.status==='open').flatMap(r=>r.items||[]).reduce((n,x)=>n+(Number(x.count)||0),0),due:mine.map(dueOf).filter(Boolean).sort()[0]||'',fix:mine.some(r=>r.status==='correction'),st:inviteStatus(i,reqCache.requests,now)};
 }).filter(x=>x.mine.length).sort((a,b)=>(a.due||'9')<(b.due||'9')?-1:(a.due||'9')>(b.due||'9')?1:a.i.name.localeCompare(b.i.name,'pt-BR'));
}
// same: a pessoa é a única da prova aberta e só tem pedidos dela; o total já está no resumo do topo.
// alone: só há uma pessoa na aba, então as turmas já vêm abertas. Fechado, o cartão diz quantas questões e turmas guarda.
function waitingRow(x,same,alone){
 const classes=classTotals(x.mine.filter(r=>r.status==='open').flatMap(r=>r.items||[])).size,held=x.total?plural(x.total,'questão pedida','questões pedidas')+(classes?' · '+plural(classes,'turma','turmas'):''):'';
 const n=dueNote(x.due,today()),late=x.st==='expired',pr=progressHtml(x.mine,groupActs,x.due);
 return '<article class="'+ofExam(x.mine)+'"><div class="ic-row">'+face(x.i.name,'wait')+'<div class="ic-name"><b>'+esc(x.i.name)+'</b><small>'+[esc(subjects(x.mine)),x.i.sent_at?'avisado em '+dateBR(dayOf(x.i.sent_at)):''].filter(Boolean).join(' · ')+'</small>'+examLine(x.mine)+(held?'<small class="ic-held">'+held+'</small>':'')+'</div>'+
  '<div class="ic-tags">'+(x.fix?pill('todo','Correção pedida'):'')+(STATUS[x.st]&&!(x.fix&&!x.total)?pill({sent:'todo',editing:'ok',expired:'late',revoked:'late'}[x.st]||'info',STATUS[x.st]):'')+(n?pill(n.tone,n.text):'')+'</div>'+
  '<span class="ic-two">'+iconButton('request-edit','pencil','Editar','data-id="'+esc(pr.requests.map(r=>r.id).join())+'"','Editar os pedidos deste professor')+(x.busy||late||x.st==='revoked'?'':iconButton('request-mail','mail','Avisar de novo','data-token="'+esc(x.i.token)+'"'))+(x.mine.some(isLate)?'':iconButton('waiting-due','calendarClock','Mudar prazo','','Mudar o prazo deste professor'))+'</span></div>'+dueBox(x)+(same?'':'<div class="cp in-row">'+pr.total+'</div>')+(late&&!x.busy&&!x.mine.some(isLate)?extendBox(x.i,x.mine.map(dueOf).filter(Boolean).sort().at(-1)||''):'')+
  corner('w'+x.i.token,'Pedidos por turma: andamento de cada uma e cancelar','<div class="cp">'+pr.list+'</div>',alone)+'</article>';
}
// Pedidos desta prova que já têm questões enviadas.
const arrivedRow=r=>{
 const i=inviteOf(r.invite_token),name=i?.name||'Pessoa removida',fresh=r.status==='submitted';
 // Quando falta questão, a caixa de baixo já diz a disciplina, a turma e o motivo.
 const lack=lackBox(r),said=lack&&(r.items||[]).length===1,id='data-id="'+esc(r.id)+'"';
 return '<article><div class="ic-row">'+face(name,'ok')+'<div class="ic-name"><b>'+esc(name)+'</b><small>'+[said?'':esc(subjects([r])),r.submitted_at?'chegou em '+dateBR(dayOf(r.submitted_at)):''].filter(Boolean).join(' · ')+(said?'':esc(reviewSummary(r)))+'</small>'+(said?'':classTags((r.items||[]).flatMap(x=>x.classes||[])))+'</div><div class="ic-acts">'+
  (r.status==='imported'?iconButton('request-review','eye','Ver questões',id):button('request-review','check',fresh?'Revisar e importar':'Continuar revisão','class="mini primary" '+id))+iconButton('request-edit','pencil','Editar',id,'Editar ou pedir mais questões')+'</div></div>'+lack+'</article>';
};
// Todas as pessoas já convidadas: validade do link, link novo e cancelar o acesso. Quem não está nas listas de cima pode receber o link de novo.
function linkRow(i,listed){
 const st=inviteStatus(i,reqCache.requests,today()),t='data-token="'+esc(i.token)+'"',exp=String(i.expires_at||'').slice(0,10),off=st==='revoked';
 return '<article class="ic-link"><div class="ic-row">'+face(i.name,'wait')+'<div class="ic-name"><b>'+esc(i.name)+'</b><small>'+esc(i.email)+'</small><small>'+[off?'':exp?(exp<today()?'venceu em ':'vale até ')+dateBR(exp):'sem data de validade',i.last_access_at?'último acesso em '+dateBR(dayOf(i.last_access_at)):'nunca abriu'].filter(Boolean).join(' · ')+'</small></div>'+
  (off||st==='expired'?'<div class="ic-tags">'+pill('late',STATUS[st])+'</div>':'')+'<div class="ic-acts">'+
  (off?button('invite-renew',null,'Reativar com link novo','class="mini primary" '+t):
   iconButton('link-due','calendarClock','Mudar validade',t,'Mudar até quando o link vale')+(listed.has(i.token)?'':iconButton('request-mail','mail','Enviar link',t))+
   iconButton('invite-renew','refresh','Trocar link',t,'Trocar link: gera um novo e o antigo para de funcionar')+iconButton('invite-revoke','ban','Cancelar acesso',t,'Cancelar acesso','danger'))+'</div></div>'+
  (off?'':extendBox(i,exp,true))+'</article>';
}
// As abas da janela, na ordem do que há para fazer. Ficam todas à vista, com a quantidade; a vazia diz por quê.
// Abre na primeira que tem o que fazer.
// A descrição de cada uma aparece ao passar o mouse. late: quantos estão atrasados.
const TABS={came:['Chegaram','ok','Questões que chegaram: revise e importe para esta prova.','Nenhuma questão nova chegou para esta prova.'],lack:['Falta questão','todo','Uma questão entregue foi rejeitada ou saiu da prova. Decida se pede de novo.','Nenhuma questão entregue foi rejeitada ou excluída sem ser pedida de novo.'],
 warn:['Falta avisar','todo','Estes professores ainda não sabem do pedido. Marque quem você quer avisar agora.','Todos os professores com pedido já foram avisados.'],wait:['Aguardando','wait','Já foram avisados e ainda não entregaram. Quem tem o prazo mais próximo vem primeiro.','Ninguém está com questões para entregar.'],
 done:['Finalizados','plain','Pedidos desta prova já entregues e importados.','Nenhum pedido finalizado nesta prova ainda.'],
 links:['Links','plain','Links de acesso: cada professor entra por um link só dele. Mude até quando ele vale, troque o link ou cancele o acesso.','Nenhum professor foi convidado ainda.']};
let tab='',lookEmpty=false;// lookEmpty: a pessoa abriu de propósito uma aba vazia
function tabsHtml(list){
 const all=list;if(!all.some(x=>x.n))return '';
 if(ui.centralGo){tab=ui.centralGo;ui.centralGo='';}
 if(!all.some(x=>x.key===tab&&(x.n||lookEmpty)))tab=all.find(x=>x.n).key;
 return '<div class="ic-tabs" role="tablist" aria-label="Pedidos por situação">'+all.map(({key,n,late})=>{const [name,tone,tip]=TABS[key],on=key===tab;
  return button('central-tab',key==='links'?'link':null,name,'role="tab" id="ic-tab-'+key+'" aria-controls="ic-panel-'+key+'" aria-selected="'+on+'" tabindex="'+(on?0:-1)+'" data-tab="'+key+'" data-tip="'+esc(tip+(late?' '+plural(late,'atrasado','atrasados')+'.':''))+'"').replace('</button>','<b class="'+(late?'late':n?tone:'plain')+'">'+n+'</b></button>');}).join('')+'</div>'+
  all.map(({key,n,html})=>'<section class="ic-panel" role="tabpanel" id="ic-panel-'+key+'" aria-labelledby="ic-tab-'+key+'"'+(key===tab?'':' hidden')+'>'+(n?html:'<p class="ic-none">'+TABS[key][3]+'</p>')+'</section>').join('');
}
export function pickTab(key){
 tab=key;lookEmpty=Boolean(dialog.querySelector('#ic-panel-'+key+' .ic-none'));
 for(const b of dialog.querySelectorAll('.ic-tabs [role=tab]')){const on=b.dataset.tab===key;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;dialog.querySelector('#ic-panel-'+b.dataset.tab).hidden=!on;}
}
const list=rows=>'<div class="ic-list">'+rows.join('')+'</div>';
const autoButton=()=>iconButton('am-setup','gear','Envio automático','',(mailerOn()?'Envio automático pelo Gmail ligado: configurar':'Enviar automaticamente pelo meu Gmail'),mailerOn()?'is-on':'');
let shown='',sending=false;
const snapshot=()=>JSON.stringify([reqCache.loaded,reqCache.error,reqCache.invites,reqCache.requests]);
export function showCentral(){
 if(needLogin())return;
 if(!reqCache.loaded&&!reqCache.error)loadRequests();
 loadMailer().then(on=>{if(on&&dialog.open&&dialog.dataset.view==='central'&&!sending)showCentral();});
 if(!ui.centralOff)ui.centralOff=new Set();
 // Redesenhando a própria aba: a rolagem e o prazo já escolhido ficam.
 const same=dialog.open&&dialog.dataset.view==='central',scroll=dialog.scrollTop,old=same&&dialog.querySelector('#central-due'),typed=old&&old.value!==old.defaultValue?old.value:null;
 const msg=ui.centralMsg,bad=ui.centralBad;ui.centralMsg=ui.centralBad='';shown=snapshot();
 const groups=pendingTeachers(),wait=waitingList(groups),dues=[...new Set(groups.flatMap(g=>g.requests).map(dueOf))];
 const mine=reqForDoc(),came=mine.filter(r=>['submitted','reviewed'].includes(r.status)).sort((a,b)=>(a.status==='submitted'?0:1)-(b.status==='submitted'?0:1)),done=mine.filter(r=>r.status==='imported'),top=examSummary(autoButton());
 // Entregues em que falta questão: uma foi rejeitada ou saiu da prova, e ainda não foi pedida outra.
 const lack=done.filter(r=>missingOf(r)),over=done.filter(r=>!lack.includes(r));
 const others=[...new Set(reqCache.requests.filter(r=>r.status==='submitted'&&r.doc_id!==doc().id).map(examName))];
 const listed=new Set([...groups.map(g=>g.invite.token),...wait.map(x=>x.i.token)]);
 show('Pedidos de questões','<div class="central">'+(msg?'<p class="req-ok" role="status">'+esc(msg)+'</p>':'')+(bad?'<p class="ic-bad" role="alert">'+esc(bad)+'</p>':'')+
  (reqCache.error?'<p class="warning">'+esc(reqCache.error)+'</p>':!reqCache.loaded?'<p class="hint">Carregando os pedidos…</p>':
  top.html+
  (others.length?'<p class="ic-others">Chegaram questões para outra prova: <b>'+others.map(esc).join('</b>, <b>')+'</b>. Para revisar, troque de prova no alto.</p>':'')+
  tabsHtml([{key:'came',n:came.length,html:list(came.map(arrivedRow))},{key:'lack',n:lack.length,html:list(lack.map(arrivedRow))},
   {key:'warn',n:groups.length,html:(groups.length>1?'<label class="ic-all"><input type="checkbox" data-central-all> Marcar todos</label>':'')+groups.map(pendingCard).join('')+
    '<div class="ic-send"><label>Prazo para entregar <small>(opcional)</small><input type="date" id="central-due" value="'+esc(dues.length===1?dues[0]:'')+'"></label>'+
    '<div class="ic-sum" role="status"></div><div class="ic-go">'+infoTip('')+(mailerOn()?button('central-auto','mail','Enviar','class="primary"'):button('central-send','mail','Avisar','class="primary"'))+'</div>'+
    '<p id="central-tip" data-mixed="'+(dues.length>1?1:'')+'"></p></div>'},
   {key:'wait',n:wait.length,late:wait.filter(x=>x.st==='expired'||x.due&&x.due<today()).length,html:list(wait.map(x=>waitingRow(x,top.tokens.size===1&&top.tokens.has(x.i.token)&&wait.length===1&&x.mine.every(r=>r.doc_id===doc().id),wait.length===1)))},
   {key:'done',n:over.length,html:list(over.map(arrivedRow))},
   {key:'links',n:reqCache.invites.length,html:list([...reqCache.invites].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')).map(i=>linkRow(i,listed)))}]))+
  '</div>',null);
 dialog.dataset.view='central';
 if(typed!==null){const due=dialog.querySelector('#central-due');if(due)due.value=typed;}
 paintSend();if(same)dialog.scrollTop=scroll;
}
// O nome da prova, no alto, troca a prova aberta sem sair da janela; a aba continua a mesma, se tiver o que mostrar.
export function pickExam(id){
 if(id===doc().id||!store.data.docs.some(d=>d.id===id))return;
 ui.selected=null;ui.preview=false;store.change(s=>{s.active=id;});render();showCentral();dialog.querySelector('.ex-pick')?.focus();
}
// Atualização de fundo (a cada minuto): só redesenha se algo mudou e se ninguém está escolhendo uma data.
export function refreshCentral(){
 if(sending||listOpen()||snapshot()===shown||dialog.querySelector('.ic-link .ic-extend:not([hidden]),.ic-due.calm:not([hidden])')||document.activeElement?.matches?.('.central input[type=date]'))return;
 showCentral();
}
// Marcou um professor ou mudou o prazo: só o resumo do envio muda, sem redesenhar a lista.
function paintSend(){
 const box=dialog.querySelector('.ic-send');if(!box||sending)return;
 const groups=pendingTeachers(),on=groups.filter(isOn),all=dialog.querySelector('[data-central-all]'),due=box.querySelector('#central-due').value,tip=box.querySelector('#central-tip'),send=box.querySelector('[data-action=central-send]');
 for(const c of dialog.querySelectorAll('[data-central]')){c.checked=!ui.centralOff.has(c.dataset.central);c.closest('.ic-card').classList.toggle('on',c.checked);}
 if(all){all.checked=on.length===groups.length;all.indeterminate=on.length>0&&!all.checked;}
 box.querySelector('.ic-sum').innerHTML=on.length?'<b>'+plural(on.length,'professor','professores')+'</b> · <b>'+plural(on.reduce((n,g)=>n+g.total+againTotal(g.invite.token),0),'questão','questões')+'</b>':'Marque ao menos um professor';
 const auto=box.querySelector('[data-action=central-auto]');
 if(send)send.disabled=!on.length;
 if(auto){auto.disabled=!on.length;auto.lastChild.textContent=on.length>1?'Enviar '+on.length+' e-mails':'Enviar e-mail';}
 else send.lastChild.textContent=on.length>1?'Avisar '+on.length+' professores':'Avisar professor';
 const late=due&&due<today();tip.classList.toggle('late',!!late);
 tip.textContent=late?'Atenção: este prazo já passou.':tip.dataset.mixed&&!due?'Os pedidos têm prazos diferentes; em branco, cada um mantém o seu.':'';
 const how=box.querySelector('.tip-info'),text=auto?'O convite sai na hora, do seu Gmail.':on.length>1?'As mensagens abrem uma de cada vez, já escritas, e você envia pelo seu e-mail.':'A mensagem abre já escrita, e você envia pelo seu e-mail.';
 how.dataset.tip=text;how.setAttribute('aria-label',text);
}
// Prazo escolhido: vale para todos os pedidos de quem vai ser avisado.
async function saveDues(groups){
 const due=dialog.querySelector('#central-due')?.value||null;if(!due)return true;
 try{for(const r of groups.flatMap(g=>g.requests))if(dueOf(r)!==due){const u=await client.updateRequest(r.id,{due});if(u)reqCache.requests=reqCache.requests.map(x=>x.id===r.id?{...x,...u}:x);}return true;}
 catch(e){alert('Não foi possível salvar o prazo: '+e.message);return false;}
}
export async function startCentralSend(){
 const groups=pendingTeachers().filter(isOn);
 if(sending||!groups.length||!await saveDues(groups))return;
 ui.sendQueue={tokens:groups.map(g=>g.invite.token),i:0};
 showInviteMail(ui.sendQueue.tokens[0]);
}
// Envio automático dos marcados, um de cada vez. Quem falhar continua em "Falta avisar".
export async function sendAll(){
 const groups=pendingTeachers().filter(isOn);if(sending||!groups.length||!mailerOn())return;
 sending=true;
 const box=dialog.querySelector('.ic-send'),label=box.querySelector('[data-action=central-auto]').lastChild,sent=[],bad=[];
 for(const c of dialog.querySelectorAll('.ic-send button,.ic-send input,[data-central],[data-central-all]'))c.disabled=true;
 try{
  if(await saveDues(groups))for(const [k,g] of groups.entries()){
   label.textContent='Enviando '+(k+1)+' de '+groups.length+'…';
   try{const x=inviteMessage(g.invite.token);await autoMail(g.invite.token,x.m,cardFor(x.data,x.link));sent.push(g.invite.name);await markInviteSent(g.invite.token);}
   catch(e){bad.push(g.invite.name+': '+e.message);if(e.stop)break;}
  }
 }finally{sending=false;}
 ui.centralMsg=sent.length?(sent.length===1?'E-mail enviado para '+sent[0]+'.':sent.length+' e-mails enviados.'):'';
 ui.centralBad=bad.length?'Não foi enviado. '+bad.join(' '):'';
 if(dialog.open&&dialog.dataset.view==='central')showCentral();
 else{ui.notice=[ui.centralMsg,ui.centralBad].filter(Boolean).join(' ');ui.centralMsg=ui.centralBad='';if(ui.notice)paintStatus();}
}
export function initInviteCenter(){
 const dlg=get('#dialog');
 dlg.addEventListener('toggle',e=>{if(e.target.dataset?.fold)opened.set(e.target.dataset.fold,e.target.open);},true);
 dlg.addEventListener('close',()=>{tab='';lookEmpty=false;});// ao abrir de novo, começa pela primeira aba com o que fazer
 dlg.addEventListener('keydown',e=>{
  const now=e.target.closest?.('.ic-tabs [role=tab]'),step={ArrowRight:1,ArrowLeft:-1}[e.key];if(!now||!step)return;
  const all=[...now.parentElement.children],to=all[(all.indexOf(now)+step+all.length)%all.length];e.preventDefault();pickTab(to.dataset.tab);to.focus();
 });
 get('#dialog').addEventListener('change',e=>{
  if(e.target.matches('.ex-pick')){pickExam(e.target.value);return;}
  const t=e.target,off=ui.centralOff;if(!off||!t.closest?.('.central'))return;
  if(t.dataset.central){if(t.checked)off.delete(t.dataset.central);else off.add(t.dataset.central);}
  else if('centralAll' in t.dataset)for(const g of pendingTeachers()){if(t.checked)off.delete(g.invite.token);else off.add(g.invite.token);}
  paintSend();
 });
}
