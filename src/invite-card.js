// Convite em formato de cartão para colar no e-mail. Só tabelas e estilos na própria etiqueta: é o que os
// programas de e-mail mantêm. As figuras ficam em public/convite (os nomes não podem mudar: convites já enviados usam).
import {esc} from './util.js';

const NAVY='#04183f',INK='#0b1f4b',BLUE='#0b5ed7',LINE='#cfe0f3';
const FONT="font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
const plural=(n,one,many)=>n+' '+(n===1?one:many);
const dateBR=iso=>String(iso).slice(0,10).split('-').reverse().join('/');
const table=(html,style='',attr='')=>'<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" '+attr+' style="border-collapse:separate;border-spacing:0;'+style+'"><tbody>'+html+'</tbody></table>';

// d: {name, title, total, done, reminder, cards:[{title, rows:[{year,discipline,count,label,detail}], note}], dues:[aaaa-mm-dd]}
// link: endereço pessoal; base: pasta das figuras (termina com /).
export function inviteCard(d,link,base){
 const first=String(d.name||'').trim().split(/\s+/)[0]||'',dues=[...new Set((d.dues||[]).filter(Boolean))].sort();
 const pic=(name,size,extra='')=>'<img src="'+esc(base+name)+'.png" width="'+size+'" height="'+size+'" alt="" style="display:inline-block;vertical-align:middle;border:0;'+extra+'">';
 const exams=new Set(d.cards.map(c=>c.title)).size;// dois pedidos da mesma prova contam uma vez
 const what=(/^simulado/i.test(d.title)?'o':'a avaliação')+' <b>'+esc(d.title)+'</b>';
 const intro=d.done?'Recebemos as suas questões para '+what+'. Obrigado pela colaboração!':
  d.reminder?'Passando para lembrar: ainda há questões pendentes para '+what+'.':
  d.extra?'Além das questões que você já enviou, foram pedidas <b>questões adicionais</b> para '+(exams>1?'<b>'+exams+' avaliações</b>':what)+'. As que você já enviou continuam guardadas: faça só as novas.':
  'Queremos convidar você a colaborar com a elaboração de questões para '+(exams>1?'<b>'+exams+' avaliações</b>.':what+'.');
 const cell=(ic,text,width,last)=>'<td width="'+width+'" align="center" valign="middle" style="'+FONT+'padding:12px 6px;font-size:16px;line-height:20px;font-weight:700;color:'+INK+';'+(last?'':'border-right:1px solid '+LINE+';')+'">'+pic(ic,26,'margin-right:8px;')+'<span style="vertical-align:middle;'+(String(text).length<13?'white-space:nowrap;':'')+'">'+esc(text)+'</span></td>';
 const row=(r,i)=>'<tr><td style="'+(i?'border-top:1px solid '+LINE+';':'')+'padding:4px 8px;">'+table('<tr>'+(r.year?cell('ano',r.year,'27%'):'')+cell(/matem|c[áa]lculo/i.test(r.discipline)?'calculo':'disciplina',r.discipline,r.year?'41%':'62%')+cell('quantidade',r.label||plural(r.count,'questão','questões'),r.year?'32%':'38%',true)+'</tr>')+
  (r.detail?'<div style="'+FONT+'padding:0 8px 9px;text-align:center;font-size:13px;line-height:18px;color:#48607f;">'+esc(r.detail)+'</div>':'')+'</td></tr>';
 const card=c=>table('<tr><td bgcolor="#063e86" style="background-color:#063e86;background-image:linear-gradient(115deg,#0b74e5 0%,#0b74e5 13%,#0a4b9c 13.3%,#04316c 100%);border-radius:14px 14px 0 0;padding:13px 18px 13px 32px;">'+
   '<span style="'+FONT+'font-size:21px;line-height:28px;font-weight:700;color:#ffffff;">'+pic('alvo',36,'margin-right:18px;')+'<span style="vertical-align:middle;">'+esc(c.title)+'</span></span></td></tr>'+
  '<tr><td bgcolor="#eef6fe" style="background-color:#eef6fe;border:1px solid '+LINE+';border-top:0;border-radius:0 0 14px 14px;">'+table(c.rows.map(row).join('')+(c.note?'<tr><td style="'+FONT+'border-top:1px solid '+LINE+';padding:10px 18px;font-size:14px;line-height:20px;color:'+INK+';">'+esc(c.note).replace(/\n/g,'<br>')+'</td></tr>':''))+'</td></tr>','margin:0 0 16px;');
 const step=(n,ic,html)=>'<td width="30%" align="center" valign="top" style="'+FONT+'padding:16px 4px 18px;font-size:15px;line-height:20px;color:'+INK+';"><span style="display:inline-block;width:28px;height:28px;border-radius:14px;background-color:#074a9e;color:#ffffff;font-size:15px;line-height:28px;font-weight:700;text-align:center;vertical-align:middle;margin-right:14px;">'+n+'</span>'+pic(ic,34)+'<div style="padding-top:8px;">'+html+'</div></td>';
 const next='<td width="5%" align="center" valign="middle">'+pic('avancar',20)+'</td>';
 const steps=table('<tr><td><span style="'+FONT+'display:inline-block;background-color:#074a9e;color:#ffffff;font-size:16px;line-height:20px;font-weight:700;padding:8px 24px 8px 22px;border-radius:12px 14px 0 0;">O que você precisa fazer</span></td></tr>'+
  '<tr><td bgcolor="#eef6fe" style="background-color:#eef6fe;border:1px solid '+LINE+';border-radius:0 14px 14px 14px;">'+table('<tr>'+step(1,'link','Acesse o link do convite.')+next+step(2,'escrever',(d.total?'Elabore '+(d.total===1?'a questão':'as <span style="white-space:nowrap;">'+d.total+' questões</span>'):'Ajuste as questões')+'<br><span style="font-size:13px;">(conforme o solicitado).</span>')+next+step(3,'enviar','Revise e envie quando terminar.')+'</tr>')+'</td></tr>','margin:0 0 22px;');
 const button='<div align="center" style="text-align:center;margin:0 0 22px;"><a href="'+esc(link)+'" target="_blank" style="'+FONT+'display:inline-block;background-color:'+BLUE+';background-image:linear-gradient(180deg,#0a63ea,#0443bd);color:#ffffff;font-size:19px;line-height:28px;font-weight:700;text-decoration:none;padding:13px 22px;border-radius:12px;">'+pic('abrir',24,'margin-right:11px;')+'<span style="vertical-align:middle;color:#ffffff;white-space:nowrap;">'+(d.done?'Abrir minhas questões':'Acessar e começar')+'</span>'+pic('seta',20,'margin-left:11px;')+'</a></div>';
 const due=!dues.length||d.done?'':table('<tr><td align="center" bgcolor="#fff0d2" style="'+FONT+'background-color:#fff0d2;border-radius:12px;padding:11px 14px;font-size:17px;line-height:24px;color:'+INK+';">'+pic('prazo',28,'margin-right:16px;')+'<span style="vertical-align:middle;">'+(dues.length===1?'Prazo para envio: <b>'+dateBR(dues[0])+'</b>':'Prazos para envio: de <b>'+dateBR(dues[0])+'</b> a <b>'+dateBR(dues.at(-1))+'</b>')+'</span></td></tr>','margin:0 0 18px;');
 const small=FONT+'font-size:12.5px;line-height:18px;color:'+INK+';padding-top:13px;border-top:1px solid '+LINE+';';
 return table('<tr><td align="center" style="padding:0;">'+
  table('<tr><td style="padding:0;line-height:0;font-size:0;"><img src="'+esc(base)+'topo.png" width="600" alt="Prancheta – Convite para colaboração" style="display:block;width:100%;height:auto;border:0;'+FONT+'font-size:22px;line-height:60px;color:#ffffff;"></td></tr>'+
   '<tr><td bgcolor="'+NAVY+'" style="background-color:'+NAVY+';padding:0 5%;">'+
    table('<tr><td bgcolor="#ffffff" style="background-color:#ffffff;border-radius:20px;padding:20px 20px 16px;text-align:left;">'+
     table('<tr><td width="7" bgcolor="'+BLUE+'" style="background-color:'+BLUE+';border-radius:4px;font-size:1px;">&nbsp;</td><td style="'+FONT+'padding:0 0 0 14px;font-size:27px;line-height:34px;font-weight:700;color:'+INK+';">Olá'+(first?', '+esc(first):'')+'!</td></tr>')+
     '<div style="'+FONT+'padding:8px 0 18px 21px;font-size:17px;line-height:25px;color:'+INK+';">'+intro+'</div>'+
     d.cards.map(card).join('')+(d.done?'':steps)+button+due+
     table('<tr><td align="left" style="'+small+'">'+pic('individual',22,'margin-right:8px;')+'<span style="vertical-align:middle;">Este convite é individual e intransferível.</span></td><td align="right" style="'+small+'"><b>Prancheta</b> · Sistema de avaliações</td></tr>')+
    '</td></tr>')+'</td></tr>'+
   '<tr><td bgcolor="'+NAVY+'" style="background-color:'+NAVY+';padding:0;line-height:0;font-size:0;border-radius:0 0 4px 4px;"><img src="'+esc(base)+'base.png" width="600" alt="" style="display:block;width:100%;height:auto;border:0;"></td></tr>','max-width:600px;margin:0 auto;background-color:'+NAVY+';','bgcolor="'+NAVY+'"')+
  '</td></tr>');
}
