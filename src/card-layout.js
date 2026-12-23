// Diagramação do cartão-resposta. Não depende do navegador.
import {pageSize,resolveMargins} from './margins.js';

// Quantas colunas do cartão cabem na largura útil da folha, para questões com até `width` alternativas.
// Código à direita do gabarito (side); no alto do cartão (wide); no alto e com espaçamento menor (tight).
// Os números, em mm, são os mesmos do styles.css.
function cardColumnsFit(doc,t,width,multi,kind){
 const size=pageSize(doc?.orientation),m=resolveMargins(doc,t),n=Math.max(2,width),tight=kind==='tight';
 const usable=size.width-m.left-m.right-{side:72,wide:17,tight:9}[kind];
 const column=(tight?7.2:10)+n*(tight?4.8:5.2)+(multi?6.2:0),gap=tight?3:5;
 return Math.max(1,Math.min(MAX_CARD_COLUMNS,Math.floor((usable+gap)/(column+gap))));
}
export const MAX_CARD_COLUMNS=7; // limite do código de leitura
// Colunas do cartão e lugar do código de leitura. chosen=0: automático (cerca de 7 questões por coluna).
export function cardPlan(doc,t,{count,width,multi=false,chosen=0}){
 const fit=k=>cardColumnsFit(doc,t,width,multi,k),side=fit('side'),wide=fit('wide'),max=Math.max(side,wide,fit('tight'));
 const want=Math.max(1,Math.min(count||1,chosen||(count<=4?1:Math.max(2,Math.ceil(count/7)))));
 // No automático, o código só sai do lado quando as colunas ficariam compridas demais.
 const beside=chosen?want<=side:want<=side||count/side<=20;
 const columns=Math.min(want,beside?side:chosen||count/wide>15?max:wide);
 return {columns,max,side,layout:beside?'side':columns<=wide?'wide':'tight'};
}
