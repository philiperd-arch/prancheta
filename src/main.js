// Começo do editor: liga cada parte (pasta editor/) e desenha a primeira tela.
import './hover-name.js';
import '@fontsource-variable/inter';
import 'katex/dist/katex.min.css';
import './styles.css';
import './editor/props.css';
import './editor/request-rows.css';
import './editor/select-menu.css';
import './editor/phone.css';
import './new-version.css';
import {client,dialog,onStore,store,ui} from './editor/core.js';
import {createSync} from './sync.js';
import {load as loadStored,save as saveStored} from './database.js';
import {seed} from './models.js';
import {initAccount,afterRemote,paintAccount,paintGate,paintStatus,showAccount} from './editor/account.js';
import {initSheet,render} from './editor/sheet.js';
import {initRequestCancel} from './editor/request-cancel.js';
import {fillClasses,initRequestsDialog,loadRequests} from './editor/requests-dialog.js';
import {pollPresence,sendPresence} from './editor/presence.js';
import {initPanels} from './editor/panels.js';
import {initOutline} from './editor/outline.js';
import {initRichField} from './editor/rich-field.js';
import {initInspector} from './editor/inspector.js';
import {initActions} from './editor/actions.js';
import {initDocumentTools} from './editor/document-tools.js';
import {initMarginMenu} from './editor/margin-menu.js';
import {initInsertImage} from './editor/insert-image.js';
import {commitInline,initInlineEdit} from './editor/inline-edit.js';
import {initImageTools} from './editor/image-tools.js';
import {initRibbon} from './editor/ribbon.js';
import {initMathInline} from './editor/math-inline.js';
import {initFormulaPanel} from './editor/formula-panel.js';
import {initMathVisualEditor} from './equation-visual.js';
import {initShortcuts} from './editor/shortcuts.js';
import {initClipboard} from './editor/clipboard.js';
import {initBank} from './editor/bank.js';
import {initOptions} from './editor/options.js';
import {initBlockDrag} from './editor/block-drag.js';
import {initContextMenu} from './editor/context-menu.js';
import {initCheckFind} from './editor/check-find.js';
import {initSpell} from './editor/spell-check.js';
import {initExamPlan} from './editor/exam-plan.js';
import {initAutoMail} from './editor/auto-mail.js';
import {initDisciplines} from './editor/disciplines-tab.js';
import {initTips} from './editor/tips.js';
import {initReveal} from './reveal.js';
import {initInviteCenter} from './editor/invite-center.js';
import {initUnmet} from './editor/unmet.js';
import {initPasteDialog} from './editor/paste-dialog.js';
import {initComments} from './editor/comments.js';
import {initFormatBar} from './editor/format-bar.js';
import {initAnswerTip} from './editor/answer-tip.js';
import {initDocumentList} from './editor/document-list.js';
import {initReorder} from './editor/reorder.js';
import {initView} from './editor/view.js';
import {initPhone} from './editor/phone.js';
import {initCommands} from './editor/commands.js';
import {initItemTools} from './editor/item-tools.js';
import {initMultiSelect} from './editor/multi-select.js';
import {initTableView} from './editor/table-view.js';
import {initPageThumbs} from './editor/page-thumbs.js';
import {snapshotLocal} from './editor/history.js';
import {EMBED} from './embed.js';
import {initAppSwitch} from './app-switch.js';
import {watchVersion} from './new-version.js';

onStore.status=paintStatus;
onStore.change=()=>{snapshotLocal();if(client?.user&&!ui.inline)ui.sync?.schedule();};
initPanels();
// Uma única vez: "manter a questão inteira" volta a ficar ligado em todas as questões (padrão ativado).
if(!store.data.settings.keepTogetherDefaultOn){
 for(const list of [...store.data.docs.map(d=>d.items),store.data.bank||[],(store.data.trash||[]).map(t=>t.item)])
  for(const q of list)if(q?.kind==='question'){q.layout??={};q.layout.keepTogether=true;}
 store.data.settings.keepTogetherDefaultOn=true;
 delete store.data.settings.keepTogetherDefaultOff;
 store.persist().catch(()=>{});
}
if(client)ui.sync=createSync({
 client,
 getData:()=>store.data,
 adopt:edit=>{store.adopt(edit);afterRemote();},
 loadBase:()=>loadStored('cloud-base'),
 saveBase:list=>saveStored(list,'cloud-base'),
 seed:seed(),
 onStatus:(state,error)=>{ui.cloudState=state;ui.cloudError=error?.message||'';paintStatus();paintAccount();if(state==='synced')fillClasses();if(dialog.open&&dialog.dataset.view==='account'&&client.user)showAccount();},
 onAuthLost:()=>{ui.cloudState='signed-out';paintAccount();paintGate();},
 onMeta:()=>paintStatus()
});
// O que só serve para a prova inteira fica desligado quando o editor abre com uma questão só (questao.html).
const whole=init=>{if(!EMBED)init();};
// A ordem importa: a mesma tecla ou clique pode interessar a mais de uma parte, e a primeira ligada responde antes.
initAccount();
whole(initOutline);
whole(initMultiSelect);
whole(initTableView);
whole(initPageThumbs);
initItemTools();
initRichField();
initInspector();
initSheet();
initActions();
whole(initDocumentTools);
whole(initMarginMenu);
initInsertImage();
initInlineEdit();
initImageTools();
initMathInline();
initMathVisualEditor();
initFormulaPanel();
initShortcuts();
whole(initClipboard);
whole(initBank);
initOptions();
initBlockDrag();
initContextMenu();
whole(initCheckFind);
initSpell();
whole(initRequestsDialog);whole(initRequestCancel);
whole(initExamPlan);
whole(initTips);whole(initReveal);whole(initInviteCenter);whole(initUnmet);
whole(initAutoMail);whole(initDisciplines);
whole(initPasteDialog);
whole(initComments);
initRibbon();
initFormatBar();
initAnswerTip();
whole(initDocumentList);
whole(initReorder);
whole(initPhone);
// Trocar de tela pelo cabeçalho: antes, guarda o texto que ainda está sendo escrito. A Central abre e fecha sem recarregar a página.
const keepAll=()=>{commitInline();return store.persist();};
whole(()=>watchVersion(async()=>{
 // Na Central, a questão ou o simulado em edição só é salvo pelo botão dela.
 if(document.querySelector('#sim-area:not([hidden])')){const left=(await import('./editor/sim-area.js')).unsavedArea();if(left)throw new Error(left);}
 await keepAll();
}));
whole(()=>initAppSwitch({before:keepAll,here:{
 simulados:()=>{commitInline();import('./editor/sim-area.js').then(m=>m.openArea());},
 editor:()=>import('./editor/sim-area.js').then(m=>m.closeArea())
}}));
initView();
whole(initCommands);
render();
store.persist().catch(()=>{});
if(client){
 paintAccount();
 paintGate();
 if(client.user){ui.sync.run();loadRequests();}
 setInterval(()=>{if(client.user&&document.visibilityState==='visible')loadRequests();},60000);
 window.addEventListener('focus',()=>{if(client.user)loadRequests();});
 const again=()=>{if(document.visibilityState!=='visible')return;if(client.user&&!ui.dragged&&!ui.inline)ui.sync.run();sendPresence();pollPresence();};
 setInterval(again,15000);
 setInterval(()=>{if(client.user&&document.visibilityState==='visible')pollPresence();},6000);
 window.addEventListener('focus',again);
 window.addEventListener('online',again);
}
// Link direto para a área de simulados com várias turmas.
// A tela de espera (index.html) sai quando a área já está desenhada, ou se ela não puder abrir.
const uncover=()=>document.documentElement.classList.remove('boot-sim');
const openSim=()=>{if(location.hash==='#matriz')import('./editor/sim-area.js').then(m=>{m.openArea();}).catch(e=>console.error(e)).finally(uncover);};
if(!EMBED&&(!client||client.user))openSim();
addEventListener('prancheta-login',openSim);
