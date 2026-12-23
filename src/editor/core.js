// Base do editor: monta a janela, abre os dados salvos e guarda o estado que as outras partes compartilham.
// Não importa nenhuma outra parte da pasta editor/, para carregar sempre primeiro.
import {openWorkspace} from '../state.js';
import {icon} from '../icons.js';
import cloudConfig from '../cloud-config.js';
import {createClient} from '../cloud.js';

export const app=document.querySelector('#app');
export const button=(action,symbol,text,attrs='')=>'<button type="button" data-action="'+action+'" '+attrs+'>'+icon(symbol)+'<span>'+text+'</span></button>';
app.innerHTML='<header class="app-bar"><div class="brand">'+icon('logo')+'<div>Prancheta<small>Editor de avaliações</small></div></div><div class="toolbar"><input id="import-file" type="file" accept="application/json,.json" hidden>'+button('undo','undo','', 'aria-label="Desfazer" title="Desfazer"')+button('redo','redo','', 'aria-label="Refazer" title="Refazer"')+'</div><div class="app-actions">'+(cloudConfig.url&&cloudConfig.key?button('account','cloud','Entrar','id="account-button" class="account-button" title="Conta e sincronização"'):'')+'<div class="score-summary" aria-label="Pontuação total"><small>Total</small><b id="total">0,00</b><span>pts</span></div></div></header><div class="ribbon" id="ribbon" role="toolbar" aria-label="Ferramentas de edição"></div><div class="workspace"><aside class="sidebar" id="nav"></aside><main class="main"><header class="document-bar" id="document-bar"></header><input id="question-image-files" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg" multiple hidden><div class="canvas" id="canvas"><div id="pages" class="pages"></div></div><footer id="status" class="status"></footer></main><aside class="inspector" id="inspector"></aside><div class="panel-resizer" data-side="left" role="separator" aria-orientation="vertical" aria-label="Ajustar largura do painel da esquerda" aria-valuemin="150" aria-valuemax="420" aria-valuenow="205" tabindex="0" title="Arraste para ajustar a largura. Duplo clique volta ao padrão."></div><div class="panel-resizer" data-side="right" role="separator" aria-orientation="vertical" aria-label="Ajustar largura do painel de propriedades" aria-valuemin="240" aria-valuemax="560" aria-valuenow="300" tabindex="0" title="Arraste para ajustar a largura. Duplo clique volta ao padrão."></div></div><dialog id="dialog"></dialog><div id="margin-menu" class="margin-menu" role="menu" aria-label="Margens" hidden></div>';
export const get=s=>app.querySelector(s);
export const dialog=get('#dialog');
export const pages=get('#pages');
// ---- Sincronização online (Supabase) ----
export const client=cloudConfig.url&&cloudConfig.key?createClient(cloudConfig):null;
// Estado da tela que mais de uma parte altera. Quem muda escreve ui.nome=…; as outras partes veem na hora.
export const ui={
 saveStatus:'Carregando…',
 pageStatus:'',
 pageCount:0,
 selected:null,
 preview:false,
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
 mv:null,
 reqTab:'panel',
 catTab:'teachers',
 centralSel:null,
 sendQueue:null,
};
// O main.js diz aqui o que fazer quando os dados são salvos ou mudam.
export const onStore={status:null,change:null};
export const store=await openWorkspace(status=>{ui.saveStatus=status;onStore.status?.();},()=>onStore.change?.()).catch(error=>{
 get('#status').textContent='Falha ao abrir o armazenamento local: '+error.message;
 throw error;
});
export const doc=()=>store.data.docs.find(d=>d.id===store.data.active);
export const item=()=>doc().items.find(q=>q.id===ui.selected);
