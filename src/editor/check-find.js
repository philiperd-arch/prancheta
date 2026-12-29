// Central de revisão; localizar e substituir.
import {deviceText} from './touch-text.js';
import {button,dialog,doc,get,store,ui} from './core.js';
import {esc} from '../render.js';
import {findMatches,finder,replaceAll} from '../check.js';
import {mutate,show,waitPages,withPages} from './sheet.js';
import {reviewDocument} from '../review.js';
import {icon} from '../icons.js';
import {editMode,mode,setMode} from './view.js';
import {paintStatus} from './account.js';
import {commitInline,finishInline} from './inline-edit.js';
import {selectItem} from './selection.js';
import {itemLabel} from './reorder.js';

export function goToItem(itemId){
 if(!itemId)return;
 if(['pages','table'].includes(mode()))setMode(editMode());
 if(ui.inline&&ui.inline.id!==itemId)finishInline({silent:true});
 selectItem(itemId);
 // Questão recém-inserida: espera a folha ser redesenhada com ela.
 waitPages().then(()=>{
  const el=get('#pages [data-item="'+CSS.escape(itemId)+'"]');
  el?.scrollIntoView({block:'center',behavior:'smooth'});
  el?.classList.add('flash');setTimeout(()=>el?.classList.remove('flash'),1400);
 });
}
// Medidas da folha montada: imagens fora da área útil, blocos maiores que a folha e situação do cartão.
function measureSheets(){
 const pagesBox=get('#pages'),idOf=el=>el.closest('[data-item]')?.dataset.item;
 const outside=[...pagesBox.querySelectorAll('.asset-picture')].filter(el=>{
  const area=el.closest('.paper-body')?.getBoundingClientRect(),r=(el.querySelector('.crop')||el).getBoundingClientRect();
  return area&&r.width&&(r.left<area.left-2||r.right>area.right+2||r.bottom>area.bottom+2);
 }).map(idOf).filter(Boolean);
 const card=pagesBox.querySelector('.answer-card');
 return {count:pagesBox.querySelectorAll('.sheet-wrap').length,outside,oversize:[...pagesBox.querySelectorAll('.sheet-item.oversize')].map(idOf),
  card:card&&{fits:!card.closest('.oversize'),code:Boolean(card.querySelector('[data-card-code] svg'))}};
}
// Gráfico de barras: quantas vezes cada letra é a resposta certa. Clicar numa barra mostra as questões.
function keyChart(key){
 if(!key.count)return '';
 const most=Math.max(...key.letters.map(l=>l.questions.length)),step=most<=5?1:Math.ceil(most/5),top=Math.max(step,Math.ceil(most/step)*step);
 const names=l=>l.questions.length?'Questões '+l.questions.map(q=>q.number).join(', '):'Nenhuma questão';
 return '<section class="rv-key'+(key.uneven?' uneven':'')+'"><h3>'+icon(key.uneven?'warning':'circleCheck')+'<span>'+(key.uneven?'Distribuição desigual do gabarito':'Distribuição do gabarito')+'<small>Quantas vezes cada letra é a resposta certa ('+key.count+(key.count===1?' questão':' questões')+' de múltipla escolha).</small></span></h3>'+
  '<div class="rv-chart" role="group" aria-label="Respostas certas por letra"><div class="rv-grid" aria-hidden="true">'+Array.from({length:top/step+1},(_,i)=>'<span style="bottom:'+(i*step/top*100)+'%">'+i*step+'</span>').join('')+'</div>'+
  key.letters.map(l=>'<button type="button" class="rv-bar" data-letter="'+l.letter+'" aria-expanded="false" title="'+l.letter+': '+l.questions.length+' · '+names(l)+'" aria-label="Letra '+l.letter+': '+l.questions.length+'. '+names(l)+'"><span class="rv-plot"><b style="bottom:'+(l.questions.length/top*100)+'%">'+l.questions.length+'</b><i style="height:'+(l.questions.length/top*100)+'%"></i></span><span class="rv-letter">'+l.letter+'</span></button>').join('')+'</div>'+
  key.letters.map(l=>'<p class="rv-questions" data-for="'+l.letter+'" hidden>Letra '+l.letter+': '+(l.questions.map(q=>'<button type="button" class="link" data-action="go-item" data-review="1" data-id="'+esc(q.id)+'">Questão '+q.number+'</button>').join(' ')||'nenhuma questão')+'</p>').join('')+'</section>';
}
// ---- Central de revisão ----
export async function showCheck(beforePrint=false){
 if(ui.inline)commitInline();
 ui.backToReview=false;paintStatus();
 const sheet=await withPages(measureSheets);
 const r=reviewDocument(doc(),{assets:store.data.assets,sheet});
 const symbols={ok:'circleCheck',error:'circleAlert',warn:'warning',info:'info',off:'minus'},names={ok:'Certo',error:'Erro',warn:'Atenção',info:'Sugestão',off:'Não se aplica'};
 const line=i=>'<li class="rv-'+i.level+'">'+(i.itemId?'<button type="button" data-action="go-item" data-review="1" data-id="'+esc(i.itemId)+'"><b>'+esc(itemLabel(i.itemId))+'</b><span>'+esc(i.text)+'</span>'+icon('chevronRight')+'</button>':'<p>'+esc(i.text)+'</p>')+'</li>';
 const check=c=>'<li class="rv-check rv-'+c.level+'"><div title="'+names[c.level]+'">'+icon(symbols[c.level])+'<span>'+esc(c.title)+'</span>'+(c.items.length?'<em>'+c.items.length+'</em>':'')+(c.id==='score'&&c.items.length?button('distribute',null,'Distribuir pontos'):'')+'</div>'+(c.items.length?'<ul>'+c.items.map(line).join('')+'</ul>':'')+'</li>';
 const plural=(n,one,many)=>n+' '+(n===1?one:many);
 const found=[r.errors&&plural(r.errors,'erro','erros'),r.warnings&&plural(r.warnings,'aviso','avisos')].filter(Boolean).join(' e ');
 show(beforePrint?'Antes de imprimir':'Revisão da avaliação','<div class="review">'+(beforePrint?'<p class="warning">A revisão encontrou erros nesta avaliação.</p>':'')+
  '<p class="rv-summary">'+(found?'Há '+found+'. '+deviceText('Clique')+' numa pendência para ir até a questão.':'Avaliação pronta para exportar.')+'</p>'+
  '<div class="rv-stats"><div><small>Questões</small><b>'+r.questions+'</b></div><div><small>Pontuação</small><b>'+r.sum+(r.target&&r.target!==r.sum?' <span>/ '+r.target+'</span>':'')+'</b></div><div><small>Folhas</small><b>'+r.pages+'</b></div></div>'+
  '<ul class="rv-list">'+r.checks.map(check).join('')+'</ul>'+keyChart(r.key)+
  (beforePrint?'<div class="account-actions">'+button('close',null,'Voltar e corrigir','class="primary"')+button('print','file','Imprimir mesmo assim','data-force="1"')+'</div>':'')+'</div>',null);
}
// ---- Localizar e substituir ----
let findState={query:'',replacement:'',caseSensitive:false,wholeWord:false};
export function showFind(){
 if(ui.inline)finishInline({silent:true});
 const f=findState;
 show('Localizar e substituir','<form id="find-form" class="find-form" autocomplete="off">'+
  '<label>Localizar<input name="query" value="'+esc(f.query)+'" autofocus></label>'+
  '<label>Substituir por<input name="replacement" value="'+esc(f.replacement)+'"></label>'+
  '<div class="find-options"><label class="check-field"><input type="checkbox" name="caseSensitive"'+(f.caseSensitive?' checked':'')+'> Diferenciar maiúsculas</label><label class="check-field"><input type="checkbox" name="wholeWord"'+(f.wholeWord?' checked':'')+'> Palavra inteira</label></div>'+
  '<div id="find-results" class="find-results" aria-live="polite"></div>'+
  '<div class="account-actions">'+button('replace-all','undo','Substituir tudo','class="primary"')+button('close',null,'Fechar')+'</div></form>');
 dialog.dataset.view='find';
 paintFindResults();
 requestAnimationFrame(()=>{const i=dialog.querySelector('input[name=query]');i?.focus();i?.select();});
}
function readFind(){
 const form=get('#find-form');
 if(!form)return;
 findState={query:form.query.value,replacement:form.replacement.value,caseSensitive:form.caseSensitive.checked,wholeWord:form.wholeWord.checked};
}
export function paintFindResults(){
 readFind();
 const box=get('#find-results');
 if(!box)return;
 const re=finder(findState.query,findState);
 if(!re){box.innerHTML='<p class="hint">Digite o que procurar. A busca passa por enunciados, alternativas, subitens, textos e resoluções desta avaliação.</p>';return;}
 const results=findMatches(doc().items,re);
 box.innerHTML='<p class="hint">'+(results.length?results.length+(results.length===1?' ocorrência':' ocorrências'):'Nada encontrado.')+'</p>'+
  results.slice(0,80).map(r=>'<button type="button" class="find-hit" data-action="go-item" data-id="'+esc(r.itemId)+'"><b>'+esc(itemLabel(r.itemId))+'</b> <small>'+esc(r.where)+'</small><span>'+esc(r.before)+'<mark>'+esc(r.match)+'</mark>'+esc(r.after)+'</span></button>').join('')+
  (results.length>80?'<p class="hint">Mostrando as 80 primeiras.</p>':'');
}
export function doReplaceAll(){
 readFind();
 const re=finder(findState.query,findState);
 if(!re)return;
 const n=findMatches(doc().items,re).length;
 if(!n){paintFindResults();return;}
 if(!confirm('Substituir '+n+(n===1?' ocorrência':' ocorrências')+' de “'+findState.query+'” por “'+findState.replacement+'”?\n\n'+deviceText('Dá para desfazer com Ctrl+Z.')))return;
 let done=0;
 mutate(d=>{done=replaceAll(d.items,finder(findState.query,findState),esc(findState.replacement));});
 ui.notice=done+(done===1?' substituição feita.':' substituições feitas.');paintStatus();
 paintFindResults();
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initCheckFind(){
 // Barra do gráfico: mostra as questões daquela letra.
 get('#dialog').addEventListener('click',e=>{
  const bar=e.target.closest('.rv-bar');
  if(!bar)return;
  const open=bar.getAttribute('aria-expanded')!=='true';
  for(const b of dialog.querySelectorAll('.rv-bar'))b.setAttribute('aria-expanded',open&&b===bar);
  for(const p of dialog.querySelectorAll('.rv-questions'))p.hidden=!(open&&p.dataset.for===bar.dataset.letter);
 });
 get('#dialog').addEventListener('input',e=>{if(e.target.closest('#find-form'))paintFindResults();});
}
