// Janela do convite: prévia do cartão, cópia já formatada para colar no e-mail e a versão só em texto.
import {dialog} from './core.js';
import {inviteCard} from '../invite-card.js';
import {esc} from '../render.js';
import {icon} from '../icons.js';
import {show} from './sheet.js';

let card='',plain='';
// lead: linha acima da mensagem; tail: botões a mais; m: {subject, body, mailto} (versão em texto).
export function showInviteCard({title,view,lead='',hint='',to,m,data,link,token,tail=''}){
 card=inviteCard(data,link,new URL('convite/',link.split('#')[0]).href);plain=m.body;
 const b=(action,text,extra='')=>'<button type="button" data-action="'+action+'" data-token="'+esc(token)+'" '+extra+'>'+text+'</button>';
 show(title,'<div class="invite-mail">'+lead+(hint?'<p class="hint">'+hint+'</p>':'')+
  '<div class="invite-to"><label>Para<input readonly value="'+esc(to)+'"></label><label>Assunto<input readonly value="'+esc(m.subject)+'"></label></div>'+
  '<ol class="invite-how"><li>Clique em <b>Copiar e abrir o Gmail</b>.</li><li>No espaço da mensagem, aperte <b>Ctrl+V</b>.</li><li>Confira e envie.</li></ol>'+
  '<div class="account-actions"><a class="button primary" target="_blank" rel="noopener" href="'+esc('https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(to)+'&su='+encodeURIComponent(m.subject))+'" data-action="invite-gmail" data-token="'+esc(token)+'">'+icon('mail')+'<span>Copiar e abrir o Gmail</span></a>'+
   b('copy-card','Copiar convite')+b('copy-link','Copiar link','data-link="'+esc(link)+'"')+tail+'</div>'+
  '<p class="invite-status" role="status"></p>'+
  '<iframe class="invite-preview" title="Prévia do convite" tabindex="-1" sandbox="allow-same-origin"></iframe>'+
  '<details><summary>Versão só em texto (WhatsApp e outros programas)</summary><textarea readonly rows="11" id="invite-body" aria-label="Mensagem em texto">'+esc(m.body)+'</textarea><div class="account-actions">'+b('copy-invite','Copiar só o texto')+'<a class="button" href="'+esc(m.mailto)+'" data-action="invite-sent" data-token="'+esc(token)+'">Outro programa de e-mail</a></div></details></div>');
 dialog.dataset.view=view;
 const frame=dialog.querySelector('.invite-preview'),fit=()=>{const h=frame.contentDocument?.body?.scrollHeight;if(h)frame.style.height=h+'px';};
 frame.addEventListener('load',fit);
 // Na prévia o link não abre: abrir contaria como acesso do professor.
 frame.srcdoc='<!doctype html><html lang="pt-BR"><style>body{margin:0}a{pointer-events:none}</style><body>'+card+'</body></html>';
}
// Copia o cartão com a formatação (e o texto simples, para onde não há formatação).
export function copyCard(gmail){
 let ok=false;
 const put=e=>{e.clipboardData.setData('text/html',card);e.clipboardData.setData('text/plain',plain);e.preventDefault();e.stopImmediatePropagation();ok=true;};
 document.addEventListener('copy',put,true);
 try{document.execCommand('copy');}catch{}
 document.removeEventListener('copy',put,true);
 const el=dialog.querySelector('.invite-status');
 if(el){el.textContent=ok?gmail?'Convite copiado. No Gmail, clique no espaço da mensagem e aperte Ctrl+V.':'Convite copiado. Cole no e-mail com Ctrl+V.':'O navegador não deixou copiar. Use a versão só em texto, logo abaixo.';el.classList.toggle('bad',!ok);}
 return ok;
}
