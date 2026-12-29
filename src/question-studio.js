// Quadro para escrever uma questão: a folha do editor de provas (questao.html, num iframe) e, se a pessoa quiser, o texto ao lado.
// Usado no link do professor (simulados e pedidos avulsos) e na Central de simulados.
import {icon} from './icons.js';
import {contentFrom,hasOptions,htmlToSource,readContent,splitQuestions,toEditorQuestion} from './question-text.js';
import {createQuestionEditor,paintPreview} from './question-editor.js';
import {option} from './models.js';

const PREF='prancheta.texto';
export function sameContent(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=o=>Object.keys(o).filter(k=>o[k]!==undefined);
 return keys(a).length===keys(b).length&&keys(a).every(k=>sameContent(a[k],b[k]));
}
// A folha começa com as alternativas A a E em branco, prontas para escrever.
function sheetQuestion(content){
 const made=toEditorQuestion(content),q=made.question;
 if(q.type==='multiple_choice'&&q.options.length<2)while(q.options.length<5)q.options.push(option(''));
 return made;
}
// fixedType: colar uma questão não muda o tipo (quem pediu é que define).
// rolls: no celular, a tela em volta rola inteira (página do professor).
// onChange(conteúdo) a cada mudança; onMany(textos) quando colam várias questões de uma vez: devolve false se a pessoa desistir.
export function createStudio({onChange=()=>{},onMany=()=>false,onError=m=>alert(m),fixedType=false,rolls=false}={}){
 let content=null,shown=null,fresh=true,number=1,lock=false,api=null,timer=0,wantFocus=false,texting=false;
 try{texting=localStorage.getItem(PREF)==='1';}catch{}
 const root=document.createElement('div');root.className='qs';
 root.innerHTML='<div class="qs-bar"><button type="button" data-qs="text">'+icon('rows')+'<span>Colar ou editar como texto</span></button><span class="qs-hint"></span></div>'+
  '<div class="qs-body"><div class="qs-text"></div><div class="qs-sheet"><p class="qs-wait">Abrindo o editor…</p><iframe class="qs-frame" title="Editor da questão"></iframe><div class="qs-static" hidden></div></div></div>';
 const $=s=>root.querySelector(s),frame=$('.qs-frame'),still=$('.qs-static');
 const text=createQuestionEditor($('.qs-text'),{onError,
  onChange(c){content=c;clearTimeout(timer);timer=setTimeout(send,250);onChange(content);},
  onMany(list){if(onMany(list)===false)text.update(readContent(content,list.join('\n\n')));}});
 const changed=({question,assets})=>{content=contentFrom(question,assets,content);shown=content;if(texting)text.set(content);onChange(content);};
 function pasted(html,plain){
  const source=/<(table|b|strong|i|em|u|sup|sub)\b/i.test(html)?htmlToSource(html):plain,list=splitQuestions(source);
  if(list.length>1)return onMany(list)!==false;
  if(content.statement.trim()||content.options.some(o=>o.text.trim()))return false;// já há uma questão: cola onde está o cursor
  api_update(readContent({...content,type:!fixedType&&content.type!=='matching'&&hasOptions(source)?'multiple_choice':content.type},source));return true;
 }
 function send(){
  clearTimeout(timer);
  if(lock||!api||!root.isConnected||!content||shown===content)return;
  shown=content;api.set(sheetQuestion(content),{fresh,number});fresh=false;
 }
 // No celular a tela do professor rola inteira: a folha fica só com a altura que precisa (--folha, em colaborador.css).
 // Ao abrir a equação ou um painel, a tela rola até a folha, para os botões de baixo dele ficarem à vista.
 let wasOpen=false;
 const tall=(h,open=false)=>{
  if(h)root.style.setProperty('--folha',Math.max(400,h)+'px');
  if(open&&!wasOpen&&rolls&&matchMedia('(max-width:920px)').matches)requestAnimationFrame(()=>frame.scrollIntoView({block:'start'}));
  wasOpen=open;
 };
 frame.addEventListener('prancheta-pronta',()=>{
  api=frame.contentWindow.pranchetaQuestion;api.onChange=changed;api.onPaste=pasted;api.onHeight=tall;tall(api.height);fresh=true;
  root.classList.add('ready');shown=null;send();
  if(wantFocus){wantFocus=false;focus();}
 });
 function paint(){
  root.classList.toggle('texting',texting&&!lock);root.classList.toggle('locked',lock);
  $('[data-qs=text]').setAttribute('aria-pressed',texting);$('.qs-bar').hidden=lock;
  $('.qs-hint').textContent=texting?'O que você muda no texto aparece na folha, e o contrário também.':(matchMedia('(pointer:coarse)').matches?'Toque':'Clique')+' na folha para escrever. As ferramentas ficam logo acima dela.';
  frame.hidden=lock;still.hidden=!lock;
  if(lock)paintPreview(still,content,{number,answer:true});
 }
 const flush=()=>{if(!lock&&root.isConnected&&shown===content)api?.flush();};
 function focus(){if(lock)return;if(texting){text.focus();return;}if(!api){wantFocus=true;return;}frame.focus();api.focus();}
 function api_update(next){content=next;if(texting)text.set(content);onChange(content);send();}
 root.addEventListener('click',e=>{
  if(!e.target.closest('[data-qs=text]'))return;
  flush();texting=!texting;try{localStorage.setItem(PREF,texting?'1':'0');}catch{}
  if(texting)text.set(content);paint();if(texting)text.focus();
 });
 let parking=null;
 return {
  // Trocar de lugar na página recarregaria o iframe: onde o navegador permite (moveBefore), ele é só mudado de lugar.
  mount(host){if(root.isConnected&&host.moveBefore)host.moveBefore(root,null);else{api=null;root.classList.remove('ready');host.append(root);}if(!frame.src)frame.src=new URL('questao.html',location.href).href;if(lock)paint();},
  park(){
   if(!root.isConnected)return;
   flush();
   if(!root.moveBefore){root.remove();api=null;return;}
   if(!parking){parking=document.createElement('div');parking.className='qs-parking';document.body.append(parking);}
   parking.moveBefore(root,null);
  },
  // Outra questão, ou a mesma vinda do servidor (se nada mudou, o cursor continua onde está).
  set(next,{lock:locked=false,number:n=1,same=false}={}){
   const keep=same&&locked===lock&&n===number&&sameContent(next,content);
   lock=locked;number=n;content=next;
   if(keep)shown=content;else{fresh=!same;shown=null;text.set(content);}
   paint();send();
  },
  // Muda o conteúdo por fora (gabarito, tipo…). change recebe o conteúdo com tudo o que já foi digitado.
  update(change){flush();api_update(change(content));},
  flush,focus,
  showAnswer(){api?.showAnswer();},
  get content(){flush();return content;}
 };
}
