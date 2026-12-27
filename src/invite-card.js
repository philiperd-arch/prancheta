// Convite em formato de cartão para colar no e-mail. Só tabelas e estilos na própria etiqueta: é o que os
// programas de e-mail mantêm. Feito para caber no celular: nada de colunas lado a lado além de "turma … quantidade", e o
// quadro branco vai de ponta a ponta (sem moldura dos lados, que rouba espaço do texto). As figuras ficam em public/convite (os nomes não podem mudar: convites já enviados usam).
import {esc} from './util.js';
import {guessShift} from './assembly.js';
import {KIND_TITLE} from './requests.js';

const NAVY='#04183f',INK='#0b1f4b',BLUE='#0b5ed7',LINE='#cfe0f3';
const FONT="font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
const SHIFT={M:['#d9f3e2','#14693a'],V:['#d9e8fc','#0f4fae']};// cores dos turnos: Matutino verde, Vespertino azul
const plural=(n,one,many)=>n+' '+(n===1?one:many);
const dateBR=iso=>String(iso).slice(0,10).split('-').reverse().join('/');
const table=(html,style='',attr='')=>'<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" '+attr+' style="border-collapse:separate;border-spacing:0;'+style+'"><tbody>'+html+'</tbody></table>';

// d: {name, title, total, done, reminder, kinds:{lack, new, extra}, cards:[{title, note, rows:[{kind, discipline, where, lines:[{classes, recovery, count, label, notes, due}]}]}], dues:[aaaa-mm-dd]}
// link: endereço pessoal; base: pasta das figuras (termina com /).
export function inviteCard(d,link,base){
 const first=String(d.name||'').trim().split(/\s+/)[0]||'',dues=[...new Set((d.dues||[]).filter(Boolean))].sort();
 const pic=(name,size,extra='')=>'<img src="'+esc(base+name)+'.png" width="'+size+'" height="'+size+'" alt="" style="display:inline-block;vertical-align:middle;border:0;'+extra+'">';
 const what=(/^simulado/i.test(d.title)?'o':'a avaliação')+' <b>'+esc(d.title)+'</b>',forWhat=d.cards.length>1?'<b>'+d.cards.length+' avaliações</b>':what;
 const kinds=d.kinds||{},mixed=Object.values(kinds).filter(Boolean).length>1,again=!d.reminder&&!kinds.new&&(kinds.lack||kinds.extra),extras=n=>'<b>'+plural(n,'questão adicional','questões adicionais')+'</b>';
 const intro=d.done?'Recebemos as suas questões para '+what+'. Obrigado pela colaboração!':
  d.reminder?'Passando para lembrar: ainda há questões pendentes para '+forWhat+'.':
  again&&kinds.lack?(kinds.lack===1?'Falta':'Faltam')+' <b>'+plural(kinds.lack,'questão','questões')+'</b> do pedido anterior para '+forWhat+'.'+(kinds.extra?' Além '+(kinds.lack===1?'dela':'delas')+', precisamos de '+extras(kinds.extra)+'.':''):
  again?'Precisamos de '+extras(kinds.extra)+' para '+forWhat+', além das que já tinham sido pedidas.':
  'Queremos convidar você a colaborar com a elaboração de questões para '+forWhat+'.';
 const tag=(text,[bg,ink])=>'<span style="display:inline-block;background-color:'+bg+';color:'+ink+';font-size:14px;line-height:20px;font-weight:700;padding:2px 10px;border-radius:12px;white-space:nowrap;margin:2px 6px 2px 0;">'+esc(text)+'</span>';
 const line=x=>{
  const who=(x.classes||[]).map(c=>tag(c.name,SHIFT[c.shift||guessShift(c.name)]||['#e3eaf3',INK])).join('')+(x.recovery?'<span style="white-space:nowrap;">Recuperação</span>':'')||'Quantidade';
  const more=[x.due?'até '+dateBR(x.due):'',x.notes].filter(Boolean).map(esc).join(' · ');
  return '<tr><td valign="middle" style="'+FONT+'border-top:1px solid '+LINE+';padding:8px 8px 8px 0;font-size:15px;line-height:22px;color:'+INK+';">'+who+(more?'<div style="font-size:13px;line-height:18px;color:#48607f;">'+more+'</div>':'')+'</td>'+
   '<td align="right" valign="middle" style="'+FONT+'border-top:1px solid '+LINE+';padding:8px 0;font-size:16px;line-height:22px;font-weight:700;color:'+INK+';white-space:nowrap;">'+esc(x.label||plural(x.count,'questão','questões'))+'</td></tr>';
 };
 // Com mais de um tipo no e-mail, cada parte tem a sua faixa: o que falta do pedido anterior (amarela) e o que é a mais (azul).
 const band=(k,n)=>'<tr><td bgcolor="'+(k==='lack'?'#fff0d2':'#cfe3fb')+'" style="'+FONT+'background-color:'+(k==='lack'?'#fff0d2':'#cfe3fb')+';padding:8px 16px;font-size:15px;line-height:21px;font-weight:700;color:'+(k==='lack'?'#7a4a00':'#0a4b9c')+';">'+KIND_TITLE[k]+' ('+n+')</td></tr>';
 const row=(r,i,l)=>{const first=mixed&&r.kind!==l[i-1]?.kind;return (first?band(r.kind,l.filter(x=>x.kind===r.kind).reduce((n,x)=>n+x.count,0)):'')+'<tr><td style="'+(i&&!first?'border-top:6px solid #ffffff;':'')+'padding:14px 16px 6px;">'+
  '<div style="'+FONT+'font-size:18px;line-height:24px;font-weight:700;color:'+INK+';">'+esc(r.discipline)+'</div>'+
  (r.where?'<div style="'+FONT+'font-size:14px;line-height:20px;color:#48607f;">'+esc(r.where)+'</div>':'')+
  table(r.lines.map(line).join(''),'margin:10px 0 0;')+'</td></tr>';};
 const card=c=>table('<tr><td bgcolor="#063e86" style="background-color:#063e86;border-radius:14px 14px 0 0;padding:12px 16px;">'+
   table('<tr><td width="42" valign="middle">'+pic('alvo',30)+'</td><td valign="middle" style="'+FONT+'font-size:19px;line-height:25px;font-weight:700;color:#ffffff;">'+esc(c.title)+'</td></tr>')+'</td></tr>'+
  '<tr><td bgcolor="#eef6fe" style="background-color:#eef6fe;border:1px solid '+LINE+';border-top:0;border-radius:0 0 14px 14px;">'+table(c.rows.map(row).join('')+(c.note?'<tr><td style="'+FONT+'border-top:1px solid '+LINE+';padding:10px 16px;font-size:14px;line-height:20px;color:'+INK+';">'+esc(c.note).replace(/\n/g,'<br>')+'</td></tr>':''))+'</td></tr>','margin:0 0 18px;');
 const step=(n,html)=>'<tr><td width="38" valign="top" style="padding:5px 0;"><div style="'+FONT+'width:26px;height:26px;border-radius:13px;background-color:#074a9e;color:#ffffff;font-size:14px;line-height:26px;font-weight:700;text-align:center;">'+n+'</div></td><td valign="middle" style="'+FONT+'padding:5px 0;font-size:16px;line-height:22px;color:'+INK+';">'+html+'</td></tr>';
 const steps='<div style="'+FONT+'font-size:17px;line-height:24px;font-weight:700;color:'+INK+';padding:0 0 4px;">O que você precisa fazer</div>'+table(step(1,'Acesse o link do convite.')+
  step(2,d.total?'Elabore '+(d.total===1?'a questão':'as '+d.total+' questões')+(!again||mixed?'':kinds.lack?(d.total===1?' que falta':' que faltam'):d.total===1?' adicional':' adicionais')+'.':'Ajuste as questões.')+step(3,'Revise e envie quando terminar.'),'margin:0 0 20px;');
 const button=table('<tr><td align="center" bgcolor="'+BLUE+'" style="background-color:'+BLUE+';border-radius:12px;"><a href="'+esc(link)+'" target="_blank" style="'+FONT+'display:block;color:#ffffff;font-size:18px;line-height:26px;font-weight:700;text-decoration:none;padding:13px 10px;border-radius:12px;white-space:nowrap;">'+pic('abrir',22,'margin-right:10px;')+'<span style="vertical-align:middle;color:#ffffff;">'+(d.done?'Abrir minhas questões':'Acessar e começar')+'</span></a></td></tr>','margin:0 0 18px;');
 const day=v=>'<b style="white-space:nowrap;">'+dateBR(v)+'</b>';
 const due=!dues.length||d.done?'':table('<tr><td width="44" align="right" valign="middle" bgcolor="#fff0d2" style="background-color:#fff0d2;border-radius:12px 0 0 12px;padding:11px 0;">'+pic('prazo',26)+'</td><td valign="middle" bgcolor="#fff0d2" style="'+FONT+'background-color:#fff0d2;border-radius:0 12px 12px 0;padding:11px 12px;font-size:16px;line-height:23px;color:'+INK+';">'+
  (dues.length===1?'Prazo para envio: '+day(dues[0]):'Prazos para envio: de '+day(dues[0])+' a '+day(dues.at(-1)))+'</td></tr>','margin:0 0 18px;');
 const strip=(name,alt)=>'<tr><td bgcolor="'+NAVY+'" style="background-color:'+NAVY+';padding:0;line-height:0;font-size:0;"><img src="'+esc(base)+name+'.png" width="600" alt="'+alt+'" style="display:block;width:100%;height:auto;border:0;'+FONT+'font-size:22px;line-height:60px;color:#ffffff;"></td></tr>';
 return table(strip('topo','Prancheta – Convite para colaboração')+
  '<tr><td bgcolor="#ffffff" style="background-color:#ffffff;padding:20px 14px 14px;text-align:left;">'+
   '<div style="'+FONT+'font-size:24px;line-height:31px;font-weight:700;color:'+INK+';">Olá'+(first?', '+esc(first):'')+'!</div>'+
   '<div style="'+FONT+'padding:6px 0 18px;font-size:16px;line-height:24px;color:'+INK+';">'+intro+'</div>'+
   d.cards.map(card).join('')+(d.done?'':steps)+button+due+
   '<div style="'+FONT+'font-size:12.5px;line-height:18px;color:#48607f;text-align:center;">Este convite é individual e intransferível.<br><b>Prancheta</b> · Sistema de avaliações</div>'+
  '</td></tr>'+strip('base',''),'max-width:600px;margin:0 auto;');
}
