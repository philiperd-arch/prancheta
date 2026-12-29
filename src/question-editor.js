// Editor de uma questão em texto, com prévia ao vivo. Usado no portal do professor e na Matriz de Cobertura.
// A prévia passa pelo mesmo desenho da folha do editor de provas (render.js), por isso sai como na prova.
import {symbolTitle} from './symbol-names.js';
import {esc,itemElement} from './render.js';
import {icon} from './icons.js';
import {templates} from './models.js';
import {shrinkImage} from './shrink-image.js';
import {htmlToSource,imagesIn,readContent,splitQuestions,toEditorQuestion} from './question-text.js';

// Largura da folha de prévia (178 mm). zoom é o máximo: com fit, diminui até caber na área.
const SHEET_PX=178/25.4*96;
export function paintPreview(host,content,{number=1,points=null,zoom=100,fit=true,answer=false}={}){
 const pad=parseFloat(getComputedStyle(host).paddingLeft)*2||0,space=host.clientWidth-pad-2,room=Math.floor(space/SHEET_PX*100);
 // No celular, a folha inteira ficaria pequena demais para ler: ela é que estreita, e a letra fica no tamanho normal.
 const narrow=fit&&space>0&&room<65&&matchMedia('screen and (max-width:820px)').matches;
 if(narrow)zoom=95;else if(fit&&room>0)zoom=Math.max(30,Math.min(zoom,room));
 const {question,assets}=toEditorQuestion(content,{points});
 const t=templates[0],sheet=document.createElement('div');
 sheet.className='sheet qe-sheet'+(answer?' qe-answer':'');
 for(const [k,v] of Object.entries({primary:t.primary,secondary:t.secondary,'sheet-font':t.font,'sheet-size':t.size+'pt','sheet-gap':t.gap+'mm'}))sheet.style.setProperty('--'+k,v);
 sheet.style.zoom=zoom/100;if(narrow){sheet.classList.add('qe-narrow');sheet.style.width=Math.floor(space/zoom*100)+'px';}
 const shown=points??content.points;
 sheet.append(itemElement(question,{assets,diagrams:[]},{...t,doc:{items:[question],showQuestionPoints:Boolean(shown)}},number,null));
 host.replaceChildren(sheet);
 if(narrow){fitEquations(sheet);document.fonts.ready.then(()=>fitEquations(sheet));}// de novo com a fonte das equações já carregada
 return zoom;
}
// Equação centralizada mais larga que a folha estreita: diminui só ela.
function fitEquations(sheet){
 for(const e of sheet.querySelectorAll('.katex-display')){
  e.style.fontSize='';
  const all=e.getBoundingClientRect().width,need=Math.max(...[...e.querySelectorAll('.katex-html')].map(x=>{const r=document.createRange();r.selectNodeContents(x);return r.getBoundingClientRect().width;}),0);
  if(all&&need>all)e.style.fontSize=Math.max(.55,all/need*.97)+'em';
 }
}
const TOOLS=[['undo','undo','','Desfazer (Ctrl+Z)'],['redo','redo','','Refazer (Ctrl+Y)'],['paste','upload','Colar texto','Colar a questão copiada de outro lugar'],
 ['b','','<b>N</b>','Negrito (Ctrl+B)'],['i','','<i>I</i>','Itálico (Ctrl+I)'],['sub','','x₂','Subscrito'],['sup','','x²','Sobrescrito'],['eq','sigma','','Equação no texto'],['image','image','','Colocar imagem'],['table','table','','Tabela']];
const WRAP={b:['**','**','texto'],i:['_','_','texto'],sub:['~','~','2'],sup:['^','^','2'],eq:['$','$','V = R \\cdot I']};
const ELEMENTS=[['image','image','Imagem','Figura, circuito ou diagrama'],['table','table','Tabela','Linhas com |'],['eqline','sigma','Equação centralizada','Em linha própria'],['support','quote','Texto de apoio','Caixa com fonte'],['options','listChecks','Alternativas A–E','Modelo para preencher'],['columns','columns','Associação de colunas','Duas colunas e as sequências']];
const BLOCKS={table:'| Grandeza | Valor |\n| Tensão | 220 V |\n| Corrente | 10 A |',eqline:'$$P = V \\cdot I$$',support:'> Escreva aqui o texto de apoio.\n> Fonte: autor, obra, ano.',options:'A) \nB) \nC) \nD) \nE) ',
 columns:'Relacione a coluna 1 com a coluna 2.\n\n| Coluna 1 | Coluna 2 |\n| 1. Contator | ( ) Protege contra sobrecarga |\n| 2. Relé térmico | ( ) Manobra o motor |\n| 3. Fusível | ( ) Protege contra curto-circuito |\n\nA sequência correta, de cima para baixo, é:\n\nA) 2 – 1 – 3\nB) 1 – 2 – 3\nC) 3 – 1 – 2\nD) 2 – 3 – 1\nE) 1 – 3 – 2'};
export const MATCHING_MODEL=BLOCKS.columns;
const SYMBOLS=['Ω','µ','Δ','π','α','β','θ','ω','τ','φ','°','±','×','·','÷','≤','≥','≠','≈','→','⇒','∞'];
const FORMULAS=[['Fração','\\frac{a}{b}'],['Raiz','\\sqrt{x}'],['Potência','x^{2}'],['Índice','V_{1}'],['Somatório','\\sum_{i=1}^{n} x_i'],['Integral','\\int_{a}^{b} f(x)\\,dx'],['Limite','\\lim_{x \\to 0} f(x)'],['Vetor','\\vec{F}'],['Transferência','G(s) = \\frac{K}{\\tau s + 1}']];
const LIMIT=20000;

// onChange(conteúdo) a cada alteração; onMany(textos) quando colam várias questões numeradas de uma vez.
export function createQuestionEditor(host,{onChange=()=>{},onMany=null,onError=m=>alert(m)}={}){
 let content=null,readOnly=false,imageAt=null;
 host.classList.add('qe');
 host.innerHTML='<div class="qe-tabs" role="tablist"><button type="button" role="tab" data-qe-tab="text" aria-selected="true">'+icon('pencil')+'<span>Editor <small>(colar ou editar o texto)</small></span></button><button type="button" role="tab" data-qe-tab="elements" aria-selected="false">'+icon('logo')+'<span>Elementos</span></button></div>'+
  '<div class="qe-box"><div class="qe-tools" role="toolbar" aria-label="Formatação">'+TOOLS.map(([k,ic,label,title])=>'<button type="button" data-qe="'+k+'" title="'+title+'" aria-label="'+title+'">'+(ic?icon(ic):'')+(label?'<span>'+label+'</span>':'')+'</button>').join('')+'</div>'+
  '<div class="qe-elements" hidden><div class="qe-grid">'+ELEMENTS.map(([k,ic,name,hint])=>'<button type="button" data-qe="'+k+'">'+icon(ic)+'<span><b>'+name+'</b><small>'+hint+'</small></span></button>').join('')+'</div>'+
  '<h4>Símbolos</h4><div class="qe-symbols">'+SYMBOLS.map(s=>'<button type="button" data-qe-insert="'+s+'" title="'+symbolTitle(s)+'">'+s+'</button>').join('')+'</div>'+
  '<h4>Equações (LaTeX)</h4><div class="qe-symbols wide">'+FORMULAS.map(([n,f])=>'<button type="button" data-qe-insert="$'+esc(f)+'$" title="'+esc(f)+'">'+n+'</button>').join('')+'</div></div>'+
  '<textarea class="qe-text" spellcheck="true" maxlength="'+LIMIT+'" aria-label="Texto da questão" placeholder="Escreva ou cole a questão completa:&#10;&#10;Qual dispositivo protege o motor contra sobrecarga?&#10;&#10;A) Contator&#10;B) Relé térmico&#10;C) Botoeira&#10;Gabarito: B"></textarea>'+
  '<div class="qe-foot"><span class="qe-images"></span><output class="qe-count"></output></div></div><input type="file" accept="image/png,image/jpeg,image/webp" hidden>';
 const ta=host.querySelector('textarea'),file=host.querySelector('input[type=file]');
 const foot=()=>{
  host.querySelector('.qe-count').textContent=ta.value.length.toLocaleString('pt-BR')+' caracteres';
  host.querySelector('.qe-images').innerHTML=content?Object.entries(content.images||{}).filter(([n])=>imagesIn(content).includes(n)).map(([n,i])=>'<span class="qe-thumb" title="'+esc(n)+'"><img src="'+esc(i.url)+'" alt=""><select data-qe-size="'+esc(n)+'" aria-label="Tamanho da imagem '+esc(n)+'"'+(readOnly?' disabled':'')+'>'+[30,40,50,60,70,80,100].map(p=>'<option value="'+p+'"'+((Number(i.size)||70)===p?' selected':'')+'>'+p+'%</option>').join('')+'</select></span>').join(''):'';
 };
 const changed=()=>{content=readContent(content,ta.value);foot();onChange(content);};
 // insertText mantém o Desfazer do navegador.
 const put=(text,from=ta.selectionStart,to=ta.selectionEnd)=>{ta.focus();ta.setSelectionRange(from,to);if(!document.execCommand('insertText',false,text)){ta.setRangeText(text,from,to,'end');changed();}};
 const putBlock=text=>{const before=ta.value.slice(0,ta.selectionStart),after=ta.value.slice(ta.selectionEnd);put((before&&!before.endsWith('\n\n')?before.endsWith('\n')?'\n':'\n\n':'')+text+(after.startsWith('\n')?'':'\n'));};
 function wrap(kind){
  const [open,close,sample]=WRAP[kind],a=ta.selectionStart,b=ta.selectionEnd,sel=ta.value.slice(a,b);
  if(sel.startsWith(open)&&sel.endsWith(close)&&sel.length>open.length+close.length){put(sel.slice(open.length,-close.length));return;}
  put(open+(sel||sample)+close);
  ta.setSelectionRange(a+open.length,a+open.length+(sel||sample).length);
 }
 async function addImage(f,at=null){
  try{
   const pic=await shrinkImage(f);
   let base=(f.name||'').replace(/\.\w+$/,'').replace(/[\[\]\n]/g,' ').trim().slice(0,40);if(!base||/^image$/i.test(base))base='Figura';
   let name=base;for(let i=2;content.images?.[name];i++)name=base+' '+i;
   content={...content,images:{...content.images,[name]:{...pic,size:70}}};
   if(at!=null)ta.setSelectionRange(at,at);
   const line=ta.value.slice(ta.value.lastIndexOf('\n',ta.selectionStart-1)+1,ta.selectionStart);
   if(/^\s*\(?[A-Ha-h][).]\s*/.test(line))put('!['+name+']');else putBlock('!['+name+']');
  }catch(e){onError(e.message);}
 }
 function insertPasted(text,replaceAll=false){
  const list=splitQuestions(text);
  if(list.length>1&&onMany&&!ta.value.trim()){onMany(list);return;}
  if(replaceAll)put(text,0,ta.value.length);else put(text);
 }
 function command(k){
  if(readOnly)return;
  if(k==='undo'||k==='redo'){ta.focus();document.execCommand(k);}
  else if(WRAP[k])wrap(k);
  else if(k==='image'){imageAt=ta.selectionStart;file.value='';file.click();}
  else if(k==='paste'){
   ta.focus();
   navigator.clipboard?.read?.().then(async items=>{
    for(const it of items){
     if(it.types.includes('text/html')){const h=await(await it.getType('text/html')).text(),t=htmlToSource(h);if(t){insertPasted(t);return;}}
     if(it.types.includes('text/plain')){insertPasted(await(await it.getType('text/plain')).text());return;}
     const img=it.types.find(x=>x.startsWith('image/'));if(img){addImage(await it.getType(img));return;}
    }
   }).catch(()=>onError('O navegador não deixou ler o texto copiado. Clique no quadro e use Ctrl+V.'));
   if(!navigator.clipboard?.read)onError('Clique no quadro e use Ctrl+V.');
  }
  else if(BLOCKS[k])putBlock(BLOCKS[k]);
  if(k!=='image')tab('text');
 }
 const tab=name=>{
  host.querySelectorAll('[data-qe-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.qeTab===name));
  host.querySelector('.qe-elements').hidden=name!=='elements';ta.hidden=name==='elements';host.querySelector('.qe-tools').hidden=name==='elements';
 };
 host.addEventListener('click',e=>{
  const t=e.target.closest('[data-qe-tab]'),c=e.target.closest('[data-qe]'),s=e.target.closest('[data-qe-insert]');
  if(t)tab(t.dataset.qeTab);else if(c)command(c.dataset.qe);else if(s&&!readOnly){tab('text');put(s.dataset.qeInsert);}
 });
 host.addEventListener('mousedown',e=>{if(e.target.closest('.qe-tools button'))e.preventDefault();});
 ta.addEventListener('input',changed);
 ta.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&!e.altKey&&(k==='b'||k==='i')){e.preventDefault();if(!readOnly)wrap(k);}});
 ta.addEventListener('paste',e=>{
  if(readOnly)return;
  const data=e.clipboardData,html=data.getData('text/html'),text=data.getData('text/plain'),pic=[...data.files].find(f=>f.type.startsWith('image/'));
  if(pic&&!text.trim()){e.preventDefault();addImage(pic);return;}
  const rich=/<(table|b|strong|i|em|u|sup|sub)\b/i.test(html)?htmlToSource(html):text;
  if(rich!==text||(splitQuestions(text).length>1&&!ta.value.trim()&&onMany)){e.preventDefault();insertPasted(rich);}
 });
 ta.addEventListener('dragover',e=>{if([...e.dataTransfer.items].some(i=>i.kind==='file'))e.preventDefault();});
 ta.addEventListener('drop',e=>{const f=[...e.dataTransfer.files].find(x=>x.type.startsWith('image/'));if(f){e.preventDefault();if(!readOnly)addImage(f);}});
 file.addEventListener('change',()=>{if(file.files[0])addImage(file.files[0],imageAt);tab('text');});
 host.addEventListener('change',e=>{const n=e.target.dataset.qeSize;if(!n)return;content={...content,images:{...content.images,[n]:{...content.images[n],size:Number(e.target.value)}}};onChange(content);});
 return {
  set(next,{lock=false}={}){content=next;readOnly=lock;if(ta.value!==next.text)ta.value=next.text;ta.readOnly=lock;host.classList.toggle('locked',lock);host.querySelectorAll('.qe-tools button').forEach(b=>{b.disabled=lock;});foot();},
  // Muda o conteúdo por fora do texto (gabarito, tipo…).
  update(next){content=next;if(ta.value!==next.text)ta.value=next.text;foot();onChange(content);},
  get content(){return content;},
  focus:()=>ta.focus()
 };
}
// Conteúdo pronto para gravar: só as imagens usadas no texto.
export const cleanContent=c=>{const used=imagesIn(c);return {...c,images:Object.fromEntries(Object.entries(c.images||{}).filter(([n])=>used.includes(n)))};};
