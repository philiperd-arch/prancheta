// Descrição ao passar o mouse nos botões sem texto (só ícone, ×, ‹ ou uma letra), em todas as páginas.
// Vale para qualquer botão, inclusive os criados depois: usa o nome dado aos leitores de tela (aria-label) ou o texto
// escondido por falta de espaço. Quem já tem descrição própria (title ou data-tip) fica como está.
const CONTROL='button,a[href],summary,[role=button],label,input[type=color]';
export const wordless=text=>(String(text||'').match(/[\p{L}\p{N}]/gu)||[]).length<2;
export function hoverName(el){
 if(el.dataset.tip||(el.title&&el.title!==el.dataset.hoverName))return;
 const file=el.matches('label')&&el.querySelector('input[type=file]');
 if(el.matches('label')&&!file)return;
 const name=wordless(el.innerText)?(el.getAttribute('aria-label')||file?.getAttribute?.('aria-label')||el.textContent||'').replace(/\s+/g,' ').trim():'';
 if(!wordless(name))el.title=el.dataset.hoverName=name;
 else if(el.dataset.hoverName){el.removeAttribute('title');delete el.dataset.hoverName;}
}
if(typeof document!=='undefined')document.addEventListener('pointerover',e=>{const el=e.target.closest?.(CONTROL);if(el)hoverName(el);},true);
