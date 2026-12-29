// Conta online: tela de entrada, situação da sincronização e janela da conta.
import {deviceText,noticeTime} from './touch-text.js';
import {phone} from './view.js';
import {ZONE} from '../clock.js';
import {app,button,client,dialog,doc,get,store,ui} from './core.js';
import {esc} from '../render.js';
import {icon} from '../icons.js';
import {fingerprint} from '../transfer.js';
import {render,show} from './sheet.js';

// Tela de entrada: com a conta online configurada, nada do editor aparece antes do login.
const gate=document.createElement('div');
export function paintGate(){
 const lock=!!client&&!client.user;
 gate.hidden=!lock;app.inert=lock;document.body.classList.toggle('locked',lock);
 if(lock){if(dialog.open)dialog.close();requestAnimationFrame(()=>gate.querySelector('input[name="email"]').focus());}
}
// ---- Um só indicador de salvamento; os detalhes (navegador, online, arquivo) aparecem ao clicar ----
function backupDone(){
 try{const d=doc();return Boolean(d)&&store.data.settings.exports?.[d.id]===fingerprint(d);}catch{return false;}
}
const localFailed=()=>/^Falha/.test(ui.saveStatus);
function saveState(){
 if(localFailed())return ['error','cloudAlert','Não salvou'];
 if(client&&ui.cloudState==='error')return ['error','cloudAlert','Sem sincronizar'];
 if(client&&ui.cloudState==='signed-out')return ['warn','cloudOff','Só neste navegador'];
 if(/^(Salvando|Carregando)/.test(ui.saveStatus)||ui.cloudState==='syncing')return ['busy','cloud','Salvando…'];
 return ['ok','cloudCheck','Salvo'];
}
const onlineText=()=>({'signed-out':'Não conectado','idle':'Conectado','syncing':'Sincronizando…','synced':'Sincronizado','error':ui.cloudError||'Sem sincronizar'})[ui.cloudState]||'';
function paintSaveDetails(){
 const box=get('#save-details');
 if(box.hidden)return;
 const row=(ok,name,text)=>'<li class="'+(ok?'ok':'warn')+'">'+icon(ok?'circleCheck':'cloudAlert')+'<div><b>'+name+'</b><span>'+esc(text)+'</span></div></li>';
 const backup=backupDone();
 box.innerHTML='<ul>'+row(!localFailed(),'Neste navegador',ui.saveStatus)+
  (client?row(['idle','synced','syncing'].includes(ui.cloudState),'Online',onlineText()):'')+
  row(backup,'Cópia em arquivo',backup?'Atualizada':'Há alterações que não estão no arquivo de backup')+'</ul>'+
  '<div class="save-actions">'+button('save','save','Salvar agora')+(client?.user?button('sync-now','cloud','Sincronizar'):'')+button('export','download','Exportar cópia')+'</div>';
}
export function toggleSaveDetails(open=get('#save-details').hidden){
 get('#save-details').hidden=!open;
 get('#save-status').setAttribute('aria-expanded',open);
 paintSaveDetails();
}
// Quem mexeu por último nesta avaliação (conta online).
function otherEditor(){
 if(!client)return '';
 let m=null;
 try{m=doc()&&ui.sync?.meta.get('doc:'+doc().id);}catch{}
 if(!m?.updated_by||!client.user||m.updated_by.toLowerCase()===client.user.toLowerCase())return '';
 const when=new Date(m.updated_at),recent=Date.now()-when<120000,name=esc(m.updated_by.split('@')[0]);
 return '<span class="cloud-other'+(recent?' recent':'')+'" title="'+esc(m.updated_by)+'">'+(recent?name+' está editando agora':'Última alteração: '+name+', '+when.toLocaleString('pt-BR',{timeZone:ZONE,dateStyle:'short',timeStyle:'short'}))+'</span>';
}
export function paintAccount(){
 const b=get('#account-button');
 if(!b||!client)return;
 b.querySelector('span').textContent=client.user?client.user[0].toUpperCase():'Entrar';
 b.title=client.user?'Conta: '+client.user:'Entrar na conta';
 b.classList.toggle('signed-out',!client.user);
 b.classList.toggle('error',ui.cloudState==='error');
}
export function afterRemote(){
 if(ui.selected&&!doc().items.some(i=>i.id===ui.selected))ui.selected=null;
 render();
}
export function showAccount(){
 if(!client)return;
 const when=ui.sync?.lastSync?ui.sync.lastSync.toLocaleTimeString('pt-BR',{timeZone:ZONE,timeStyle:'short'}):'';
 const body=client.user
  ?'<div class="account-view"><p>Conectado como <b>'+esc(client.user)+'</b>.</p><p class="hint">As avaliações ficam guardadas online e neste navegador. Quem estiver na lista de editores vê e altera as mesmas avaliações.</p>'+
   (ui.cloudState==='error'?'<p class="warning" role="status">'+esc(ui.cloudError)+'</p>':'<p class="hint">'+(ui.cloudState==='syncing'?'Sincronizando…':when?'Última sincronização às '+esc(when)+'.':'')+'</p>')+
   '<div class="account-actions">'+button('sync-now','cloud','Sincronizar agora','class="primary"')+button('sign-out','close','Sair')+'</div></div>'
  :'<form id="login-form" class="account-view"><p class="hint">Entre com o e-mail e a senha cadastrados no Supabase para ver e editar as avaliações compartilhadas.</p>'+
   '<label>E-mail<input name="email" type="email" autocomplete="username" required></label>'+
   '<label>Senha<input name="password" type="password" autocomplete="current-password" required></label>'+
   '<p class="warning" role="status"></p><div class="account-actions"><button class="primary">Entrar</button>'+button('close',null,'Agora não')+'</div></form>';
 show('Conta e sincronização',body);
 dialog.dataset.view='account';
 if(!client.user)requestAnimationFrame(()=>dialog.querySelector('input[name="email"]')?.focus());
}
// No celular o aviso fica por cima da folha: some sozinho depois de lido.
let timed='',timer=0;
function timeNotice(){
 const text=ui.notice||'';
 if(text===timed)return;
 clearTimeout(timer);timed=text;
 const ms=phone()?noticeTime(text):0;
 if(ms)timer=setTimeout(()=>{timed='';if(ui.notice===text){ui.notice='';paintStatus();}},ms);
}
export function paintStatus(){
 timeNotice();
 const [kind,symbol,text]=saveState(),chip=get('#save-status');
 chip.className='save-status '+kind;
 chip.title='Situação do salvamento: clique para ver os detalhes';
 chip.innerHTML=icon(symbol)+'<span>'+text+'</span>';
 paintSaveDetails();
 get('#status').innerHTML='<span role="status">'+esc([localFailed()?ui.saveStatus:'',deviceText(ui.notice||''),ui.pageStatus].filter(Boolean).join(' '))+'</span>'+otherEditor()+(ui.backToReview?button('check-doc','clipboardCheck','Voltar à revisão','class="back-review"'):'');
 const sheets=get('#sheet-count');
 if(sheets)sheets.textContent='A4 · '+(ui.pageCount||'—')+(ui.pageCount===1?' folha':' folhas');
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initAccount(){
 document.addEventListener('mousedown',e=>{if(!get('#save-details').hidden&&!e.target.closest?.('.save-box'))toggleSaveDetails(false);},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!get('#save-details').hidden){e.preventDefault();e.stopImmediatePropagation();toggleSaveDetails(false);get('#save-status').focus();}},true);
 gate.id='login-gate';
 gate.hidden=true;
 gate.innerHTML='<form class="gate-card" id="gate-form"><div class="gate-brand">'+icon('logo')+'<div>Prancheta<small>Editor de avaliações</small></div></div>'+
  '<p class="hint">Entre com o seu e-mail e senha para abrir as avaliações.</p>'+
  '<label>E-mail<input name="email" type="email" autocomplete="username" required></label>'+
  '<label>Senha<input name="password" type="password" autocomplete="current-password" required></label>'+
  '<p class="warning" role="status"></p><button class="primary">Entrar</button></form>';
 document.body.append(gate);
 gate.addEventListener('submit',e=>{
  e.preventDefault();
  const form=e.target,data=new FormData(form),warn=form.querySelector('.warning'),submit=form.querySelector('button.primary');
  submit.disabled=true;warn.textContent='Entrando…';
  client.signIn(data.get('email'),data.get('password')).then(async()=>{
   form.reset();warn.textContent='';submit.disabled=false;
   await ui.sync.reset();paintGate();paintAccount();
   await ui.sync.run();dispatchEvent(new Event('prancheta-login'));
  },error=>{warn.textContent=error.message;submit.disabled=false;});
 });
}
