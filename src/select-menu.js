// Menu branco das listas de escolha (select-menu.css) e se há alguma aberta agora: redesenhar a tela nessa hora fecharia a lista.
import './select-menu.css';
export const listOpen=()=>{try{return Boolean(document.querySelector('select:open'));}catch{return false;}};
// Espera a pessoa terminar de escolher (ou o que mais "ocupada" disser) antes de redesenhar a tela.
export async function listClosed(ocupada=listOpen){while(ocupada())await new Promise(r=>setTimeout(r,120));}
