// Colar questões de texto.
import {app,button,dialog,get,item,ui} from './core.js';
import {option,question} from '../models.js';
import {esc} from '../render.js';
import {insertAt,oneColumn} from '../document-models.js';
import {parseQuestions} from '../paste.js';
import {mutate,render,show} from './sheet.js';
import {paintStatus} from './account.js';
import {finishInline} from './inline-edit.js';
import {goToItem} from './check-find.js';

// ---- Colar questões de texto ----
export function showPaste(text=''){
 show('Importar questões','<form id="paste-form" class="paste-form">'+
  '<p class="hint">Cole questões do Word, de um PDF ou de outra prova. O editor reconhece questões numeradas (1), 2.  Questão 3), alternativas (a) b) ou (A) (B)), a pontuação entre parênteses, como (2,0 pts), e o gabarito: “Resposta: B” ou um * depois da alternativa correta. O texto entra <b>sem formatação</b>.</p>'+
  '<textarea name="text" rows="12" spellcheck="false" placeholder="1) Qual dispositivo protege o motor contra sobrecarga?&#10;a) Contator&#10;b) Relé térmico *&#10;c) Botoeira">'+esc(text)+'</textarea>'+
  '<div id="paste-preview" class="paste-preview" aria-live="polite"></div>'+
  '<div class="account-actions"><button class="primary" id="paste-add" disabled>Adicionar</button>'+button('close',null,'Cancelar')+'</div></form>');
 dialog.dataset.view='paste';
 paintPastePreview();
 requestAnimationFrame(()=>dialog.querySelector('textarea')?.focus());
}
function paintPastePreview(){
 const form=get('#paste-form');
 if(!form)return;
 const qs=parseQuestions(form.text.value);
 const box=get('#paste-preview'),add=get('#paste-add');
 add.disabled=!qs.length;
 add.textContent=qs.length?'Adicionar '+qs.length+(qs.length===1?' questão':' questões'):'Adicionar';
 const typeName=t=>({multiple_choice:'múltipla escolha',multiple_response:'múltiplas respostas',true_false:'verdadeiro ou falso',essay:'discursiva'})[t];
 // Mostra o que foi reconhecido: enunciado completo e cada alternativa com a letra (a correta em verde).
 box.innerHTML=qs.map((q,i)=>{
  const right=q.options.map((o,k)=>o.correct?'ABCDEFGH'[k]:'').join('');
  const tags=[typeName(q.type),q.points!=null?String(q.points).replace('.',',')+' pts':null,q.options.length?(right?'gabarito '+right:'<span class="check-warn">sem gabarito</span>'):null].filter(Boolean).join(' · ');
  return '<div class="paste-q"><div class="paste-q-head"><b>Questão '+(i+1)+'</b><small>'+tags+'</small></div>'+
   '<div class="paste-stmt">'+(q.statement?esc(q.statement):'<span class="check-warn">sem enunciado</span>')+'</div>'+
   (q.options.length?'<ol class="paste-opts">'+q.options.map((o,k)=>'<li class="'+(o.correct?'is-right':'')+'"><span class="letter">'+'ABCDEFGH'[k]+'</span><span>'+(o.text?esc(o.text):'<span class="check-warn">vazia</span>')+'</span></li>').join('')+'</ol>':'')+
   '</div>';
 }).join('')||'<p class="hint">As questões reconhecidas aparecem aqui.</p>';
}
function buildQuestion(p){
 const q=question(p.type,esc(p.statement).replace(/\n/g,'<br>'));
 if(p.type==='true_false'){
  if(p.options.length===2&&p.options.some(o=>o.correct))q.answer.correctOptionIds=q.options.filter((_,i)=>p.options[i].correct).map(o=>o.id);
 }else if(p.options.length){
  q.options=p.options.map(o=>option(esc(o.text)));
  q.answer.correctOptionIds=q.options.filter((_,i)=>p.options[i].correct).map(o=>o.id);
 }
 if(p.points!=null)q.points=p.points;
 return q;
}
export function addPastedQuestions(form){
 const parsed=parseQuestions(form.text.value);
 if(!parsed.length)return;
 const fresh=parsed.map(buildQuestion);
 const current=item();
 const emptyCurrent=current?.kind==='question'&&/^(digite o enunciado aqui\.?)?$/i.test(String(current.statement?.[0]?.content||'').replace(/<[^>]*>/g,'').trim())&&current.statement.length===1;
 dialog.close();
 if(ui.inline)finishInline({silent:true});
 mutate(d=>{
  let at=insertAt(d.items,current?.id);
  if(emptyCurrent)d.items.splice(--at,1);
  d.items.splice(at,0,...oneColumn(d,fresh));
 });
 ui.selected=fresh[0].id;
 render();
 ui.notice=fresh.length+(fresh.length===1?' questão adicionada.':' questões adicionadas.')+' Confira o gabarito em Verificar avaliação.';paintStatus();
 goToItem(fresh[0].id);
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initPasteDialog(){
 get('#dialog').addEventListener('input',e=>{if(e.target.closest('#paste-form'))paintPastePreview();});
 // Caixas de marcar do painel: o texto Sim/Não acompanha na hora.
 app.addEventListener('change',e=>{
  const box=e.target.closest?.('.prop-row input[type=checkbox]');
  const text=box?.parentElement.querySelector('.prop-check-text');
  if(text)text.textContent=box.checked?'Sim':'Não';
 });
}
