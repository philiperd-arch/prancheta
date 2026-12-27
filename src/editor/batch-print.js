// Impressão em lote: monta as folhas de várias provas numa página escondida e abre a impressão uma vez só.
// Usa a mesma composição da folha do editor, então sai igual à prova impressa sozinha.
import {store,ui} from './core.js';
import {esc,paginate} from '../render.js';
import {applyEvenPoints} from '../services.js';
import {answerSheet} from '../central.js';
import {paintCardCodes,stretchCards} from './answer-card.js';
import {isTouch,whenBack} from './print-wait.js';

let box=null;
export function clearBatch(){box?.remove();box=null;ui.batch='';document.body.classList.remove('batch');}
addEventListener('afterprint',()=>{if(box&&!isTouch())clearBatch();});
// Imprime a folha aberta. No computador termina quando a janela de impressão fecha; no celular, no próximo toque.
export function printSheet(){
 clearBatch();// folhas de um lote que ainda esperavam não podem sair no lugar desta
 window.print();
 return isTouch()?new Promise(whenBack):undefined;
}

const keyHtml=({doc,name,note})=>{
 const rows=answerSheet(doc),bad=rows.filter(r=>r.objective&&!r.answer).length;
 return '<section class="bk-card"><h2>'+esc(name)+'</h2><p>'+esc(note)+'</p><ol>'+rows.map(r=>'<li><span>'+r.number+'</span><b>'+(r.objective?r.answer||'?':'disc.')+'</b></li>').join('')+'</ol>'+(bad?'<p>'+bad+' sem resposta marcada.</p>':'')+'</section>';
};
// jobs: [{doc,name,note}]; what: {exam,cards,keys,duplex}. Devolve quantas folhas foram montadas.
export async function batchPrint(jobs,what,{title='Provas',step=()=>{}}={}){
 clearBatch();
 const root=document.createElement('div');root.id='print-batch';root.className='pages';document.body.append(root);box=root;
 const state=store.data,cards=[];let count=0;
 try{
  const add=(sheet,doc,list=root)=>{const w=document.createElement('div');w.className='sheet-wrap'+(doc.orientation==='landscape'?' land':'');if(sheet)w.append(sheet);if(list===root)root.append(w);else list.push(w);count++;return w;};
  for(const [i,{doc,name}] of jobs.entries()){
   step(i+1,jobs.length);await new Promise(r=>setTimeout(r));
   if(what.exam||what.cards){
    if(applyEvenPoints(doc))store.persist().catch(()=>{});
    const t=state.templates.find(t=>t.id===doc.templateId)||state.templates.find(t=>t.kind!=='model'),stage=document.createElement('div'),res=await paginate(doc,state,t,stage,null);
    // As folhas entram na página para medir o cartão (o código de leitura guarda a posição das bolinhas).
    const wraps=[...stage.children].map(s=>add(s,doc));
    stretchCards(root);for(const w of wraps)paintCardCodes(w,doc);
    if(res.warnings?.length)(what.warnings??=[]).push(name+': '+res.warnings.join(' '));
    const own=wraps.filter(w=>w.querySelector('.answer-card'));
    if(what.cards)for(const w of own)cards.push(w.cloneNode(true));
    if(!what.exam)for(const w of wraps){w.remove();count--;}
    else if(what.duplex&&wraps.length%2)add(null,doc);
   }
  }
  for(const w of cards){root.append(w);count++;if(what.duplex){const b=document.createElement('div');b.className='sheet-wrap'+(w.classList.contains('land')?' land':'');root.append(b);count++;}}
  if(what.keys){
   // Folhas A4 comuns, com os quadros medidos um a um: margens próprias no meio do lote fariam o navegador encolher tudo.
   let grid,sheet;const open=()=>{const w=document.createElement('div');w.className='sheet-wrap batch-keys';w.innerHTML='<h1>'+esc(title)+' · Gabaritos</h1><div class="bk-grid"></div>';root.append(w);count++;sheet=w;grid=w.lastChild;};
   open();
   for(const j of jobs){grid.insertAdjacentHTML('beforeend',keyHtml(j));const el=grid.lastChild;if(sheet.scrollHeight>sheet.clientHeight+1&&grid.children.length>1){open();grid.append(el);}}
  }
  await Promise.all([...root.querySelectorAll('img')].map(i=>i.decode?.().catch(()=>{})));await document.fonts?.ready;
  ui.batch=title;document.body.classList.add('batch');
  window.print();
  if(isTouch())whenBack(()=>{if(box===root)clearBatch();});
  return count;
 }catch(e){clearBatch();throw e;}
}
