// Modelos reutilizáveis de avaliação. Ficam na lista `templates` (que já é sincronizada), marcados com kind:'model'.
import {block,clone,documentModel,freshItem,id} from './models.js';
import {documentTypes} from './header.js';

export const modelsOf=state=>(state.templates||[]).filter(t=>t.kind==='model');
export function makeModel(d,{name,withQuestions=false}){
 const doc=clone(d);
 // O que é só desta avaliação não vai para o modelo.
 for(const key of ['fileName','sourceImage','plan'])delete doc[key];
 doc.date='';
 if(!withQuestions)doc.items=doc.items.filter(i=>i.kind!=='question');
 for(const i of doc.items)delete i.comments;
 return {id:id(),kind:'model',name,withQuestions,savedAt:new Date().toISOString(),doc};
}
// from: '' (em branco), 'type:prova' (tipo pronto) ou 'model:<id>' (modelo salvo).
export function documentFrom(from,title,state){
 const [kind,key]=String(from||'').split(/:(.*)/s);
 if(kind==='model'){
  const m=modelsOf(state).find(t=>t.id===key);
  if(m)return {...clone(m.doc),id:id(),title,items:m.doc.items.map(freshItem)};
 }
 const next=documentModel(title),type=kind==='type'&&documentTypes.find(t=>t[0]===key);
 if(type)Object.assign(next,{docType:key},type[2]);
 if(key==='simulado')next.items=[{...block('cover'),layout:{span:true}},block('break'),{...block('answer-card'),layout:{span:true},cardInstructions:'0'},block('break')];
 return next;
}
// Prova com capa e cartão-resposta: as questões que chegam (banco, texto colado, pedidos, matriz) entram com a
// diagramação em uma coluna, sem trazer a largura nem as colunas de alternativas da prova de onde vieram.
export const hasCoverAndCard=d=>['cover','answer-card'].every(t=>d.items.some(i=>i.type===t));
export function oneColumn(d,questions){
 if(hasCoverAndCard(d))for(const q of questions)if(q.kind==='question'){q.layout={...q.layout,span:false,columns:1};delete q.layout.column;delete q.layout.order;}
 return questions;
}
// Onde entram os itens novos: depois do selecionado, ou no fim. A quebra de página da capa e do cartão fica junto deles.
export function insertAt(items,selected){
 const i=items.findIndex(x=>x.id===selected);if(i<0)return items.length;
 return i+1+(['answer-card','cover'].includes(items[i].type)&&items[i+1]?.type==='break'?1:0);
}
