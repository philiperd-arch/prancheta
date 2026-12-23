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
