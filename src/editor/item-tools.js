// Ferramentas ao lado do que está selecionado na folha: questão, alternativa, imagem, tabela, equação e cabeçalho.
// Ficam por cima da folha, fora dela: não entram na impressão nem no PDF.
import {button,doc,get,item,pages,ui} from './core.js';
import {option} from '../models.js';
import {letters} from '../services.js';
import {icon} from '../icons.js';
import {esc} from '../render.js';
import {mode,phone} from './view.js';
import {mutate} from './sheet.js';
import {canInline,finishInline,inlineItem,startInline} from './inline-edit.js';
import {currentStatementIndex,focusedOptionId,headerSelected,mutateItem,startHeaderEdit} from './selection.js';
import {currentImage,mutateImage} from './image-tools.js';
import {formula} from './formula-panel.js';
import {ribbonAction} from './ribbon.js';
import {duplicateItem,moveItem} from './shortcuts.js';
import {askTrash} from './trash.js';
import {deleteOption} from './options.js';
import {openContextMenu} from './context-menu.js';
import {itemLabel,replaceHeaderImage} from './reorder.js';
import {openProp} from './inspector.js';
import {EMBED} from '../embed.js';

const tool=(name,ic,title,extra='',text='')=>'<button type="button" data-tool="'+name+'" title="'+esc(title)+'" aria-label="'+esc(title)+'" '+extra+'>'+(ic?icon(ic):'')+(text?'<span>'+text+'</span>':'')+'</button>';
// Os mesmos comandos da faixa (rb-…), com o mesmo efeito.
const rb=(action,ic,title,extra='',text='')=>tool('ribbon',ic,title,'data-action="'+action+'" '+extra,text);
const sep='<i class="it-sep"></i>';
const off=on=>on?'':'disabled';

function questionTools(it){
 const items=doc().items,i=items.indexOf(it),fixed=['answer-card','cover'].includes(it.type);
 const optionId=focusedOptionId(),at=it.kind==='question'&&optionId?it.options.findIndex(o=>o.id===optionId):-1;
 let html='';
 if(at>=0){
  const name=it.type==='true_false'?['V','F'][at]:letters(at),right=it.answer.correctOptionIds.includes(optionId),free=it.type!=='true_false';
  html='<span class="it-group" role="group" aria-label="Alternativa '+name+'"><b>'+name+'</b>'+rb('rb-q-key','check',right?'Resposta correta (clique para desmarcar)':'Marcar como resposta correta','data-option="'+esc(optionId)+'" aria-pressed="'+right+'"',phone()?'Certa':'')+
   (free?tool('opt-up','arrowUp','Subir a alternativa',off(at>0))+tool('opt-down','arrowDown','Descer a alternativa',off(at<it.options.length-1))+tool('opt-add','plus','Nova alternativa abaixo',off(it.options.length<8))+tool('opt-delete','close','Excluir a alternativa '+name,off(it.options.length>2)):'')+'</span>'+(EMBED?'':sep);
 }
 if(EMBED)return html;
 // No celular, com o cursor numa alternativa, só as ferramentas dela: as da questão não caberiam na tela e ficam em “⋯”.
 if(html&&phone())return html+tool('more','ellipsis','Mais opções da questão');
 return html+'<button type="button" data-tool="grip" class="it-grip" draggable="true" data-item="'+esc(it.id)+'" tabindex="-1" title="Arraste para mudar de lugar" aria-label="Arraste para mudar de lugar">'+icon('grip')+'</button>'+
  (canInline(it)?ui.inline?tool('done','check','Concluir a edição (Esc)','class="it-main"'):tool('edit','pencil','Editar o texto (Enter)'):'')+
  (fixed?'':tool('copy','copy','Duplicar (Ctrl+D)'))+tool('up','arrowUp','Subir (Alt+↑)',off(i>0))+tool('down','arrowDown','Descer (Alt+↓)',off(i<items.length-1))+
  tool('delete','trash','Mover para a lixeira (Del)','class="danger"')+tool('more','ellipsis','Mais opções');
}
function headerTools(d){
 const toggle=(field,name)=>tool('header-toggle',null,(d[field]===false?'Mostrar ':'Esconder ')+name+' no cabeçalho','data-field="'+field+'" aria-pressed="'+(d[field]!==false)+'"',name);
 return tool('header-title','pencil','Editar o título','','Título')+tool('header-image','image','Trocar o símbolo da escola','','Símbolo')+sep+toggle('showDiscipline','Disciplina')+toggle('showTeacher','Professor')+toggle('showScore','Valor')+sep+tool('header-more','gear','Todas as opções do cabeçalho');
}
function blockTools(it){
 if(it?.kind!=='question'||!ui.inline||formula)return '';
 if(ui.cropMode)return rb('rb-crop','check','Concluir o corte (Enter)','class="it-main"','Concluir corte');
 const image=currentImage(),at=currentStatementIndex(),b=at!=null?it.statement[at]:null;
 const move=b?rb('rb-stmt-up','arrowUp','Subir este bloco',off(at>0))+rb('rb-stmt-down','arrowDown','Descer este bloco',off(at<it.statement.length-1))+rb('rb-stmt-remove','trash','Remover do enunciado','class="danger" '+off(it.statement.length>1)):'';
 if(image?.b){
  const w=Number(image.b.widthPercent)||70,align=image.b.alignment||'center';
  const side=(v,ic,name)=>tool('img-align',ic,name,'data-value="'+v+'" aria-pressed="'+(align===v)+'"');
  return tool('img-size','minus','Diminuir a imagem','data-step="-10" '+off(w>10))+tool('img-size','plus','Aumentar a imagem','data-step="10" '+off(w<100))+
   (ui.inline.optImage?'':sep+side('left','alignLeft','Imagem à esquerda')+side('center','alignCenter','Imagem no centro')+side('right','alignRight','Imagem à direita'))+
   sep+rb('rb-crop','crop','Cortar a imagem')+(ui.inline.optImage?rb('rb-opt-img-remove','trash','Remover a imagem','class="danger"'):sep+move);
 }
 if(b?.type==='table')return rb('rb-table','plus','Inserir linha abaixo','data-op="row+"','Linha')+rb('rb-table','plus','Inserir coluna à direita','data-op="col+"','Coluna')+rb('rb-table','minus','Excluir a linha','data-op="row-"','Linha')+rb('rb-table','minus','Excluir a coluna','data-op="col-"','Coluna')+sep+move;
 if(b?.type==='math')return rb('rb-math-edit','pencil','Editar a equação','','Editar')+sep+move;
 return '';
}
const set=(el,html)=>{if(el.dataset.html!==html){el.innerHTML=html;el.dataset.html=html;}el.hidden=!html;};
let shownFor=null,watched=[];
const watcher=new ResizeObserver(()=>placeItemTools());
export function paintItemTools(){
 const bar=get('#item-tools'),blocks=get('#block-tools'),here=get('#insert-here');
 if(!bar)return;
 const on=!ui.preview&&['page','questions'].includes(mode()),it=on?(ui.inline?inlineItem():item()):null,header=on&&!it&&headerSelected;
 set(bar,it?questionTools(it):header?headerTools(doc()):'');
 set(blocks,blockTools(it));
 here.hidden=EMBED||!it;
 const key=it?.id||(header?'header':null);
 if(key!==shownFor){shownFor=key;away(false);}
 bar.setAttribute('aria-label',it?'Ferramentas: '+itemLabel(it.id):'Ferramentas do cabeçalho');
 placeItemTools();
}
const anchors=()=>shownFor==='header'?[...pages.querySelectorAll('.paper-header')]:shownFor?[...pages.querySelectorAll('[data-item="'+CSS.escape(shownFor)+'"]')]:[];
function placeItemTools(){
 const canvas=get('#canvas'),bar=get('#item-tools'),blocks=get('#block-tools'),here=get('#insert-here'),list=anchors();
 // Acompanha a altura da questão enquanto se digita e a largura da área da folha.
 const want=[canvas,...list];
 if(want.length!==watched.length||want.some((el,i)=>el!==watched[i])){watcher.disconnect();watched=want;for(const el of want)watcher.observe(el);}
 for(const el of [bar,blocks,here])el.classList.toggle('unplaced',!list.length);
 if(!list.length)return;
 // Instruções dentro do cartão-resposta: uma questão não entra no meio do quadro.
 here.classList.toggle('unplaced',list[0].matches('.ac-cover'));
 const c=canvas.getBoundingClientRect(),put=(el,x,y)=>{
  const max=canvas.clientWidth-el.offsetWidth-6;
  el.style.left=Math.round(Math.max(6,Math.min(max,x-c.left))+canvas.scrollLeft)+'px';el.style.top=Math.round(Math.max(4,y-c.top+canvas.scrollTop))+'px';
 };
 const r=list[0].getBoundingClientRect(),last=list.at(-1).getBoundingClientRect();
 if(!bar.hidden)put(bar,r.right-bar.offsetWidth-(ui.inline?16:0),r.top-bar.offsetHeight-8);
 if(!here.hidden)put(here,last.left+last.width/2-here.offsetWidth/2,last.bottom-10);
 const target=!blocks.hidden&&pages.querySelector('.block-current');
 blocks.classList.toggle('unplaced',!target);
 if(target){
  const box=(target.querySelector('.crop')||target).getBoundingClientRect(),above=box.top-blocks.offsetHeight-8;
  // Sem lugar acima (bloco no começo da questão), fica logo abaixo.
  put(blocks,box.left+box.width/2-blocks.offsetWidth/2,above<r.top+4?box.bottom+8:above);
 }
}
// Com o mouse em outra questão, as ferramentas somem para não cobrir o texto dela.
function away(on){for(const s of ['#item-tools','#insert-here'])get(s).classList.toggle('away',on);}
const headerFile=Object.assign(document.createElement('input'),{type:'file',accept:'image/png,image/jpeg,image/webp,image/svg+xml',hidden:true});

function run(btn){
 const name=btn.dataset.tool,it=ui.inline?inlineItem():item();
 if(name==='ribbon'){ribbonAction(btn);return;}
 if(name==='header-title'){const f=pages.querySelector('.ih-title');if(f){const r=f.getBoundingClientRect();startHeaderEdit(f,{x:r.right-20,y:r.top+r.height/2});}return;}
 if(name==='header-image'){headerFile.value='';headerFile.click();return;}
 if(name==='header-toggle'){const k=btn.dataset.field;mutate(d=>{d[k]=d[k]===false;});return;}
 if(name==='header-more'){openProp('doc','Cabeçalho e rodapé','discipline');return;}
 if(!it)return;
 if(name==='edit')startInline(it.id);
 if(name==='done')finishInline();
 if(name==='copy')duplicateItem(it.id);
 if(name==='up'||name==='down')moveItem(it.id,name==='up'?-1:1);
 if(name==='delete'){if(ui.inline)finishInline({silent:true});askTrash(it.id);}
 if(name==='more'){const r=btn.getBoundingClientRect();openContextMenu(it.id,r.left,r.bottom+4);}
 if(name==='img-size'){const cur=currentImage(),step=Number(btn.dataset.step);if(cur)mutateImage(cur.at,b=>{b.widthPercent=Math.max(5,Math.min(100,Math.round((Number(b.widthPercent)||70)+step)));});}
 if(name==='img-align'){const cur=currentImage();if(cur)mutateImage(cur.at,b=>{b.alignment=btn.dataset.value;});}
 if(name.startsWith('opt-')){
  const id=focusedOptionId(),at=it.options?.findIndex(o=>o.id===id);
  if(!(at>=0))return;
  if(name==='opt-delete'){deleteOption(it.id,at);return;}
  if(name==='opt-add'){const fresh=option('');mutateItem(q=>{q.options.splice(at+1,0,fresh);q.updatedAt=new Date().toISOString();},{key:'option:'+fresh.id+':'+fresh.content[0].id+':',offset:0});return;}
  const to=at+(name==='opt-up'?-1:1);
  mutateItem(q=>{if(q.options[to]){[q.options[at],q.options[to]]=[q.options[to],q.options[at]];q.updatedAt=new Date().toISOString();}});
 }
}
// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initItemTools(){
 const canvas=get('#canvas');
 canvas.insertAdjacentHTML('beforeend','<div id="item-tools" class="item-tools" role="toolbar" hidden></div><div id="block-tools" class="item-tools" role="toolbar" aria-label="Ferramentas do bloco" hidden></div>'+button('add-question','plus','Inserir questão aqui','id="insert-here" class="insert-here" hidden'));
 document.body.append(headerFile);
 headerFile.addEventListener('change',()=>{if(headerFile.files[0])replaceHeaderImage(headerFile.files[0],doc().id);});
 for(const el of [get('#item-tools'),get('#block-tools'),get('#insert-here')]){
  el.addEventListener('mousedown',e=>{if(!e.target.closest('.it-grip'))e.preventDefault();});// o cursor continua no texto
  el.addEventListener('click',e=>{
   const btn=e.target.closest('[data-tool]');
   if(!btn)return;
   e.stopPropagation();
   if(!btn.disabled)run(btn);
  });
 }
 canvas.addEventListener('mousemove',e=>{
  const over=e.target.closest('#pages [data-item],.item-tools,.insert-here');
  if(over)away(Boolean(over.dataset.item&&over.dataset.item!==shownFor));
 });
}
