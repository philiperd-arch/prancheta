// Prévia editável dos pedidos avulsos: a questão pronta, com o texto direto na tela.
// O quadro de texto continua mandando: aqui o texto dele vira HTML simples (sourceToHtml) e, a cada mudança, volta
// ao mesmo formato (htmlToText). Equação é um bloco só (data-tex), que abre na janela de equações.
import {inlineRich} from '../requests.js';
import {esc,mathHtml} from '../render.js';

const Z='\u200b';// lugar para o cursor ao lado de uma equação
export const equationHtml=(tex,display)=>'<span class="pv-eq'+(display?' own':'')+'" contenteditable="false" data-tex="'+esc(tex)+'"'+(display?' data-display="1"':'')+'>'+mathHtml(tex,display)+'</span>';
const line=t=>String(t).split(/(\$\$[^$\n]+\$\$|\$[^$\n]+\$)/g).map((p,i)=>{
 if(!(i%2))return inlineRich(p);
 const own=p.startsWith('$$');return equationHtml(p.slice(own?2:1,own?-2:-1).trim(),own)+Z;
}).join('');
const own=l=>/^\s*\$\$[^$]+\$\$\s*$/.test(l);// a equação em linha própria já ocupa a linha dela
const cells=l=>l.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
export const tableHtml=rows=>'<table>'+rows.map((r,i)=>'<tr>'+r.map(c=>(i?'<td>':'<th>')+(line(c)||'<br>')+(i?'</td>':'</th>')).join('')+'</tr>').join('')+'</table>';
export const supportHtml=lines=>'<blockquote class="support-box">'+(lines.map(line).join('<br>')||'<br>')+'</blockquote>';
export function sourceToHtml(text){
 const out=[];let kind='',buf=[];
 const flush=()=>{
  if(kind==='table')out.push(tableHtml(buf.map(cells).filter(r=>!r.every(c=>/^:?-{2,}:?$/.test(c)))));
  else if(kind==='support')out.push(supportHtml(buf.map(l=>l.replace(/^\s*>\s?/,''))));
  else if(buf.length)out.push(buf.map((l,i)=>(i&&!own(l)&&!own(buf[i-1])?'<br>':'')+line(l.replace(/^\s*[-•]\s+/,'• '))).join(''));
  buf=[];
 };
 for(const l of String(text||'').split('\n')){
  const k=/^\s*\|.*\|\s*$/.test(l)?'table':/^\s*>/.test(l)?'support':'text';
  if(k!==kind){flush();kind=k;}
  buf.push(l);
 }
 flush();
 // Depois de uma tabela ou de um texto de apoio no fim, uma linha para continuar escrevendo.
 return out.join('')+(kind==='table'||kind==='support'?'<br>':'');
}
const MARKS={B:'**',STRONG:'**',I:'_',EM:'_',U:'__',SUP:'^',SUB:'~'};
export function htmlToText(root){
 const walk=n=>{
  if(n.nodeType===3)return n.data.replace(/[\u200b\u00ad]/g,'').replace(/\u00a0/g,' ').replace(/\n/g,' ');
  if(n.nodeType!==1)return '';
  if(n.dataset.tex!=null)return n.dataset.display?'\n$$'+n.dataset.tex+'$$\n':'$'+n.dataset.tex+'$';
  const t=n.tagName;
  if(t==='BR')return '\n';
  if(/^(STYLE|SCRIPT)$/.test(t))return '';
  if(t==='TABLE')return '\n'+[...n.rows].map(r=>'| '+[...r.cells].map(c=>kids(c).replace(/\s+/g,' ').replace(/\|/g,'/').trim()).join(' | ')+' |').join('\n')+'\n';
  const inner=kids(n);
  if(t==='BLOCKQUOTE')return '\n'+inner.replace(/^\n+|\n+$/g,'').split('\n').map(l=>'> '+l).join('\n')+'\n';
  const m=MARKS[t];
  // A marca não atravessa linhas nem equações, e fica colada no texto.
  if(m)return inner.split('\n').map(l=>l.split(/(\$[^$]+\$)/g).map((p,i)=>i%2?p:p.replace(/^(\s*)(.*?)(\s*)$/s,(_,a,x,b)=>x?a+m+x+m+b:a+b)).join('')).join('\n');
  return /^(DIV|P|LI|UL|OL)$/.test(t)?'\n'+inner+'\n':inner;
 };
 const kids=n=>[...n.childNodes].map(walk).join('');
 return kids(root).split('\n').map(l=>l.replace(/^•\s+/,'- ').trimEnd()).join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
