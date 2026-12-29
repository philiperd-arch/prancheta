import {goodStop} from './pack.js';
import {CORNER_IDS,arucoSvg} from './cardcode.js';
import {cardPlan} from './card-layout.js';
import DOMPurify from 'dompurify';
import katex from 'katex';
import {hyphenateSync} from 'hyphen/pt/index.js';
import {format,score} from './models.js';
import {letters} from './services.js';
import {diagramSvg} from './diagrams.js';
import schoolCrest from './assets/brasao-arnulpho-mattos.svg';
import {clamp,esc,questionCount,questionNumber,safeImage} from './util.js';
import {docTypeOf,institutionalHeader as headerMarkup} from './header.js';
import {splitMath} from './mathtext.js';
import {pageMargins,pageSize,resolveMargins} from './margins.js';
export {clamp,esc,safeImage};
const safeRich = value => DOMPurify.sanitize(value||'',{ALLOWED_TAGS:['b','strong','i','em','u','br','ul','ol','li','sub','sup','p','div','span'],ALLOWED_ATTR:[]});
const math = (value,displayMode) => katex.renderToString(value||'',{throwOnError:false,displayMode});
// O texto salvo é HTML: dentro da fórmula, &lt; &gt; &amp; voltam a ser < > &.
const unescapeTex=t=>t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
export const mathHtml=(tex,display=false)=>math(tex,display);
function hyphenatedRich(value){
 const template=document.createElement('template');
 template.innerHTML=safeRich(value);
 const walker=document.createTreeWalker(template.content,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const node=walker.currentNode;
  node.data=hyphenateSync(node.data,{minWordLength:6});
 }
 return template.innerHTML;
}
// Usada também durante a edição, para a hifenização aparecer enquanto se digita.
export const hyphenateText=text=>hyphenateSync(text,{minWordLength:6});
export function rich(value,hyphenate=false){
 const text=hyphenate?hyphenatedRich:safeRich;
 // $…$ é fórmula no meio da frase; $$…$$, fórmula centralizada numa linha própria (dentro do mesmo texto).
 // Fim de parágrafo (quebra de linha seguida de texto): marca invisível que recebe o espaço depois do
 // parágrafo (variável --pgap, definida em cada questão ou bloco de texto).
 return splitMath(value).map(p=>p.tex!=null?(p.display?'<span class="math-display">'+math(unescapeTex(p.tex),true)+'</span>':math(unescapeTex(p.tex),false)):text(p.text).replace(/\n(?=[^\n])/g,'\n<span class="pgap"></span>')).join('');
}
const paragraphStyle=b=>['center','right','justify'].includes(b.textAlign)?' style="text-align:'+b.textAlign+'"':'';
export function renderBlock(b,state){
 const c=rich(b.content,b.hyphenate!==false&&['text','callout'].includes(b.type)), align=['left','right','center'].includes(b.alignment)?b.alignment:'center';
 switch(b.type){
  case 'title':return '<h2>'+c+'</h2>';
  case 'subtitle':return '<h3>'+c+'</h3>';
  case 'math':return math(b.content,!b.inline);
  case 'table':return '<table>'+String(b.content).split('\n').filter(Boolean).map((r,i)=>'<tr>'+r.split('|').map(cell=>i?'<td>'+rich(cell)+'</td>':'<th>'+rich(cell)+'</th>').join('')+'</tr>').join('')+'</table>';
  case 'graph': {
   const values=String(b.content).split('\n').filter(row=>row.includes('|')).slice(0,20).map(row=>{const [k,v]=row.split('|');return [k,Number(v)||0];});
   const max=Math.max(1,...values.map(([,v])=>Math.abs(v)));
   return '<div class="graph">'+values.map(([k,v])=>'<div><span>'+esc(k)+'</span><i style="width:'+Math.abs(v)/max*65+'%"></i><b>'+v+'</b></div>').join('')+'</div>';
  }
  case 'image':{
   const a=state.assets.find(a=>a.id===b.assetId);
   const position=['above','below','side'].includes(b.position)?b.position:'below';
   const picture=a?'<div class="asset-picture" style="width:'+clamp(b.widthPercent,5,100,70)+'%;margin-inline:'+(align==='center'?'auto':align==='right'?'auto 0':'0 auto')+'">'+imageFrame(b,a)+'</div>':'<div class="placeholder">Selecione um recurso de imagem.</div>';
   return '<figure class="image-block '+position+'">'+(position==='below'?'<div>'+c+'</div>':'')+picture+(position!=='below'?'<div>'+c+'</div>':'')+(b.caption?'<figcaption>'+rich(b.caption)+'</figcaption>':'')+'</figure>';
  }
  case 'diagram':case 'circuit':{
   const d=state.diagrams.find(d=>d.id===b.assetId);
   return d?'<figure style="width:'+clamp(b.widthPercent,5,100,70)+'%;margin-inline:auto">'+diagramSvg(d)+'<figcaption>'+c+'</figcaption></figure>':'<div class="placeholder">Selecione um diagrama.</div>';
  }
  case 'notes':case 'answer':return '<div class="answer-space">'+c+lines(b.lines??4)+'</div>';
  case 'callout':return '<aside class="callout"'+paragraphStyle(b)+'>'+c+'</aside>';
  case 'support':return '<div class="support-box"><div class="rich"'+paragraphStyle(b)+'>'+c+'</div>'+(b.source?'<div class="support-source">'+rich(b.source)+'</div>':'')+'</div>';
  case 'separator':return '<hr>';
  case 'draft':return '<div class="draft-box"><span class="draft-label">'+(c||'Rascunho')+'</span></div>';
  default:return '<div class="rich"'+paragraphStyle(b)+'>'+c+'</div>';
 }
}
const lines = n => '<div class="lines">'+Array.from({length:clamp(n,0,35)},()=>'<i></i>').join('')+'</div>';
// Enunciado das questões: justificado por padrão.
const questionAlign=q=>['left','center','right'].includes(q.textAlign)?' style="text-align:'+q.textAlign+'"':'';
function questionParts(q,state,heading,showPoints=true){
 const parts=q.statement.map((b,i)=>{
  // Texto motivador: caixa própria; se vier primeiro, o título "Questão N" fica numa linha só, logo acima.
  if(b.type==='support')return '<div class="statement statement-text statement-support" data-stmt="'+i+'">'+(i===0?'<div class="q-heading-line">'+heading+'</div>':'')+'<div class="support-box"><div class="rich" data-edit="statement" data-block="'+esc(b.id)+'" data-placeholder="Texto de apoio (trecho, notícia, situação-problema…)"'+paragraphStyle(b)+'>'+rich(b.content,q.hyphenate!==false)+'</div>'+(b.source?'<div class="support-source">'+rich(b.source)+'</div>':'')+'</div></div>';
  const text=b.type==='text';
  const content=text?'<div class="rich" data-edit="statement" data-block="'+esc(b.id)+'" data-placeholder="Digite o enunciado">'+rich(b.content,q.hyphenate!==false)+'</div>':renderBlock(b,state);
  return '<div class="statement'+(text?' statement-text':'')+'" data-stmt="'+i+'"'+(text?questionAlign(q):'')+'>'+(i===0?heading+' ':'')+content+'</div>';
 });
 if(!parts.length)parts.push(heading);
 if(q.options.length){
  q.options.forEach((o,i)=>parts.push('<div class="answer-option'+(q.answer?.correctOptionIds?.includes(o.id)?' is-answer':'')+'" data-option="'+i+'"><span class="letter">'+letters(i)+'</span><div>'+o.content.map((b,j)=>b.type==='text'?'<div class="rich" data-edit="option" data-option-id="'+esc(o.id)+'" data-block="'+esc(b.id)+'" data-placeholder="Alternativa '+letters(i)+'"'+paragraphStyle(b)+'>'+rich(b.content,b.hyphenate!==false)+'</div>':'<div class="option-block" data-opt-block="'+j+'">'+renderBlock(b,state)+'</div>').join('')+'</div></div>'));
 }else if(q.type==='matching'){
  parts.push('<div class="matching">'+(q.pairs||[]).map((p,i)=>'<div>'+letters(i)+') '+rich(p.left)+'</div>').join('')+(q.pairs||[]).map(p=>'<div>(　) '+rich(p.right)+'</div>').join('')+'</div>');
 }else if(q.type==='drawing'){
  parts.push('<div class="drawing" style="height:'+clamp(q.responseLines??4,1,35)*6+'mm"></div>');
 }else if(q.subitems.length){
  q.subitems.forEach((s,i)=>parts.push('<div class="subitem statement-text"'+questionAlign(q)+'><b>'+letters(i)+')</b> <span class="rich" data-edit="subitem" data-index="'+i+'" data-placeholder="Subitem">'+rich(s.content,q.hyphenate!==false)+'</span>'+(showPoints?' <small>('+format(Math.round(s.points*100),1)+' pts)</small>':'')+lines(s.lines??1)+'</div>'));
 }else parts.push(lines(q.responseLines??(q.type==='fill'?1:3)));
 return parts;
}
// Colunas das alternativas: 1, 2, 3 ou 4, ou automático conforme o tamanho dos textos.
export function optionColumns(q){
 const chosen=q.layout?.columns;
 if(chosen!=='auto')return clamp(chosen??1,1,4);
 const texts=q.options.map(o=>o.content.map(b=>b.type==='image'?'#'.repeat(40):String(b.content??'').replace(/<[^>]*>/g,'')).join(' ').trim());
 const longest=Math.max(0,...texts.map(t=>t.length));
 if(longest<=14&&q.options.length%4===0)return 4;
 if(longest<=14)return q.options.length>=4?4:q.options.length||1;
 if(longest<=34)return 2;
 return 1;
}
// Bolinha colorida da categoria (disciplina) da questão.
export const categoryColor = color => /^#[0-9a-f]{6}$/i.test(color||'')?color:'#868e96';
export const categoryDot = cat => cat?'<span class="cat-dot" style="--cat:'+categoryColor(cat.color)+'" title="'+esc(cat.name)+'" role="img" aria-label="Categoria: '+esc(cat.name)+'"></span>':'';
function categoryLegend(doc){
 if(doc.categoryLegend===false)return '';
 const used=new Set(doc.items.filter(i=>i.kind==='question'&&i.categoryId).map(i=>i.categoryId));
 const cats=(doc.categories||[]).filter(c=>used.has(c.id));
 if(!cats.length)return '';
 return '<div class="category-legend" data-document-field="">'+cats.map(c=>'<span>'+categoryDot(c)+esc(c.name)+'</span>').join('')+'</div>';
}
// Cartão-resposta: gerado a partir das questões do documento (numeração igual à da prova).
export const DEFAULT_CARD_INSTRUCTIONS=['Proibido o uso de celulares, smartwatches e afins.','Cada questão objetiva tem apenas UMA alternativa correta, exceto quando indicado.','Preencha completamente o espaço da alternativa escolhida.','Use somente caneta preta ou azul.'].join('\n');
// Imagem com corte (cropTop/Right/Bottom/Left em %) e altura esticada (heightScale, 1 = proporção original).
// Com a proporção conhecida (asset.width/height), o corte remove de fato a área cortada.
export function imageFrame(b,a,{full=false}={}){
 const f=n=>clamp(Number(n)||0,0,90)/100;
 let t=f(b.cropTop),r=f(b.cropRight),bo=f(b.cropBottom),l=f(b.cropLeft);
 if(full)t=r=bo=l=0;
 if(l+r>.9){r=Math.max(0,.9-l);}
 if(t+bo>.9){bo=Math.max(0,.9-t);}
 const filter=b.gray?'grayscale(1)':'none',src=safeImage(a.url),alt=esc(b.alt||a.name);
 const ratio=a.width&&a.height?a.height/a.width:null;
 const stretch=clamp(Number(b.heightScale)||1,.1,10,1);
 if(!ratio)return '<div class="crop" style="clip-path:inset('+[t,r,bo,l].map(n=>n*100+'%').join(' ')+')"><img style="filter:'+filter+'" src="'+src+'" alt="'+alt+'"></div>';
 const fw=1-l-r,fh=1-t-bo;
 return '<div class="crop crop-exact" style="aspect-ratio:'+(fw).toFixed(5)+' / '+(fh*ratio*stretch).toFixed(5)+'"><img style="filter:'+filter+';width:'+(100/fw).toFixed(4)+'%;height:'+(100/fh).toFixed(4)+'%;left:'+(-l/fw*100).toFixed(4)+'%;top:'+(-t/fh*100).toFixed(4)+'%" src="'+src+'" alt="'+alt+'"></div>';
}
export const DEFAULT_COVER_INSTRUCTIONS=['Confira se esta avaliação está completa e com todas as páginas legíveis.','Preencha o cabeçalho com seu nome, turma e data.','Leia cada questão com atenção antes de responder.','Escreva as respostas finais com caneta preta ou azul.'].join('\n');
const instructionList=text=>'<ul class="ac-instructions">'+text.split('\n').map(line=>line.trim()).filter(Boolean).map(line=>'<li>'+rich(line)+'</li>').join('')+'</ul>';
// Resumo da capa: só quantas questões. Os pontos ficam no campo Valor do cabeçalho.
function coverSummary(b,t){
 const n=(t.doc?.items||[]).filter(q=>q.kind==='question').length;
 return b.coverSummary==='0'||!n?'':'<p class="cover-summary">Esta avaliação tem <b>'+n+(n===1?' questão':' questões')+'</b>.</p>';
}
const coverList=b=>instructionList(String(b.content||'').trim()||DEFAULT_COVER_INSTRUCTIONS);
// Capa: título, instruções e um resumo da avaliação.
const coverBox=(b,t)=>'<section class="cover-box"><h2>'+esc(b.title||'Instruções')+'</h2>'+coverList(b)+coverSummary(b,t)+'</section>';
// Capa logo antes do cartão-resposta (sem quebra de página entre os dois): as instruções dela saem dentro do quadro do cartão.
export const joinsCard=(items,i)=>items[i]?.type==='cover'&&items[i+1]?.type==='answer-card';
const bubble=(label='',cls='')=>'<i class="'+cls+'">'+label+'</i>';
function answerCard(b,t,selected){
 const items=t.doc?.items||[],before=items.findIndex(i=>i.id===b.id)-1,cover=!t.coverApart&&joinsCard(items,before)?items[before]:null;
 let number=0;
 const rows=[],written=[];
 let width=0;
 for(const q of items){
  if(q.kind!=='question')continue;
  number++;
  if(q.options?.length&&q.type!=='matching'){
   const tf=q.type==='true_false';
   width=Math.max(width,tf?2:q.options.length);
   rows.push({number,tf,count:tf?2:q.options.length,multi:q.type==='multiple_response',cat:(t.categories||[]).find(c=>c.id===q.categoryId),right:q.options.flatMap((o,i)=>q.answer?.correctOptionIds?.includes(o.id)?[i]:[])});
  }else written.push(number);
 }
 const count=rows.length;
 // Colunas escolhidas nas propriedades ou automático, sempre limitadas pela largura útil da folha.
 const {columns,layout}=cardPlan(t.doc,t,{count,width,multi:rows.some(r=>r.multi),chosen:Number(b.cardColumns)||0});
 const perColumn=Math.ceil(count/columns);
 const head='<div class="ac-head"><span></span>'+Array.from({length:width},(_,i)=>'<b>'+letters(i)+'</b>').join('')+'</div>';
 const row=r=>'<div class="ac-row"><span class="ac-num">'+categoryDot(r.cat)+questionNumber(r.number,number)+'</span>'+
  Array.from({length:width},(_,i)=>i<r.count?bubble(r.tf?['V','F'][i]:'',(r.tf?'tf':'')+(r.right.includes(i)?' ac-right':'')):'<i class="none"></i>').join('')+
  (r.multi?'<small title="Pode ter mais de uma alternativa correta">+1</small>':'')+'</div>';
 const cols=Array.from({length:columns},(_,c)=>rows.slice(c*perColumn,(c+1)*perColumn)).filter(list=>list.length);
 const text=String(b.content||'').trim()||DEFAULT_CARD_INSTRUCTIONS;
 const instructions=instructionList(text);
 // Código de leitura fora da área dos marcadores: à direita do gabarito ou, com mais colunas, no alto do cartão.
 const code='<div class="ac-code" data-card-code title="Código de leitura do corretor no celular"></div>',beside=layout==='side';
 const grid=count
  ?'<div class="ac-body"><div class="ac-sheet">'+['tl','tr','bl','br'].map(k=>'<span class="ac-mark '+k+'">'+arucoSvg(CORNER_IDS[k])+'</span>').join('')+
    '<div class="ac-grid">'+cols.map(list=>'<div class="ac-col">'+head+list.map(row).join('')+head+'</div>').join('')+'</div><div class="ac-sign"><span></span>Assinatura do aluno</div></div>'+(beside?code:'')+'</div>'
  :'<p class="ac-empty">Esta avaliação ainda não tem questões objetivas.</p>';
 const guide='<div class="ac-guide"><h3>Preenchimento do cartão</h3><p>Questões com mais de uma resposta marcada, sem nenhuma resposta completamente preenchida ou rasuradas serão anuladas.'+(rows.some(r=>r.multi)?' Nas questões marcadas com <b>+1</b>, pode haver mais de uma alternativa correta.':'')+'</p>'+
  '<div class="ac-examples">'+
   '<div><span class="ac-bubbles">'+bubble('','filled')+bubble()+bubble()+'</span><span class="ok">Certo</span></div>'+
   '<div><span class="ac-bubbles">'+bubble('','x')+bubble()+bubble()+'</span><span class="bad">Errado</span></div>'+
   '<div><span class="ac-bubbles">'+bubble('','partial')+bubble()+bubble()+'</span><span class="bad">Errado</span></div>'+
   '<div><span class="ac-bubbles">'+bubble('','filled')+bubble('','filled')+bubble()+'</span><span class="bad">Errado</span></div>'+
  '</div></div>';
 // O código de leitura (para o corretor do celular) é desenhado depois, pelo editor, medindo as bolinhas na folha.
 // A caixa da capa leva o número do bloco dela: um clique nas instruções abre as propriedades da capa.
 const intro=(cover?'<div class="ac-instructions-box ac-cover'+(cover.id===selected?' selected':'')+'" data-item="'+esc(cover.id)+'"><b>'+esc(cover.title||'Instruções')+'</b>'+coverList(cover)+coverSummary(cover,t)+'</div>':'')+
  (b.cardInstructions==='0'||(cover&&!String(b.content||'').trim())?'':'<div class="ac-instructions-box"><b>Instruções</b>'+instructions+'</div>'),above=count&&!beside;
 return '<section class="answer-card'+(above?' ac-wide':'')+(above&&perColumn>12?' ac-dense':'')+(above&&layout==='tight'?' ac-tight':'')+'">'+(above?'<div class="ac-head-row"><div class="ac-head-text">':'')+'<div class="ac-top"><div class="ac-top-text"><h2 class="ac-title">Cartão-resposta</h2>'+(count?'<div class="ac-score">Acertos: <span></span> de '+count+'</div>':'')+'</div>'+
  // No simulado, a turma vai na mesma linha e com a mesma letra do título do cartão.
  (docTypeOf(t.doc||{})==='simulado'?'<div class="ac-title ac-class" data-document-field="className" title="Turma"><span data-header-text="className">'+esc(t.doc?.className||'')+'</span></div>':'')+'</div>'+
  // Com o código no alto, o título e as instruções ficam ao lado dele; o preenchimento vai sempre abaixo do cartão.
  intro+(above?'</div>'+code+'</div>':'')+
  grid+
  (written.length?'<p class="ac-written"><b>Questões discursivas</b> ('+written.map(n=>questionNumber(n,number)).join(', ')+'): responda no próprio caderno de questões.</p>':'')+
  (count?guide:'')+
  '</section>';
}
export function itemElement(item,state,t,index,selected,start=0,end){
 const el=document.createElement('article');
 el.dataset.item=item.id;
 el.className='sheet-item '+(item.kind==='question'?'question':'content-block')+(item.id===selected?' selected':'');
 const l=item.layout||{};
 el.style.minHeight=start?'':clamp(l.minimumHeightMm??0,0,250)+'mm';
 el.style.width=clamp(l.width??100,15,100)+'%';
 el.style.marginInline=l.alignment==='right'?'auto 0':l.alignment==='center'?'auto':'0 auto';
 el.style.textAlign=l.alignment||'';
 el.style.fontSize=l.size?clamp(l.size,7,45)+'pt':'';
 el.style.marginBottom=l.spacing!=null?clamp(l.spacing,0,40)+'mm':'';
 if(l.color)el.style.color=l.color;
 if(item.kind==='question'||['text','callout','support'].includes(item.type))el.style.setProperty('--pgap',(item.paraSpace??6)+'pt');
 if(l.background)el.style.backgroundColor=l.background;
 if(l.border)el.style.border='1px solid var(--primary)';
 if(item.kind==='question'){
  const label=questionNumber(index,t.doc?questionCount(t.doc.items):0);
  const heading='<span class="question-heading">'+categoryDot((t.categories||[]).find(c=>c.id===item.categoryId))+(t.doc?.showQuestionPoints===false?'':'<span class="points '+esc(t.scoreStyle)+'">('+format(score(item),1)+' pts)</span> ')+'<b class="question-number">Questão '+label+'.</b></span>';
  const parts=questionParts(item,state,heading,t.doc?.showQuestionPoints!==false);
  const chunks=parts.slice(start,end);
  const optionsStart=chunks.findIndex(part=>part.includes('data-option='));
  if(optionsStart>=0){
   const options=chunks.splice(optionsStart,chunks.slice(optionsStart).filter(part=>part.includes('data-option=')).length);
   // Ordem das alternativas em colunas: de cima para baixo (padrão: A, B, C na 1ª coluna) ou em linhas.
   const cols=optionColumns(item),byColumn=cols>1&&item.layout?.order!=='row';
   chunks.splice(optionsStart,0,'<div class="option-grid'+(byColumn?' by-column':'')+'" style="--option-cols:'+cols+';--option-rows:'+Math.ceil(options.length/cols)+'">'+options.join('')+'</div>');
  }
  // Parte que continua na página seguinte: segue direto, sem repetir "Questão N. Continuação".
  el.innerHTML=chunks.join('');
  el.dataset.parts=parts.length;
 }else{
  el.innerHTML=item.type==='answer-card'?answerCard(item,t,selected):item.type==='cover'?coverBox(item,t):renderBlock(item,state);
  // Textos que podem ser editados direto na folha (duplo clique).
  if(['text','callout','title','subtitle'].includes(item.type)&&el.firstElementChild){
   el.firstElementChild.dataset.edit='block';
   el.firstElementChild.dataset.placeholder='Digite o texto';
  }
 }
 return el;
}
const variable = (sheet,key,value)=>sheet.style.setProperty('--'+key,value);
const institutionalHeader=(doc,state)=>headerMarkup(doc,state,schoolCrest);
function page(doc,state,t,pageNumber,first){
 const sheet=document.createElement('section');
 sheet.className='sheet '+(doc.orientation==='landscape'?'landscape':'')+(t.border?' framed':'');
 for(const [k,v] of Object.entries({primary:t.primary,secondary:t.secondary,'sheet-font':t.font,'sheet-size':t.size+'pt','title-size':t.titleSize+'pt','sheet-gap':t.gap+'mm','sheet-radius':(t.radius||0)+'mm'}))variable(sheet,k,v);
 const m=pageMargins(resolveMargins(doc,t),pageNumber);
 for(const side of ['top','right','bottom','left'])variable(sheet,'m-'+side,m[side]+'mm');
 if(t.header&&first){
  sheet.insertAdjacentHTML('beforeend',institutionalHeader(doc,state));
  sheet.insertAdjacentHTML('beforeend',categoryLegend(doc));
 }else if(t.header)sheet.insertAdjacentHTML('beforeend','<header class="paper-running">'+esc(doc.title)+'</header>');
 sheet.insertAdjacentHTML('beforeend','<div class="paper-body"></div>');
 if(t.footer||t.numbers)sheet.insertAdjacentHTML('beforeend','<footer class="paper-footer"><span>'+esc(t.footer?(t.footerText||(doc.showDiscipline!==false?doc.discipline:'')):'')+'</span><span class="page-number" data-page="'+pageNumber+'">'+(t.numbers?'Página '+pageNumber:'')+'</span></footer>');
 return sheet;
}
const PX_PER_MM=96/25.4;
// Espaço livre (px) entre o fim do conteúdo e o fim da área útil.
function freeBelow(body){
 const box=body.getBoundingClientRect();
 let bottom=box.top;
 for(const el of body.querySelectorAll('.sheet-item')){
  const r=el.getBoundingClientRect();
  bottom=Math.max(bottom,r.bottom+(parseFloat(getComputedStyle(el).marginBottom)||0));
 }
 return Math.max(0,box.bottom-bottom);
}
// Espaço livre (px) abaixo do conteúdo de uma coluna, até o fim da área útil da página.
function freeBelowIn(column,body){
 const limit=body.getBoundingClientRect().bottom;
 let bottom=column.getBoundingClientRect().top;
 for(const el of column.querySelectorAll(':scope > .sheet-item')){
  const r=el.getBoundingClientRect();
  bottom=Math.max(bottom,r.bottom+(parseFloat(getComputedStyle(el).marginBottom)||0));
 }
 return Math.max(0,limit-bottom);
}
// Espaço em branco de uma folha antes do fim do conteúdo, em mm de folha inteira: uma coluna de duas vale
// metade. end: a folha termina uma seção, e a sobra depois do último item não conta.
function wasteIn(body,end){
 const blocks=[...body.children];
 let total=0;
 blocks.forEach((block,i)=>{
  const last=i===blocks.length-1;
  if(!block.classList.contains('paper-row')){
   if(last&&!end)total+=freeBelow(body);
   return;
  }
  const columns=[...block.children],used=columns.findLastIndex(c=>c.querySelector('.sheet-item'));
  const bottom=last?body.getBoundingClientRect().bottom:block.getBoundingClientRect().bottom;
  columns.forEach((c,k)=>{
   if(last&&end&&k>=used)return;
   const item=c.lastElementChild,to=item?item.getBoundingClientRect().bottom:c.getBoundingClientRect().top;
   total+=Math.max(0,bottom-to)/columns.length;
  });
 });
 if(!blocks.length&&!end)total=body.clientHeight;
 return total/PX_PER_MM;
}
// Mede os itens e a área útil das páginas (em mm), para simular a paginação ao organizar as questões.
// Mede também cada ponto em que uma questão pode ser dividida.
export async function measureItems(doc,state,t,items){
 t={...t,categories:doc.categories||[],doc};
 const zone=document.createElement('div');
 zone.className='measure';
 document.body.append(zone);
 try{
  const cols=clamp(doc.columns??t.columns??1,1,3);
  const first=page(doc,state,t,1,true),other=page(doc,state,t,2,false);
  zone.append(first,other);
  const cap=other.querySelector('.paper-body').clientHeight/PX_PER_MM,firstCap=first.querySelector('.paper-body').clientHeight/PX_PER_MM;
  const body=other.querySelector('.paper-body');
  const row=document.createElement('div');row.className='paper-row';
  row.style.gridTemplateColumns='repeat('+cols+', minmax(0,1fr))';
  const columns=Array.from({length:cols},()=>{const c=document.createElement('div');c.className='paper-column';row.append(c);return c;});
  body.append(row);
  const holder=()=>{const div=document.createElement('div');return div;},wide=holder(),narrow=holder();
  body.append(wide);columns[0].append(narrow);
  const put=(item,span,start,end)=>{const el=itemElement(item,state,t,1,null,start,end),box=holder();box.append(el);(span?wide:narrow).append(box);return el;};
  const jobs=items.map(item=>{
   const span=Boolean(item.layout?.span??(item.type==='title')),el=put(item,span),parts=Number(el.dataset.parts)||0;
   const splits=[];
   if(parts>1&&item.kind==='question')for(let stop=1;stop<parts;stop++)if(goodStop(item,0,stop,parts,item.options?.length?optionColumns(item):1))splits.push([put(item,span,0,stop),put(item,span,stop)]);
   return {item,span,el,splits};
  });
  await ready(zone);
  const mm=el=>el.getBoundingClientRect().height/PX_PER_MM;
  const gap=t.gap;
  return {page:{first:firstCap,cap,cols,gap},specs:new Map(jobs.map(({item,span,el,splits})=>{
   const spacing=item.layout?.spacing!=null?clamp(item.layout.spacing,0,40):null;
   return [item.id,{h:mm(el),mg:spacing??gap,mgq:spacing??gap/2,q:item.kind==='question',span,title:['title','subtitle'].includes(item.type),splits:splits.map(([a,b])=>[mm(a),mm(b)])}];
  }))};
 }finally{zone.remove();}
}
async function ready(zone){
 await Promise.all([document.fonts.ready,...Array.from(zone.querySelectorAll('img'),img=>img.decode().catch(()=>{}))]);
}
// Modo questões: tudo numa folha só, em uma coluna, sem quebras de página. Só para editar na tela.
export async function continuous(doc,state,t,target,selected){
 t={...t,categories:doc.categories||[],doc};
 const zone=document.createElement('div');
 zone.className='measure';
 document.body.append(zone);
 try{
  const sheet=page(doc,state,t,1,true),body=sheet.querySelector('.paper-body');
  sheet.classList.add('continuous');sheet.querySelector('.paper-footer')?.remove();
  zone.append(sheet);
  let number=(doc.firstNumber||1)-1;
  for(const [i,item] of doc.items.entries()){
   if(joinsCard(doc.items,i))continue;// as instruções da capa saem dentro do cartão, como na folha
   if(item.kind==='question')number++;
   const el=itemElement(item,state,t,number,selected);
   if(item.type==='break'){el.classList.add('flow-break');el.innerHTML='<span>Quebra de página</span>';}
   body.append(el);
  }
  await ready(zone);
  target.replaceChildren(...zone.children);
  return {count:0,warnings:[],free:[]};
 }finally{zone.remove();}
}
export async function paginate(doc,state,t,target,selected){
 t={...t,categories:doc.categories||[],doc};
 const zone=document.createElement('div');
 zone.className='measure';
 document.body.append(zone);
 const warnings=[];
 const ended=new Set(); // folhas que terminam numa quebra pedida pelo usuário
 let sheet,body,cols,row,number=0,count=0,col=0;
 const columnCount=clamp(doc.columns??t.columns??1,1,3);
 function newPage(){
  sheet=page(doc,state,t,++count,count===1);
  zone.append(sheet);body=sheet.querySelector('.paper-body');row=null;
 }
 function newRow(){
  row=document.createElement('div');row.className='paper-row';
  row.style.gridTemplateColumns='repeat('+columnCount+', minmax(0,1fr))';
  cols=Array.from({length:columnCount},()=>{const div=document.createElement('div');div.className='paper-column';row.append(div);return div;});
  body.append(row);col=0;
 }
 function fits(){return body.scrollHeight<=body.clientHeight+1;}
 const leftover=()=>freeBelow(body);
 // O resto da questão, a partir da parte `from`, cabe nas colunas seguintes desta folha?
 async function restFits(item,from,parts,stops){
  const tried=[];
  const put=async(c,stop)=>{const el=itemElement(item,state,t,number,null,from,stop);cols[c].append(el);await ready(el);return el;};
  try{
   for(let c=col+1;c<columnCount;c++){
    const rest=await put(c);
    if(fits()){tried.push(rest);return true;}
    rest.remove();
    let best=0;
    for(const stop of stops.filter(s=>s>from&&s<parts)){const el=await put(c,stop),ok=fits();el.remove();if(!ok)break;best=stop;}
    if(best){tried.push(await put(c,best));from=best;}
   }
   return false;
  }finally{for(const el of tried)el.remove();}
 }
 newPage();
 try {
  for(let cursor=0;cursor<doc.items.length;cursor++){
   const item=doc.items[cursor];
   if(item.type==='break'){ended.add(count-1);newPage();continue;}
   // Rascunho: ocupa todo o espaço que sobra na página e nunca abre uma página nova.
   if(item.type==='draft'){
    // "Uma coluna": ocupa o resto da coluna atual; nas folhas de uma coluna, vale a largura inteira.
    if(item.layout?.span===false&&columnCount>1){
     if(!row)newRow();
     let placed=false;
     while(!placed){
      const el=itemElement(item,state,t,number,selected);
      cols[col].append(el);await ready(el);
      if(fits()){
       const free=freeBelowIn(cols[col],body);
       if(free>1)el.style.height=(el.getBoundingClientRect().height+free-1)+'px';
       placed=true;break;
      }
      el.remove();
      if(col+1<columnCount)col++;else break;
     }
     if(!placed)warnings.push('O bloco de Rascunho não coube em nenhuma coluna da página e foi omitido.');
     continue;
    }
    row=null;
    const el=itemElement(item,state,t,number,selected);
    body.append(el);await ready(el);
    if(!fits()){el.remove();warnings.push('O bloco de Rascunho não coube no espaço restante da página e foi omitido.');continue;}
    const free=leftover();
    if(free>1)el.style.height=(el.getBoundingClientRect().height+free-1)+'px';
    continue;
   }
   if(joinsCard(doc.items,cursor)){
    // Só junta se o quadro inteiro couber nesta folha; senão, capa numa folha e cartão na seguinte.
    const el=itemElement(doc.items[cursor+1],state,t,number,selected);
    body.append(el);await ready(el);const room=fits();el.remove();
    if(room)continue;
    t.coverApart=true;
   }
   if(item.kind==='question')number++;
   const spanning=item.layout?.span??(item.type==='title');
   const manual=doc.distribution==='manual'&&item.layout?.column!=null;
   let start=0,end,done=false;
   while(!done){
    if(!row&&!spanning)newRow();
    if(manual&&!spanning)col=clamp(item.layout.column-1,0,columnCount-1);
    const parent=spanning?body:cols[col];
    const el=itemElement(item,state,t,number,selected,start,end);
    parent.append(el);
    await ready(el);
    const next=doc.items[cursor+1];
    let keepNext=true;
    if(['title','subtitle'].includes(item.type)&&next&&next.type!=='break'){
     const companion=itemElement(next,state,t,number+1,null,0,next.kind==='question'?1:undefined);
     parent.append(companion);await ready(companion);keepNext=fits();companion.remove();
    }
    if(fits()&&(keepNext||body.querySelectorAll('.sheet-item').length===1)){
     if(spanning)row=null;
     done=true;continue;
    }
    el.remove();
    const parts=Number(el.dataset.parts);
    const empty=!body.querySelector('.sheet-item');
    // Pode passar para a coluna ao lado, desde que a questão inteira fique nesta folha.
    const besides=Boolean(item.layout?.keepTogether&&item.layout.splitColumns)&&!spanning&&!manual;
    if(parts>start+1&&(!item.layout?.keepTogether||besides||empty)){
     let best=0;
     // Só nos pontos em que a leitura não fica prejudicada; uma questão maior que a folha divide-se onde der.
     const optionCols=item.options?.length?optionColumns(item):1;
     const all=[];for(let stop=start+1;stop<parts;stop++)all.push(stop);
     const good=all.filter(stop=>goodStop(item,start,stop,parts,optionCols)),any=all.filter(stop=>start||stop>=2);
     for(const list of empty?[good,any]:[good]){
     for(const stop of list){
      const part=itemElement(item,state,t,number,selected,start,stop);
      parent.append(part);await ready(part);
      const room=fits();part.remove();
      if(!room)break;
      best=stop;
     }
     if(best)break;
     }
     if(best&&besides&&!empty&&!start&&!await restFits(item,best,parts,good))best=0;
     if(best){
      parent.append(itemElement(item,state,t,number,selected,start,best));start=best;
      if(!spanning&&!manual&&col+1<columnCount)col++;else newPage();
      continue;
     }
    }
    if(empty){
     parent.append(el);el.classList.add('oversize');
     warnings.push('Bloco '+(item.kind==='question'?number:item.type)+' excede a área útil de uma página.');
     if(cursor<doc.items.length-1&&next.type!=='break')newPage();
     done=true;continue;
    }
    if(!spanning&&!manual&&col+1<columnCount)col++;else newPage();
   }
   // Cartão-resposta: sempre seguido de uma folha em branco, sem número, cabeçalho ou rodapé.
   if(item.type==='answer-card'){
    ended.add(count-1);ended.add(count);
    newPage();
    sheet.classList.add('blank-page');
    for(const el of sheet.querySelectorAll('.paper-running,.paper-footer,.paper-header,.category-legend'))el.remove();
    sheet.insertAdjacentHTML('beforeend','<div class="blank-note" aria-hidden="true">Folha em branco (verso do cartão-resposta)</div>');
    const rest=doc.items.slice(cursor+1);
    if(rest.length&&rest[0].type!=='break')newPage();
   }
  }
  // O total só é conhecido no fim: completa "Página X de Y" nas folhas.
  // A contagem começa na folha da primeira questão: capa, cartão-resposta e textos antes dela ficam sem número.
  if(t.numbers){
   const sheets=[...zone.querySelectorAll('.sheet')];
   const start=Math.max(0,sheets.findIndex(sheet=>sheet.querySelector('.sheet-item.question')));
   const numbered=sheets.slice(start).filter(sheet=>!sheet.querySelector('.answer-card')&&!sheet.classList.contains('blank-page'));
   for(const sheet of sheets){
    const span=sheet.querySelector('.page-number');
    if(!span)continue;
    const position=numbered.indexOf(sheet);
    span.textContent=position<0?'':'Página '+(position+1)+' de '+numbered.length;
   }
  }
  const free=[...zone.querySelectorAll('.paper-body')].map(b=>freeBelow(b)/PX_PER_MM);
  // Espaço em branco no meio da prova, contando a sobra de cada coluna (mm de folha inteira).
  const waste=[...zone.querySelectorAll('.sheet')].map((s,i,list)=>wasteIn(s.querySelector('.paper-body'),i===list.length-1||ended.has(i)));
  target.replaceChildren(...zone.children);
  return {count,warnings,free,waste};
 }finally{zone.remove();}
}
