// Peças do painel Propriedades: botões com desenho, resumo de cada seção, marca do que foi mudado e explicação no rodapé.
// O valor continua num campo do formulário (radio, select ou input): quem grava é o "input" de actions.js.
import {doc,get,item} from './core.js';
import {format,score,total,types} from '../models.js';
import {docTypeOf,documentTypes} from '../header.js';
import {esc} from '../render.js';
import {correct} from '../services.js';
import {objective} from './sheet.js';
import {categoriesOf,categoryById} from './categories.js';
import {catalog} from './exam-plan.js';
import {templateOf} from './margin-menu.js';
import {resolveMargins} from '../margins.js';
import {plain} from './trash.js';

const svg=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>',shade='fill="currentColor" fill-opacity=".4"',box='<rect x="4" y="4" width="16" height="16" rx="1"/>';
export const segIcons={
 one:svg(box+'<path d="M4 4h8v16H4z" '+shade+'/>'),full:svg('<rect x="4" y="4" width="16" height="16" rx="1" '+shade+'/>'),
 split:svg(box+'<path d="M12 4v16"/><path d="M4 13h8v7H4zM12 4h8v6h-8z" '+shade+'/>'),
 list:svg('<path d="M5 6h14M5 12h14M5 18h14"/>'),two:svg('<path d="M4 8h6M4 16h6M14 8h6M14 16h6"/>'),four:svg('<path d="M3 12h2M8.300 12h2M13.700 12h2M19 12h2" stroke-width="3"/>'),
 down:svg('<path d="M12 4v15M6 13l6 6 6-6"/>'),right:svg('<path d="M4 12h15M13 6l6 6-6 6"/>'),
 page1:svg('<rect x="5" y="3" width="14" height="18" rx="1"/>'),page2:svg('<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M12 3v18"/>'),page3:svg('<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9.300 3v18M14.700 3v18"/>'),
 portrait:svg('<rect x="6" y="3" width="12" height="18" rx="1"/>'),landscape:svg('<rect x="3" y="6" width="18" height="12" rx="1"/>')
};
const undo=svg('<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>');
// Escolha em botões. items: [valor, descrição, desenho ou texto curto].
export const seg=(name,items,value)=>'<span class="seg">'+items.map(([v,title,face])=>'<label class="seg-one" title="'+esc(title)+'"><input type="radio" name="'+name+'" value="'+esc(v)+'"'+(String(v)===String(value)?' checked':'')+' aria-label="'+esc(title)+'"><span>'+(face||esc(title))+'</span></label>').join('')+'</span>';
export const yesNo=(name,on)=>seg(name,[['1','Sim'],['0','Não']],on?'1':'0');
// Linha do painel. def: valor padrão; diferente dele, a linha ganha o ponto azul e o botão de voltar.
export function prop(label,name,control,def=null){
 const many=control.startsWith('<span class="seg"'),tag=many?'div':'label';
 return '<'+tag+' class="prop-row" data-prop="'+name+'"'+(def==null?'':' data-def="'+esc(def)+'"')+(many?' role="radiogroup" aria-label="'+esc(label)+'"':'')+'><span class="prop-name">'+esc(label)+'</span>'+
  (def==null?'':'<button type="button" class="prop-reset" data-prop-reset title="Voltar ao padrão" aria-label="'+esc(label)+': voltar ao padrão">'+undo+'</button>')+'<span class="prop-value">'+control+'</span></'+tag+'>';
}
const HELP={
 type:'Como o aluno responde: marcando uma letra, julgando verdadeiro ou falso, escrevendo ou calculando.',
 navTitle:'Aparece só na lista da esquerda, para achar a questão. Não sai na folha.',
 categoryId:'Separa as questões por disciplina ou assunto, cada uma com a sua cor.',
 points:'Quanto a questão vale na soma da avaliação.',pointsTotal:'É a soma dos pontos dos subitens.',
 pointsEven:'Sem os pontos ao lado das questões, todas valem o mesmo. Para escolher o valor de cada uma, ative “Pontos ao lado das questões” em Avaliação, Pontuação.',
 pointsLocked:'Ao usar Distribuir pontos, esta questão mantém o valor e o resto da nota é dividido entre as outras.',
 blockSpan:'Quantas colunas da folha ocupa. Só faz diferença em folha de duas ou três.',
 optionColumns:'Em quantas colunas as letras aparecem. Duas ou quatro economizam espaço quando os textos são curtos.',
 optionOrder:'Se as letras seguem de cima para baixo ou da esquerda para a direita.',
 responseLines:'Quantas linhas o aluno tem para escrever.',
 keepTogether:'Se a questão não couber no fim da folha, passa inteira para a próxima.',
 optionCount:'Quantas letras esta questão tem.',correct:'A letra certa fica verde só na edição, não na prova impressa.',explanation:'Sai só no gabarito comentado, nunca na prova.',
 docType:'Mudar o tipo ajusta a disciplina, o professor, o campo Valor e os pontos das questões.',
 title:'Nome da avaliação. Sai no cabeçalho e aparece na lista de avaliações.',institution:'Nome da escola, no alto do cabeçalho.',subtitle:'Linha abaixo do título. Pode ficar em branco.',
 discipline:'Sai no cabeçalho e no rodapé.',showDiscipline:'Mostra ou esconde a disciplina no cabeçalho e no rodapé.',teacher:'Sai no cabeçalho.',showTeacher:'Mostra ou esconde o nome no cabeçalho.',
 date:'Data da avaliação, no cabeçalho.',showScore:'Mostra ou esconde o campo Valor, com os pontos da avaliação.',showGradeLabel:'Mostra ou esconde a palavra Nota. O espaço para escrever continua.',headerImageWidthMm:'Tamanho do brasão, de 5 a 32 milímetros.',
 courseId:'Filtra as turmas e as disciplinas.',yearId:'Filtra as turmas e as disciplinas.',className:'Sai no cabeçalho. A lista traz as turmas do cadastro.',
 target:'É a meta da soma das questões e aparece no campo Valor do cabeçalho.',showQuestionPoints:'Mostra quanto vale cada questão, ao lado do número dela.',categoryLegend:'Mostra na folha a cor de cada disciplina.',
 columns:'Divide a folha A4. Vale para todas as páginas da avaliação.',orientation:'Folha em pé ou deitada. Vale para todas as páginas.'
};
const START='Passe o mouse ou toque numa opção para ver o que ela faz.';
export const helpBox=()=>'<div class="prop-help"><b hidden></b><span>'+START+'</span></div>';
function showHelp(target){
 // Num bloco (capa, texto…) os campos têm outros sentidos: só a linha do painel é explicada.
 const block=get('#properties')?.dataset.scope==='item'&&item()?.kind!=='question';
 const el=target.closest?.(block?'.prop-row[data-prop]':'.prop-row,.field,.key-letters'),box=get('#inspector .prop-help');if(!el||!box)return;
 const field=el.querySelector('[name],[data-name]'),text=HELP[field?.name||field?.dataset.name];if(!text)return;
 const [b,s]=box.children;b.hidden=false;b.textContent=el.matches('.key-letters')?'Resposta correta':el.querySelector('span')?.textContent||'';s.textContent=text;
}
// ---------- Resumo de cada seção ----------
const many=(n,one,more)=>n+' '+(n===1?one:more),join=l=>l.filter(Boolean).join(' · ');
const itemSums={
 'Questão':(q,d)=>join([types[q.type],format(score(q))+(score(q)===100?' pt':' pts'),categoryById(d,q.categoryId)?.name]),
 'Diagramação':q=>{const c=q.layout?.columns??1;return join([q.layout?.span==null?'Largura auto':q.layout.span?'Largura inteira':'Uma coluna',objective(q)?q.type==='true_false'?'':c==='auto'?'letras automáticas':'letras em '+many(c,'coluna','colunas'):q.subitems.length?'':many(q.responseLines??3,'linha','linhas')]);},
 'Gabarito':q=>objective(q)?join([q.answer.correctOptionIds.length?q.type==='true_false'?plain(q.options.find(o=>q.answer.correctOptionIds.includes(o.id))?.content.map(b=>b.content).join(' ')||''):(q.answer.correctOptionIds.length>1?'Letras ':'Letra ')+correct(q):'Sem resposta marcada',q.type==='true_false'?'':many(q.options.length,'alternativa','alternativas')]):plain(q.answer.explanation||'')?'Resposta esperada escrita':'Sem resposta esperada'
};
const name=(l,id)=>l.find(x=>x.id===id)?.name||'',mm=v=>(v/10).toLocaleString('pt-BR',{maximumFractionDigits:2});
const docSums={
 'Identificação':d=>join([documentTypes.find(t=>t[0]===docTypeOf(d))?.[1],d.title]),
 'Cabeçalho e rodapé':d=>join([d.showDiscipline!==false&&d.discipline,d.showTeacher!==false&&d.teacher,d.date&&d.date.split('-').reverse().join('/')])||'Sem disciplina, professor e data',
 'Curso e turmas':d=>{const c=catalog();return join([name(c.courses,d.courseId),name(c.years,d.yearId),d.className])||'Nenhuma turma escolhida';},
 'Pontuação':d=>format(total(d))+(d.target==null?' pts':' de '+format(d.target*100)+' pts'),
 'Capa e cartão-resposta':d=>{const has=t=>d.items.some(i=>i.type===t);return (has('cover')?'Com':'Sem')+' capa · '+(has('answer-card')?'com':'sem')+' cartão-resposta';},
 'Aparência':d=>join([(d.categoryLegend===false?'Sem':'Com')+' legenda',many(categoriesOf(d).length,'categoria','categorias')]),
 'Papel':d=>join(['A4 '+(d.orientation==='landscape'?'deitada':'em pé'),many(Number(d.columns??templateOf(d).columns??1),'coluna','colunas')]),
 'Margens':d=>{const m=resolveMargins(d,templateOf(d));return new Set([m.top,m.bottom,m.left,m.right]).size===1?mm(m.top)+' cm em todos os lados':'Sup. '+mm(m.top)+' · inf. '+mm(m.bottom)+' · '+(m.mirror?'int. ':'esq. ')+mm(m.left)+' · '+(m.mirror?'ext. ':'dir. ')+mm(m.right)+' cm';}
};
// Resumos e marcas acompanham cada mudança, sem redesenhar os campos (o cursor não sai do lugar).
export function paintProps(){
 const form=get('#properties'),d=doc(),q=form?.dataset.scope==='item'?item():null;if(!form)return;
 for(const el of form.querySelectorAll('[data-sum]')){const text=q?itemSums[el.dataset.sum]?.(q,d):docSums[el.dataset.sum]?.(d);el.textContent=text||'';el.title=text||'';}
 for(const row of form.querySelectorAll('.prop-row[data-def]'))row.classList.toggle('changed',String(form.elements.namedItem(row.dataset.prop)?.value??row.dataset.def)!==row.dataset.def);
}
export function initPropFields(){
 const panel=get('#inspector');
 for(const type of ['mouseover','focusin'])panel.addEventListener(type,e=>showHelp(e.target));
 panel.addEventListener('click',e=>{
  const b=e.target.closest('[data-prop-reset]');if(!b)return;
  e.preventDefault();
  const {prop,def}=b.closest('.prop-row').dataset,form=b.closest('form'),radio=form.querySelector('[name="'+prop+'"][value="'+CSS.escape(def)+'"]'),field=radio?.type==='radio'?radio:form.elements.namedItem(prop);
  if(field.type==='radio')field.checked=true;else field.value=def;
  field.dispatchEvent(new Event('input',{bubbles:true}));
  (field.isConnected?field:get('#properties [name="'+prop+'"]:checked'))?.focus({preventScroll:true});
 });
}
