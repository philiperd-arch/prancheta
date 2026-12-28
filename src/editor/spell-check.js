// Corretor de texto: janela Corrigir texto (Revisão) e o que o sublinhado vermelho faz na folha e nas questões recebidas.
// A verificação em si está em src/spell/. "Ignorar" vale para a prova aberta; o dicionário próprio, para todas.
import {app,button,dialog,doc,get,store,ui} from './core.js';
import {esc} from '../render.js';
import {icon} from '../icons.js';
import {EMBED} from '../embed.js';
import {fixItem,fixText,wordsOf} from '../spell/words.js';
import {learn,suggestions,wrong} from '../spell/client.js';
import {canUnderline,keepWord,schedule,setUnderline,startUnderline,underlineOn} from '../spell/underline.js';
import {mutate,show} from './sheet.js';
import {finishInline} from './inline-edit.js';
import {itemLabel} from './reorder.js';
import {paintStatus} from './account.js';
import {paintRibbon} from './ribbon.js';

const own=()=>EMBED?[]:store.data.spelling?.words||[];
const low=w=>w.toLowerCase();
function fixIn(itemId,word,text){
 let n=0;mutate(d=>{for(const it of d.items)if(!itemId||it.id===itemId)n+=fixItem(it,word,text);});
 ui.notice=n?'“'+word+'” trocada por “'+text+'”'+(n>1?' em '+n+' lugares':'')+'.':'';paintStatus();
}
const ignore=word=>mutate(d=>{d.spellIgnore=[...new Set([...(d.spellIgnore||[]),low(word)])];});
function addWord(word){
 store.change(s=>{s.spelling={...s.spelling,words:[...new Set([...(s.spelling?.words||[]),low(word)])].sort((a,b)=>a.localeCompare(b,'pt-BR'))};});
 ui.notice='“'+word+'” foi para o seu dicionário.';paintStatus();schedule(0);
}

// ---- Janela Corrigir texto ----
let shown=0;
function pending(){
 const skip=new Set([...own(),...(doc().spellIgnore||[])]),by=new Map();
 for(const x of wordsOf(doc().items)){if(!wrong(x.word)||skip.has(low(x.word)))continue;if(!by.has(x.word))by.set(x.word,[]);by.get(x.word).push(x);}
 return by;
}
export async function showSpell(){
 if(ui.inline)finishInline({silent:true});
 show('Corrigir texto','<p class="hint">Verificando os textos da avaliação…</p>');dialog.dataset.view='spell';
 try{await learn(wordsOf(doc().items).map(x=>x.word));}
 catch{if(dialog.dataset.view==='spell')get('.modal-body').innerHTML='<p class="warning">Não foi possível carregar o dicionário. Confira a internet e tente de novo.</p>'+button('spell-check','redo','Tentar de novo');return;}
 if(dialog.open&&dialog.dataset.view==='spell')paint();
}
function paint(){
 const at=++shown,by=pending(),body=dialog.querySelector('.modal-body'),top=body.scrollTop,n=by.size,words=own(),skipped=doc().spellIgnore||[],opened=[...body.querySelectorAll('details[open]')].map(d=>d.dataset.k);
 const icon2=(a,ic,name,tip,w)=>button(a,ic,name,'class="mini icon-only" data-tip="'+esc(tip)+'" data-word="'+esc(w)+'"');
 const list=(k,title,a,ws)=>ws.length?'<details class="sp-kept" data-k="'+k+'"'+(opened.includes(k)?' open':'')+'><summary>'+title+' ('+ws.length+')</summary><div>'+ws.map(w=>'<span>'+esc(w)+button(a,'close','','class="mini" data-word="'+esc(w)+'" title="Voltar a verificar “'+esc(w)+'”" aria-label="Voltar a verificar '+esc(w)+'"')+'</span>').join('')+'</div></details>':'';
 body.innerHTML='<div class="spell"><p class="sp-sum" role="status">'+icon(n?'warning':'circleCheck')+'<span>'+(n?n+(n===1?' palavra para conferir':' palavras para conferir'):'Nenhum erro de ortografia encontrado.')+'</span></p>'+
  (canUnderline()?'<label class="check-field"><input type="checkbox" id="spell-line"'+(underlineOn()?' checked':'')+'> Sublinhar os erros em vermelho na tela (não sai na impressão)</label>':'')+
  '<ul class="sp-list">'+[...by].map(([w,xs])=>'<li data-word="'+esc(w)+'"><div class="sp-head"><b>'+esc(w)+'</b>'+(xs.length>1?'<small>'+xs.length+' vezes</small>':'')+'<span class="sp-tips"><small>Procurando…</small></span>'+icon2('spell-ignore','ban','Ignorar','Ignorar nesta avaliação',w)+icon2('spell-add','bookmark','Adicionar ao dicionário','Adicionar ao meu dicionário: aceita em todas as avaliações',w)+'</div>'+
   xs.slice(0,3).map(x=>'<button type="button" class="find-hit" data-action="go-item" data-id="'+esc(x.itemId)+'"><b>'+esc(itemLabel(x.itemId))+' <small>'+esc(x.where)+'</small></b><span>'+esc(x.before)+'<mark>'+esc(x.word)+'</mark>'+esc(x.after)+'</span></button>').join('')+(xs.length>3?'<small class="hint">e mais '+(xs.length-3)+'</small>':'')+'</li>').join('')+'</ul>'+
  list('ig','Ignoradas nesta avaliação','spell-unignore',skipped)+list('own','Meu dicionário','spell-remove',words)+
  '<p class="hint">Confere só a ortografia. Concordância, crase, vírgula e troca por outra palavra que existe (“esta” no lugar de “está”) precisam da sua leitura.</p></div>';
 body.scrollTop=top;
 (async()=>{for(const li of body.querySelectorAll('.sp-list>li')){
  const w=li.dataset.word,tips=await suggestions(w).catch(()=>[]);if(at!==shown)return;
  li.querySelector('.sp-tips').innerHTML=tips.length?tips.slice(0,4).map(t=>button('spell-fix',null,esc(t),'class="mini" data-word="'+esc(w)+'" data-text="'+esc(t)+'" title="Trocar por “'+esc(t)+'”"')).join(''):'<small>Sem sugestões</small>';
 }})();
}
export function spellAction(action,control){
 const w=control.dataset.word;
 if(action==='spell-check')return void showSpell();
 if(action==='spell-line'){setUnderline(!underlineOn());paintRibbon();return;}
 if(action==='spell-fix')fixIn('',w,control.dataset.text);
 else if(action==='spell-ignore')ignore(w);
 else if(action==='spell-add')addWord(w);
 else if(action==='spell-unignore')mutate(d=>{d.spellIgnore=(d.spellIgnore||[]).filter(x=>x!==w);});
 else if(action==='spell-remove')store.change(s=>{s.spelling={...s.spelling,words:(s.spelling?.words||[]).filter(x=>x!==w)};});
 else return;
 paint();schedule(0);
}

// ---- Sublinhado na tela ----
export function initSpell(){
 dialog.addEventListener('change',e=>{if(e.target.id==='spell-line'){setUnderline(e.target.checked);paintRibbon();}});
 startUnderline({
  roots:'#pages [data-item]:not(.answer-card),.rq-card .paste-stmt,.rq-card .paste-opts,.rq-card ol,#sim-area .sheet,#dialog .qe-sheet',
  skip:'.question-heading,.q-heading,.answer-card,.cover-summary,.lines,.edit-close,.presence,.item-tools,.draft-label,.asset-picture,.category-legend,small',
  words:()=>[...own(),...(EMBED?[]:doc().spellIgnore||[])],
  paused:()=>ui.preview,
  actions(el,word){
   const item=el.closest('#pages [data-item]')?.dataset.item,add=EMBED?null:()=>addWord(word);
   if(item)return {fix:x=>fixIn(item,word,x),ignore:EMBED?null:()=>ignore(word),ignoreTip:EMBED?'':'nesta avaliação',add};
   // Questão recebida: a correção abre a edição, para conferir antes de salvar.
   const card=el.closest('.rq-card'),edit=card?.querySelector('[data-action=rq-edit]');
   if(!edit)return {add};
   return {add,hint:'Abre a edição com a palavra trocada; confira e salve.',fix(x){
    const box=card.querySelector('.rq-edit'),ta=box.querySelector('textarea');
    if(box.hidden)edit.click();
    const r=fixText(ta.value,word,x);if(r.count){ta.value=r.text;ta.dispatchEvent(new Event('input',{bubbles:true}));}
    box.scrollIntoView({block:'nearest'});ta.focus();
   }};
  }
 });
}
