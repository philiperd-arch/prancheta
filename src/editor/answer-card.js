// Cartão-resposta: código de leitura para o corretor no celular e campos da capa.
import {doc,get,pages,ui} from './core.js';
import {block,score,total} from '../models.js';
import {DEFAULT_CARD_INSTRUCTIONS,DEFAULT_COVER_INSTRUCTIONS} from '../render.js';
import {cardPlan,MAX_CARD_COLUMNS} from '../card-layout.js';
import {codeSvg,encodeCard,hash16} from '../cardcode.js';
import {input,label,select} from '../fields.js';
import {mutate,render,waitPages} from './sheet.js';
import {paintStatus} from './account.js';
import {richField} from './rich-field.js';
import {templateOf} from './margin-menu.js';

// ---- Código de leitura do cartão-resposta (corretor no celular) ----
// Mede na folha a posição das bolinhas em relação às quatro marcas pretas e grava tudo, com o gabarito
// e os pontos, num código impresso no topo do cartão. O celular lê a foto sem precisar do computador.
function cardRows(d){
 const rows=[];let number=0;
 for(const q of d.items){
  if(q.kind!=='question')continue;
  number++;
  if(!q.options?.length||q.type==='matching')continue;
  const tf=q.type==='true_false';
  rows.push({number,type:tf?'tf':q.type==='multiple_response'?'mr':'mc',count:tf?2:q.options.length,
   answer:q.options.flatMap((o,i)=>q.answer?.correctOptionIds?.includes(o.id)?[i]:[]),points:score(q)/100});
 }
 return rows;
}
// Cartão-resposta: a borda arredondada desce até o fim da área útil da página (margem de baixo),
// quando ele é o último bloco da folha. Medido na folha já montada.
export function stretchCards(root=pages){
 for(const card of root.querySelectorAll('.answer-card')){
  card.style.minHeight='';
  const body=card.closest('.paper-body'),item=card.closest('.sheet-item');
  if(!body||!item)continue;
  const ib=item.getBoundingClientRect().bottom;
  if([...body.querySelectorAll('.sheet-item')].some(el=>el!==item&&el.getBoundingClientRect().bottom>ib+0.5))continue;
  const k=card.offsetHeight/(card.getBoundingClientRect().height||1);
  const gap=(body.getBoundingClientRect().bottom-card.getBoundingClientRect().bottom)*k-0.5;
  if(gap>0)card.style.minHeight=(card.offsetHeight+gap)+'px';
 }
}
// Modo questões no celular: a folha é mais estreita que a impressa; o gabarito que não couber na largura encolhe por inteiro.
export function shrinkCards(root=pages){
 for(const grid of root.querySelectorAll('.ac-sheet')){
  grid.style.zoom='';
  const room=grid.parentElement.clientWidth,own=grid.offsetWidth;
  if(own>room+1)grid.style.zoom=Math.floor(room/own*1000)/1000;
 }
}
export function paintCardCodes(root=pages,d=doc()){
 for(const card of root.querySelectorAll('.answer-card')){
  const box=card.querySelector('[data-card-code]');
  if(!box)continue;
  const mark=k=>{const r=card.querySelector('.ac-mark.'+k)?.getBoundingClientRect();return r&&{x:r.left+r.width/2,y:r.top+r.height/2};};
  const tl=mark('tl'),tr=mark('tr'),bl=mark('bl');
  if(!tl||!tr||!bl||tr.x-tl.x<1||bl.y-tl.y<1){box.innerHTML='';continue;}
  const U=x=>(x-tl.x)/(tr.x-tl.x),V=y=>(y-tl.y)/(bl.y-tl.y);
  const cols=[...card.querySelectorAll('.ac-col')].map(col=>[...col.querySelectorAll('.ac-row')]).filter(r=>r.length);
  if(!cols.length){box.innerHTML='';continue;}
  const slots=row=>[...row.querySelectorAll(':scope>i')].map(i=>i.getBoundingClientRect());
  const first=slots(cols[0][0]);
  const center=r=>({x:r.left+r.width/2,y:r.top+r.height/2});
  const c0=center(first[0]),c1=first[1]?center(first[1]):{x:c0.x+first[0].width*1.2,y:c0.y};
  const r1=cols[0][1]?center(slots(cols[0][1])[0]):{x:c0.x,y:c0.y+first[0].height*1.3};
  const layout={y0:V(c0.y),dy:V(r1.y)-V(c0.y),dx:U(c1.x)-U(c0.x),rx:(first[0].width/2)/(tr.x-tl.x),ry:(first[0].height/2)/(bl.y-tl.y),
   cols:cols.map(rows=>({x0:U(center(slots(rows[0])[0]).x),rows:rows.length}))};
  const grid=encodeCard({examId:hash16(d.id),title:d.title,total:total(d)/100,rows:cardRows(d),layout});
  const svg=grid?codeSvg(grid):'';
  if(box.dataset.svg!==svg){box.innerHTML=svg;box.dataset.svg=svg;}
  box.title=grid?'Código de leitura do corretor no celular':'Prova grande demais para o código de leitura';
 }
}
// ---- Capa e cartão-resposta: dois blocos independentes ----
export function cardFields(q){
 const d=doc(),objective_=d.items.filter(i=>i.kind==='question'&&i.options?.length&&i.type!=='matching');
 const width=Math.max(2,...objective_.map(i=>i.type==='true_false'?2:i.options.length));
 const {max:fit,side,columns:used,layout}=cardPlan(d,templateOf(d),{count:objective_.length,width,multi:objective_.some(i=>i.type==='multiple_response'),chosen:Number(q.cardColumns)||0});
 const options=[['auto','Automático'],...Array.from({length:MAX_CARD_COLUMNS},(_,i)=>i+1).map(n=>[String(n),n===1?'1 coluna':n+' colunas'])];
 const columns=label('Colunas do cartão',select('cardColumns',options,q.cardColumns?String(q.cardColumns):'auto'))+
  '<p class="hint">'+(Number(q.cardColumns)>fit?'<b>Atenção:</b> nesta folha cabem no máximo '+fit+' colunas'+(width>2?' com '+width+' alternativas':'')+'; o cartão usa '+fit+'.':'Nesta folha cabem até '+fit+' colunas'+(width>2?' com '+width+' alternativas':'')+'. No automático, '+(q.cardColumns?'são cerca de 7 questões por coluna.':'este cartão usa '+used+(used===1?' coluna.':' colunas.')))+(side<fit?' Com mais de '+side+(side===1?' coluna':' colunas')+', o código de leitura vai para o alto do cartão'+(layout==='side'?'.':' (é o caso deste).'):'')+'</p>';
 return columns+'<p class="hint">O cartão é montado automaticamente com as questões objetivas da prova, na mesma numeração, e se atualiza quando as questões mudam. Fica no início da prova, seguido de uma quebra de página.</p>'+
  label('Instruções no cartão',select('cardInstructions',[['1','Mostrar'],['0','Não mostrar']],q.cardInstructions==='0'?'0':'1'))+
  label('Texto das instruções',richField('content',q.content,{label:'Instruções do cartão-resposta',placeholder:DEFAULT_CARD_INSTRUCTIONS}))+
  '<p class="hint">Deixe em branco para usar o texto padrão.</p>';
}
export function coverFields(q){
 return label('Título da capa',input('title',q.title||'','text','placeholder="Instruções"'))+
  label('Instruções (uma por linha)',richField('content',q.content,{label:'Instruções da capa',placeholder:DEFAULT_COVER_INSTRUCTIONS}))+
  '<p class="hint">Deixe em branco para usar o texto padrão.</p>'+
  label('Número de questões',select('coverSummary',[['1','Mostrar'],['0','Não mostrar']],q.coverSummary==='0'?'0':'1'))+
  '<p class="hint">O cabeçalho da escola aparece acima da capa. Para as questões começarem na mesma folha, exclua a quebra de página que vem logo depois da capa. Com o cartão-resposta logo abaixo, sem quebra de página, os dois formam um quadro só.</p>';
}
const goToBlock=(type,message)=>{
 const existing=doc().items.find(i=>i.type===type);
 if(!existing)return false;
 ui.selected=existing.id;ui.propTab='item';ui.preview=false;render();
 get('#pages [data-item="'+CSS.escape(existing.id)+'"]')?.scrollIntoView({block:'center',behavior:'smooth'});
 ui.notice=message;paintStatus();
 return true;
};
export function addCover(){
 if(goToBlock('cover','Esta avaliação já tem uma capa.'))return;
 const cover={...block('cover',''),layout:{span:true}};
 ui.selected=cover.id;ui.preview=false;
 mutate(d=>{
  // Com cartão-resposta no início, as instruções ficam no mesmo quadro dele, sem quebra de página.
  d.items.unshift(...(['break','answer-card'].includes(d.items[0]?.type)?[cover]:[cover,block('break')]));
  // Com a capa, as instruções não precisam se repetir no cartão.
  const card=d.items.find(i=>i.type==='answer-card');
  if(card&&!String(card.content||'').trim())card.cardInstructions='0';
 });
 get('#canvas')?.scrollTo({top:0,behavior:'smooth'});
 ui.notice='Capa adicionada no início da avaliação. Use Desfazer para remover.';paintStatus();
}
export function addAnswerCard(){
 if(goToBlock('answer-card','Esta avaliação já tem um cartão-resposta.'))return;
 const card={...block('answer-card',''),layout:{span:true}};
 ui.selected=card.id;ui.preview=false;
 mutate(d=>{
  // Logo depois da capa, se houver, no mesmo quadro: a quebra de página dela passa a vir depois do cartão.
  const at=d.items[0]?.type==='cover'?1:0;
  if(at)card.cardInstructions='0';
  const items=[card];
  if(d.items[at]?.type!=='break')items.push(block('break'));
  d.items.splice(at,0,...items);
 });
 waitPages().then(()=>get('#pages [data-item="'+CSS.escape(card.id)+'"]')?.scrollIntoView({block:'start',behavior:'smooth'}));
 ui.notice='Cartão-resposta adicionado no início da avaliação. Use Desfazer para remover.';paintStatus();
}
