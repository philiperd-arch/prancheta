export const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const clamp = (n,min,max,fallback=min) => Number.isFinite(Number(n))?Math.max(min,Math.min(max,Number(n))):fallback;
export const safeImage = url => /^data:image\/(?:png|jpeg|webp|svg\+xml);base64,[a-z0-9+/=]+$/i.test(url||'')?url:'';
// Número da questão: dois dígitos quando a prova tem 10 questões ou mais (01, 02… 10).
export const questionNumber = (n,total) => total>=10?String(n).padStart(2,'0'):String(n);
export const questionCount = items => (items||[]).filter(i=>i?.kind==='question').length;
// Troca o conteúdo de duas folhas vizinhas. A quebra entre elas continua entre elas.
export function swapRanges(items,a,b){
 const cut=list=>{let n=list.length;while(n&&list[n-1].type==='break')n--;return [list.slice(0,n),list.slice(n)];};
 const [first,between]=cut(items.slice(a.at,a.end)),[second,after]=cut(items.slice(b.at,b.end));
 return [...items.slice(0,a.at),...second,...between,...first,...after,...items.slice(b.end)];
}
