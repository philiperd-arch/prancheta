// Abriu uma parte recolhida: rola só o necessário para mostrá-la. Se ela não cabe inteira, o começo do cartão fica no alto.
const inset=(box,sel)=>{const e=box.querySelector(sel);return e&&getComputedStyle(e).position==='sticky'?e.offsetHeight:0;};
function scrollerOf(el){
 for(let e=el.parentElement;e;e=e.parentElement)if(/auto|scroll/.test(getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight+1)return e;
 return null;
}
// first: onde o cartão começa; last: onde termina o que abriu.
export function reveal(first,last=first){
 const box=first?.isConnected&&last?.isConnected&&scrollerOf(first);if(!box)return;
 const b=box.getBoundingClientRect(),top=b.top+inset(box,'.modal-header')+8,bottom=b.top+box.clientHeight-inset(box,'.account-actions')-10;
 const by=Math.min(last.getBoundingClientRect().bottom-bottom,first.getBoundingClientRect().top-top);
 if(by>1)box.scrollBy({top:by,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
}
// Só quando a pessoa abre: redesenhar a tela não mexe na rolagem. Os menus de símbolos abrem por cima e ficam de fora.
export function initReveal(){
 document.addEventListener('click',e=>{
  const d=e.target.closest?.('summary')?.parentElement;if(!d||d.matches('.fmt-more'))return;
  setTimeout(()=>{if(d.open)reveal(d.closest('article')||d);},30);
 });
}
