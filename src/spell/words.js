// Quais palavras de um texto entram na verificação ortográfica, e onde cada uma está.
// Ficam de fora: fórmulas, endereços, siglas, unidades, símbolos, códigos com número e letras soltas.
import {MATH_SPLIT} from '../mathtext.js';
import {textSlots} from '../check.js';

// Termos técnicos, abreviações e unidades que o dicionário não tem.
const TECH=new Set(('soft-starter soft-starters ladder setpoint setpoints kirchhoff thévenin norton optoacoplador optoacopladores datasheet datasheets jumper jumpers led leds mosfet mosfets igbt igbts arduino '+
 'microrretificador autorretenção autorretenções fototransistor fotodiodo fotodiodos varistor varistores termopar termopares encoder encoders display displays drive drives driver drivers software hardware firmware wi-fi bluetooth ethernet profibus modbus profinet '+
 'offset duty cycle buck boost buck-boost flyback snubber gate source drain trip string strings inversores on-grid off-grid no-break nobreak plug plugue plugues borne bornes borneira borneiras contactora contatora eletrotécnica eletrotécnico mecatrônica mecatrônico '+
 'megôhmetro terrômetro terrômetros voltamperímetro cossefímetro fasímetro wattímetro varímetro luxímetro tacômetro '+
 'schottky zener schmitt darlington wheatstone wien foucault lenz ampère ampères volt volts watt watts ohm ohms joule joules hertz henry henrys farad farads weber tesla siemens coulomb newton pascal lúmen lúmens lux '+
 'mm cm dm km kg mg ml ms min seg hp cv rpm rps va vac vdc vca vcc var vars pu db ex fig figs eq prof profa pág págs obs tab adj máx mín aprox ref vol cap art inc etc vs cia ltda').split(' '));
// O dicionário aceita, mas numa prova quase sempre é engano (forma de Portugal ou palavra em desuso).
const RARE={'tenção':'tensão','tenções':'tensões','eléctrico':'elétrico','eléctrica':'elétrica','eléctricos':'elétricos','eléctricas':'elétricas','facto':'fato','factos':'fatos','contacto':'contato','contactos':'contatos','electrão':'elétron','protecção':'proteção','relê':'relé','relês':'relés'};
export const rareFix=w=>{const x=RARE[w.toLowerCase()];return x&&(w===w.toUpperCase()?x.toUpperCase():w[0]!==w[0].toLowerCase()?x[0].toUpperCase()+x.slice(1):x);};
export const accepted=w=>TECH.has(w.toLowerCase());

const HIDE=/https?:\/\/\S+|www\.\S+|\S+@\S+|!\[[^\]\n]*\]|\$\$[^$\n]+\$\$|\$[^$\n]+\$/gu;
const WORD=/[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu;
const skip=w=>w.length<2||/[^\p{Script=Latin}\p{M}'’-]/u.test(w)||/^\p{Lu}{1,5}s?$/u.test(w)||/\p{Ll}[’'-]?\p{Lu}/u.test(w.replace(/-\p{Lu}/gu,'-x'));
// text: texto puro, sem hífens opcionais. Devolve [{word,start,end}].
export function tokens(text){
 const clean=text.replace(HIDE,m=>'\n'.repeat(m.length)),out=[];
 for(const m of clean.matchAll(WORD)){
  const before=clean[m.index-1]||'',after=clean[m.index+m[0].length]||'';
  if(/[\d~^\\@#]/.test(before)||/[\d@\\]/.test(after)||skip(m[0]))continue;
  out.push({word:m[0].normalize('NFC').replace(/’/g,"'"),start:m.index,end:m.index+m[0].length});
 }
 return out;
}

const ENTITY={'&nbsp;':' ','&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'"};
// HTML guardado na avaliação → texto puro, com a posição de cada letra no original.
export function plainMap(html){
 const raw=String(html||''),text=[],at=[],hidden=[];
 const put=(c,i,n)=>{text.push(c);at.push([i,n]);};
 for(const m of raw.matchAll(MATH_SPLIT))hidden.push([m.index,m.index+m[0].length]);
 let depth=0;
 for(const m of raw.matchAll(/<(\/?)([a-z][a-z0-9]*)[^>]*>|&(?:#\d+|\w+);|[\s\S]/giu)){
  const i=m.index,t=m[0];
  if(hidden.some(([a,b])=>i>=a&&i<b)){if(text.at(-1)!=='\n')put('\n',i,0);continue;}
  if(m[2]){const tag=m[2].toLowerCase();if(tag==='sub'||tag==='sup'){depth=Math.max(0,depth+(m[1]?-1:1));put('\n',i,0);}else if(!['b','strong','i','em','u','span'].includes(tag))put('\n',i,0);continue;}
  if(depth||t==='\u00ad'||t==='&shy;')continue;
  if(t[0]==='&'&&t.length>1){put(ENTITY[t]||'\n',i,t.length);continue;}
  for(let k=0;k<t.length;k++)put(t[k],i+k,1);
 }
 return {text:text.join(''),at};
}
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
export const same=(a,b)=>a.normalize('NFC').replace(/’/g,"'")===b.normalize('NFC').replace(/’/g,"'");
// Troca a palavra errada em todo o HTML, sem mexer na formatação nem nas fórmulas.
export function fixHtml(html,word,replacement){
 const raw=String(html||''),{text,at}=plainMap(raw),drop=new Map();let count=0;
 for(const t of tokens(text)){
  if(!same(t.word,word))continue;
  count++;
  for(let k=t.start;k<t.end;k++)drop.set(at[k][0],[at[k][1],k===t.start?esc(replacement):'']);
 }
 if(!count)return {html:raw,count};
 let out='';for(let i=0;i<raw.length;){const d=drop.get(i);if(d){out+=d[1];i+=d[0];}else out+=raw[i++];}
 return {html:out,count};
}
export function fixText(text,word,replacement){
 let out=text,count=0;
 for(const t of tokens(text).reverse())if(same(t.word,word)){out=out.slice(0,t.start)+replacement+out.slice(t.end);count++;}
 return {text:out,count};
}
// Textos de um item que entram na verificação (os de Localizar, sem as equações, mais legendas e fontes).
export function spellSlots(item){
 const slots=textSlots(item).filter(s=>s.type!=='math');
 const push=(where,o,k)=>{if(o?.[k])slots.push({where,get:()=>o[k],set:v=>{o[k]=v;}});};
 for(const b of [...(item.statement||[]),...(item.options||[]).flatMap(o=>o.content||[])]){push('fonte',b,'source');push('legenda',b,'caption');}
 for(const p of item.pairs||[]){push('coluna 1',p,'left');push('coluna 2',p,'right');}
 if(item.kind!=='question'){push('fonte',item,'source');push('legenda',item,'caption');}
 return slots;
}
export function wordsOf(items){
 const list=[];
 for(const item of items)for(const slot of spellSlots(item)){
  const {text}=plainMap(slot.get());
  if(/^digite o (enunciado|texto)/i.test(text))continue;
  for(const t of tokens(text)){
   const from=Math.max(0,t.start-32),to=Math.min(text.length,t.end+32),flat=x=>x.replace(/\s+/g,' ');
   list.push({itemId:item.id,where:slot.where,word:t.word,before:(from?'…':'')+flat(text.slice(from,t.start)),after:flat(text.slice(t.end,to))+(to<text.length?'…':'')});
  }
 }
 return list;
}
export function fixItem(item,word,replacement){
 let count=0;
 for(const slot of spellSlots(item)){const r=fixHtml(slot.get(),word,replacement);if(r.count){slot.set(r.html);count+=r.count;}}
 if(count&&item.kind==='question')item.updatedAt=new Date().toISOString();
 return count;
}
