// Questão escrita como texto (portal do professor) ↔ questão do editor de provas.
//
// Conteúdo guardado no servidor: { v:1, type, text, statement, options:[{text,correct}], expected, images:{nome:{url,width,height}}, topic, difficulty, points, shuffle }
//   text é o que a pessoa vê no quadro; statement e options são o que foi reconhecido nele (é o que vale para a prova
//   e para a comparação entre questões). Todo texto entra como texto puro: nada de HTML vindo de fora.
// No texto: **negrito**, _itálico_, x^2^, H~2~O, $equação$, $$equação centralizada$$, ![imagem] (sozinha na linha),
//   linhas com | são tabela, linhas com > são texto de apoio, A) B) C) são as alternativas e "Gabarito: B" é a resposta.
import {block,id,option,question} from './models.js';
import {esc,safeImage} from './util.js';
import {inlineRich} from './requests.js';
import {SHOW} from './features.js';

export const LETTERS='ABCDEFGH';
export const KINDS={multiple_choice:'Objetiva (A–E)',essay:'Dissertativa',true_false:'V ou F',matching:'Associação'};
export const DIFFICULTY=['Muito fácil','Fácil','Médio','Difícil','Muito difícil'];
// Nome do nível para mostrar na tela; vazio enquanto o nível está escondido.
export const levelName=c=>SHOW.level?DIFFICULTY[(c?.difficulty||3)-1]:'';
export const blankContent=(over={})=>({v:1,type:'multiple_choice',text:'',statement:'',options:[],expected:'',images:{},topic:'',difficulty:3,points:null,shuffle:true,...over});
const OPTION=/^\s*([*✓✔]\s*)?\(?([a-hA-H])\s*(?:[).]|[:–—-](?=\s))(?:\s+(.*)|\s*)$/;
const ANSWER=/^\s*(?:resposta(?:\s+correta)?|gabarito|alternativa\s+correta|correta)\s*[:=–-]?\s*(?:letra\s*)?\(?([a-hA-H]|v|f|verdadeir[oa]|fals[oa]|certo|errado)\)?\s*\.?\s*$/i;
const EXPECTED=/^\s*resposta\s+esperada\s*:\s*(.*)$/i;
const NUMBER=/^\s*(?:quest[aã]o\s*\d{1,3}\s*[).:–—-]?|\d{1,3}\s*[).](?=\s))\s*/i;
const MARK=/\s*(?:\(\s*[xX✓✔]\s*\)|(?<!\*)\*|✓|✔)\s*$/;
const IMAGE=/!\[([^\]\n]+)\]/g,IMAGE_LINE=/^\s*!\[([^\]\n]+)\]\s*$/;
const plain=t=>String(t||'').replace(/\r\n?/g,'\n').replace(/[\u200b-\u200d\u2060\ufeff\u00ad]/g,'').replace(/[\u00a0\u2007\u202f]/g,' ');
const inline=line=>{// "a) 10  b) 20  c) 30" na mesma linha
 const marks=[...line.matchAll(/(?:^|\s)\(?([a-hA-H])\)\s+/g)];
 if(marks.length<2||line.slice(0,marks[0].index).trim()||marks.some((m,i)=>m[1].toUpperCase()!==LETTERS[i]))return null;
 return marks.map((m,i)=>line.slice(m.index+m[0].length,marks[i+1]?.index??line.length).trim());
};

// Lê o quadro de texto. answer é o índice da correta escrita no próprio texto (ou null).
export function parseSource(text,type='multiple_choice'){
 const lines=plain(text).replace(NUMBER,'').split('\n'),objective=type==='multiple_choice'||type==='matching';
 const head=[],options=[],expected=[];
 let answer=null,where='head',start=-1;
 // As alternativas são a última sequência que começa em A (o enunciado pode ter outra lista de letras antes).
 if(objective)lines.forEach((l,i)=>{const m=l.match(OPTION);if((m&&m[2].toUpperCase()==='A'&&lines.slice(i+1).some(x=>x.match(OPTION)?.[2].toUpperCase()==='B'))||inline(l))start=i;});
 lines.forEach((line,i)=>{
  const right=line.match(ANSWER);
  if(right&&type!=='essay'){const v=right[1].toUpperCase();answer=type==='true_false'?(/^[VC]/.test(v)?0:/^(F|E)/.test(v)?1:null):v.length===1&&LETTERS.includes(v)?LETTERS.indexOf(v):null;where='end';return;}
  const exp=line.match(EXPECTED);
  if(exp){expected.push(exp[1]);where='expected';return;}
  if(where==='expected'){expected.push(line);return;}
  if(start>=0&&i>=start&&where!=='end'){
   const many=!options.length&&inline(line);
   if(many){options.push(...many.map(t=>({text:t})));return;}
   const m=line.match(OPTION);
   if(m&&m[2].toUpperCase()===LETTERS[options.length]){
    let body=(m[3]||'').trim(),star=Boolean(m[1]);
    if(MARK.test(body)){star=true;body=body.replace(MARK,'').trim();}
    if(star)answer=options.length;
    options.push({text:body});return;
   }
   if(options.length){if(line.trim())options.at(-1).text+='\n'+line.trim();return;}
  }
  if(where!=='end'||line.trim())head.push(line);
 });
 return {statement:head.join('\n').replace(/\n{3,}/g,'\n\n').trim(),options,answer,expected:expected.join('\n').trim()};
}
// Conteúdo a partir do texto. O gabarito escrito no texto vale mais do que o escolhido antes.
export function readContent(content,text=content.text){
 const p=parseSource(text,content.type),before=(content.options||[]).findIndex(o=>o.correct),answer=p.answer??(before>=0?before:null);
 const options=content.type==='true_false'?[{text:'Verdadeiro'},{text:'Falso'}]:content.type==='essay'?[]:p.options;
 return {...content,text,statement:p.statement,expected:content.type==='essay'?p.expected||content.expected||'':'',options:options.map((o,i)=>({text:o.text,correct:i===answer}))};
}
export const answerOf=c=>{const i=(c?.options||[]).findIndex(o=>o.correct);return i<0?null:i;};
// Escolhe o gabarito fora do texto: as marcas do texto saem, para não haver duas respostas.
export function setAnswer(content,index){
 const text=plain(content.text).split('\n').filter(l=>!ANSWER.test(l)).map(l=>{const m=l.match(OPTION);return m&&content.type!=='essay'?l.replace(/^(\s*)[*✓✔]\s*/,'$1').replace(MARK,''):l;}).join('\n');
 const next=readContent({...content,options:[]},text);
 return {...next,options:next.options.map((o,i)=>({...o,correct:i===index}))};
}
// Texto com uma ou mais questões numeradas → lista de textos.
export function splitQuestions(text){
 const lines=plain(text).split('\n'),out=[];
 const head=l=>/^\s*quest[aã]o\s*\d{1,3}\b/i.test(l)||/^\s*\d{1,3}\s*[)](?=\s|$)/.test(l)||/^\s*\d{1,3}\.\s+\S/.test(l);
 // Só separa se a numeração for em sequência (1, 2, 3…): uma lista de dados no enunciado não vira questão.
 let expected=null;
 for(const line of lines){
  const n=head(line)?Number(line.match(/\d{1,3}/)[0]):null;
  const seen=out.length?out.at(-1).join('\n'):'';
  if(n!=null&&(!out.length||(expected===n&&/^\s*\(?[bB]\s*[).]/m.test(seen))||(expected===n&&/quest/i.test(line)))){out.push([line]);expected=n+1;}
  else if(!out.length)out.push([line]);else out.at(-1).push(line);
 }
 return out.map(l=>l.join('\n').trim()).filter(Boolean);
}
export const imagesIn=content=>[...new Set([content.statement,...(content.options||[]).map(o=>o.text)].flatMap(t=>[...String(t||'').matchAll(IMAGE)].map(m=>m[1])))];
export const shortText=(content,n=90)=>{const t=String(content?.statement||'').replace(IMAGE,'[figura]').replace(/^\s*[>|]\s?/gm,'').replace(/\*\*|\$\$|[_~^]/g,'').replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n).trimEnd()+'…':t;};

// O que falta para a questão poder ser enviada (o servidor confere o essencial de novo).
export function contentProblems(content){
 const c=content||{},out=[];
 if(!String(c.statement||'').trim())out.push('Escreva o enunciado.');
 for(const name of imagesIn(c))if(!safeImage(c.images?.[name]?.url))out.push('A imagem “'+name+'” não foi colocada.');
 if(c.type!=='essay'){
  if((c.options||[]).length<2)out.push('Escreva as alternativas: A), B), C)…');
  else{
   if(c.options.some(o=>!String(o.text||'').trim()))out.push('Há alternativa vazia.');
   if(answerOf(c)==null)out.push('Escolha o gabarito.');
  }
 }
 return out;
}

// ---------- Padronização ----------
// Uniformiza a digitação de quem escreveu, sem mudar o conteúdo: espaços repetidos, espaço antes da pontuação e o ponto
// no fim das alternativas quando só algumas têm. Equações, tabelas, imagens, lacunas e parênteses vazios ficam como estão.
const tidyLine=line=>/^\s*\|/.test(line)?line:line.split(/(\$[^$\n]+\$|!\[[^\]\n]*\])/g).map((p,i)=>i%2?p:p
 .replace(/([^\s(_]) {2,}(?=[^\s)_])/g,'$1 ').replace(/([\p{L}\p{N})]) +([,;?!])(?=\s|$)/gu,'$1$2').replace(/([\p{L})]) +\.(?=\s|$)/gu,'$1.')).join('').trimEnd();
export const tidyText=t=>String(t||'').split('\n').map(tidyLine).join('\n').replace(/\n{3,}/g,'\n\n').trim();
export function standardize(content){
 const c={...content,statement:tidyText(content.statement),expected:tidyText(content.expected),options:(content.options||[]).map(o=>({...o,text:tidyText(o.text)}))};
 const end=t=>/[^.\s][.;]$/.test(t)&&!/(?:\betc|\b[A-Z])\.$/.test(t),n=c.options.filter(o=>end(o.text)).length;
 if(n&&n<c.options.length)for(const o of c.options)if(end(o.text)&&!/[.!?]\s/.test(o.text))o.text=o.text.slice(0,-1);
 return c;
}

// ---------- Texto → questão do editor ----------
const row=line=>line.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
const pieces=(text,images,assets,{small=false}={})=>{
 const out=[];let buf=[],kind='text';
 const flush=()=>{
  const lines=buf;buf=[];
  if(kind==='table'){const rows=lines.map(row).filter(r=>!r.every(c=>/^:?-{2,}:?$/.test(c)||!c));if(rows.length)out.push(block('table',rows.map(r=>r.map(inlineRich).join('|')).join('\n')));return;}
  if(kind==='support'){
   const body=lines.map(l=>l.replace(/^\s*>\s?/,'')),last=body.at(-1)?.match(/^\s*fonte\s*:\s*(.+)$/i);
   if(last)body.pop();
   const t=body.join('\n').trim();if(t)out.push({...block('support',inlineRich(t)),...(last?{source:inlineRich(last[1])}:{})});return;
  }
  const t=lines.join('\n').replace(/^\n+|\n+$/g,'').replace(/^\s*[-•]\s+/gm,'• ');
  if(t)out.push(block('text',inlineRich(t)));
 };
 const to=k=>{if(kind!==k){flush();kind=k;}};
 const picture=name=>{
  const img=images?.[name],url=safeImage(img?.url);
  if(!url){out.push(block('text','['+esc(name)+': imagem não colocada]'));return;}
  let a=assets.find(x=>x.ref===name);
  if(!a){a={ref:name,id:id(),name:name.slice(0,80),url,width:Number(img.width)||null,height:Number(img.height)||null};assets.push(a);}
  out.push({...block('image'),assetId:a.id,alt:name.slice(0,120),widthPercent:Math.min(100,Math.max(5,Number(img.size)||(small?40:70))),...(small?{alignment:'left'}:{})});
 };
 for(const line of String(text||'').split('\n')){
  const eq=line.match(/^\s*\$\$(.+)\$\$\s*$/),pic=line.match(IMAGE_LINE);
  if(eq){flush();kind='text';out.push({...block('math',eq[1].trim()),inline:false});}
  else if(pic){flush();kind='text';picture(pic[1]);}
  else if(/^\s*\|.*\|\s*$/.test(line)){to('table');buf.push(line);}
  else if(/^\s*>/.test(line)){to('support');buf.push(line);}
  else{
   to('text');
   const names=[...line.matchAll(IMAGE)].map(m=>m[1]);// figura no meio da linha: entra logo depois do texto
   const rest=names.length?line.replace(IMAGE,' ').replace(/ {2,}/g,' ').trim():line;
   if(rest||!names.length)buf.push(rest);
   if(names.length){flush();names.forEach(picture);}
  }
 }
 flush();
 return out;
};
// meta: {disciplineId, categoryId, points, author, simRef}. Devolve a questão e as imagens que ela usa.
export function toEditorQuestion(content,meta={}){
 const c=content||blankContent(),assets=[],type=c.type==='matching'?'multiple_choice':c.type;
 const q=question(type==='true_false'||type==='essay'?type:'multiple_choice','');
 const st=pieces(String(c.statement||'').slice(0,20000),c.images,assets);
 q.statement=st.length?st:[block('text','')];
 q.options=(c.options||[]).slice(0,LETTERS.length).map(o=>{const opt=option(''),body=pieces(String(o.text||'').slice(0,5000),c.images,assets,{small:true});if(body.length)opt.content=body[0].type==='text'?body:[block('text',''),...body];return opt;});
 q.answer.correctOptionIds=q.options.filter((_,i)=>c.options[i].correct).map(o=>o.id);
 if(c.expected)q.answer.explanation=esc(String(c.expected).slice(0,5000));
 q.topicId=String(c.topic||'');q.difficulty=Number(c.difficulty)||3;q.shuffleOptions=c.shuffle!==false;
 if(meta.points??c.points)q.points=Number(meta.points??c.points);
 for(const k of ['disciplineId','categoryId','author','simRef'])if(meta[k])q[k]=meta[k];
 return {question:q,assets:assets.map(({ref,...a})=>a)};
}

// ---------- Questão do editor (banco) → texto ----------
const untag=html=>{
 const t=String(html||'').split(/(\$[^$\n]+\$)/g).map((p,i)=>i%2?p:p.replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|li)>/gi,'\n').replace(/<li[^>]*>/gi,'• ')
  .replace(/<(b|strong)>([\s\S]*?)<\/\1>/gi,'**$2**').replace(/<(i|em)>([\s\S]*?)<\/\1>/gi,'_$2_').replace(/<sup>([\s\S]*?)<\/sup>/gi,'^$1^').replace(/<sub>([\s\S]*?)<\/sub>/gi,'~$1~').replace(/<[^>]*>/g,'')).join('');
 return t.replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').trim();
};
// Devolve null quando a questão tem algo que o texto não representa (circuito, gráfico, subitens, várias corretas…).
export function fromEditorQuestion(q,assets=[]){
 const known=['multiple_choice','essay','true_false','calculation'];
 if(!known.includes(q.type)||q.subitems?.length||(q.answer?.correctOptionIds?.length||0)>1)return null;
 const images={};let ok=true;
 const text=blocks=>(blocks||[]).map(b=>{
  if(b.type==='text')return untag(b.content);
  if(b.type==='math')return '$$'+b.content+'$$';
  if(b.type==='table')return String(b.content).split('\n').filter(Boolean).map(l=>'| '+l.split('|').map(untag).join(' | ')+' |').join('\n');
  if(b.type==='support'||b.type==='callout')return untag(b.content).split('\n').map(l=>'> '+l).join('\n')+(b.source?'\n> Fonte: '+untag(b.source):'');
  if(b.type==='image'){
   const a=assets.find(x=>x.id===b.assetId),url=safeImage(a?.url);
   if(!url||b.cropTop||b.cropRight||b.cropBottom||b.cropLeft){ok=false;return '';}
   let name=String(b.alt||a.name||'figura').replace(/[\[\]\n]/g,' ').trim().slice(0,60)||'figura';
   for(let i=2,base=name;images[name]&&images[name].url!==url;i++)name=base+' '+i;
   images[name]={url,width:a.width||null,height:a.height||null,size:b.widthPercent||70};
   return '!['+name+']';
  }
  ok=false;return '';
 }).filter(Boolean).join('\n');
 const type=q.type==='calculation'?'essay':q.type,right=(q.options||[]).findIndex(o=>q.answer?.correctOptionIds?.includes(o.id));
 const options=type==='multiple_choice'?(q.options||[]).map((o,i)=>LETTERS[i]+') '+text(o.content)):[];
 const body=text(q.statement)+(options.length?'\n\n'+options.join('\n'):'');
 if(!ok)return null;
 let c=readContent(blankContent({type,images,topic:q.topicId||'',difficulty:q.difficulty||3,points:q.points||null,shuffle:q.shuffleOptions!==false}),body);
 if(type!=='essay'&&right>=0)c=setAnswer(c,right);
 else if(type==='essay')c.expected=untag(q.answer?.explanation);
 return c;
}

// Texto copiado do Word ou de uma página (HTML) → o formato do quadro.
export function htmlToSource(html){
 const doc=new DOMParser().parseFromString(html,'text/html');
 const walk=n=>{
  if(n.nodeType===3)return n.data.replace(/[\n\r\t ]+/g,' ');
  if(n.nodeType!==1||/^(style|script|title|meta|xml|o:p)$/i.test(n.tagName))return '';
  const tag=n.tagName.toLowerCase();
  if(tag==='br')return '\n';
  if(tag==='table')return '\n'+[...n.rows].map(r=>'| '+[...r.cells].map(c=>walk2(c).replace(/\s+/g,' ').replace(/\|/g,'/').trim()).join(' | ')+' |').join('\n')+'\n';
  const inner=walk2(n),w=String(n.style?.fontWeight||''),t=inner.trim(),wrap=(a)=>t&&!/\n/.test(t)?inner.replace(t,()=>a+t+a):inner;
  if(tag==='sup')return wrap('^');if(tag==='sub')return wrap('~');
  if(tag==='b'||tag==='strong'||(tag==='span'&&(w==='bold'||Number(w)>=600)))return wrap('**');
  if(tag==='i'||tag==='em')return wrap('_');
  if(tag==='li')return '\n• '+t;
  return /^(p|div|h\d|ul|ol|tr|section|article)$/.test(tag)?'\n'+inner.trim()+'\n':inner;
 };
 const walk2=n=>[...n.childNodes].map(walk).join('');
 return plain(walk2(doc.body)).replace(/[ \t]+\n/g,'\n').replace(/\n[ \t]+/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}
