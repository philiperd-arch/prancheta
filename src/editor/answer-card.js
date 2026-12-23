// Cartão-resposta: código de leitura para o corretor no celular e campos da capa.
import {doc,get,pages,ui} from './core.js';
import {block,score,total} from '../models.js';
import {DEFAULT_CARD_INSTRUCTIONS,cardColumnsFit} from '../render.js';
import {codeSvg,encodeCard,hash16} from '../cardcode.js';
import {label,select} from '../fields.js';
import {mutate,render} from './sheet.js';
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
export function stretchCards(){
 for(const card of pages.querySelectorAll('.answer-card')){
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
export function paintCardCodes(){
 const d=doc();
 for(const card of pages.querySelectorAll('.answer-card')){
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
// ---- Capa com cartão-resposta ----
export function cardFields(q){
 const d=doc(),objective_=d.items.filter(i=>i.kind==='question'&&i.options?.length&&i.type!=='matching');
 const width=Math.max(2,...objective_.map(i=>i.type==='true_false'?2:i.options.length));
 const fit=cardColumnsFit(d,templateOf(d),width,objective_.some(i=>i.type==='multiple_response'));
 const options=[['auto','Automático'],...[1,2,3,4,5].map(n=>[String(n),n===1?'1 coluna':n+' colunas'])];
 const columns=label('Colunas do cartão',select('cardColumns',options,q.cardColumns?String(q.cardColumns):'auto'))+
  '<p class="hint">'+(Number(q.cardColumns)>fit?'<b>Atenção:</b> nesta folha cabem no máximo '+fit+' colunas'+(width>2?' com '+width+' alternativas':'')+'; o cartão usa '+fit+'.':'Nesta folha cabem até '+fit+' colunas'+(width>2?' com '+width+' alternativas':'')+'. Automático usa cerca de 7 questões por coluna.')+'</p>';
 return columns+'<p class="hint">O cartão é montado automaticamente com as questões objetivas da prova, na mesma numeração, e se atualiza quando as questões mudam. Fica no início da prova, seguido de uma quebra de página.</p>'+
  label('Instruções',richField('content',q.content,{label:'Instruções do cartão-resposta',placeholder:DEFAULT_CARD_INSTRUCTIONS}))+
  '<p class="hint">Deixe em branco para usar o texto padrão.</p>';
}
export function addAnswerCard(){
 const existing=doc().items.find(i=>i.type==='answer-card');
 if(existing){
  ui.selected=existing.id;ui.preview=false;render();
  get('[data-item="'+CSS.escape(existing.id)+'"]')?.scrollIntoView({block:'center',behavior:'smooth'});
  ui.notice='Esta avaliação já tem uma capa com cartão-resposta.';paintStatus();
  return;
 }
 const card={...block('answer-card',''),layout:{span:true}};
 ui.selected=card.id;ui.preview=false;
 mutate(d=>{
  const items=[card];
  if(d.items[0]?.type!=='break')items.push(block('break'));
  d.items.unshift(...items);
 });
 get('#canvas')?.scrollTo({top:0,behavior:'smooth'});
 ui.notice='Capa com cartão-resposta adicionada no início da prova. Use Desfazer para remover.';paintStatus();
}
