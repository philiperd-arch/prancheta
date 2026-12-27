// Pedidos não atendidos: o que já foi pedido e não chegou, para decidir antes do próximo aviso se pede de novo ou se dispensa.
//  - na janela do aviso e em Falta avisar: pedidos de que a pessoa já sabe e que ainda não entregou (unmetBox);
//  - nos pedidos entregues: questões rejeitadas ou excluídas da prova que ainda não foram repostas (lackBox).
import {dayOf} from '../clock.js';
import {esc} from '../render.js';
import {extraItems,waivePatches} from '../extra-requests.js';
import {dateBR,isRecovery,leftOut,orderedItems} from '../requests.js';
import {classTags} from './class-tags.js';
import {button,client,dialog,get,ui} from './core.js';
import {iconButton} from './tips.js';
import {showCentral} from './invite-center.js';
import {inviteOf,isDelivered,reqCache,showInviteMail,stateOfItem} from './requests-dialog.js';

const plural=(n,one,many)=>n+' '+(n===1?one:many),keyOf=(r,it)=>r.id+'/'+it.id,countOf=it=>Number(it.count)||1;
// Marcados para pedir de novo, até o aviso sair. Vale só nesta tela: nada muda no pedido.
const again=new Set();
export const askedAgain=(r,it)=>again.has(keyOf(r,it));
export const forgetAgain=token=>{for(const r of reqCache.requests)if(r.invite_token===token)for(const it of r.items||[])again.delete(keyOf(r,it));};
const linesOf=token=>{const x=leftOut(reqCache.requests.filter(r=>r.invite_token===token),inviteOf(token));return {...x,lines:x.list.flatMap(r=>orderedItems(r.items).map(it=>({r,it})))};};
export const againTotal=token=>{const x=linesOf(token);return x.reminder?0:x.lines.filter(({r,it})=>askedAgain(r,it)).reduce((n,{it})=>n+countOf(it),0);};
const row=(r,it,n,info,acts)=>'<div class="um-row"><div><span class="sim-name"><b>'+esc(it.discipline||'Disciplina')+(isRecovery(it)?' <em class="ic-rec">Recuperação</em>':'')+'</b>'+classTags(it.classes)+'</span><small><b>'+plural(n,'questão','questões')+'</b> · '+esc(info.filter(Boolean).join(' · '))+'</small></div><div class="um-acts">'+acts+
 iconButton('unmet-drop','close','Não preciso mais','data-id="'+esc(r.id)+'" data-item="'+esc(it.id)+'"','Não preciso mais: dispensar')+'</div></div>';
export function unmetBox(token){
 const {lines,reminder}=linesOf(token);if(!lines.length)return '';
 return '<section class="um"><h4>Pedidos '+(reminder?'':'anteriores ')+'não atendidos</h4><p>'+(reminder?'Todos vão neste lembrete. Tire o que você não precisa mais.':'Marque o que quer pedir de novo neste aviso. O que ficar sem marcar não vai no e-mail, mas continua no link do professor.')+'</p>'+
  lines.map(({r,it})=>{const d=Number(r.progress?.[it.id])||0;
   return row(r,it,countOf(it),[r.doc_title||'Avaliação sem título',r.created_at&&'pedido em '+dateBR(dayOf(r.created_at)),d&&d+' em elaboração'],reminder?'':'<label><input type="checkbox" data-again="'+esc(keyOf(r,it))+'"'+(askedAgain(r,it)?' checked':'')+'> Pedir de novo</label>');}).join('')+'</section>';
}
// Pedido entregue em que falta questão: o motivo e o que fazer, em cada turma.
export function lackBox(r){
 const l=isDelivered(r)?orderedItems(r.items).map(it=>({it,s:stateOfItem(r,it)})).filter(x=>x.s.missing):[];
 return l.length?'<div class="um in-row">'+l.map(({it,s})=>row(r,it,s.missing,[(s.missing===1?'falta':'faltam')+(s.rejected||s.gone?': '+[s.rejected&&plural(s.rejected,'rejeitada','rejeitadas'),s.gone&&plural(s.gone,'excluída da prova','excluídas da prova')].filter(Boolean).join(' e '):'')],
  button('unmet-ask','plus','Pedir de novo','class="mini primary" data-id="'+esc(r.id)+'" data-item="'+esc(it.id)+'"'))).join('')+'</div>':'';
}
// Redesenha a janela aberta: a do aviso, se ainda há o que avisar, ou a de pedidos.
function repaint(token,msg=''){
 if(dialog.dataset.view==='invite'&&token&&reqCache.requests.some(r=>r.invite_token===token&&r.status==='open')){showInviteMail(token);return;}
 if(msg)ui.centralMsg=msg;showCentral();
}
const find=c=>{const r=reqCache.requests.find(x=>x.id===c.dataset.id);return {r,it:(r?.items||[]).find(x=>x.id===c.dataset.item)};};
export async function askAgain(control){
 const {r,it}=find(control),n=r&&it?stateOfItem(r,it).missing:0,inv=r&&inviteOf(r.invite_token);if(!n)return;
 control.disabled=true;
 try{
  const items=extraItems(r,it,{count:n,classes:it.classes||[],mode:isRecovery(it)?'recovery':'regular',missing:n},()=>crypto.randomUUID().slice(0,8));
  reqCache.requests.unshift(await client.createRequest({invite_token:r.invite_token,doc_id:r.doc_id,doc_title:r.doc_title||'',items,message:'',due:null}));
  ui.centralOff?.delete(r.invite_token);
  repaint('',(n===1?'Questão pedida':n+' questões pedidas')+' de novo.'+(!inv||inv.active===false?' O acesso da pessoa está cancelado: gere um link novo em “Links de acesso”.':' Agora é só avisar '+inv.name+'.'));
 }catch(e){control.disabled=false;alert(e.message);}
}
export async function dropUnmet(control){
 const {r,it}=find(control);if(!r||!it)return;
 const open=r.status==='open',n=open?countOf(it):stateOfItem(r,it).missing,d=open?Number(r.progress?.[it.id])||0:0,where=(it.classes||[]).map(c=>c.name).join(', ');
 if(!confirm('Dispensar '+plural(n,'questão','questões')+' de '+(it.discipline||'Disciplina')+(where?' ('+where+')':'')+(isRecovery(it)?', recuperação':'')+'?\n\n'+(open?'Este pedido sai do link do professor.'+(d?' Atenção: ele já tem '+d+' em elaboração, que não vai chegar para você.':''):'A turma deixa de aparecer com questão faltando. O que já foi entregue não muda.')))return;
 control.disabled=true;
 try{
  for(const {id,...patch} of waivePatches(reqCache.requests,r,it,n)){
   const u=await (id===r.id&&open?client.updateOpenRequest(id,patch):client.updateRequest(id,patch));
   if(!u)throw Error('O professor acabou de enviar este pedido. Feche e abra Pedidos de questões para ver o que chegou.');
   reqCache.requests=reqCache.requests.map(x=>x.id===id?{...x,...u}:x);
  }
  again.delete(keyOf(r,it));repaint(open?r.invite_token:'',plural(n,'questão dispensada','questões dispensadas')+'.');
 }catch(e){control.disabled=false;alert(e.message);}
}
export function initUnmet(){
 get('#dialog').addEventListener('change',e=>{
  const k=e.target.dataset?.again;if(!k)return;
  if(e.target.checked)again.add(k);else again.delete(k);
  repaint(reqCache.requests.find(r=>r.id===k.split('/')[0])?.invite_token);
  dialog.querySelector('[data-again="'+CSS.escape(k)+'"]')?.focus();
 });
}
