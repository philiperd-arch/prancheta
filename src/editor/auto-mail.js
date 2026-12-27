// Envio automático pelo Gmail da pessoa: ligar, testar, desligar e enviar. O endereço do script fica guardado
// na conta dela (Supabase, user_metadata), então vale no computador e no celular e os outros editores não o usam.
import cloudConfig from '../cloud-config.js';
import {button,client,dialog} from './core.js';
import {esc} from '../render.js';
import {show} from './sheet.js';
import {cleanMailerUrl,mailScript} from '../mail-script.js';

let state={user:'',url:'',ready:false},loading=null;
export const mailerOn=()=>!!client?.user&&state.user===client.user&&!!state.url;
// Lê o endereço uma vez por conta. Devolve true quando a resposta mudou o que está na tela.
export function loadMailer(){
 if(!client?.user||state.ready&&state.user===client.user)return Promise.resolve(false);
 const user=client.user;
 return loading??=client.getMeta().then(m=>{state={user,url:cleanMailerUrl(m?.mailer),ready:true};return !!state.url;}).catch(()=>false).finally(()=>{loading=null;});
}
export const autoMail=(token,m,html='')=>client.mailer(state.url,{acao:'convite',convite:token,assunto:m.subject,texto:m.body,html});

const STEPS=(email)=>[
 ['Copie o código','Ele já vem preparado para a sua conta ('+esc(email)+').<div class="am-row">'+button('am-copy','copy','Copiar código','class="primary"')+'<span class="am-done" role="status"></span></div><details><summary>Ver o código</summary><textarea readonly rows="8" id="am-code" aria-label="Código do script"></textarea></details>'],
 ['Crie o script no Google','<a href="https://script.google.com/create" target="_blank" rel="noopener">Abra um projeto novo no Google Apps Script</a>, com o Gmail que vai enviar os convites (confira a foto da conta no canto superior direito). Apague o que estiver escrito lá, cole o código (Ctrl+V) e salve (Ctrl+S).'],
 ['Implante','No alto, à direita, clique em <b>Implantar</b> → <b>Nova implantação</b>. Na engrenagem, escolha <b>App da Web</b>. Em <b>Executar como</b>, deixe <b>Eu</b>. Em <b>Quem pode acessar</b>, escolha <b>Qualquer pessoa</b>. Clique em <b>Implantar</b>.<p class="am-warn"><b>Atenção:</b> não escolha “Qualquer pessoa <b>com Conta do Google</b>”. O nome é parecido, mas com ela o envio não funciona.</p>'],
 ['Autorize','Clique em <b>Autorizar acesso</b> e escolha a sua conta. O Google avisa que não verificou o app: é normal, porque o script é seu e ninguém mais o publicou. Clique em <b>Avançado</b> → <b>Acessar o projeto</b>.<p class="am-warn"><b>Atenção:</b> marque as <b>duas caixas</b> antes de continuar: conectar a um serviço externo (<i>Connect to an external service</i>), para consultar o Prancheta, e enviar e-mail por você (<i>Send email as you</i>). Sem elas, o envio não funciona. O script não lê as suas mensagens.</p>'],
 ['Cole aqui o endereço','Copie a <b>URL do app da Web</b> que o Google mostrar no fim (termina em <b>/exec</b>).<form id="am-form"><input name="url" type="url" required autocomplete="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec" aria-label="URL do app da Web"><button class="primary">Ligar e mandar um teste para mim</button></form><p class="am-msg" role="status"></p>']];
export function showMailSetup(msg=''){
 const on=mailerOn();
 show('Envio automático pelo Gmail','<div class="am">'+(msg?'<p class="req-ok" role="status">'+esc(msg)+'</p>':'')+
  (on?'<p>O envio automático está <b>ligado</b>. Os convites saem do seu Gmail quando você clica em enviar.</p><p class="hint">Só a sua conta usa este envio. Em conta Gmail comum, o Google permite 100 destinatários por dia.</p><p class="am-msg" role="status"></p><div class="account-actions">'+button('am-test','mail','Mandar um teste para mim')+button('am-off',null,'Desligar','class="danger"')+button('requests',null,'Voltar aos pedidos','class="primary"')+'</div>':
  '<p>Faça isto <b>uma vez só</b>, de preferência no computador. Depois, os convites saem com um clique, do seu próprio Gmail.</p><ol>'+STEPS(client.user).map(([t,h])=>'<li><b>'+t+'</b><div>'+h+'</div></li>').join('')+'</ol><div class="account-actions">'+button('requests',null,'Voltar aos pedidos')+'</div>')+'</div>');
 dialog.dataset.view='auto-mail';
 const code=dialog.querySelector('#am-code');if(code)code.value=mailScript({...cloudConfig,url:new URL(cloudConfig.url).origin,email:client.user});
}
const say=(text,bad=false)=>{const p=dialog.querySelector('.am-msg');if(p){p.textContent=text;p.classList.toggle('bad',bad);}};
async function connect(form){
 const url=cleanMailerUrl(form.url.value),b=form.querySelector('button');
 if(!url)return say('Este não é o endereço do app da Web. Ele começa com https://script.google.com/ e termina em /exec.',true);
 b.disabled=true;say('Testando…');
 try{
  await client.mailer(url,{acao:'teste'});
  await client.setMeta({mailer:url});state={user:client.user,url,ready:true};
  if(dialog.open&&dialog.dataset.view==='auto-mail')showMailSetup('Pronto! Mandei um e-mail de teste para '+client.user+'.');
 }catch(e){b.disabled=false;say(e.message,true);}
}
export async function mailSetupAction(action,control){
 if(action==='am-setup')return showMailSetup();
 if(action==='am-copy'){
  const box=dialog.querySelector('#am-code'),done=dialog.querySelector('.am-done');
  try{await navigator.clipboard.writeText(box.value);done.textContent='Copiado.';}
  catch{box.closest('details').open=true;box.focus();box.select();done.textContent='Aperte Ctrl+C para copiar o texto marcado abaixo.';}
  return;
 }
 if(action==='am-test'){control.disabled=true;say('Enviando…');try{const r=await client.mailer(state.url,{acao:'teste'});say('E-mail de teste enviado para '+client.user+'.'+(Number.isFinite(r.restam)?' Restam '+r.restam+' envios hoje.':''));}catch(e){say(e.message,true);}control.disabled=false;return;}
 if(action==='am-off'){
  if(!confirm('Desligar o envio automático?\n\nOs convites voltam a abrir para você enviar pelo e-mail.'))return;
  try{await client.setMeta({mailer:null});state={user:client.user,url:'',ready:true};showMailSetup();}catch(e){say(e.message,true);}
 }
}
export function initAutoMail(){
 dialog.addEventListener('submit',e=>{if(e.target.id!=='am-form')return;e.preventDefault();e.stopImmediatePropagation();connect(e.target);},true);
}
