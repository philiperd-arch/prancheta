// Avisos no celular: sem atalhos de teclado nem "clique", que só existem no computador.
import {phone} from './view.js';
export const forTouch=text=>text
 .replace(/([Cc])lique com o botão direito (?:numa questão da prova|nela)/g,(_,c)=>(c==='C'?'T':'t')+'oque na questão, depois em “⋯”,')
 .replace(/Ctrl\+Z desfaz\./g,'Use Desfazer para voltar.')
 .replace(/desfazer com Ctrl\+Z/g,'desfazer na seta do alto da tela')
 .replace(/Use Ctrl\+V para colar/g,'Use Colar, em “⋯”, para colocar')
 .replace(/ \(Ctrl\+C com ela selecionada\)/g,'')
 .replace(/\bClique\b/g,'Toque').replace(/\bclique\b/g,'toque');
export const deviceText=text=>phone()?forTouch(text):text;
// Quanto tempo o aviso fica por cima da folha do celular. Erros e o que ainda está em andamento não somem sozinhos.
export const noticeTime=text=>!text||/…$/.test(text)||/falha|não foi possível|atenção/i.test(text)?0:Math.max(5000,text.length*90);
