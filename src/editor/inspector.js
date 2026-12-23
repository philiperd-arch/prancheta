// Painel da direita: propriedades da questão, do bloco e da avaliação.
import {button,doc,get,item,store} from './core.js';
import {questionCount,questionNumber} from '../util.js';
import {blockTypes,format,option,question,score,types} from '../models.js';
import {documentTypes} from '../header.js';
import {categoryDot,esc} from '../render.js';
import {icon} from '../icons.js';
import {area,input,label,select} from '../fields.js';
import {correct,evenPoints,letters} from '../services.js';
import {baseTypes,objective,show} from './sheet.js';
import {richField} from './rich-field.js';
import {categoriesOf,categoryById} from './categories.js';
import {templateOf} from './margin-menu.js';
import {plain} from './trash.js';
import {formatBar,statementTypes} from './insert-image.js';
import {inlineItem} from './inline-edit.js';
import {catalog} from './exam-plan.js';
import {commentsSection} from './comments.js';
import {cardFields} from './answer-card.js';

// Alinhamento e hifenização dos blocos de texto.
const alignIcons={
 left:'<path d="M3 6h18M3 10h12M3 14h18M3 18h12"/>',
 center:'<path d="M3 6h18M6 10h12M3 14h18M6 18h12"/>',
 right:'<path d="M3 6h18M9 10h12M3 14h18M9 18h12"/>',
 justify:'<path d="M3 6h18M3 10h18M3 14h18M3 18h18"/>'
};
function paragraphFields(q,fallback='left'){
 const current=q.textAlign||fallback;
 const names={left:'Alinhar à esquerda',center:'Centralizar',right:'Alinhar à direita',justify:'Justificar'};
 return '<fieldset class="paragraph-fields"><legend>Parágrafo</legend><div class="align-group" role="radiogroup" aria-label="Alinhamento do texto">'+
  Object.keys(alignIcons).map(a=>'<label class="align-chip" title="'+names[a]+'"><input type="radio" name="textAlign" value="'+a+'" '+(current===a?'checked':'')+' aria-label="'+names[a]+'"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">'+alignIcons[a]+'</svg></span></label>').join('')+
  '</div><label class="check-field" title="Separa as palavras em sílabas no fim da linha, segundo as regras do português. Combina com o texto justificado."><input type="checkbox" name="hyphenate" '+(q.hyphenate!==false?'checked':'')+'><span>Hifenização automática</span></label></fieldset>';
}
const spanSelect=q=>select('blockSpan',[['auto','Automática'],['column','Uma coluna'],['full','Largura inteira']],q.layout?.span==null?'auto':q.layout.span?'full':'column');
const columnsSelect=q=>select('optionColumns',[['1','Uma coluna'],['2','2 colunas'],['4','4 colunas'],['auto','Automática']],q.layout?.columns==null?'1':String(q.layout.columns));
// Grupos de propriedades que abrem e fecham (o estado fica guardado neste navegador).
const closedGroups=(()=>{try{return new Set(JSON.parse(localStorage.getItem('prancheta.closedGroups')||'[]'));}catch{return new Set();}})();
const toolGroup=(name,html)=>'<details class="prop-group tool-group" data-group="'+esc('tools:'+name)+'"'+(closedGroups.has('tools:'+name)?'':' open')+'><summary>'+esc(name)+'</summary><div class="tool-group-body">'+html+'</div></details>';
const propGroup=(name,html)=>html?'<details class="prop-group" data-group="'+esc(name)+'"'+(closedGroups.has(name)?'':' open')+'><summary>'+esc(name)+'</summary><div class="prop-group-body">'+html+'</div></details>':'';
// Campo longo: nome em cima e valor na largura toda (não fica cortado).
const wideLabel=(name,control)=>'<label class="field field-wide"><span>'+esc(name)+'</span>'+control+'</label>';
const propRow=(name,control,title='')=>'<label class="prop-row"'+(title?' title="'+esc(title)+'"':'')+'><span class="prop-name">'+esc(name)+'</span><span class="prop-value">'+control+'</span></label>';
const propCheck=(name,field,on,title)=>propRow(name,'<input type="checkbox" name="'+field+'" '+(on?'checked':'')+'><span class="prop-check-text">'+(on?'Sim':'Não')+'</span>',title);
function pointRows(q){
 const rows=[];
 if(evenPoints(doc())){
  const why='Prova de múltipla escolha sem os pontos ao lado das questões: todas valem o mesmo, conforme o valor da avaliação. Para escolher o valor de cada uma, ative “Pontos ao lado das questões” em Dados da avaliação.';
  return propRow('Pontuação','<input name="pointsEven" type="text" value="'+esc(format(score(q),2))+'" disabled class="points-even">',why);
 }
 rows.push(q.subitems.length
  ?propRow('Pontuação',input('pointsTotal',format(score(q),2),'text','disabled title="Soma dos subitens"'))
  :propRow('Pontuação',input('points',q.points,'number','min="0" step="0.01" required')));
 if(!q.subitems.length)rows.push(propRow('Fixar pontuação',select('pointsLocked',[['0','Desativado'],['1','Ativado']],q.pointsLocked?'1':'0'),'Usado pela ferramenta Distribuir pontos (em Ferramentas): esta questão mantém o valor atual e o restante da nota é repartido entre as outras questões.'));
 return rows.join('');
}
function layoutRows(q){
 const rows=[propRow('Largura',spanSelect(q))];
 if(objective(q)&&q.type!=='true_false'){
  rows.push(propRow('Alternativas',columnsSelect(q)));
  if(q.layout?.columns&&q.layout.columns!==1)rows.push(propRow('Ordem das alternativas',select('optionOrder',[['column','De cima para baixo (A, B, C na 1ª coluna)'],['row','Da esquerda para a direita (A, B na 1ª linha)']],q.layout?.order==='row'?'row':'column')));
 }
 if(!objective(q)&&!q.subitems.length)rows.push(propRow('Linhas de resposta',input('responseLines',q.responseLines??3,'number','min="0" max="35" required')));
 rows.push(propRow('Inteira na mesma página',select('keepTogether',[['0','Desativado'],['1','Ativado']],q.layout?.keepTogether?'1':'0'),'Se marcado, a questão nunca é dividida entre duas páginas: se não couber, passa inteira para a página seguinte.'));
 return rows.join('');
}
function summaryForm(q,d){
 const cats=categoriesOf(d),cat=categoryById(d,q.categoryId);
 const category=propRow('Categoria','<span class="category-select">'+(cat?categoryDot(cat):'<span class="cat-dot cat-none"></span>')+select('categoryId',[['','Sem categoria'],...cats.map(c=>[c.id,c.name]),['__new','+ Nova categoria…']],q.categoryId||'')+'</span>');
 let key;
 if(objective(q)){
  const type=q.type==='multiple_response'?'checkbox':'radio';
  key='<fieldset class="q-key"><legend>Gabarito</legend>'+(['multiple_choice','multiple_response'].includes(q.type)?'<div class="prop-table key-count">'+propRow('Nº de alternativas',select('optionCount',[2,3,4,5,6,7,8].map(n=>[String(n),String(n)]),String(q.options.length)),'Quantidade fixa de alternativas desta questão')+'</div>':'')+'<p class="hint">'+(type==='checkbox'?'Marque todas as corretas.':'Clique na letra correta.')+'</p><div class="key-letters">'+
   q.options.map((o,i)=>{
    const on=q.answer.correctOptionIds.includes(o.id),text=plain(o.content.map(b=>b.content).join(' '));
    return '<label class="key-chip'+(on?' on':'')+'" title="'+esc(text||'(em branco)')+'"><input type="'+type+'" name="correct" value="'+esc(o.id)+'" '+(on?'checked':'')+' aria-label="Alternativa '+letters(i)+'"><span>'+letters(i)+'</span></label>';
   }).join('')+'</div>'+(q.type==='true_false'?'':'<div class="key-actions">'+button('shuffle-options','shuffle','Embaralhar alternativas','class="shuffle-options"')+'</div>')+'</fieldset>'+
   label('Resolução do professor',richField('explanation',q.answer.explanation,{label:'Resolução do professor',placeholder:'Comentário ou cálculo (sai só no gabarito comentado)'}));
 }else{
  key='<fieldset class="q-key"><legend>Gabarito</legend><p class="hint">Resposta esperada (sai só no gabarito).</p>'+richField('explanation',q.answer.explanation,{label:'Resposta esperada',placeholder:'Escreva a resposta esperada'})+'</fieldset>';
 }
  return '<form id="properties" class="q-summary-form">'+
   propGroup('Questão','<div class="prop-table">'+propRow('Tipo',select('type',Object.entries(types).filter(([v])=>baseTypes.includes(v)||v===q.type),q.type),'Tipo da questão')+category+pointRows(q)+'</div>')+
   propGroup('Diagramação','<div class="prop-table">'+layoutRows(q)+'</div>')+key+'<span class="danger" role="status" hidden></span></form>'+commentsSection(q);
}
function questionSummary(q,d){
 const number=d.items.slice(0,d.items.indexOf(q)+1).filter(i=>i.kind==='question').length;
 const text=plain(q.statement.filter(b=>b.type==='text').map(b=>b.content).join(' '));
 const extras=q.statement.filter(b=>b.type!=='text').map(b=>statementTypes[b.type]||blockTypes[b.type]||b.type);
 const checks=[];
 if(objective(q))checks.push(q.answer.correctOptionIds.length?['ok','Resposta correta marcada ('+esc(correct(q))+')']:['warn','Nenhuma resposta correta marcada']);
 if(objective(q)&&q.options.some(o=>!plain(o.content.map(b=>b.content).join(''))))checks.push(['warn','Há alternativas em branco']);
 if(!text||text==='Digite o enunciado aqui.')checks.push(['warn','Enunciado ainda não preenchido']);
 return '<div class="q-summary"><div class="q-summary-head"><b>Questão '+questionNumber(number,questionCount(d.items))+'</b></div>'+
  (q.author?.name?'<p class="q-author">Autoria: <b>'+esc(q.author.name)+'</b>'+(q.author.email?' <small>'+esc(q.author.email)+'</small>':'')+(q.author.at?' <small>· enviada em '+esc(new Date(q.author.at).toLocaleDateString('pt-BR'))+'</small>':'')+'</p>':'')+
  (extras.length?'<p class="q-summary-extra">Também tem: '+esc(extras.join(', '))+'</p>':'')+
  summaryForm(q,d)+
  (checks.length?'<ul class="q-summary-checks">'+checks.map(([kind,msg])=>'<li class="'+kind+'">'+msg+'</li>').join('')+'</ul>':'')+
  '</div>';
}
// Tipo de documento: o escolhido, ou deduzido das opções (documentos antigos são "Prova").
function docTypeOf(d){
 if(d.docType&&documentTypes.some(t=>t[0]===d.docType))return d.docType;
 if(d.showScore===false)return 'lista';
 if(d.showDiscipline===false&&d.showTeacher===false)return 'simulado';
 return 'prova';
}
export function inspector(){
 const d=doc(),q=item();
 const body=q?(q.kind==='question'?'':q.type==='break'?'<p>O bloco seguinte começa em uma nova folha.</p>':q.type==='answer-card'?cardFields(q):(['text','callout','title','subtitle'].includes(q.type)?formatBar()+label(blockTypes[q.type],richField('content',q.content,{single:['title','subtitle'].includes(q.type),label:blockTypes[q.type],placeholder:q.type==='callout'?'Texto de apoio da questão seguinte':'Digite o texto'}))+(['text','callout'].includes(q.type)?paragraphFields(q):''):label(q.type==='draft'?'Título do rascunho':blockTypes[q.type],area('content',q.content,q.type==='draft'?'rows="1" placeholder="Rascunho"':'rows="7"')))+(q.type==='draft'?'<p class="hint">Em <b>Largura do bloco</b>, escolha <b>Uma coluna</b> para o rascunho ocupar só o resto da coluna (em folhas com 2 ou 3 colunas, definidas em Dados da avaliação). Nas demais opções, ele ocupa a largura toda até o fim da página.'+((d.columns??templateOf(d).columns??1)<2?' Esta avaliação está com uma coluna só.':'')+'</p>':'')):
 [
 '<details class="prop-group" data-group="Cabeçalho"'+(closedGroups.has('Cabeçalho')?'':' open')+'><summary>Cabeçalho</summary><div class="prop-group-body">',
 label('Tipo de documento',select('docType',documentTypes.map(([v,n])=>[v,n]),docTypeOf(d))),
 '<p class="hint">Ajusta disciplina, professor, campo Valor e pontos das questões. Depois dá para mudar cada um abaixo.</p>',
 wideLabel('Título',input('title',d.title,'text','required')),
 wideLabel('Subtítulo',input('subtitle',d.subtitle)),
 wideLabel('Instituição',input('institution',d.institution)),
 label('Largura da imagem do cabeçalho (mm)',input('headerImageWidthMm',d.headerImageWidthMm??19,'number','min="5" max="32" step="1" required')),
 label('Disciplina',input('discipline',d.discipline,'text',d.showDiscipline===false?'disabled':'')),
 label('Mostrar disciplina (cabeçalho e rodapé)',select('showDiscipline',[['1','Ativado'],['0','Desativado']],d.showDiscipline!==false?'1':'0')),
 label('Professor(a)',input('teacher',d.teacher,'text',d.showTeacher===false?'disabled':'')),
 label('Mostrar professor(a) no cabeçalho',select('showTeacher',[['1','Ativado'],['0','Desativado']],d.showTeacher!==false?'1':'0')),
 (()=>{const cat=catalog();return label('Curso',select('courseId',[['','—'],...cat.courses.map(c=>[c.id,c.name])],d.courseId||''))+label('Ano',select('yearId',[['','—'],...cat.years.map(y=>[y.id,y.name])],d.yearId||''))+
  label('Turma',input('className',d.className,'text','list="class-list"'))+'<datalist id="class-list">'+cat.classes.filter(c=>(!d.courseId||!c.courseId||c.courseId===d.courseId)&&(!d.yearId||!c.yearId||c.yearId===d.yearId)).map(c=>'<option value="'+esc(c.name)+'">').join('')+'</datalist>';})(),
 label('Data',input('date',d.date,'date')),
 label('Campo Valor (pts) no cabeçalho',select('showScore',[['1','Ativado'],['0','Desativado']],d.showScore!==false?'1':'0')),
 label('Rótulo "Nota:" (o espaço continua)',select('showGradeLabel',[['1','Ativado'],['0','Desativado']],d.showGradeLabel!==false?'1':'0')),
 label('Pontos ao lado das questões',select('showQuestionPoints',[['1','Ativado'],['0','Desativado']],d.showQuestionPoints!==false?'1':'0')),
 '</div></details><details class="prop-group" data-group="Avaliação"'+(closedGroups.has('Avaliação')?'':' open')+'><summary>Avaliação</summary><div class="prop-group-body">',
 label('Valor da avaliação (pts)',input('target',d.target,'number','min="0" step="0.01" aria-describedby="value-hint"'))+
 '<p class="hint" id="value-hint">Atualiza o cabeçalho automaticamente. O Total soma os pontos das questões.</p>',
 '<div class="doc-categories">'+button('categories','tags','Categorias da prova'+(categoriesOf(d).length?' ('+categoriesOf(d).length+')':''),'class="cat-manage-doc"')+'<p class="hint">Para provas multidisciplinares: cada disciplina ganha uma cor.</p></div>',
 '</div></details><details class="prop-group" data-group="Folha"'+(closedGroups.has('Folha')?'':' open')+'><summary>Folha</summary><div class="prop-group-body">',
 label('Colunas da folha',select('columns',[[1,'Uma coluna'],[2,'Duas colunas'],[3,'Três colunas']],d.columns??(store.data.templates.find(t=>t.id===d.templateId)||store.data.templates[0]).columns)),
 label('Orientação',select('orientation',[['portrait','Retrato'],['landscape','Paisagem']],d.orientation)),
 '</div></details>'
 ].join('');
 const layoutField=q&&q.type!=='break'
  ?(q.kind==='question'?'':label('Largura do bloco',spanSelect(q)))
  :'';
 const index=q?d.items.indexOf(q):-1;
 if(q?.kind==='question'){
  get('#inspector').innerHTML='<div class="inspector-title">'+icon('panel')+'<h2>Propriedades</h2></div><div class="inspector-body">'+questionSummary(q,d)+
   '<div class="item-actions">'+button('up',null,'Subir',index===0?'disabled':'')+button('down',null,'Descer',index===d.items.length-1?'disabled':'')+button('remove','trash','Lixeira','class="danger" title="Mover para a lixeira"')+'</div></div>';
  return;
 }
 get('#inspector').innerHTML='<div class="inspector-title">'+icon('panel')+'<h2>Propriedades</h2></div><div class="inspector-body"><h3>'+esc(q?q.kind==='question'?'Questão':blockTypes[q.type]:'Avaliação')+'</h3><form id="properties">'+layoutField+body+'<span class="danger" role="status" hidden></span></form>'+(q?'<div class="item-actions">'+button('up',null,'Subir',index===0?'disabled':'')+button('down',null,'Descer',index===d.items.length-1?'disabled':'')+button('remove','trash','Lixeira','class="danger" title="Mover para a lixeira"')+'</div>':'')+'</div>';
}
export function changeQuestionType(q,type){
 if(type===q.type)return;
 const choice=t=>t==='multiple_choice'||t==='multiple_response';
 const original=q.type;
 // Ao sair de múltipla escolha, as alternativas ficam guardadas para o caso de voltar.
 if(choice(original)&&!choice(type))q.savedOptions={options:q.options,correct:q.answer.correctOptionIds};
 q.type=type;
 if(choice(type)&&!choice(original)){
  if(q.savedOptions?.options?.length){q.options=q.savedOptions.options;q.answer.correctOptionIds=q.savedOptions.correct||[];}
  else{q.options=Array.from({length:4},()=>option(''));q.answer.correctOptionIds=[];}
  delete q.savedOptions;
 }else if(type==='true_false'){
  q.options=question('true_false').options;q.answer.correctOptionIds=[];
 }else if(!objective(q)){
  q.options=[];q.answer.correctOptionIds=[];
 }
 if(type==='multiple_choice')q.answer.correctOptionIds=q.answer.correctOptionIds.slice(0,1);
}
export function tableDialog(index){
 const q=inlineItem()||item(),b=q?.statement?.[index];
 if(!b||b.type!=='table')return;
 show('Editar tabela','<form id="table-form" data-index="'+index+'">'+label('Tabela',area('table',b.content,'rows="8" spellcheck="false" autofocus'))+'<p class="hint">Uma linha por linha da tabela. Separe as colunas com |. A primeira linha é o cabeçalho.</p><button class="primary">Aplicar</button></form>');
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initInspector(){
 document.addEventListener('toggle',e=>{
  const g=e.target.closest?.('.prop-group');
  if(!g)return;
  if(g.open)closedGroups.delete(g.dataset.group);else closedGroups.add(g.dataset.group);
  try{localStorage.setItem('prancheta.closedGroups',JSON.stringify([...closedGroups]));}catch{}
 },true);
}
