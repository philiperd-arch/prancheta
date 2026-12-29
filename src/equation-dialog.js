// Janela de equação para páginas com quadro de texto simples (pedidos avulsos): o mesmo editor visual da prova,
// numa folha que sobe de baixo no celular. Devolve o LaTeX; quem chama põe no texto.
import {esc} from './render.js';
import {FORMULA_GROUPS,mvClick,mvInsertCode,mvKey,mvLoad,mvMount,mvType,visual} from './equation-visual.js';
import './equation-dialog.css';
import {icon} from './icons.js';

const BLANK='\u200b\u200b';// o teclado do celular só avisa que apagou se houver algo para apagar
// onDone({tex,display}); tex vazio = tirar a equação.
export function openEquation({tex='',display=false,editing=false,onDone,onCancel=()=>{}}){
 const box=document.createElement('dialog');box.className='eq-dialog';box.setAttribute('aria-label','Equação');
 box.innerHTML='<div class="eq-head"><b>Equação</b><button type="button" class="eq-x" aria-label="Cancelar">'+icon('close')+'</button></div>'+
  '<div class="eq-place" role="radiogroup" aria-label="Onde fica"><button type="button" role="radio" data-display="0">No meio do texto</button><button type="button" role="radio" data-display="1">Em linha própria</button></div>'+
  '<div class="eq-box"><div class="mv-editor" aria-hidden="true"></div><textarea class="eq-keys" rows="1" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Digite a equação"></textarea></div>'+
  '<div class="eq-moves"><button type="button" data-key="ArrowLeft" aria-label="Voltar">←</button><button type="button" data-key="ArrowRight" aria-label="Avançar">→</button><button type="button" data-key="Tab">Próxima caixa</button><button type="button" data-key="Backspace" aria-label="Apagar">⌫</button></div>'+
  '<div class="eq-tabs">'+FORMULA_GROUPS.map(([n],i)=>'<button type="button" data-tab="'+i+'">'+n+'</button>').join('')+'</div><div class="eq-palette"></div>'+
  '<details class="eq-code"><summary>Escrever em LaTeX</summary><textarea rows="2" spellcheck="false" autocapitalize="off" aria-label="LaTeX" placeholder="P = \\frac{V^2}{R}"></textarea></details>'+
  '<div class="eq-foot">'+(editing?'<button type="button" class="eq-remove">Remover</button>':'')+'<button type="button" class="eq-ok primary">'+(editing?'Salvar equação':'Inserir equação')+'</button></div>';
 document.body.append(box);
 const $=s=>box.querySelector(s),keys=$('.eq-keys'),code=$('.eq-code textarea'),view=$('.mv-editor');
 let last=BLANK,composing=false;
 const place=v=>{display=v;box.querySelectorAll('[data-display]').forEach(b=>b.setAttribute('aria-checked',(b.dataset.display==='1')===v));};
 const palette=i=>{box.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.tab)===i));$('.eq-palette').innerHTML=FORMULA_GROUPS[i][1].map(([c,l,t])=>'<button type="button" data-code="'+esc(c)+'" title="'+esc(t||c)+'" aria-label="'+esc(t||c)+'">'+l+'</button>').join('');};
 const reset=()=>{keys.value=last=BLANK;keys.setSelectionRange(BLANK.length,BLANK.length);};
 const write=()=>{keys.focus({preventScroll:true});reset();};
 let done=false;
 function close(apply,value=code.value){
  if(done)return;done=true;visual.mv=null;vv?.removeEventListener('resize',fit);vv?.removeEventListener('scroll',fit);box.close();box.remove();
  const t=value.replace(/\s*\n\s*/g,' ').replace(/(^|[^\\])\$+/g,'$1').trim();
  if(apply)onDone({tex:t,display});else onCancel();
 }
 visual.changed=t=>{code.value=t;view.querySelector('.mv-caret')?.scrollIntoView({block:'nearest',inline:'nearest'});};
 visual.finish=()=>close(true);visual.inText=()=>false;visual.opened=Date.now();
 code.value=tex;mvMount(view,tex);view.focus=write;// os botões da paleta devolvem o teclado para cá
 place(display);palette(0);box.showModal();write();
 // Com o teclado do celular aberto, a janela fica logo acima dele.
 const vv=window.visualViewport,fit=()=>{if(innerWidth>560)return;box.style.marginBottom=Math.max(0,innerHeight-vv.height-vv.offsetTop)+'px';box.style.maxHeight=vv.height-8+'px';box.classList.toggle('tight',vv.height<560);};
 if(vv){vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit);fit();}
 keys.addEventListener('keydown',e=>{if(!e.isComposing&&e.key!=='Process'&&e.key!=='Unidentified'&&e.key!=='Dead'){if(e.key==='$')e.preventDefault();else mvKey(e);}});
 // Teclado do celular: não diz qual tecla foi, só muda o texto do campo. A diferença vira digitação ou apagar.
 keys.addEventListener('compositionstart',()=>{composing=true;});
 keys.addEventListener('compositionend',()=>{composing=false;type();reset();});
 const type=()=>{
  const now=keys.value;let same=0;while(same<now.length&&same<last.length&&now[same]===last[same])same++;
  for(let i=last.length;i>same;i--)mvKey({key:'Backspace',preventDefault(){}});
  for(const ch of now.slice(same).replace(/[\n\u200b$]/g,''))mvType(ch);
  last=now;
 };
 keys.addEventListener('input',()=>{const enter=keys.value.includes('\n');type();if(!composing)reset();if(enter)visual.finish();});
 keys.addEventListener('paste',e=>{e.preventDefault();const t=e.clipboardData.getData('text/plain').trim().replace(/^\$+|\$+$/g,'');if(t)mvInsertCode(t);});
 code.addEventListener('input',()=>mvLoad(code.value));
 // Tocar nos botões não fecha o teclado do celular.
 box.addEventListener('pointerdown',e=>{if(e.target.closest('button,.mv-editor'))e.preventDefault();});
 box.addEventListener('mousedown',e=>{if(e.target.closest('button,.mv-editor'))e.preventDefault();});
 box.addEventListener('cancel',e=>{e.preventDefault();close(false);});
 box.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b){if(e.target.closest('.mv-editor'))mvClick(e);return;}
  if(b.dataset.code)mvInsertCode(b.dataset.code);
  else if(b.dataset.tab)palette(Number(b.dataset.tab));
  else if(b.dataset.display)place(b.dataset.display==='1');
  else if(b.dataset.key){mvKey({key:b.dataset.key,preventDefault(){}});write();}
  else if(b.matches('.eq-x'))close(false);
  else if(b.matches('.eq-remove'))close(true,'');
  // "\alpha" digitado sem espaço no fim também vira símbolo.
  else if(b.matches('.eq-ok')){mvType(' ');close(true);}
 });
}
