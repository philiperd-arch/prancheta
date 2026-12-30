// Menu branco das listas de escolha (select-menu.css) e se há alguma aberta agora: redesenhar a tela nessa hora fecharia a lista.
import './select-menu.css';
export const listOpen=()=>{try{return Boolean(document.querySelector('select:open'));}catch{return false;}};
