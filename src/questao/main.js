// O editor de provas com uma questão só, para usar dentro de outra tela (question-studio.js).
// É o mesmo editor do index.html: a classe "embed" do questao.html desliga o que é da prova inteira (veja embed.js).
import '../main.js';
import './questao.css';
import {dialog,doc,get,onStore,store,ui} from '../editor/core.js';
import {documentModel} from '../models.js';
import {render,waitPages} from '../editor/sheet.js';
import {commitInline,finishInline,startInline} from '../editor/inline-edit.js';
import {openProp} from '../editor/inspector.js';
import {zoomToWidth} from '../editor/view.js';

let last='',fit=true;
const current=()=>doc().items[0];
const signature=q=>JSON.stringify({...q,updatedAt:0,points:0});
function emit(){
 const q=current(),now=signature(q);
 if(now===last)return;
 last=now;
 const used=new Set([...q.statement,...q.options.flatMap(o=>o.content)].map(b=>b.assetId).filter(Boolean));
 api.onChange?.({question:structuredClone(q),assets:store.data.assets.filter(a=>used.has(a.id))});
}
const api={
 onChange:null,// ({question,assets}) a cada mudança
 set onPaste(run){ui.pasted=run;},// (html,texto): texto colado que parece ter questões inteiras; devolve true se cuidou dele
 // fresh: outra questão (começa sem nada para desfazer). Senão, é a mesma, mudada por fora, e Ctrl+Z volta.
 set({question,assets},{fresh=true,number=1}={}){
  if(ui.inline)finishInline({silent:true});
  if(dialog.open)dialog.close();
  const d={...documentModel('Questão'),target:0,showQuestionPoints:false,firstNumber:number,margins:{top:4,bottom:6,left:16,right:16},items:[structuredClone(question)]};
  const edit=s=>{s.docs=[d];s.active=d.id;s.bank=[];s.assets=structuredClone(assets);};
  last=signature(d.items[0]);
  fresh?store.adopt(edit):store.change(edit);
  ui.selected=d.items[0].id;ui.propTab='item';ui.notice='';
  document.documentElement.classList.add('ready');
  render();
  if(fresh)waitPages().then(()=>get('#canvas').scrollTo({top:0}));
 },
 // Grava agora o que ainda está sendo digitado.
 flush(){if(ui.inline)commitInline();emit();},
 focus(){window.focus();startInline(current().id);},
 // Painel com a resolução (ou a resposta esperada da dissertativa).
 showAnswer(){openProp('item','Gabarito','explanation');get('#properties .rich-field[data-name="explanation"]')?.focus();}
};
onStore.change=()=>queueMicrotask(emit);
// O zoom acompanha a largura até a pessoa escolher outro.
document.addEventListener('click',e=>{const a=e.target.closest?.('[data-action]')?.dataset.action;if(a==='smaller'||a==='larger')fit=false;if(a==='zoom-fit')fit=true;},true);
let width=0;
new ResizeObserver(()=>{const w=get('#canvas').clientWidth;if(!fit||w<80||Math.abs(w-width)<4)return;width=w;zoomToWidth();}).observe(get('#canvas'));
addEventListener('pagehide',()=>api.flush());
window.pranchetaQuestion=api;
window.frameElement?.dispatchEvent(new Event('prancheta-pronta'));
