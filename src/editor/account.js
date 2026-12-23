// Conta online: tela de entrada, situação da sincronização e janela da conta.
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
function exportStatus(){
 try{
  const d=doc();
  if(!d)return '';
  return store.data.settings.exports?.[d.id]===fingerprint(d)?'<span class="export-ok">Backup em arquivo atualizado</span>':'<span class="export-pending" title="Use Exportar para guardar uma cópia em arquivo">Alterações sem backup em arquivo</span>';
 }catch{return '';}
}
function cloudStatus(){
 if(!client)return '';
 const text={'signed-out':'Não conectado: as alterações ficam só neste navegador','idle':'Conectado','syncing':'Sincronizando…','synced':'Sincronizado online','error':'Sem sincronizar: '+ui.cloudError}[ui.cloudState]||'';
 let other='';
 let m=null;
 try{m=doc()&&ui.sync?.meta.get('doc:'+doc().id);}catch{}
 if(m?.updated_by&&client.user&&m.updated_by.toLowerCase()!==client.user.toLowerCase()){
  const when=new Date(m.updated_at),recent=Date.now()-when<120000;
  other='<span class="cloud-other'+(recent?' recent':'')+'" title="'+esc(m.updated_by)+'">'+(recent?esc(m.updated_by.split('@')[0])+' está editando agora':'Última alteração: '+esc(m.updated_by.split('@')[0])+', '+when.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}))+'</span>';
 }
 return '<button type="button" class="cloud-status '+ui.cloudState+'" data-action="account" title="Conta e sincronização">'+icon('cloud')+'<span>'+esc(text)+'</span></button>'+other;
}
export function paintAccount(){
 const b=get('#account-button');
 if(!b||!client)return;
 b.querySelector('span').textContent=client.user?client.user.split('@')[0]:'Entrar';
 b.classList.toggle('signed-out',!client.user);
 b.classList.toggle('error',ui.cloudState==='error');
}
export function afterRemote(){
 if(ui.selected&&!doc().items.some(i=>i.id===ui.selected))ui.selected=null;
 render();
}
export function showAccount(){
 if(!client)return;
 const when=ui.sync?.lastSync?ui.sync.lastSync.toLocaleTimeString('pt-BR',{timeStyle:'short'}):'';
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
export function paintStatus(){
 get('#status').innerHTML='<span>'+esc(ui.saveStatus)+'</span>'+cloudStatus()+exportStatus()+'<span role="status">'+esc([ui.notice,ui.pageStatus].filter(Boolean).join(' '))+'</span><span>A4 · '+(ui.pageCount||'—')+' '+(ui.pageCount===1?'página':'páginas')+'</span>';
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initAccount(){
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
   await ui.sync.run();
  },error=>{warn.textContent=error.message;submit.disabled=false;});
 });
}
