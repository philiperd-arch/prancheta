import {clamp,esc,safeImage} from './util.js';

// Formas do cabeçalho desenhadas em SVG (vetoriais), sem imagens de fundo.
const corner = side => `<svg class="ih-corner ih-corner-${side}" viewBox="0 0 60 2.4" preserveAspectRatio="none" aria-hidden="true"><polygon points="${side==='tl'?'0,0 60,0 57.6,2.4 0,2.4':'2.4,0 60,0 60,2.4 0,2.4'}"/></svg>`;
const titleShape = `<svg class="ih-title-shape" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><polygon points="6,0.8 99.2,0.8 94,19.2 0.8,19.2" vector-effect="non-scaling-stroke"/></svg>`;
const stripes = `<svg class="ih-stripes" viewBox="0 0 16 26" aria-hidden="true"><polygon class="ih-stripe-light" points="9.2,0 13.4,0 4.2,26 0,26"/><polygon class="ih-stripe-dark" points="14.4,0 16,0 6.8,26 5.2,26"/></svg>`;

// Tipos de documento: cada um liga ou desliga partes do cabeçalho (depois dá para ajustar uma a uma).
export const documentTypes=[
 ['prova','Prova',{showDiscipline:true,showTeacher:true,showScore:true,showQuestionPoints:true}],
 ['simulado','Simulado',{showDiscipline:false,showTeacher:false,showScore:true,showQuestionPoints:true}],
 ['roteiro','Roteiro de laboratório',{showDiscipline:true,showTeacher:true,showScore:false,showQuestionPoints:false}],
 ['lista','Lista de exercícios',{showDiscipline:true,showTeacher:true,showScore:false,showQuestionPoints:false}]
];
// Tipo de documento: o escolhido, ou deduzido das opções (documentos antigos são "Prova").
export function docTypeOf(d){
 if(d.docType&&documentTypes.some(t=>t[0]===d.docType))return d.docType;
 if(d.showScore===false)return 'lista';
 if(d.showDiscipline===false&&d.showTeacher===false)return 'simulado';
 return 'prova';
}
export function institutionalHeader(doc,state,defaultCrest){
 const value=doc.target==null?'':Number(doc.target).toLocaleString('pt-BR',{maximumFractionDigits:2});
 const date=/^\d{4}-\d{2}-\d{2}$/.test(doc.date)?doc.date.split('-').reverse().join('/'):doc.date;
 const asset=state.assets.find(a=>a.id===doc.headerImageId);
 const crest=safeImage(asset?.url)||defaultCrest;
 const crestWidth=clamp(doc.headerImageWidthMm??19,5,32,19);
 return `<header class="paper-header">
  <div class="inst-header" role="group" aria-label="Cabeçalho da avaliação">
   ${corner('tl')}${corner('br')}
   <div class="ih-top${doc.showScore===false?' ih-no-score':''}">
    <div class="ih-crest" data-document-field="headerImageWidthMm" data-header-image title="Clique para ajustar a largura ou solte uma imagem para substituir"><img src="${crest}" alt="${asset?'Imagem do cabeçalho':'Brasão da EEEM Arnulpho Mattos'}" style="width:${crestWidth}mm" draggable="false"></div>
    <div class="ih-identity">
     <div class="ih-institution" data-document-field="institution"><span data-header-text="institution">${esc(doc.institution)}</span></div>
     <div class="ih-title" data-document-field="title">${titleShape}<h1 data-header-text="title">${esc(doc.title)}</h1></div>
    </div>
    ${stripes}
    ${doc.showScore!==false?`<div class="ih-box" data-document-field="target"><strong>Valor:</strong><span class="ih-value"><span data-header-text="target">${esc(value)}</span>${value?' pts':''}</span></div>`:''}
    <div class="ih-box ih-grade" data-document-field="showGradeLabel">${doc.showGradeLabel!==false?'<strong>Nota:</strong>':''}</div>
   </div>
   ${doc.showDiscipline!==false?`<div class="ih-row" data-document-field="discipline"><strong>Disciplina:</strong> <span data-header-text="discipline">${esc(doc.discipline)}</span></div>`:''}
   ${doc.showTeacher!==false?`<div class="ih-row" data-document-field="teacher"><strong>Professor:</strong> <span data-header-text="teacher">${esc(doc.teacher)}</span></div>`:''}
   <div class="ih-row ih-fill">
    <div class="ih-field ih-name" data-document-field=""><strong>Nome:</strong><span class="ih-line"></span></div>
    <span class="ih-sep" aria-hidden="true"></span>
    <div class="ih-field ih-class" data-document-field="className"><strong>Turma:</strong><span class="ih-line"><span data-header-text="className">${esc(doc.className)}</span></span></div>
    <span class="ih-sep" aria-hidden="true"></span>
    <div class="ih-field ih-date" data-document-field="date"><strong>Data:</strong><span class="ih-line">${esc(date)}</span></div>
   </div>
  </div>
  ${doc.subtitle?`<p class="header-subtitle" data-document-field="subtitle"><span data-header-text="subtitle">${esc(doc.subtitle)}</span></p>`:''}
 </header>`;
}
