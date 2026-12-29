// Área de trabalho: painéis à mostra, faixa compacta, modo foco e zoom ajustado.
import {printSheet} from './batch-print.js';
import {app,doc,get,store,ui} from './core.js';
import {mutate,render,waitPages,withPages} from './sheet.js';
import {finishInline} from './inline-edit.js';
import {paintRibbon} from './ribbon.js';
import {placeFormulaPanel} from './formula-panel.js';
import {EMBED} from '../embed.js';

// Guardado neste navegador. O modo foco vale só até sair dele ou recarregar a página.
const VIEW_KEY=EMBED?'prancheta.view.questao':'prancheta.view';
export const view={left:!EMBED,right:!EMBED,compact:false,...(()=>{try{return JSON.parse(localStorage.getItem(VIEW_KEY)||'{}');}catch{return {};}})(),focus:false};
// Modos de trabalho: a mesma avaliação em folhas, em lista contínua, em miniaturas ou em tabela.
export const modes=[
 ['page','file','Página','Modo página: a folha como será impressa'],
 ['questions','rows','Questões','Modo questões: edição contínua, sem quebras de página'],
 ['pages','layoutGrid','Páginas','Modo páginas: miniaturas de todas as folhas'],
 ['table','table','Tabela','Modo tabela: disciplinas, pontuações e gabaritos em massa']
];
// Celular: os painéis abrem um de cada vez, por cima da folha (view.drawer), e o zoom é só deste aparelho.
export const phoneQuery=matchMedia('(max-width:760px),(max-height:500px) and (max-width:960px)');
export const phone=()=>!EMBED&&phoneQuery.matches;
view.drawer='';view.phoneZoom=null;
// No computador começa na folha; no celular, no modo Questões, em que a letra tem tamanho para ler e escrever.
export const editMode=()=>EMBED||phone()?'questions':'page';
view.mode=editMode();view.thumb=30;
// Na pré-visualização, na impressão e na conferência valem sempre as folhas.
export const mode=()=>ui.preview||ui.forcePages?'page':view.mode;
export function setMode(next){
 if(view.mode===next||!modes.some(m=>m[0]===next))return;
 if(ui.inline)finishInline({silent:true});
 view.mode=next;view.phoneZoom=null;
 render();
 waitPages().then(()=>{
  const el=ui.selected&&get(next==='table'?'#table-view tr[data-q="'+CSS.escape(ui.selected)+'"]':'#pages [data-item="'+CSS.escape(ui.selected)+'"]');
  if(el)el.scrollIntoView({block:'center'});else get('#canvas').scrollTo({top:0});
  if(phone())get('#canvas').scrollLeft=0;
 });
}
export function applyView(){
 app.dataset.mode=mode();app.dataset.drawer=phone()?view.drawer:'';
 for(const [k,on] of [['left','left'],['right','right'],['more','more']]){const b=app.querySelector('.phone-bar [data-action=view-'+k+']');b?.setAttribute('aria-pressed',view.drawer===on);}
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
}
export function toggleView(key,value){
 if(phone()&&['left','right','more'].includes(key)){view.drawer=value??view.drawer!==key?key:'';applyView();paintRibbon();return;}
 value??=!view[key];
 // No modo foco os painéis estão escondidos: pedir um deles sai do modo foco e mostra o painel.
 if(key!=='focus'&&key!=='compact'&&view.focus){view.focus=false;value=true;}
 view[key]=value;
 const {focus,mode:_mode,thumb:_thumb,drawer:_drawer,phoneZoom:_zoom,...saved}=view;
 try{localStorage.setItem(VIEW_KEY,JSON.stringify(saved));}catch{}
 applyView();paintRibbon();
 setTimeout(placeFormulaPanel,380);// depois que os painéis terminam de deslizar
}
export function setZoom(value){
 if(EMBED){store.data.settings.zoom=Math.min(150,Math.max(30,Math.round(value)));render({preserveInspector:true});return;}
 if(mode()==='pages'){view.thumb=Math.min(60,Math.max(15,Math.round(value)));render({preserveInspector:true});return;}
 if(phone()){view.phoneZoom=Math.min(200,Math.max(30,Math.round(value)));render({preserveInspector:true});return;}
 mutate((_,s)=>{s.settings.zoom=Math.min(150,Math.max(35,Math.round(value)));});
}
// Zoom da folha: o guardado com as avaliações; no celular, o que faz a folha caber na largura, até a pessoa mudar.
const paperWidth=()=>(phone()&&mode()==='questions'?115:doc().orientation==='landscape'?297:210)*96/25.4;
export const zoomNow=()=>!phone()?store.data.settings.zoom:view.phoneZoom??Math.min(130,Math.floor((get('#canvas').clientWidth-14)/paperWidth()*100));
export function fitPhone(){view.phoneZoom=null;render({preserveInspector:true});}
export function zoomToWidth(){
 if(phone()){fitPhone();return;}
 // Com uma questão só, a folha é mais estreita no celular (questao.css).
 const width=EMBED?(innerWidth<=560?92:210)*96/25.4:(doc().orientation==='landscape'?297:210)*96/25.4;
 setZoom((get('#canvas').clientWidth-(EMBED?24:60))/width*100);
}

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initView(){
 applyView();
 // Recolher um painel não tira o cursor do texto.
 for(const tab of app.querySelectorAll('.panel-tab'))tab.addEventListener('mousedown',e=>e.preventDefault());
 // Ctrl+P no modo questões: monta as folhas antes de abrir a impressão.
 document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='p'||mode()!=='questions'||app.inert)return;
  e.preventDefault();e.stopImmediatePropagation();withPages(printSheet);
 },true);
 document.addEventListener('keydown',e=>{
  if(EMBED||!(e.ctrlKey||e.metaKey)||!e.shiftKey||e.key.toLowerCase()!=='f'||ui.preview||app.inert)return;
  e.preventDefault();e.stopImmediatePropagation();toggleView('focus');
 },true);
}
