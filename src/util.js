export const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const clamp = (n,min,max,fallback=min) => Number.isFinite(Number(n))?Math.max(min,Math.min(max,Number(n))):fallback;
export const safeImage = url => /^data:image\/(?:png|jpeg|webp|svg\+xml);base64,[a-z0-9+/=]+$/i.test(url||'')?url:'';
// Número da questão: dois dígitos quando a prova tem 10 questões ou mais (01, 02… 10).
export const questionNumber = (n,total) => total>=10?String(n).padStart(2,'0'):String(n);
export const questionCount = items => (items||[]).filter(i=>i?.kind==='question').length;
