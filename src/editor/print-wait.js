// Impressão no celular: window.print() não espera a pessoa terminar, e o navegador pede as folhas de novo quando se
// muda o papel ou as páginas. Por isso as folhas preparadas ficam até a pessoa voltar a tocar na tela.
export const isTouch=()=>matchMedia('(pointer:coarse)').matches;
const SOON=1500;// toques enquanto a janela de impressão ainda está abrindo não contam
export function whenBack(run){
 const start=Date.now(),types=['pointerdown','keydown'];
 const back=()=>{if(Date.now()-start<SOON)return;for(const t of types)removeEventListener(t,back,true);run();};
 for(const t of types)addEventListener(t,back,true);
}
