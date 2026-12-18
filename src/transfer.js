import {block,clone,copyQuestion,documentModel,id} from './models.js';
import {keyDocument,parseImport,shuffled} from './services.js';

export const FORMAT='prancheta-avaliacao';

// Assinatura curta do conteúdo, usada para saber se houve alteração desde a última exportação.
export function fingerprint(doc){
 const text=JSON.stringify(doc);
 let h=2166136261;
 for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
 return (h>>>0).toString(36)+'-'+text.length;
}

// Pacote JSON de uma avaliação com as imagens e os diagramas que ela usa.
export function exportPayload(state,doc){
 const text=JSON.stringify(doc);
 return {
  format:FORMAT,
  schemaVersion:1,
  exportedAt:new Date().toISOString(),
  doc:clone(doc),
  assets:state.assets.filter(a=>text.includes(a.id)).map(x=>clone(x)),
  diagrams:(state.diagrams||[]).filter(d=>text.includes(d.id)).map(x=>clone(x))
 };
}

export function fileName(title,suffix='.json'){
 const base=String(title||'avaliacao').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w\- ]+/g,' ').trim().replace(/\s+/g,'-').toLowerCase();
 return (base||'avaliacao')+suffix;
}

// Aplica um JSON importado ao espaço de trabalho e devolve o ID do documento aberto.
export function applyImport(state,input){
 const parsed=parseImport(input);
 const known=new Set(state.assets.map(a=>a.id));
 for(const a of parsed.assets||[])if(a?.id&&!known.has(a.id)){state.assets.push(a);known.add(a.id);}
 state.diagrams??=[];
 const diagrams=new Set(state.diagrams.map(d=>d.id));
 for(const d of parsed.diagrams||[])if(d?.id&&!diagrams.has(d.id)){state.diagrams.push(d);diagrams.add(d.id);}
 let doc=parsed.doc;
 if(!doc){
  if(!parsed.bank?.length)throw Error('O arquivo não contém avaliação nem questões.');
  doc=documentModel('Questões importadas');
  doc.items=parsed.bank.map(copyQuestion);
 }
 for(const q of parsed.bank||[])if(!state.bank.some(b=>b.id===q.id))state.bank.push(q);
 state.docs.push(doc);
 state.active=doc.id;
 return doc.id;
}

// Gabarito como nova avaliação, ligada à original.
export function answerKey(doc,commented){
 return {...keyDocument(doc,commented),id:id(),sourceId:doc.id,headerImageId:doc.headerImageId};
}

const letter=i=>String.fromCharCode(65+i);

// Versões embaralhadas e um gabarito único com todas elas.
export function versions(doc,{count=2,seed='',mixQuestions=true,mixOptions=true}={}){
 const base=clone(doc);
 // Verdadeiro/Falso mantém a ordem das alternativas.
 for(const q of base.items)if(q.kind==='question'&&q.type==='true_false')q.shuffleOptions=false;
 // Questões só trocam de lugar com outras da mesma categoria.
 for(const q of base.items)if(q.kind==='question')q.section=q.categoryId||q.section||'';
 const root=seed||Date.now().toString(36);
 const list=Array.from({length:count},(_,i)=>shuffled(base,root+'-'+letter(i),letter(i),mixQuestions,mixOptions));
 const key={...documentModel('Gabarito das versões · '+doc.title),id:id(),sourceId:doc.id,target:null,
  institution:doc.institution,discipline:doc.discipline,teacher:doc.teacher,className:doc.className,date:doc.date,headerImageId:doc.headerImageId,templateId:doc.templateId,
  items:list.flatMap(v=>[block('title','Versão '+v.version),...keyDocument(v,false).items])};
 return {list,key};
}
