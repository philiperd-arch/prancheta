// Verificar prova; localizar e substituir.
import {button,dialog,doc,get,store,ui} from './core.js';
import {esc} from '../render.js';
import {checkDocument,findMatches,finder,replaceAll} from '../check.js';
import {mutate,show,waitPages} from './sheet.js';
import {paintStatus} from './account.js';
import {commitInline,finishInline} from './inline-edit.js';
import {selectItem} from './selection.js';
import {itemLabel} from './reorder.js';

// ---- Verificar prova ----
export function goToItem(itemId){
 if(!itemId)return;
 if(ui.inline&&ui.inline.id!==itemId)finishInline({silent:true});
 selectItem(itemId);
 // Questão recém-inserida: espera a folha ser redesenhada com ela.
 waitPages().then(()=>{
  const el=get('#pages [data-item="'+CSS.escape(itemId)+'"]');
  el?.scrollIntoView({block:'center',behavior:'smooth'});
  el?.classList.add('flash');setTimeout(()=>el?.classList.remove('flash'),1400);
 });
}
export function showCheck(beforePrint=false){
 if(ui.inline)commitInline();
 const issues=checkDocument(doc(),{assets:store.data.assets});
 const icons={error:'✖',warn:'!',info:'i'};
 const names={error:'Erro',warn:'Atenção',info:'Sugestão'};
 const groups=new Map();
 for(const i of issues){const k=i.itemId||'';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);}
 const counts=['error','warn','info'].map(l=>[l,issues.filter(i=>i.level===l).length]).filter(([,n])=>n);
 const body=!issues.length?'<p class="check-ok">✔ Tudo certo: nenhum problema encontrado.</p>':
  '<p class="check-summary">'+counts.map(([l,n])=>'<span class="check-'+l+'">'+n+' '+(n===1?names[l].toLowerCase():{error:'erros',warn:'avisos',info:'sugestões'}[l])+'</span>').join(' · ')+'</p>'+
  '<div class="check-list">'+[...groups].map(([itemId,list])=>'<section><h4>'+(itemId?'<button type="button" class="link" data-action="go-item" data-id="'+esc(itemId)+'">'+esc(itemLabel(itemId))+'</button>':'Avaliação')+'</h4><ul>'+list.map(i=>'<li class="check-'+i.level+'"><span class="check-icon" title="'+names[i.level]+'">'+icons[i.level]+'</span>'+esc(i.text)+'</li>').join('')+'</ul></section>').join('')+'</div>';
 show(beforePrint?'Antes de imprimir':'Verificar avaliação',(beforePrint?'<p class="warning">A verificação encontrou erros nesta avaliação.</p>':'')+body+
  (beforePrint?'<div class="account-actions">'+button('close',null,'Voltar e corrigir','class="primary"')+button('print','file','Imprimir mesmo assim','data-force="1"')+'</div>':''));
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
 if(!confirm('Substituir '+n+(n===1?' ocorrência':' ocorrências')+' de “'+findState.query+'” por “'+findState.replacement+'”?\n\nDá para desfazer com Ctrl+Z.'))return;
 let done=0;
 mutate(d=>{done=replaceAll(d.items,finder(findState.query,findState),esc(findState.replacement));});
 ui.notice=done+(done===1?' substituição feita.':' substituições feitas.');paintStatus();
 paintFindResults();
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initCheckFind(){
 get('#dialog').addEventListener('input',e=>{if(e.target.closest('#find-form'))paintFindResults();});
}
