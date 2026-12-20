// Converte o texto salvo (HTML simples com quebras de linha) para o campo formatado e de volta.
// Só são mantidos negrito, itálico, sublinhado, subscrito e sobrescrito.
const KEEP={B:'b',STRONG:'b',I:'i',EM:'i',U:'u',SUB:'sub',SUP:'sup'};
const BLOCK=new Set(['DIV','P','LI','TR','H1','H2','H3','H4','H5','H6']);
const escapeText=text=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

function parse(html){
 const template=document.createElement('template');
 template.innerHTML=html;
 return template.content;
}
// Estilos que o navegador às vezes usa no lugar das tags (por exemplo ao colar do Word).
function styledTags(node){
 const tags=[];
 const style=node.style;
 if(!style)return tags;
 if(/^(bold|[6-9]00)$/.test(style.fontWeight))tags.push('b');
 if(style.fontStyle==='italic')tags.push('i');
 if(/underline/.test(style.textDecorationLine||style.textDecoration||''))tags.push('u');
 if(style.verticalAlign==='sub')tags.push('sub');
 if(style.verticalAlign==='super')tags.push('sup');
 return tags;
}
function serialize(node,lineBreak){
 let out='';
 node.childNodes.forEach((child,index)=>{
  if(child.nodeType===Node.TEXT_NODE){out+=lineBreak(escapeText(child.data.replace(/ /g,' ')));return;}
  if(child.nodeType!==Node.ELEMENT_NODE)return;
  const tag=child.tagName;
  if(tag==='BR'){out+='\n';return;}
  // Fórmula no meio do texto (editada como um bloco só): volta a ser $LaTeX$.
  if(child.dataset?.preview!=null)return;// prévia temporária da janela de equação
  if(child.dataset?.tex!=null){const d=child.dataset.display!=null?'$$':'$';out+=d+escapeText(child.dataset.tex)+d;return;}
  if(['SCRIPT','STYLE','META','TITLE','XML'].includes(tag))return;
  let inner=serialize(child,lineBreak);
  const tags=[...new Set([KEEP[tag],...styledTags(child)].filter(Boolean))];
  for(const t of tags.reverse())inner=inner?'<'+t+'>'+inner+'</'+t+'>':'';
  if(BLOCK.has(tag)){
   if(out&&!out.endsWith('\n'))out+='\n';
   out+=inner;
   if(index<node.childNodes.length-1&&!out.endsWith('\n'))out+='\n';
   return;
  }
  out+=inner;
 });
 return out;
}
const tidy=text=>text
 .replace(/<(b|i|u|sub|sup)><\/\1>/g,'')
 .replace(/<\/(b|i|u|sub|sup)><\1>/g,'');

// Campo formatado → texto salvo.
export function fromEditor(html){
 let text=tidy(serialize(parse(html),t=>t));
 // O navegador deixa um <br> no fim para mostrar a última linha vazia.
 text=text.replace(/\n$/,'');
 // Hifens opcionais da hifenização ao vivo não são salvos.
 return text.replace(/\u00ad/g,'');
}
// Texto salvo → campo formatado.
export function toEditor(stored){
 const text=tidy(serialize(parse(String(stored??'')),t=>t));
 const html=text.split('\n').join('<br>');
 return text.endsWith('\n')?html+'<br>':html;
}
// Colagem: mantém só a formatação suportada; em campos de uma linha, junta as linhas.
export function cleanPaste(html,plain,single=false){
 let text=html?serialize(parse(html),t=>t):escapeText(plain||'');
 text=tidy(text).replace(/\n{3,}/g,'\n\n').trim();
 if(single)text=text.replace(/\s*\n\s*/g,' ');
 return text.split('\n').join('<br>');
}
