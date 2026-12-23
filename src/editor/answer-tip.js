// Gabarito ao passar o mouse sobre uma questão.
import {app,doc,ui} from './core.js';
import {format} from '../models.js';
import {esc} from '../render.js';
import {letters} from '../services.js';
import {objective} from './sheet.js';
import {plain} from './trash.js';

// ---- Gabarito ao passar o mouse sobre uma questão ----
const answerTip=Object.assign(document.createElement('div'),{className:'answer-tip',hidden:true});
let tipFor=null;
function answerTipHtml(q){
 const parts=[];
 if(objective(q)){
  const marked=q.options.map((o,i)=>[o,i]).filter(([o])=>q.answer.correctOptionIds.includes(o.id));
  parts.push(marked.length
   ?marked.map(([o,i])=>'<div class="tip-answer"><span class="tip-letter">'+letters(i)+'</span><span>'+(plain(o.content.map(b=>b.content).join(' '))?esc(plain(o.content.map(b=>b.content).join(' '))):'(alternativa em branco)')+'</span></div>').join('')
   :'<div class="tip-missing">Nenhuma resposta correta marcada.</div>');
 }
 const explanation=plain(q.answer?.explanation);
 if(explanation)parts.push('<div class="tip-expl">'+(objective(q)?'<b>Resolução:</b> ':'')+esc(explanation.length>320?explanation.slice(0,320)+'…':explanation)+'</div>');
 else if(!objective(q))parts.push('<div class="tip-missing">Sem resposta esperada cadastrada.</div>');
 const criteria=q.answer?.criteria||[];
 if(criteria.length)parts.push('<ul class="tip-criteria">'+criteria.map(c=>'<li>'+esc(c.description)+' <small>('+format(Math.round(c.points*100),1)+' pts)</small></li>').join('')+'</ul>');
 return '<div class="tip-head">Gabarito</div>'+parts.join('');
}
function showAnswerTip(node,q){
 // Objetivas: basta destacar a alternativa correta na folha. Discursivas: balão com a resposta esperada.
 if(!objective(q)){
 answerTip.innerHTML=answerTipHtml(q);
 answerTip.hidden=false;
 const r=node.getBoundingClientRect(),w=answerTip.offsetWidth,h=answerTip.offsetHeight;
 let left,top;
 if(node.closest('#nav')){left=r.right+10;top=r.top+r.height/2-h/2;}
 else{
  left=Math.min(innerWidth-w-10,r.right-w);
  top=r.top-h-8;
  if(top<76)top=Math.min(innerHeight-h-10,r.top+28);
 }
 answerTip.style.left=Math.max(10,left)+'px';
 answerTip.style.top=Math.max(10,Math.min(innerHeight-h-10,top))+'px';
 }
}
export function hideAnswerTip(){
 if(!tipFor)return;
 answerTip.hidden=true;
 tipFor=null;
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initAnswerTip(){
 document.body.append(answerTip);
 answerTip.setAttribute('role','tooltip');
 app.addEventListener('mouseover',e=>{
  if(ui.dragged||document.body.classList.contains('resizing-panels'))return;
  const node=e.target.closest('#pages .sheet-item.question[data-item], #nav .outline-row');
  const itemId=node?.dataset.item||node?.querySelector('[data-select]')?.dataset.select;
  const q=itemId&&doc().items.find(i=>i.id===itemId);
  if(!q||q.kind!=='question'||objective(q)||ui.inline?.id===itemId){hideAnswerTip();return;}
  if(tipFor===itemId)return;
  hideAnswerTip();
  tipFor=itemId;
  showAnswerTip(node,q);
 });
 app.addEventListener('mouseleave',hideAnswerTip);
 for(const type of ['scroll','dragstart','mousedown'])app.addEventListener(type,hideAnswerTip,true);
}
