// Painel da direita: propriedades da questão, do bloco e da avaliação.
import {deviceText} from './touch-text.js';
import {ZONE} from '../clock.js';
import {button,doc,get,item,store,ui} from './core.js';
import {questionCount,questionNumber} from '../util.js';
import {blockTypes,format,option,question,score,types} from '../models.js';
import {docTypeOf,documentTypes} from '../header.js';
import {categoryDot,esc} from '../render.js';
import {icon} from '../icons.js';
import {area,input,label,select} from '../fields.js';
import {correct,evenPoints,letters} from '../services.js';
import {baseTypes,objective,show} from './sheet.js';
import {richField} from './rich-field.js';
import {categoriesOf,categoryById} from './categories.js';
import {templateOf} from './margin-menu.js';
import {cm,resolveMargins} from '../margins.js';
import {scoreCard} from './score-meter.js';
import {phone,toggleView,view} from './view.js';
import {currentImage,mutateImage,setImageSize,paintImageSize,readCm} from './image-tools.js';
import {openFormula} from './formula-panel.js';
import {currentStatementIndex} from './selection.js';
import {plain} from './trash.js';
import {formatBar,statementTypes} from './insert-image.js';
import {inlineItem} from './inline-edit.js';
import {catalog} from './exam-plan.js';
import {commentsSection} from './comments.js';
import {cardFields,coverFields} from './answer-card.js';
import {EMBED} from '../embed.js';
import {helpBox,initPropFields,paintProps,prop,seg,segIcons as si,yesNo} from './prop-fields.js';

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
const spanSeg=q=>seg('blockSpan',[['auto','Automática','Auto'],['column','Uma coluna',si.one],['full','Largura inteira',si.full]],q.layout?.span==null?'auto':q.layout.span?'full':'column');
const columnsSeg=q=>seg('optionColumns',[['1','Uma coluna',si.list],['2','2 colunas',si.two],['4','4 colunas',si.four],['auto','Automática','Auto']],q.layout?.columns==null?'1':String(q.layout.columns));
const sheetColumns=d=>Number(d.columns??templateOf(d).columns??1);
// Grupos de propriedades que abrem e fecham (o estado fica guardado neste navegador).
const openGroups=(()=>{try{return JSON.parse(localStorage.getItem(EMBED?'prancheta.sections.questao':'prancheta.sections')||'{}');}catch{return {};}})();
// open: como a seção começa, enquanto a pessoa não abrir nem fechar.
const propGroup=(name,html,open=true)=>html?'<details class="prop-group" data-group="'+esc(name)+'"'+(openGroups[name]??open?' open':'')+'><summary><span class="pg-name"><b>'+esc(name)+'</b><small data-sum="'+esc(name)+'"></small></span></summary><div class="prop-group-body">'+html+'</div></details>':'';
const wideLabel=(name,control)=>'<label class="field field-wide"><span>'+esc(name)+'</span>'+control+'</label>';
const propRow=(name,control,title='')=>'<label class="prop-row"'+(title?' title="'+esc(title)+'"':'')+'><span class="prop-name">'+esc(name)+'</span><span class="prop-value">'+control+'</span></label>';
function pointRows(q){
 if(evenPoints(doc()))return prop('Pontuação','pointsEven','<input name="pointsEven" type="text" value="'+esc(format(score(q),2))+'" disabled class="points-even">');
 if(q.subitems.length)return prop('Pontuação','pointsTotal',input('pointsTotal',format(score(q),2),'text','disabled'));
 return prop('Pontuação','points',input('points',q.points,'number','min="0" step="0.01" required'))+prop('Fixar pontuação','pointsLocked',yesNo('pointsLocked',q.pointsLocked),'0');
}
function layoutRows(q){
 const d=doc(),columns=sheetColumns(d),keep=q.layout?.keepTogether?q.layout.splitColumns?'columns':'1':'0',rows=[prop('Largura','blockSpan',spanSeg(q),'auto')];
 // Folha de uma coluna: a escolha não muda nada na tela, e é preciso dizer onde se divide a folha.
 if(columns===1)rows.push('<p class="hint one-col">A folha está com uma coluna só, então a questão ocupa a largura toda. Para dividir a folha: aba <b>Página</b>, <b>Colunas da folha</b>, <b>Duas colunas</b>.</p>');
 if(objective(q)&&q.type!=='true_false'){
  rows.push(prop('Alternativas','optionColumns',columnsSeg(q),'1'));
  if(q.layout?.columns&&q.layout.columns!==1)rows.push(prop('Ordem das letras','optionOrder',seg('optionOrder',[['column','De cima para baixo (A, B, C na 1ª coluna)',si.down],['row','Da esquerda para a direita (A, B na 1ª linha)',si.right]],q.layout?.order==='row'?'row':'column'),'column'));
 }
 if(!objective(q)&&!q.subitems.length)rows.push(prop('Linhas de resposta','responseLines',input('responseLines',q.responseLines??3,'number','min="0" max="35" required'),'3'));
 rows.push(prop('Inteira na mesma página','keepTogether',seg('keepTogether',[['1','Sim'],['0','Não'],...(columns>1||keep==='columns'?[['columns','Sim, mas pode dividir entre colunas',si.split]]:[])],keep),'1'));
 return rows.join('');
}
function summaryForm(q,d){
 const cats=categoriesOf(d),cat=categoryById(d,q.categoryId);
 const category=prop('Disciplina ou categoria','categoryId','<span class="category-select">'+(cat?categoryDot(cat):'<span class="cat-dot cat-none"></span>')+select('categoryId',[['','Sem categoria'],...cats.map(c=>[c.id,c.name]),['__new','+ Nova categoria…']],q.categoryId||'')+'</span>');
 let key;
 if(objective(q)){
  const type=q.type==='multiple_response'?'checkbox':'radio';
  key='<div class="q-key">'+(['multiple_choice','multiple_response'].includes(q.type)?'<div class="prop-table key-count">'+prop('Nº de alternativas','optionCount',select('optionCount',[2,3,4,5,6,7,8].map(n=>[String(n),String(n)]),String(q.options.length)))+'</div>':'')+'<p class="hint">'+(type==='checkbox'?'Marque todas as corretas.':'Clique na letra correta.')+'</p><div class="key-letters">'+
   q.options.map((o,i)=>{
    const on=q.answer.correctOptionIds.includes(o.id),text=plain(o.content.map(b=>b.content).join(' '));
    return '<label class="key-chip'+(on?' on':'')+'" title="'+esc(text||'(em branco)')+'"><input type="'+type+'" name="correct" value="'+esc(o.id)+'" '+(on?'checked':'')+' aria-label="Alternativa '+letters(i)+'"><span>'+letters(i)+'</span></label>';
   }).join('')+'</div>'+(q.type==='true_false'?'':'<div class="key-actions">'+button('shuffle-options','shuffle','Embaralhar alternativas','class="shuffle-options"')+'</div>')+'</div>'+
   label('Resolução do professor',richField('explanation',q.answer.explanation,{label:'Resolução do professor',placeholder:'Comentário ou cálculo (sai só no gabarito comentado)'}));
 }else{
  key='<div class="q-key"><p class="hint">Resposta esperada (sai só no gabarito).</p>'+richField('explanation',q.answer.explanation,{label:'Resposta esperada',placeholder:'Escreva a resposta esperada'})+'</div>';
 }
  return '<form id="properties" data-scope="item" class="q-summary-form">'+
   (EMBED?'':propGroup('Questão','<div class="prop-table">'+prop('Tipo','type',select('type',Object.entries(types).filter(([v])=>baseTypes.includes(v)||v===q.type),q.type))+prop('Título curto','navTitle',input('navTitle',q.navTitle||'','text','placeholder="Opcional" maxlength="60"'))+category+pointRows(q)+'</div>'))+
   propGroup('Diagramação','<div class="prop-table">'+layoutRows(q)+'</div>')+propGroup('Gabarito',key)+'<span class="danger" role="status" hidden></span></form>'+(EMBED?'':commentsSection(q));
}
function questionSummary(q,d){
 if(EMBED)return '<div class="q-summary">'+summaryForm(q,d)+'</div>';
 const number=d.items.slice(0,d.items.indexOf(q)+1).filter(i=>i.kind==='question').length;
 const text=plain(q.statement.filter(b=>b.type==='text').map(b=>b.content).join(' '));
 const extras=q.statement.filter(b=>b.type!=='text').map(b=>statementTypes[b.type]||blockTypes[b.type]||b.type);
 const checks=[];
 if(objective(q))checks.push(q.answer.correctOptionIds.length?['ok','Resposta correta marcada ('+esc(correct(q))+')']:['warn','Nenhuma resposta correta marcada']);
 if(objective(q)&&q.options.some(o=>!plain(o.content.map(b=>b.content).join(''))))checks.push(['warn','Há alternativas em branco']);
 if(!text||text==='Digite o enunciado aqui.')checks.push(['warn','Enunciado ainda não preenchido']);
 return '<div class="q-summary"><div class="q-summary-head"><b>Questão '+questionNumber(number,questionCount(d.items))+'</b></div>'+
  (q.requestInfo?.classes?.length?'<p class="q-author">Pedida para: <b>'+esc(q.requestInfo.classes.join(', '))+'</b></p>':'')+
  (q.author?.name?'<p class="q-author">Autoria: <b>'+esc(q.author.name)+'</b>'+(q.author.email?' <small>'+esc(q.author.email)+'</small>':'')+(q.author.at?' <small>· enviada em '+esc(new Date(q.author.at).toLocaleDateString('pt-BR',{timeZone:ZONE}))+'</small>':'')+'</p>':'')+
  (extras.length?'<p class="q-summary-extra">Também tem: '+esc(extras.join(', '))+'</p>':'')+
  summaryForm(q,d)+
  (checks.length?'<ul class="q-summary-checks">'+checks.map(([kind,msg])=>'<li class="'+kind+'">'+msg+'</li>').join('')+'</ul>':'')+
  '</div>';
}
export {docTypeOf};
// Aba Avaliação: dados do cabeçalho, turma, pontuação, cartão-resposta e aparência.
function documentForm(d){
 const cat=catalog(),has=type=>d.items.some(i=>i.type===type);
 const classes=cat.classes.filter(c=>(!d.courseId||!c.courseId||c.courseId===d.courseId)&&(!d.yearId||!c.yearId||c.yearId===d.yearId));
 const preset=documentTypes.find(t=>t[0]===docTypeOf(d))?.[2]||{},onOff=(label,name)=>prop(label,name,yesNo(name,d[name]!==false),preset[name]===false?'0':'1'),table=(...rows)=>'<div class="prop-table">'+rows.join('')+'</div>';
 return '<form id="properties" data-scope="doc">'+
  propGroup('Identificação',
   wideLabel('Tipo de avaliação',select('docType',documentTypes.map(([v,n])=>[v,n]),docTypeOf(d)))+
   wideLabel('Título',input('title',d.title,'text','required'))+
   wideLabel('Instituição',input('institution',d.institution))+
   wideLabel('Subtítulo',input('subtitle',d.subtitle,'text','placeholder="Opcional"')))+
  propGroup('Cabeçalho e rodapé',
   table(prop('Disciplina','discipline',input('discipline',d.discipline,'text',d.showDiscipline===false?'disabled':'')),onOff('Mostrar disciplina','showDiscipline'),
    prop('Professor(a)','teacher',input('teacher',d.teacher,'text',d.showTeacher===false?'disabled':'')),onOff('Mostrar professor(a)','showTeacher'),
    prop('Data','date',input('date',d.date,'date')),onOff('Mostrar campo Valor','showScore'),onOff('Mostrar “Nota:”','showGradeLabel'),
    prop('Largura do brasão (mm)','headerImageWidthMm',input('headerImageWidthMm',d.headerImageWidthMm??19,'number','min="5" max="32" step="1" required'),'19')),false)+
  propGroup('Curso e turmas',
   table(prop('Curso','courseId',select('courseId',[['','—'],...cat.courses.map(c=>[c.id,c.name])],d.courseId||'')),prop('Ano','yearId',select('yearId',[['','—'],...cat.years.map(y=>[y.id,y.name])],d.yearId||'')),
    prop('Turma','className',input('className',d.className,'text','list="class-list"')))+'<datalist id="class-list">'+classes.map(c=>'<option value="'+esc(c.name)+'">').join('')+'</datalist>',false)+
  propGroup('Pontuação',
   '<div id="score-card">'+scoreCard(d)+'</div>'+
   table(prop('Valor da avaliação (pts)','target',input('target',d.target,'number','min="0" step="0.01"')),onOff('Pontos ao lado das questões','showQuestionPoints'))+
   button('distribute','wand','Distribuir pontos','class="wide"'))+
  propGroup('Capa e cartão-resposta',
   button('cover','book',has('cover')?'Configurar a capa':'Adicionar capa','class="wide"')+
   button('answer-card','listChecks',has('answer-card')?'Configurar o cartão-resposta':'Adicionar cartão-resposta','class="wide"')+
   '<p class="hint">A capa e o cartão são independentes: use um, outro ou os dois.</p>',false)+
  propGroup('Aparência',
   table(onOff('Legenda das disciplinas','categoryLegend'))+
   button('categories','tags','Disciplinas e categorias'+(categoriesOf(d).length?' ('+categoriesOf(d).length+')':''),'class="wide"')+
   '<p class="hint">Para provas multidisciplinares: cada disciplina ganha uma cor.</p>',false)+
  '<span class="danger" role="status" hidden></span></form>';
}
// Aba Página: papel e margens.
function pageForm(d){
 const m=resolveMargins(d,templateOf(d)),side=(name,v)=>propRow(name,'<span class="prop-static">'+cm(v)+'</span>');
 return '<form id="properties" data-scope="doc">'+
  propGroup('Papel',
   '<div class="prop-table">'+prop('Colunas da folha','columns',seg('columns',[['1','Uma coluna',si.page1],['2','Duas colunas',si.page2],['3','Três colunas',si.page3]],sheetColumns(d)),String(templateOf(d).columns??1))+
   prop('Orientação','orientation',seg('orientation',[['portrait','Retrato (em pé)',si.portrait],['landscape','Paisagem (deitada)',si.landscape]],d.orientation||'portrait'),'portrait')+'</div>')+
  propGroup('Margens',
   '<div class="prop-table">'+side('Superior',m.top)+side('Inferior',m.bottom)+side(m.mirror?'Interna':'Esquerda',m.left)+side(m.mirror?'Externa':'Direita',m.right)+'</div>'+
   button('custom-margins','ruler','Mudar as margens…','class="wide"')+
   button('margins','eye',store.data.settings.margins?'Esconder as guias de margem':'Mostrar as guias de margem','class="wide"'))+
  '<span class="danger" role="status" hidden></span></form>';
}
// Aba do bloco selecionado que não é questão (texto, título, capa, cartão-resposta, rascunho…).
function blockForm(q,d){
 const name=blockTypes[q.type]||q.type;
 let body='';
 if(q.type==='break')body='<p>O bloco seguinte começa em uma nova folha.</p>';
 else if(q.type==='answer-card')body=cardFields(q);
 else if(q.type==='cover')body=coverFields(q);
 else if(['text','callout','title','subtitle'].includes(q.type))body=formatBar()+label(name,richField('content',q.content,{single:['title','subtitle'].includes(q.type),label:name,placeholder:q.type==='callout'?'Texto em destaque':'Digite o texto'}))+(['text','callout'].includes(q.type)?paragraphFields(q):'');
 else body=label(q.type==='draft'?'Título do rascunho':name,area('content',q.content,q.type==='draft'?'rows="1" placeholder="Rascunho"':'rows="7"'));
 if(q.type==='draft')body+='<p class="hint">Em <b>Largura do bloco</b>, escolha <b>Uma coluna</b> para o rascunho ocupar só o resto da coluna (em folhas com 2 ou 3 colunas, definidas na aba Página). Nas demais opções, ele ocupa a largura toda até o fim da página.'+((d.columns??templateOf(d).columns??1)<2?' Esta avaliação está com uma coluna só.':'')+'</p>';
 return '<h3>'+esc(name)+'</h3><form id="properties" data-scope="item">'+(['break','cover','answer-card'].includes(q.type)?'':'<div class="prop-group"><div class="prop-table">'+prop('Largura do bloco','blockSpan',spanSeg(q),'auto')+'</div></div>')+body+'<span class="danger" role="status" hidden></span></form>';
}
// Painel da direita. A aba acompanha o que está selecionado: questão ou bloco, página, ou a própria avaliação.
export function inspector(){
 const d=doc(),q=item(),tab=EMBED?'item':ui.propTab;
 const tabs=[['doc','Avaliação'],['item',q&&q.kind!=='question'?'Bloco':'Questão'],['page','Página']];
 let body;
 if(tab==='page')body=pageForm(d);
 else if(tab==='doc')body=documentForm(d);
 else if(!q)body='<p class="prop-empty">'+deviceText('Clique')+' numa questão da folha ou da lista para ver as opções dela aqui.</p>';
 else{
  const index=d.items.indexOf(q);
  body='<div id="block-props"></div>'+(q.kind==='question'?questionSummary(q,d):blockForm(q,d))+(EMBED?'':
   '<div class="item-actions">'+button('up','chevronUp','Subir',index===0?'disabled':'')+button('down','chevron','Descer',index===d.items.length-1?'disabled':'')+button('remove','trash','Lixeira','class="danger" title="Mover para a lixeira"')+'</div>');
 }
 get('#inspector').innerHTML='<div class="inspector-title"><div class="nav-title"><h2>'+(EMBED?'Opções da questão':'Propriedades')+'</h2>'+button('view-right','panel','','aria-label="Esconder este painel" title="Esconder este painel"')+'</div>'+
  (EMBED?'':'<div class="prop-tabs" role="tablist" aria-label="Propriedades">'+tabs.map(([k,name])=>'<button type="button" role="tab" data-action="prop-tab" data-tab="'+k+'" aria-selected="'+(k===tab)+'">'+name+'</button>').join('')+'</div>')+'</div><div class="inspector-body">'+body+'</div>'+(body.includes('data-prop=')?helpBox():'');
 paintProps();paintBlockProps(true);
}
// Abre o painel numa aba e seção, com o cursor no campo pedido.
export function openProp(tab,group,field){
 ui.propTab=tab;openGroups[group]=true;
 if(phone()||!view.right||view.focus)toggleView('right',true);
 inspector();
 const el=get('#properties')?.elements.namedItem(field),input=el?.length&&!el.tagName?[...el].find(x=>x.checked)||el[0]:el;
 const target=input||get('#inspector .prop-group[data-group="'+CSS.escape(group)+'"]');
 target?.scrollIntoView({block:'center'});
 input?.focus({preventScroll:true});
 if(input?.type==='text'||input?.type==='number')input.select();
}
// Imagem, tabela ou equação em que se está trabalhando: opções no alto do painel.
export function paintBlockProps(force=false){
 const box=get('#block-props');
 if(!box)return;
 const cur=currentImage(),q=ui.inline?inlineItem():null,at=q?.kind==='question'?currentStatementIndex():null,b=cur?.b||(at!=null?q.statement[at]:null);
 const key=b&&['image','table','math'].includes(b.type)?b.type+':'+b.id+':'+at:'';
 if(!force&&box.dataset.key===key)return;
 box.dataset.key=key;
 if(!key){box.innerHTML='';return;}
 const row=(name,control)=>propRow(name,control);
 if(b.type==='image'){
  box.innerHTML='<h3>Imagem selecionada</h3><div class="prop-table">'+row('Largura (cm)','<input id="bp-img-w" type="text" inputmode="decimal">')+row('Altura (cm)','<input id="bp-img-h" type="text" inputmode="decimal">')+
   row('Alinhamento','<select id="bp-img-align">'+[['left','Esquerda'],['center','Centro'],['right','Direita']].map(([v,n])=>'<option value="'+v+'"'+((b.alignment||'center')===v?' selected':'')+'>'+n+'</option>').join('')+'</select>')+
   row('Descrição','<input id="bp-img-alt" type="text" value="'+esc(b.alt??'')+'" placeholder="Para leitores de tela">')+'</div>';
  paintImageSize();
 }else if(b.type==='table'){
  const rows=String(b.content).split('\n').filter(Boolean);
  box.innerHTML='<h3>Tabela selecionada</h3><p class="hint">'+rows.length+(rows.length===1?' linha':' linhas')+' e '+Math.max(0,...rows.map(r=>r.split('|').length))+' colunas. Linhas e colunas também mudam na aba <b>Tabela</b>, no alto.</p><button type="button" class="wide" data-block-edit="table" data-index="'+at+'">'+icon('pencil')+'<span>Editar como texto</span></button>';
 }else box.innerHTML='<h3>Equação selecionada</h3><button type="button" class="wide" data-block-edit="math" data-index="'+at+'">'+icon('pencil')+'<span>Editar a equação</span></button>';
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
 initPropFields();
 document.addEventListener('toggle',e=>{
  const g=e.target.closest?.('.prop-group');
  if(!g)return;
  openGroups[g.dataset.group]=g.open;
  try{localStorage.setItem(EMBED?'prancheta.sections.questao':'prancheta.sections',JSON.stringify(openGroups));}catch{}
 },true);
 // Opções da imagem, tabela ou equação: a questão continua em edição.
 get('#inspector').addEventListener('change',e=>{
  if(e.target.id==='bp-img-w')setImageSize('w',readCm(e.target.value));
  if(e.target.id==='bp-img-h')setImageSize('h',readCm(e.target.value));
  const cur=currentImage();
  if(!cur)return;
  if(e.target.id==='bp-img-align')mutateImage(cur.at,b=>{b.alignment=e.target.value;});
  if(e.target.id==='bp-img-alt')mutateImage(cur.at,b=>{b.alt=e.target.value;});
 });
 get('#inspector').addEventListener('click',e=>{
  const b=e.target.closest('[data-block-edit]');
  if(!b)return;
  if(b.dataset.blockEdit==='table')tableDialog(Number(b.dataset.index));
  else openFormula({mode:'block',edit:Number(b.dataset.index)});
 });
}
