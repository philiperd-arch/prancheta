// Área de trabalho: painéis à mostra, faixa compacta, modo foco e zoom ajustado.
import {app,doc,get,ui} from './core.js';
import {mutate,render,waitPages,withPages} from './sheet.js';
import {finishInline} from './inline-edit.js';
import {paintRibbon} from './ribbon.js';
import {placeFormulaPanel} from './formula-panel.js';

// Guardado neste navegador. O modo foco vale só até sair dele ou recarregar a página.
export const view={left:true,right:true,compact:false,...(()=>{try{return JSON.parse(localStorage.getItem('prancheta.view')||'{}');}catch{return {};}})(),focus:false};
// Modos de trabalho: a mesma avaliação em folhas, em lista contínua, em miniaturas ou em tabela.
export const modes=[
 ['page','file','Página','Modo página: a folha como será impressa'],
 ['questions','rows','Questões','Modo questões: edição contínua, sem quebras de página'],
 ['pages','layoutGrid','Páginas','Modo páginas: miniaturas de todas as folhas'],
 ['table','table','Tabela','Modo tabela: disciplinas, pontuações e gabaritos em massa']
];
view.mode='page';view.thumb=30;// sempre começa na folha
// Na pré-visualização, na impressão e na conferência valem sempre as folhas.
export const mode=()=>ui.preview||ui.forcePages?'page':view.mode;
export function setMode(next){
 if(view.mode===next||!modes.some(m=>m[0]===next))return;
 if(ui.inline)finishInline({silent:true});
 view.mode=next;
 render();
 waitPages().then(()=>{
  const el=ui.selected&&get(next==='table'?'#table-view tr[data-q="'+CSS.escape(ui.selected)+'"]':'#pages [data-item="'+CSS.escape(ui.selected)+'"]');
  if(el)el.scrollIntoView({block:'center'});else get('#canvas').scrollTo({top:0});
 });
}
export function applyView(){
 app.dataset.mode=mode();
 for(const b of app.querySelectorAll('[data-action="mode"]'))b.setAttribute('aria-pressed',b.dataset.mode===mode());
 app.classList.toggle('no-left',!view.left||view.focus);
 app.classList.toggle('no-right',!view.right||view.focus);
 app.classList.toggle('focus-mode',view.focus);
 const focus=get('#focus-button');
 if(focus){focus.setAttribute('aria-pressed',view.focus);focus.querySelector('span').textContent=view.focus?'Sair do modo foco':'';}
 // Símbolo na borda de cada painel: recolhe e abre de novo.
 for(const tab of app.querySelectorAll('.panel-tab')){
  const left=tab.dataset.side==='left',open=view[tab.dataset.side],text=(open?'Recolher ':'Abrir ')+(left?'a estrutura da avaliação':'as propriedades');
  tab.setAttribute('aria-expanded',open);tab.setAttribute('aria-label',text);tab.title=text;
 }
 get('#rail [data-action="view-left"]')?.setAttribute('aria-pressed',view.left&&!view.focus);
}
export function toggleView(key,value=!view[key]){
 // No modo foco os painéis estão escondidos: pedir um deles sai do modo foco e mostra o painel.
 if(key!=='focus'&&key!=='compact'&&view.focus){view.focus=false;value=true;}
 view[key]=value;
 const {focus,mode:_mode,thumb:_thumb,...saved}=view;
 try{localStorage.setItem('prancheta.view',JSON.stringify(saved));}catch{}
 applyView();paintRibbon();
 setTimeout(placeFormulaPanel,380);// depois que os painéis terminam de deslizar
}
export function setZoom(value){
 if(mode()==='pages'){view.thumb=Math.min(60,Math.max(15,Math.round(value)));render({preserveInspector:true});return;}
 mutate((_,s)=>{s.settings.zoom=Math.min(150,Math.max(35,Math.round(value)));});
}
export function zoomToWidth(){
 const width=(doc().orientation==='landscape'?297:210)*96/25.4;
 setZoom((get('#canvas').clientWidth-60)/width*100);
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initView(){
 applyView();
 // Recolher um painel não tira o cursor do texto.
 for(const tab of app.querySelectorAll('.panel-tab'))tab.addEventListener('mousedown',e=>e.preventDefault());
 // Ctrl+P no modo questões: monta as folhas antes de abrir a impressão.
 document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='p'||mode()!=='questions'||app.inert)return;
  e.preventDefault();e.stopImmediatePropagation();withPages(()=>window.print());
 },true);
 document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||!e.shiftKey||e.key.toLowerCase()!=='f'||ui.preview||app.inert)return;
  e.preventDefault();e.stopImmediatePropagation();toggleView('focus');
 },true);
}
