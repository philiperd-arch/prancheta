// Faixa de ferramentas com abas (como no Word).
import {canUnderline,underlineOn} from '../spell/underline.js';
import {symbolTitle} from '../symbol-names.js';
import {doc,get,item,pages,store,ui} from './core.js';
import {block} from '../models.js';
import {esc,renderBlock} from '../render.js';
import {icon} from '../icons.js';
import {format,score} from '../models.js';
import {evenPoints,letters} from '../services.js';
import {statementDefaults,symbols} from './insert-image.js';
import {canInline,commitInline,finishInline,inlineItem,startInline,tableRows} from './inline-edit.js';
import {currentStatementIndex,focusedOptionId,markBlock,mutateItem} from './selection.js';
import {cropFractions,currentImage,focusedSubitem,insertGroup,mutateImage,naturalSize,readCm,removeOptionImage,setImageSize,toggleCrop} from './image-tools.js';
import {insertLatex,openFormula} from './formula-panel.js';
import {paintBlockProps,tableDialog} from './inspector.js';
import {objective} from './sheet.js';
import {duplicateItem} from './shortcuts.js';
import {askTrash} from './trash.js';
import {mode,modes,view} from './view.js';
import {paintItemTools} from './item-tools.js';
import {reqReceived} from './requests-dialog.js';
import {SHOW} from '../features.js';
import {EMBED} from '../embed.js';

// Grupos que aparecem conforme o que está selecionado: bloco do enunciado ou subitem.
const imageRibbonBody=b=>ribbonButton('rb-crop',icon('crop')+'<span class="rb-text">'+(ui.cropMode?'Concluir':'Cortar')+'</span>',ui.cropMode?'Concluir o corte (Enter). Esc cancela.':'Cortar a imagem: arraste as alças pretas','id="rb-crop" aria-pressed="'+!!ui.cropMode+'"')+
   '<div class="rb-size"><label class="rb-field" title="Largura da imagem em centímetros">Largura <input id="rb-img-w" type="text" inputmode="decimal" class="rb-cm"> cm</label><label class="rb-field" title="Altura da imagem em centímetros">Altura <input id="rb-img-h" type="text" inputmode="decimal" class="rb-cm"> cm</label></div>'+
   '<div class="rb-size"><label class="rb-field rb-check" title="Ao mudar largura ou altura, a outra acompanha"><input id="rb-img-lock" type="checkbox"'+(b.lockRatio!==false?' checked':'')+'> Proporção</label>'+
   ribbonButton('rb-img-reset','<span class="rb-text">Restaurar</span>','Desfazer corte e distorção (volta à proporção original)',(b.heightScale&&b.heightScale!==1)||b.cropTop||b.cropRight||b.cropBottom||b.cropLeft?'':'disabled')+'</div>'+
   '<label class="rb-field rb-stack" title="Descrição da imagem (para leitores de tela)">Descrição <input id="rb-img-alt" type="text" class="rb-alt" value="'+esc(b.alt??'')+'"></label>';
// Ferramentas da questão selecionada, no fim da faixa em qualquer aba: duplicar, excluir, pontos e gabarito.
function questionGroup(it){
 if(it?.kind!=='question')return '';
 const fixed=it.subitems.length?'Soma dos subitens':evenPoints(doc())?'Todas as questões valem o mesmo nesta avaliação':'';
 const key=objective(it)?'<span class="rb-key" role="group" aria-label="Gabarito"><span class="rb-key-name">Gabarito</span>'+it.options.map((o,i)=>{
  const on=it.answer.correctOptionIds.includes(o.id),name=it.type==='true_false'?['V','F'][i]:letters(i);
  return ribbonButton('rb-q-key',name,(on?'Resposta correta: ':'Marcar como correta: ')+name,'data-option="'+esc(o.id)+'"',on);
 }).join('')+'</span>':'';
 if(EMBED)return key?rbGroup('Resposta correta',key,' rb-question'):'';
 return rbGroup('Questão selecionada',ribbonButton('rb-q-copy',icon('copy')+'<span>Duplicar</span>','Duplicar a questão (Ctrl+D)')+ribbonButton('rb-q-delete',icon('trash')+'<span>Excluir</span>','Mover a questão para a lixeira')+
  '<label class="rb-field" title="'+(fixed||'Pontuação da questão')+'">Pontos <input id="rb-q-points" type="'+(fixed?'text':'number')+'" min="0" step="0.1" value="'+(fixed?format(score(it)):esc(it.points))+'"'+(fixed?' disabled':'')+'></label>'+key,' rb-question');
}
function contextGroups(it){
 if(it?.kind!=='question'||!ui.inline)return '';
 let out='';
 const index=currentStatementIndex();
 const b=index!=null?it.statement[index]:null;
 if(b){
  const last=it.statement.length-1;
  const move=ribbonButton('rb-stmt-up','↑','Subir este bloco',index===0?'disabled':'')+ribbonButton('rb-stmt-down','↓','Descer este bloco',index===last?'disabled':'')+ribbonButton('rb-stmt-remove',icon('trash'),'Remover este bloco do enunciado',it.statement.length===1?'disabled':'');
  let body='';
  if(b.type==='image')body=imageRibbonBody(b);
  else if(b.type==='table')body=ribbonButton('rb-table',icon('plus')+'<span>Linha</span>','Inserir linha abaixo da célula atual','data-op="row+"')+ribbonButton('rb-table',icon('plus')+'<span>Coluna</span>','Inserir coluna à direita da célula atual','data-op="col+"')+ribbonButton('rb-table','<span class="rb-text">− lin</span>','Excluir a linha da célula atual','data-op="row-"')+ribbonButton('rb-table','<span class="rb-text">− col</span>','Excluir a coluna da célula atual','data-op="col-"')+ribbonButton('rb-edit-table',icon('pencil'),'Editar a tabela como texto (colunas separadas por |)');
  else if(b.type==='math')body=ribbonButton('rb-math-edit',icon('pencil')+'<span>Editar</span>','Abrir o editor de equação (ou clique na equação)');
  if(b.type==='support')body='<label class="rb-field" title="Fonte do texto (autor, obra, site, data). Aparece abaixo da caixa, à direita.">Fonte <input id="rb-support-source" type="text" class="rb-alt" data-block="'+esc(b.id)+'" placeholder="Autor, obra, ano" value="'+esc(b.source??'')+'"></label>';
  const name={text:'Texto do enunciado',image:'Imagem do enunciado',table:'Tabela do enunciado',math:'Equação',support:'Texto de apoio'}[b.type]||'Bloco do enunciado';
  if(b.type!=='text'||it.statement.length>1)out+=rbGroup(name,body+move,' rb-context');
 }
 // Imagem dentro de uma alternativa.
 const oi=ui.inline.optImage,ob=oi&&it.options?.[oi.o]?.content?.[oi.b];
 if(ob?.type==='image')out+=rbGroup('Imagem da alternativa '+letters(oi.o),imageRibbonBody(ob)+ribbonButton('rb-opt-img-remove',icon('trash'),'Remover a imagem da alternativa (Delete)'),' rb-context');
 const sub=focusedSubitem();
 if(sub!=null&&it.subitems?.[sub]){
  const si=it.subitems[sub];
  out+=rbGroup('Subitem '+letters(sub),'<label class="rb-field">Pts <input id="rb-sub-points" type="number" min="0" step="0.1" value="'+esc(si.points)+'"></label><label class="rb-field">Linhas <input id="rb-sub-lines" type="number" min="0" max="35" step="1" value="'+esc(si.lines??1)+'"></label>',' rb-context');
 }
 return out;
}
const latexSnippets=[
 ['\\frac{a}{b}','<sup>a</sup>⁄<sub>b</sub>','Fração'],['\\sqrt{x}','√x','Raiz quadrada'],['x^{2}','x²','Potência'],['x_{i}','xᵢ','Índice'],
 ['\\cdot','·','Multiplicação (ponto)'],['\\times','×','Multiplicação (×)'],['\\div','÷','Divisão'],['\\pm','±','Mais ou menos'],
 ['\\approx','≈','Aproximadamente'],['\\neq','≠','Diferente'],['\\leq','≤','Menor ou igual'],['\\geq','≥','Maior ou igual'],
 ['\\Delta','Δ','Delta'],['\\Omega','Ω','Ômega (ohm)'],['\\mu','µ','Mi (micro)'],['\\pi','π','Pi'],
 ['\\alpha','α','Alfa'],['\\beta','β','Beta'],['\\theta','θ','Teta'],['\\lambda','λ','Lambda'],
 ['\\varphi','φ','Fi (ângulo de fase)'],['\\omega','ω','Ômega minúsculo'],['^{\\circ}','°','Grau'],['\\infty','∞','Infinito'],
 ['\\sum_{i=1}^{n}','Σ','Somatório'],['\\overline{x}','x̄','Barra (média, negação)'],['\\text{ V}','V','Texto/unidade dentro da fórmula'],['\\left( x \\right)','( )','Parênteses que crescem']
];
// Prévia da fórmula na folha enquanto digita na faixa.
export function previewMath(value){
 const at=currentStatementIndex(),it=inlineItem();
 if(at==null||it?.statement[at]?.type!=='math')return;
 for(const st of pages.querySelectorAll('[data-item="'+CSS.escape(it.id)+'"] .statement[data-stmt="'+at+'"]')){
  try{st.innerHTML=renderBlock({...it.statement[at],content:value},store.data);}catch{}
 }
}
// ---- Faixa de ferramentas (como no Word) ----
const alignIcon=lines=>'<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor">'+lines.map(([x,w],i)=>'<rect x="'+x+'" y="'+(2+i*3)+'" width="'+w+'" height="1.6" rx=".8"/>').join('')+'</svg>';
const alignments={left:['Alinhar à esquerda',[[1,14],[1,9],[1,14],[1,9]]],center:['Centralizar',[[1,14],[3.5,9],[1,14],[3.5,9]]],right:['Alinhar à direita',[[1,14],[6,9],[1,14],[6,9]]],justify:['Justificar',[[1,14],[1,14],[1,14],[1,14]]]};
export const ribbonButton=(action,content,title,extra='',state=null)=>'<button type="button" class="rb-btn'+(state?' active':'')+'" data-action="'+action+'" title="'+esc(title)+'" aria-label="'+esc(title)+'"'+(state!=null?' aria-pressed="'+Boolean(state)+'"':'')+' '+extra+'>'+content+'</button>';
const rbGroup=(name,body,extra='')=>'<div class="rb-group'+extra+'" role="group" aria-label="'+esc(name)+'"><div class="rb-row">'+body+'</div><span class="rb-label">'+esc(name)+'</span></div>';
// Aba Inserir: um botão para cada elemento, em duas linhas por grupo. [tipo, ícone, nome, explicação]
const ELEMENTS=[
 ['Nova questão','question',[['multiple_choice','circleDot','Múltipla escolha','Uma alternativa correta'],['multiple_response','listChecks','Múltiplas respostas','Mais de uma alternativa correta'],['true_false','toggleRight','Verdadeiro/falso','Questão de verdadeiro ou falso'],['essay','penLine','Discursiva','Pergunta com linhas de resposta'],['calculation','calculator','Cálculo','Questão de cálculo, com espaço para resolver']]],
 ['Textos','block',[['title','heading1','Título','Título na folha'],['subtitle','heading2','Subtítulo','Subtítulo na folha'],['text','type','Texto','Parágrafo de texto fora das questões'],['callout','callout','Destaque','Texto dentro de uma caixa']]],
 ['Espaços para o aluno','block',[['answer','textInput','Resposta','Linhas para o aluno responder'],['notes','notepad','Anotações','Espaço para anotações'],['draft','squarePen','Rascunho','Ocupa o que sobra da página'],['draft-column','columns','Rascunho (coluna)','Ocupa o que sobra da coluna']]],
 ['Página','block',[['separator','minus','Separador','Linha que separa partes da prova'],['break','pageBreak','Quebra de página','O que vem depois começa em outra página'],['cover','book','Capa','Capa com as instruções da avaliação'],['answer-card','quote','Cartão-resposta','Cartão para o aluno marcar, lido pelo celular na correção']]]
];
const small=(action,ic,name,title,attrs='')=>'<button type="button" class="rb-btn rb-el" data-action="'+action+'" title="'+esc(name+': '+title)+'" '+attrs+'>'+icon(ic)+'<span>'+name+'</span></button>';
const elementGroups=()=>ELEMENTS.map(([name,kind,list])=>rbGroup(name,list.map(([type,ic,label,title])=>small('insert',ic,label,title,'data-kind="'+kind+'" data-type="'+type+'"')).join(''),' rb-two')).join('');
// Tamanho real da letra (em pt) no ponto do cursor ou no texto do item selecionado.
function currentFontPt(itemId){
 let el=null;
 const active=document.activeElement;
 if(active?.classList?.contains('inline-field')){
  const sel=getSelection();
  const node=sel.rangeCount&&active.contains(sel.focusNode)?sel.focusNode:active;
  el=node.nodeType===1?node:node.parentElement;
 }
 if(!el&&itemId){
  const item=pages.querySelector('[data-item="'+CSS.escape(itemId)+'"]');
  el=item?.querySelector('[data-edit]')||item;
 }
 if(!el)return null;
 const px=parseFloat(getComputedStyle(el).fontSize);
 return px?Math.round(px*0.75*2)/2:null;
}
const ptText=n=>String(n).replace('.',',')+' pt';
export function paintRibbon(){
 const bar=get('#ribbon');
 if(!bar)return;
 bar.hidden=false;// na pré-visualização a faixa só fica transparente (a folha não sai do lugar)
 const it=ui.inline?inlineItem():item();
 const editable=canInline(it);
 const isQuestion=it?.kind==='question';
 const paragraph=isQuestion||['text','callout'].includes(it?.type);
 const align=isQuestion?(it.textAlign||'justify'):(it?.textAlign||'left');
 const off=on=>on?'':'disabled';
 const tool=(fmt,text,title,extra='')=>'<button type="button" class="fmt-btn rb-btn" data-fmt="'+fmt+'" title="'+title+'" aria-label="'+title+'"'+extra+'>'+text+'</button>';
 const font=
  '<div class="fmt-bar rb-fmt" role="group" aria-label="Formatação do texto">'+
  tool('b','<b>N</b>','Negrito (Ctrl+B)')+tool('i','<i>I</i>','Itálico (Ctrl+I)')+tool('u','<u>S</u>','Sublinhado (Ctrl+U)')+
  tool('sub','x<sub>2</sub>','Subscrito')+tool('sup','x<sup>2</sup>','Sobrescrito')+
  tool('math','<i>ƒ</i>x','Equação: no meio do texto ou numa linha abaixo')+
  '<details class="fmt-more"><summary class="fmt-btn rb-btn" title="Símbolos">Ω <span aria-hidden="true">▾</span></summary><div class="fmt-symbols">'+symbols.map(sym=>'<button type="button" class="fmt-btn fmt-sym" data-insert="'+sym+'" title="'+symbolTitle(sym)+'">'+sym+'</button>').join('')+'</div></details>'+
  tool('clear','<span class="rb-clear">A<s>×</s></span>','Limpar formatação')+
  '</div>';
 const size=it?.layout?.size?String(it.layout.size):'';
 const pt=editable?currentFontPt(it.id):null;
 const fixed=[9,10,11,12,13,14,16,18,20];
 if(size&&!fixed.includes(Number(size)))fixed.push(Number(size)),fixed.sort((a,b)=>a-b);
 const sizes=[['',pt?'Auto ('+ptText(pt)+')':'Auto'],...fixed.map(n=>[String(n),ptText(n)])];
 paintRibbon.lastPt=pt;
 paintRibbon.lastWhere=[focusedOptionId(),currentStatementIndex(),focusedSubitem()].join('|');
 const para=Object.entries(alignments).map(([key,[title,lines]])=>ribbonButton('rb-align',alignIcon(lines),title,'data-value="'+key+'" '+off(paragraph),paragraph&&align===key)).join('')+
  '<span class="rb-sep"></span>'+ribbonButton('rb-hyphen','<span class="rb-text">hi‑fen</span>','Hifenização automática',off(paragraph),paragraph&&it.hyphenate!==false)+
  '<label class="rb-field" title="Tamanho da letra deste item'+(pt?' (no cursor: '+ptText(pt)+')':'')+'"><span class="rb-a">A<small>A</small></span><select id="rb-size" '+off(editable)+'>'+sizes.map(([v,t])=>'<option value="'+v+'"'+(v===size?' selected':'')+'>'+t+'</option>').join('')+'</select></label>'+
  // Espaço depois de cada parágrafo (Enter) do texto deste item.
  '<label class="rb-field" title="Espaço depois de cada parágrafo"><span class="rb-a">¶</span><select id="rb-para" '+off(paragraph)+'>'+[[0,'Sem espaço'],[3,'3 pt'],[6,'6 pt'],[12,'12 pt']].map(([v,t])=>'<option value="'+v+'"'+(paragraph&&(it.paraSpace??6)===v?' selected':'')+'>'+t+'</option>').join('')+'</select></label>';
 const edit=(ui.inline?ribbonButton('rb-done',icon('check')+'<span>Concluir</span>','Concluir a edição do texto (Esc)','data-primary'):ribbonButton('rb-edit',icon('pencil')+'<span>Editar</span>','Editar o texto direto na folha (ou dê dois cliques)',off(editable)))+
  '';
 // Faixa com abas, como no Word. A aba de contexto (equação, tabela, imagem…) aparece sozinha quando um bloco
 // é selecionado; ao começar a digitar, a faixa volta para Formatação se estiver numa aba de ferramentas.
 const ctx=contextGroups(it);
 const ctxName=ctx?(/aria-label="([^"]+)"/.exec(ctx)?.[1]||'Seleção').replace(/ do enunciado$/,''):'';
 let tab=paintRibbon.tab||store.data.settings.ribbonTab||'home';
 if(tab==='score')tab='exam';// a antiga aba Pontuação agora faz parte de Avaliação
 if(ctx&&ctxName!==paintRibbon.lastCtx)tab='ctx';
 if(!ctx&&tab==='ctx')tab='home';
 if(ui.inline&&!paintRibbon.wasInline&&['file','exam','collab','catalog','review','view'].includes(tab))tab='home';
 paintRibbon.lastCtx=ctxName;paintRibbon.wasInline=Boolean(ui.inline);paintRibbon.tab=tab;
 const big=(action,ic,label,title,extra='')=>'<button type="button" class="rb-btn rb-big" data-action="'+action+'" title="'+esc(title)+'" '+extra+'>'+icon(ic)+'<span>'+label+'</span></button>';
 const toggle=(action,ic,label,title,on)=>big(action,ic,label,title,'aria-pressed="'+Boolean(on)+'"');
 const reg=(tab,ic,label,title)=>big('catalog',ic,label,title,'data-tab="'+tab+'"');
 const fresh=reqReceived().length,count=l=>l?.length?'<em class="badge">'+l.length+'</em>':'';
 const panels={
  file:rbGroup('Documento',big('new','plus','Novo','Nova avaliação')+big('open','folder','Abrir','Abrir uma das suas avaliações')+big('save','save','Salvar','Salvar agora')+big('save-model','bookmark','Salvar como modelo','Guardar esta avaliação como ponto de partida para outras'))+
   rbGroup('Arquivo .json',big('import','upload','Importar','Abrir uma avaliação salva em arquivo .json')+big('export','download','Exportar','Salvar esta avaliação em arquivo .json (backup)'))+
   rbGroup('Saída',big('print','printer','Gerar PDF','Imprimir ou salvar como PDF'))+
   rbGroup('Recuperar',big('history','history','Histórico de versões','Voltar a uma versão anterior desta avaliação')+big('trash','trash','Lixeira'+count(store.data.trash),'Questões e blocos excluídos: restaurar ou apagar de vez')),
  home:rbGroup('Fonte',font)+rbGroup('Parágrafo',para)+(EMBED?'':rbGroup('Edição',edit+ribbonButton('find',icon('search')+'<span>Localizar</span>','Localizar e substituir (Ctrl+H)'))),
  insert:EMBED?rbGroup('Blocos da questão',insertGroup(isQuestion)):
   (isQuestion?rbGroup('Dentro da questão',insertGroup(true),' rb-two rb-inside'):'')+elementGroups()+
   rbGroup('Questões prontas',small('paste-questions','upload','Importar','colar várias de uma vez, com a), b), c)…'),' rb-two'),
  exam:rbGroup('Avaliação',big('document','gear','Configurações','Configurações da avaliação: título, curso e turmas, cabeçalho e pontuação'))+rbGroup('Capa e cartão-resposta',big('cover','book','Capa','Capa com as instruções da avaliação')+big('answer-card','listChecks','Cartão-resposta','Cartão para o aluno marcar, lido pelo celular na correção'))+
   rbGroup('Montagem',big('organize','layout','Otimizar páginas','Reorganizar as questões para usar menos folhas')+big('versions','shuffle','Gerar versões','Gerar versões com ordem diferente e um gabarito único')+big('categories','tags','Disciplinas','Disciplinas e categorias das questões, cada uma com uma cor'))+
   rbGroup('Pontuação',big('distribute','wand','Distribuir pontos','Repartir a pontuação entre as questões')+(SHOW.stats?big('stats','chart','Análise da avaliação','Números da avaliação: questões, pontos e disciplinas'):'')),
  collab:rbGroup('Biblioteca',big('bank','library','Banco de questões'+count(store.data.bank),'Questões guardadas para usar em outras avaliações'))+rbGroup('Questões de outros professores',big('requests','mail','Solicitar questões'+(fresh?'<em class="badge alert">'+fresh+'</em>':''),'Pedidos a outros professores: criar, avisar, acompanhar e importar')),
  catalog:rbGroup('Pessoas',reg('teachers','user','Professores','Professores, com as disciplinas, anos e cursos em que dão aula'))+
   rbGroup('Escola',reg('courses','graduation','Cursos','Cursos da escola')+reg('years','calendar','Anos','Anos (séries) dos cursos')+reg('classes','users','Turmas','Turmas de cada curso e ano')+reg('disciplines','book','Disciplinas','Disciplinas, com os cursos e anos em que são dadas')),
  review:rbGroup('Conferência',big('check-doc','clipboardCheck','Verificar avaliação','Abrir a central de revisão: conferência completa e gráfico do gabarito')+big('preview','eye','Pré-visualizar','Ver só a folha, sem as marcas de edição'))+
   rbGroup('Ortografia',big('spell-check','spellCheck','Corrigir texto','Conferir a ortografia da avaliação inteira, com sugestões')+(canUnderline()?toggle('spell-line','underlineWave','Sublinhar erros','Sublinhar em vermelho as palavras erradas, na tela (não sai na impressão)',underlineOn()):'')),
  view:rbGroup('Modo de trabalho',modes.map(([m,ic,name,title])=>big('mode',ic,name,title,'data-mode="'+m+'" aria-pressed="'+(mode()===m)+'"')).join(''))+rbGroup('Painéis',toggle('view-left','panelLeft','Estrutura','Mostrar ou esconder a estrutura da avaliação',view.left&&!view.focus)+toggle('view-right','panel','Propriedades','Mostrar ou esconder o painel de propriedades',view.right&&!view.focus)+toggle('view-focus','focus','Modo foco','Esconder os painéis e trabalhar só na folha (Ctrl+Shift+F)',view.focus))+
   rbGroup('Zoom',big('zoom-fit','fitWidth','Ajustar à largura','Ajustar o zoom à largura da área da folha')+big('zoom-100','zoomIn','100%','Tamanho real'))+
   rbGroup('Ferramentas',toggle('view-compact','minus','Faixa compacta','Deixar esta faixa mais baixa',view.compact)+toggle('margins','ruler','Guias de margem','Mostrar as margens na folha',store.data.settings.margins)),
  ctx:ctx+(ui.inline&&!EMBED?rbGroup('Edição',edit):'')
 };
 const tabs=[['file','Arquivo'],['home','Formatação'],['insert','Inserir'],['exam','Avaliação'],['collab','Colaboração',fresh],['catalog','Cadastros'],['review','Revisão'],['view','Exibir'],...(ctx?[['ctx',ctxName]]:[])].filter(([k])=>!EMBED||['home','insert','ctx'].includes(k));
 const collapsed=Boolean(store.data.settings.ribbonCollapsed);
 bar.classList.toggle('collapsed',collapsed);
 bar.classList.toggle('compact',view.compact);
 // Redesenhar não volta a faixa para o começo (no celular ela rola de lado).
 const slid=['.rb-tabs','.rb-panel'].map(s=>bar.querySelector(s)?.scrollLeft||0),same=bar.dataset.tab===tab;bar.dataset.tab=tab;
 bar.innerHTML='<div class="rb-tabs" role="tablist" aria-label="Abas da faixa">'+tabs.map(([k,l,n])=>'<button type="button" role="tab" class="rb-tab'+(k==='file'?' file':'')+(k==='ctx'?' context':'')+'" data-tab="'+k+'" aria-selected="'+(k===tab)+'" title="'+(k==='ctx'?'Ferramentas do bloco selecionado':'Duplo clique recolhe ou mostra a faixa')+'">'+esc(l)+(n?'<em class="badge alert">'+n+'</em>':'')+'</button>').join('')+
  (EMBED?'<span class="rb-quick">'+[['undo','undo','Desfazer (Ctrl+Z)',!store.canUndo],['redo','redo','Refazer (Ctrl+Y)',!store.canRedo],['smaller','minus','Diminuir a folha'],['zoom-fit','fitWidth','Ajustar à largura'],['larger','plus','Aumentar a folha']].map(([a,ic,t,no])=>'<button type="button" data-action="'+a+'" title="'+t+'" aria-label="'+t+'"'+(no?' disabled':'')+'>'+icon(ic)+'</button>').join('')+'<button type="button" data-action="view-right" aria-pressed="'+view.right+'" title="Colunas das alternativas, linhas de resposta, gabarito e resolução">'+icon('gear')+'<span>Opções</span></button></span>':'')+
  '<button type="button" class="rb-collapse" data-tab-collapse aria-label="'+(collapsed?'Mostrar a faixa':'Recolher a faixa')+'" title="'+(collapsed?'Mostrar a faixa':'Recolher a faixa')+'">'+icon(collapsed?'chevron':'chevronUp')+'</button></div>'+
  '<div class="rb-panel" role="tabpanel"'+(collapsed?' hidden':'')+'>'+panels[tab]+(tab==='insert'&&!EMBED?'':questionGroup(it))+'</div>';
 bar.querySelector('.rb-tabs').scrollLeft=slid[0];if(same)bar.querySelector('.rb-panel').scrollLeft=slid[1];
 else{const t=bar.querySelector('.rb-tab[aria-selected=true]'),box=bar.querySelector('.rb-tabs');if(t&&box.scrollWidth>box.clientWidth)box.scrollLeft=t.offsetLeft-(box.clientWidth-t.offsetWidth)/2;}
 markBlock();paintBlockProps();paintItemTools();
}
export function openRibbonTab(name){
 paintRibbon.tab=store.data.settings.ribbonTab=name;
 store.data.settings.ribbonCollapsed=false;
 paintRibbon();
}

// O que cada botão rb-… faz. Usado pela faixa e pelas ferramentas ao lado do elemento na folha.
export function ribbonAction(btn){
 const action=btn.dataset.action;
 const it=ui.inline?inlineItem():item();
 if(action==='rb-edit'&&it)startInline(it.id);
 if(action==='rb-q-copy'&&it)duplicateItem(it.id);
 if(action==='rb-q-delete'&&it){if(ui.inline)finishInline({silent:true});askTrash(it.id);}
 if(action==='rb-q-key')mutateItem(q=>{
  const picked=btn.dataset.option,list=q.answer.correctOptionIds,on=list.includes(picked);
  q.answer.correctOptionIds=on?list.filter(x=>x!==picked):q.type==='multiple_response'?[...list,picked]:[picked];
  q.updatedAt=new Date().toISOString();
 });
 if(action==='rb-done')finishInline();
 const stmtIndex=currentStatementIndex();
 if(action==='rb-insert'&&it?.kind==='question'){
  const type=btn.dataset.type;
  // O primeiro texto motivador vai logo depois do título da questão.
  const at=type==='support'&&!it.statement.some(b=>b.type==='support')?0:(stmtIndex??it.statement.length-1)+1;
  if(type==='math'){const f=document.activeElement?.classList?.contains('inline-field')?document.activeElement:null;openFormula({mode:'block',at,field:f});return;}
  if(type==='image'){const opt=focusedOptionId()||(ui.inline?.optImage?it.options[ui.inline.optImage.o]?.id:null);commitInline();ui.pendingImageAt=at;ui.pendingImageOption=opt;get('#question-image-files').click();return;}
  const fresh=block(type,statementDefaults[type]??'');
  const textual=type==='text'||type==='support';
  if(ui.inline)ui.inline.block=textual?null:at;
  mutateItem(q=>{q.statement.splice(at,0,fresh);},textual?{key:'statement::'+fresh.id+':',offset:0}:null);
  if(type==='table')tableDialog(at);
 }
 if(['rb-stmt-up','rb-stmt-down','rb-stmt-remove'].includes(action)&&stmtIndex!=null){
  if(action==='rb-stmt-remove'&&!confirm('Remover este bloco do enunciado?'))return;
  const to=stmtIndex+(action==='rb-stmt-up'?-1:1);
  if(ui.inline)ui.inline.block=action==='rb-stmt-remove'?null:(['text','support'].includes(it.statement[stmtIndex].type)?null:to);
  mutateItem(q=>{
   if(action==='rb-stmt-remove'){if(q.statement.length>1)q.statement.splice(stmtIndex,1);return;}
   if(to<0||to>=q.statement.length)return;
   [q.statement[stmtIndex],q.statement[to]]=[q.statement[to],q.statement[stmtIndex]];
  });
 }
 if(action==='rb-edit-table'&&stmtIndex!=null)tableDialog(stmtIndex);
 if(action==='rb-table'&&stmtIndex!=null&&it.statement[stmtIndex]?.type==='table'){
  commitInline();
  const rows=tableRows(inlineItem().statement[stmtIndex].content);
  const width=Math.max(...rows.map(r=>r.length),1);
  for(const r of rows)while(r.length<width)r.push('');
  const at=ui.lastCell||{r:rows.length-1,c:width-1},op=btn.dataset.op;
  if(op==='row+')rows.splice(at.r+1,0,Array(width).fill(''));
  if(op==='col+')rows.forEach(r=>r.splice(at.c+1,0,''));
  if(op==='row-'&&rows.length>1)rows.splice(at.r,1);
  if(op==='col-'&&width>1)rows.forEach(r=>r.splice(at.c,1));
  ui.lastCell=op==='row+'?{r:at.r+1,c:at.c}:op==='col+'?{r:at.r,c:at.c+1}:{r:Math.max(0,Math.min(at.r,rows.length-1)),c:Math.max(0,Math.min(at.c,(rows[0]?.length||1)-1))};
  ui.pendingCell=ui.lastCell;
  ui.inline.block=stmtIndex;
  mutateItem(q=>{q.statement[stmtIndex].content=rows.map(r=>r.join(' | ')).join('\n');},null);
 }
 if(action==='rb-align')mutateItem(x=>{
  const v=btn.dataset.value;
  if(x.kind==='question'){if(v==='justify')delete x.textAlign;else x.textAlign=v;}
  else if(v==='left')delete x.textAlign;else x.textAlign=v;
 });
 if(action==='rb-math-edit'){const at=currentStatementIndex();if(at!=null)openFormula({mode:'block',edit:at});}
 if(action==='rb-crop')toggleCrop();
 if(action==='rb-opt-img-remove')removeOptionImage();
 if(action==='rb-img-reset'){const cur=currentImage();if(cur){const size=naturalSize(cur.asset,cur.pic),f=cropFractions(cur.b);mutateImage(cur.at,x=>{x.widthPercent=Math.min(100,Math.round((Number(x.widthPercent)||70)/(1-f.l-f.r)*10)/10);for(const k of ['cropTop','cropRight','cropBottom','cropLeft','heightScale'])delete x[k];},size);}}
 if(action==='rb-hyphen')mutateItem(x=>{x.hyphenate=x.hyphenate===false;});
}
// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initRibbon(){
 // Troca de aba (um clique) e recolher/mostrar a faixa (duplo clique numa aba ou a setinha).
 get('#ribbon').addEventListener('mousedown',e=>{if(e.target.closest('.rb-tab,[data-tab-collapse]'))e.preventDefault();});// não tira o cursor do texto
 get('#ribbon').addEventListener('click',e=>{
  if(e.target.closest('[data-tab-collapse]')){store.data.settings.ribbonCollapsed=!store.data.settings.ribbonCollapsed;paintRibbon();return;}
  const t=e.target.closest('.rb-tab');
  if(!t||e.detail>1)return;
  paintRibbon.preClick=Boolean(store.data.settings.ribbonCollapsed);
  paintRibbon.tab=t.dataset.tab;
  if(t.dataset.tab!=='ctx')store.data.settings.ribbonTab=t.dataset.tab;
  store.data.settings.ribbonCollapsed=false;
  paintRibbon();
 });
 get('#ribbon').addEventListener('dblclick',e=>{
  if(!e.target.closest('.rb-tab'))return;
  store.data.settings.ribbonCollapsed=!paintRibbon.preClick;paintRibbon();
 });
 // Atualiza os botões que dependem do cursor (alternativa atual).
 document.addEventListener('selectionchange',()=>{
  if(!ui.inline||document.activeElement?.closest?.('#ribbon'))return;// usando um campo da faixa
  const opt=focusedOptionId();
  if(focusedSubitem()!=null)paintRibbon.sub=focusedSubitem();
  else if(document.activeElement?.classList?.contains('inline-field'))paintRibbon.sub=null;
  const pt=currentFontPt(ui.inline.id);
  const where=[opt,currentStatementIndex(),focusedSubitem()].join('|');
  if(where===paintRibbon.lastWhere&&pt===paintRibbon.lastPt)return;
  paintRibbon.lastWhere=where;
  const keep=document.activeElement;
  paintRibbon();
  if(keep&&document.activeElement!==keep)keep.focus({preventScroll:true});
 });
 get('#ribbon').addEventListener('click',e=>{
  const btn=e.target.closest('[data-action^="rb-"]');
  if(!btn||btn.disabled)return;
  e.stopPropagation();ribbonAction(btn);
 });
 get('#ribbon').addEventListener('input',e=>{if(e.target.id==='rb-math')previewMath(e.target.value);});
 get('#ribbon').addEventListener('mousedown',e=>{
  const btn=e.target.closest('[data-latex]');
  if(!btn)return;
  e.preventDefault();
  insertLatex(btn.dataset.latex);
  btn.closest('details')?.removeAttribute('open');
  const input=get('#rb-math');
  if(input)input.dispatchEvent(new Event('change',{bubbles:true}));
 });
 get('#ribbon').addEventListener('change',e=>{
  const at=currentStatementIndex(),sub=focusedSubitem()??paintRibbon.sub;
  if(e.target.id==='rb-img-w')setImageSize('w',readCm(e.target.value));
  if(e.target.id==='rb-img-h')setImageSize('h',readCm(e.target.value));
  if(e.target.id==='rb-img-lock'){const cur=currentImage();if(cur)mutateImage(cur.at,b=>{if(e.target.checked)delete b.lockRatio;else b.lockRatio=false;});}
  if(e.target.id==='rb-support-source')mutateItem(q=>{const b=q.statement.find(x=>x.id===e.target.dataset.block);if(b?.type==='support'){if(e.target.value.trim())b.source=e.target.value.trim();else delete b.source;}});
  if(e.target.id==='rb-img-alt'){const cur=currentImage();if(cur)mutateImage(cur.at,b=>{b.alt=e.target.value;});}
  if(e.target.id==='rb-math'&&at!=null)mutateItem(q=>{q.statement[at].content=e.target.value;});
  if(e.target.id==='rb-q-points')mutateItem(q=>{q.points=Math.max(0,Number(e.target.value)||0);q.updatedAt=new Date().toISOString();});
  if(e.target.id==='rb-sub-points'&&sub!=null)mutateItem(q=>{q.subitems[sub].points=Math.max(0,Number(e.target.value)||0);});
  if(e.target.id==='rb-sub-lines'&&sub!=null)mutateItem(q=>{q.subitems[sub].lines=Math.max(0,Math.min(35,Math.round(Number(e.target.value)||0)));});
  if(e.target.id==='rb-para')mutateItem(x=>{const v=Number(e.target.value);if(v===6)delete x.paraSpace;else x.paraSpace=v;});
  if(e.target.id==='rb-size')mutateItem(x=>{x.layout={...(x.layout||{})};if(e.target.value)x.layout.size=Number(e.target.value);else delete x.layout.size;});
 });
}
