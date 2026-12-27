// Base do editor: monta a janela, abre os dados salvos e guarda o estado que as outras partes compartilham.
// Não importa nenhuma outra parte da pasta editor/, para carregar sempre primeiro.
import {openWorkspace} from '../state.js';
import {icon} from '../icons.js';
import cloudConfig from '../cloud-config.js';
import {createClient} from '../cloud.js';
import {EMBED} from '../embed.js';
import {appSwitch} from '../app-switch.js';

export const app=document.querySelector('#app');
export const button=(action,symbol,text,attrs='')=>'<button type="button" data-action="'+action+'" '+attrs+'>'+icon(symbol)+'<span>'+text+'</span></button>';
app.innerHTML='<header class="app-bar"><div class="brand">'+icon('logo')+'<div>Prancheta<small>Editor de avaliações</small></div></div>'+(EMBED?'':appSwitch('editor'))+'<div class="doc-title" id="doc-title"></div><div class="toolbar"><input id="import-file" type="file" accept="application/json,.json" hidden>'+button('undo','undo','', 'aria-label="Desfazer" title="Desfazer"')+button('redo','redo','', 'aria-label="Refazer" title="Refazer"')+'</div><div class="command-search">'+icon('search')+'<input id="command-search" type="text" role="combobox" autocomplete="off" spellcheck="false" placeholder="Buscar comandos" aria-label="Buscar comandos" aria-expanded="false" aria-controls="command-list"><kbd>Ctrl K</kbd><div id="command-list" role="listbox" aria-label="Comandos" hidden></div></div><div class="app-actions"><button type="button" id="score-chip" class="score-chip" data-action="score-details"></button><div class="save-box"><button type="button" id="save-status" class="save-status" data-action="save-details" aria-haspopup="true" aria-expanded="false"></button><div id="save-details" class="save-details" role="dialog" aria-label="Situação do salvamento" hidden></div></div>'+button('preview','eye','Visualizar','title="Pré-visualizar: ver só a folha, sem as marcas de edição"')+button('print','printer','Gerar PDF','title="Imprimir ou salvar como PDF"')+(cloudConfig.url&&cloudConfig.key?button('account',null,'Entrar','id="account-button" class="account-button"'):'')+'</div></header><div class="ribbon" id="ribbon" role="toolbar" aria-label="Ferramentas de edição"></div><div class="workspace"><nav class="rail" id="rail" aria-label="Biblioteca e painéis"></nav><aside class="sidebar" id="nav" aria-label="Estrutura da avaliação"></aside><main class="main"><header class="document-bar" id="document-bar"></header><input id="question-image-files" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg" multiple hidden><div class="canvas" id="canvas"><div id="pages" class="pages"></div><div id="table-view" class="table-view" hidden></div></div><footer class="status"><div id="status"></div><div id="status-nav" class="status-nav"></div></footer></main><aside class="inspector" id="inspector"></aside><button type="button" class="panel-tab" data-action="view-left" data-side="left" aria-controls="nav">'+icon('chevronLeft')+'</button><button type="button" class="panel-tab" data-action="view-right" data-side="right" aria-controls="inspector">'+icon('chevronRight')+'</button><div class="panel-resizer" data-side="left" role="separator" aria-orientation="vertical" aria-label="Ajustar largura do painel da esquerda" aria-valuemin="220" aria-valuemax="420" aria-valuenow="260" tabindex="0" title="Arraste para ajustar a largura. Duplo clique volta ao padrão."></div><div class="panel-resizer" data-side="right" role="separator" aria-orientation="vertical" aria-label="Ajustar largura do painel de propriedades" aria-valuemin="240" aria-valuemax="560" aria-valuenow="300" tabindex="0" title="Arraste para ajustar a largura. Duplo clique volta ao padrão."></div></div><dialog id="dialog"></dialog><div id="margin-menu" class="margin-menu" role="menu" aria-label="Margens" hidden></div>';
export const get=s=>app.querySelector(s);
export const dialog=get('#dialog');
export const pages=get('#pages');
// ---- Sincronização online (Supabase) ----
export const client=!EMBED&&cloudConfig.url&&cloudConfig.key?createClient(cloudConfig):null;
// Estado da tela que mais de uma parte altera. Quem muda escreve ui.nome=…; as outras partes veem na hora.
export const ui={
 saveStatus:'Carregando…',
 pageStatus:'',
 pageCount:0,
 selected:null,
 preview:false,
 forcePages:false,// monta as folhas mesmo em outro modo de trabalho (impressão e conferência)
 propTab:'doc',// aba do painel da direita: doc (avaliação), item (questão ou bloco) ou page (página)
 dirty:false,
 running:false,
 dragged:null,
 notice:'',
 marginMenuOpen:false,
 inline:null,// texto em edição direta na folha
 inlineTimer:null,
 cloudState:client?(client.user?'idle':'signed-out'):'off',
 cloudError:'',
 sync:null,
 pendingImageAt:null,
 pendingImageOption:null,
 lastCell:null,
 pendingCell:null,
 lastDown:{},
 cropMode:null,
 catTab:'teachers',
 centralOff:null,
 sendQueue:null,
 pasted:null,// questao.html: recebe o texto colado que parece uma ou mais questões inteiras
};
// O main.js diz aqui o que fazer quando os dados são salvos ou mudam.
export const onStore={status:null,change:null};
export const store=await openWorkspace(status=>{ui.saveStatus=status;onStore.status?.();},()=>onStore.change?.()).catch(error=>{
 get('#status').textContent='Falha ao abrir o armazenamento local: '+error.message;
 throw error;
});
export const doc=()=>store.data.docs.find(d=>d.id===store.data.active);
export const item=()=>doc().items.find(q=>q.id===ui.selected);
// Quem fica selecionado quando se tira a seleção: ninguém ou, com uma questão só, ela mesma.
export const nobody=()=>EMBED?doc().items[0]?.id||null:null;
