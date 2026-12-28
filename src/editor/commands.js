// Busca de comandos: acha qualquer ferramenta pelo nome, sem precisar saber em que menu ela está.
import {app,button,dialog,get,ui} from './core.js';
import {types} from '../models.js';
import {esc} from '../render.js';
import {icon} from '../icons.js';
import {baseTypes} from './sheet.js';
import {openRibbonTab} from './ribbon.js';
import {openProp} from './inspector.js';
import {SHOW} from '../features.js';

const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const act=(action,data)=>()=>{
 // Usa o mesmo caminho de um botão comum, para o comando fazer exatamente o que o menu faz.
 const holder=document.createElement('div');
 holder.hidden=true;holder.innerHTML=button(action,null,'');
 Object.assign(holder.firstElementChild.dataset,data||{});
 app.append(holder);holder.firstElementChild.click();holder.remove();
};
const prop=(tab,group,field)=>()=>openProp(tab,group,field);
const tab=name=>()=>openRibbonTab(name);
// [nome, onde fica, ícone, outras palavras que também acham o comando, o que faz]
const commands=[
 ['Verificar avaliação','Revisão','clipboardCheck','central revisao grafico gabarito distribuicao conferir erros pendencias problemas prova',act('check-doc')],
 ['Corrigir texto','Revisão','spellCheck','ortografia corretor portugues palavras erradas acento dicionario sublinhado vermelho',act('spell-check')],
 ['Distribuir pontos','Avaliação','wand','nota valor pontuacao repartir',act('distribute')],
 ['Margens personalizadas','Página','ruler','margem espelhada',act('custom-margins')],
 ['Importar questões','Inserir','upload','colar texto word pdf',act('paste-questions')],
 ['Imprimir ou gerar PDF','Arquivo','printer','impressora',act('print')],
 ['Pré-visualizar','Revisão','eye','visualizar ver como fica',act('preview')],
 ['Localizar e substituir','Formatação','search','procurar trocar palavra',act('find')],
 ['Inserir elemento','Inserir','plus','bloco adicionar texto titulo separador quebra rascunho',act('add')],
 ...baseTypes.map(type=>['Nova questão: '+types[type].toLowerCase(),'Inserir','file','adicionar',act('insert',{kind:'question',type})]),
 ['Nova avaliação','Arquivo','plus','criar prova simulado documento',act('new')],
 ['Minhas avaliações','Biblioteca','folder','abrir prova',act('open')],
 ['Salvar agora','Arquivo','save','gravar',act('save')],
 ['Importar arquivo .json','Arquivo','upload','backup abrir',act('import')],
 ['Exportar arquivo .json','Arquivo','download','backup copia',act('export')],
 ['Histórico de versões','Arquivo','history','voltar versao anterior restaurar',act('history')],
 ['Banco de questões','Biblioteca','library','guardadas',act('bank')],
 ['Lixeira','Biblioteca','trash','apagadas excluidas restaurar',act('trash')],
 ['Inserir imagem, tabela ou equação','Inserir','image','figura formula texto de apoio motivador',tab('insert')],
 ['Capa','Avaliação','book','instrucoes primeira pagina',act('cover')],
 ['Cartão-resposta','Avaliação','listChecks','gabarito aluno bolinhas',act('answer-card')],
 ['Otimizar páginas','Avaliação','layout','organizar economizar espaco papel folhas',act('organize')],
 ['Gerar versões','Avaliação','shuffle','embaralhar a b tipos',act('versions')],
 ...(SHOW.stats?[['Análise da avaliação','Avaliação','chart','estatisticas',act('stats')]]:[]),
 ['Disciplinas e categorias','Avaliação','tags','cores materia multidisciplinar',act('categories')],
 ['Solicitar questões','Colaboração','mail','pedir professores convite simulado',act('requests')],
 ['Cadastros','Cadastros','graduation','professores cursos anos turmas disciplinas cadastrar vinculos',act('catalog')],
 ['Central de simulados','Colaboração','listTree','matriz de cobertura planejamento convites impressao lote simulado varias turmas pendencias regular recuperacao vincular questoes professores',act('sim-area')],
 ['Conta e sincronização','Colaboração','cloud','login entrar sair online',act('account')],
 ['Corrigir pelo celular','Revisão','phone','corretor camera notas',act('phone-grader')],
 ['Gabarito da questão','Propriedades','check','resposta correta alternativa',prop('item','Gabarito','correct')],
 ['Título da avaliação','Propriedades','pencil','nome renomear cabecalho',prop('doc','Identificação','title')],
 ['Tipo de avaliação','Propriedades','file','prova simulado lista roteiro',prop('doc','Identificação','docType')],
 ['Cabeçalho e rodapé','Propriedades','file','disciplina professor data nota logotipo brasao',prop('doc','Cabeçalho e rodapé','discipline')],
 ['Curso e turmas','Propriedades','users','ano classe',prop('doc','Curso e turmas','courseId')],
 ['Pontuação da avaliação','Propriedades','calculator','valor meta total nota',prop('doc','Pontuação','target')],
 ['Colunas da folha','Propriedades','columns','duas tres colunas',prop('page','Papel','columns')],
 ['Orientação da folha','Propriedades','file','retrato paisagem deitada',prop('page','Papel','orientation')],
 ['Mostrar ou esconder guias de margem','Exibir','ruler','linhas',act('margins')],
 ['Modo foco','Exibir','focus','esconder paineis so a folha',act('view-focus')],
 ['Faixa compacta','Exibir','layout','menu menor ferramentas',act('view-compact')],
 ['Mostrar ou esconder a estrutura','Exibir','panelLeft','painel esquerdo lista questoes',act('view-left')],
 ['Mostrar ou esconder as propriedades','Exibir','panel','painel direito',act('view-right')],
 ['Ajustar zoom à largura','Exibir','fitWidth','aumentar',act('zoom-fit')],
 ['Zoom 100%','Exibir','search','tamanho real',act('zoom-100')],
 ['Modo página','Exibir','file','folha a4 normal',act('mode',{mode:'page'})],
 ['Modo questões','Exibir','rows','continuo sem quebra lista edicao',act('mode',{mode:'questions'})],
 ['Modo páginas','Exibir','layoutGrid','miniaturas folhas reorganizar',act('mode',{mode:'pages'})],
 ['Modo tabela','Exibir','table','massa planilha disciplinas pontos gabarito',act('mode',{mode:'table'})],
 ['Salvar como modelo','Arquivo','bookmark','reutilizar padrao',act('save-model')],
 ['Desfazer','Barra superior','undo','voltar',act('undo')],
 ['Refazer','Barra superior','redo','',act('redo')]
].map(([name,where,ic,words,run])=>({name,where,ic,run,key:plain(name),text:plain(name+' '+where+' '+words)}));

let found=[],index=0;
const box=()=>get('#command-search'),list=()=>get('#command-list');
function search(query){
 const words=plain(query).split(/\s+/).filter(Boolean);
 if(!words.length)return commands.slice(0,8);
 const rank=c=>c.key.startsWith(words[0])?0:words.every(w=>c.key.includes(w))?1:2;
 return commands.filter(c=>words.every(w=>c.text.includes(w))).sort((a,b)=>rank(a)-rank(b)).slice(0,9);
}
function paint(){
 const el=list();
 el.innerHTML=found.length?found.map((c,i)=>'<button type="button" role="option" id="command-'+i+'" tabindex="-1" data-command="'+i+'" aria-selected="'+(i===index)+'">'+icon(c.ic)+'<span>'+esc(c.name)+'</span><small>'+esc(c.where)+'</small></button>').join(''):'<p>Nenhum comando com esse nome.</p>';
 el.hidden=false;
 box().setAttribute('aria-expanded','true');
 box().setAttribute('aria-activedescendant',found.length?'command-'+index:'');
}
function close(){
 list().hidden=true;
 box().setAttribute('aria-expanded','false');box().removeAttribute('aria-activedescendant');
}
function run(i){
 const c=found[i];
 if(!c)return;
 box().value='';close();box().blur();
 // Espera o clique terminar: assim a janela aberta pelo comando não é fechada por ele.
 setTimeout(c.run);
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initCommands(){
 const input=box();
 const refresh=()=>{index=0;found=search(input.value);paint();};
 input.addEventListener('focus',refresh);
 input.addEventListener('input',refresh);
 input.addEventListener('blur',close);
 input.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.key==='Escape'){e.preventDefault();input.value='';input.blur();}
  if(e.key==='Enter'){e.preventDefault();run(index);}
  if((e.key==='ArrowDown'||e.key==='ArrowUp')&&found.length){e.preventDefault();index=(index+(e.key==='ArrowDown'?1:-1)+found.length)%found.length;paint();}
 });
 list().addEventListener('mousedown',e=>e.preventDefault());
 list().addEventListener('click',e=>{const b=e.target.closest('[data-command]');if(b){e.stopPropagation();run(Number(b.dataset.command));}});
 document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.shiftKey||e.altKey||e.key.toLowerCase()!=='k'||dialog.open||ui.preview||app.inert)return;
  e.preventDefault();e.stopImmediatePropagation();input.focus();input.select();
 },true);
}
