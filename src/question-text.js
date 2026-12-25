// Questão escrita como texto (portal do professor) ↔ questão do editor de provas.
//
// Conteúdo guardado no servidor: { v:1, type, text, statement, options:[{text,correct}], expected, images:{nome:{url,width,height}}, topic, difficulty, points, shuffle }
//   text é o que a pessoa vê no quadro; statement e options são o que foi reconhecido nele (é o que vale para a prova
//   e para a comparação entre questões). Todo texto entra como texto puro: nada de HTML vindo de fora.
//   rich (opcional) guarda a formatação que o texto não mostra: alinhamento, corte e tamanho de imagem, colunas das
//   alternativas… O texto continua mandando: um trecho de rich só vale enquanto o texto dele for igual ao do quadro.
// No texto: **negrito**, _itálico_, __sublinhado__, x^2^, H~2~O, $equação$, $$equação centralizada$$, ![imagem] (sozinha na linha),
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
export const hasOptions=text=>parseSource(text).options.length>1;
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
// Muda o tipo mantendo o texto. vazio: modelo para começar (associação).
export function changeType(content,type,model=''){
 // Alternativas ainda em branco não viram texto do enunciado quando o novo tipo não tem alternativas.
 if(!content.options.some(o=>o.text.trim()))content={...content,text:content.statement};
 return readContent({...content,type,options:type==='true_false'||content.type==='true_false'?[]:content.options},type==='matching'&&!content.text.trim()?model:content.text);
}
// Tira as alternativas em branco do fim (a folha começa com A a E e a pessoa pode ter usado só quatro).
export function trimOptions(content){
 const list=content.options||[];let n=list.length;
 if(!['multiple_choice','matching'].includes(content.type))return content;
 while(n>2&&!String(list[n-1].text||'').trim()&&!list[n-1].correct)n--;
 if(n===list.length)return content;
 const empty=new RegExp('^\\s*\\(?['+LETTERS.slice(n,list.length)+']\\s*[).]\\s*$','i');
 return {...content,options:list.slice(0,n),text:plain(content.text).split('\n').filter(l=>!empty.test(l)).join('\n').trimEnd(),...(content.rich?{rich:{...content.rich,options:(content.rich.options||[]).slice(0,n)}}:{})};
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
const DOT=/[^.\s][.;]$/;
const tidyLine=line=>/^\s*\|/.test(line)?line:line.split(/(\$[^$\n]+\$|!\[[^\]\n]*\])/g).map((p,i)=>i%2?p:p
 .replace(/([^\s(_]) {2,}(?=[^\s)_])/g,'$1 ').replace(/([\p{L}\p{N})]) +([,;?!])(?=\s|$)/gu,'$1$2').replace(/([\p{L})]) +\.(?=\s|$)/gu,'$1.')).join('').trimEnd();
export const tidyText=t=>String(t||'').split('\n').map(tidyLine).join('\n').replace(/\n{3,}/g,'\n\n').trim();
export function standardize(content){
 const c={...content,statement:tidyText(content.statement),expected:tidyText(content.expected),options:(content.options||[]).map(o=>({...o,text:tidyText(o.text)}))};
 const end=t=>DOT.test(t)&&!/(?:\betc|\b[A-Z])\.$/.test(t),n=c.options.filter(o=>end(o.text)).length;
 const cut=[];
 if(n&&n<c.options.length)c.options.forEach((o,i)=>{if(end(o.text)&&!/[.!?]\s/.test(o.text)){o.text=o.text.slice(0,-1);cut.push(i);}});
 if(c.rich){// a mesma arrumação na versão com formatação
  const tidy=l=>(l||[]).map(b=>['text','support'].includes(b?.type)?{...b,content:tidyText(b.content)}:b);
  c.rich={...c.rich,statement:tidy(c.rich.statement),options:(c.rich.options||[]).map((l,i)=>tidy(l).map((b,j,all)=>cut.includes(i)&&b.type==='text'&&j===all.length-1?{...b,content:b.content.replace(/[.;]((?:<\/\w+>)*)$/,'$1')}:b))};
 }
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
// ---------- Formatação que o texto não representa (content.rich) ----------
// Vem de fora (link do professor): só passam os campos conhecidos, e o texto só com as marcas simples do editor.
export const cleanHtml=html=>String(html||'').slice(0,40000).replace(/<(?!\/?(?:b|strong|i|em|u|sub|sup|br)\s*\/?>)/gi,'&lt;');
const number=(v,min,max)=>v!=null&&v!==''&&Number.isFinite(Number(v))?Math.min(max,Math.max(min,Number(v))):undefined;
const oneOf=(v,list)=>list.includes(v)?v:undefined;
const some=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined));
const alignOf=v=>oneOf(v,['left','center','right','justify']);
const TEXTUAL=['text','support','math','table'];
const extras=b=>b.type==='image'?some({widthPercent:number(b.widthPercent,5,100),alignment:oneOf(b.alignment,['left','center','right']),alt:b.alt==null?undefined:String(b.alt).slice(0,300),lockRatio:b.lockRatio===false?false:undefined,gray:b.gray===true||undefined,
 heightScale:number(b.heightScale,.1,10),cropTop:number(b.cropTop,0,90),cropRight:number(b.cropRight,0,90),cropBottom:number(b.cropBottom,0,90),cropLeft:number(b.cropLeft,0,90)})
 :some({textAlign:alignOf(b.textAlign),hyphenate:b.hyphenate===false?false:undefined,source:b.type==='support'&&b.source?cleanHtml(b.source).slice(0,500):undefined,inline:b.type==='math'?false:undefined});
const richProps=q=>some({textAlign:alignOf(q.textAlign),hyphenate:q.hyphenate===false?false:undefined,paraSpace:number(q.paraSpace,0,40),responseLines:number(q.responseLines,0,35),explanation:q.explanation?cleanHtml(q.explanation):undefined,
 layout:some({columns:q.layout?.columns==='auto'?'auto':number(q.layout?.columns,1,4),order:oneOf(q.layout?.order,['row']),size:number(q.layout?.size,6,30),span:typeof q.layout?.span==='boolean'?q.layout.span:undefined,keepTogether:typeof q.layout?.keepTogether==='boolean'?q.layout.keepTogether:undefined,splitColumns:q.layout?.splitColumns===true||undefined})});
// Bloco → texto do quadro. name: nome da imagem.
const sourceOf=(b,name)=>{
 if(b.type==='math')return '$$'+String(b.content||'').replace(/\s*\n\s*/g,' ')+'$$';
 if(b.type==='table')return String(b.content).split('\n').filter(Boolean).map(l=>'| '+l.split('|').map(untag).join(' | ')+' |').join('\n');
 if(b.type==='support'||b.type==='callout')return untag(b.content).split('\n').map(l=>'> '+l).join('\n')+(b.source?'\n> Fonte: '+untag(b.source):'');
 if(b.type==='image')return '!['+name+']';
 return untag(b.content);
};
const key=t=>String(t||'').replace(/^\s*[-•]\s+/gm,'•').replace(/\s+/g,'').replace(/[.;]$/,'');
const wordsOnly=t=>key(String(t||'').replace(IMAGE,''));
// Troca os blocos feitos a partir do texto pelos guardados com formatação, enquanto dizem a mesma coisa.
// loose: a posição das imagens pode ser diferente (pedidos avulsos, em que o texto não diz onde elas ficam).
function restore(made,saved,{assets,picture,loose=false}){
 const list=(Array.isArray(saved)?saved:[]).filter(b=>b&&(b.type==='image'?assets.has(b.image):TEXTUAL.includes(b.type))).slice(0,60);
 if(!list.length)return made;
 const names=new Map([...assets].map(([n,a])=>[a.id,n])),from=b=>sourceOf(b,b.image),of=b=>sourceOf(b,names.get(b.assetId)),same=loose?wordsOnly:key;
 const repeated=n=>list.filter(b=>b.image===n).length>1;
 const back=b=>b.type==='image'?{...picture(b.image),...extras(b),...(repeated(b.image)?{}:some({widthPercent:number(assets.get(b.image).size,5,100)}))}:{...block(b.type,b.type==='math'?String(b.content||'').slice(0,5000):cleanHtml(b.content)),...extras(b)};
 if(same(made.map(of).join('\n'))===same(list.map(from).join('\n')))return list.map(back);
 const pool=[...list];
 return made.map(b=>{const i=pool.findIndex(x=>x.type===b.type&&key(from(x))===key(of(b)));return i<0?b:back(pool.splice(i,1)[0]);});
}
// meta: {disciplineId, categoryId, points, author, simRef}. Devolve a questão e as imagens que ela usa.
export function toEditorQuestion(content,meta={},{loose=false}={}){
 const c=content||blankContent(),assets=[],type=c.type==='matching'?'multiple_choice':c.type;
 const q=question(type==='true_false'||type==='essay'?type:'multiple_choice','');
 const rich=c.rich&&typeof c.rich==='object'?c.rich:null;
 const picture=(name,small=false)=>pieces('!['+name+']',c.images,assets,{small})[0];
 const usable=new Map(Object.entries(c.images||{}).filter(([,i])=>safeImage(i?.url)).map(([n,i])=>[n,{size:i.size,get id(){return assets.find(a=>a.ref===n)?.id;}}]));
 const decorate=(made,saved,small)=>rich?restore(made,saved,{assets:usable,picture:n=>picture(n,small),loose}):made;
 const st=decorate(pieces(String(c.statement||'').slice(0,20000),c.images,assets),rich?.statement,false);
 q.statement=st.length?st:[block('text','')];
 const savedOption=(o,i)=>{// a mesma alternativa pode ter mudado de letra
  const all=Array.isArray(rich?.options)?rich.options:[],says=l=>Array.isArray(l)?wordsOnly(l.map(b=>b?.type==='image'?'':sourceOf(b||{})).join('\n')):null;
  return says(all[i])===wordsOnly(o.text)?all[i]:all.find(l=>says(l)===wordsOnly(o.text));
 };
 q.options=(c.options||[]).slice(0,LETTERS.length).map((o,i)=>{const opt=option(''),body=decorate(pieces(String(o.text||'').slice(0,5000),c.images,assets,{small:true}),savedOption(o,i),true);if(body.length)opt.content=body[0].type==='text'?body:[block('text',''),...body];return opt;});
 q.answer.correctOptionIds=q.options.filter((_,i)=>c.options[i].correct).map(o=>o.id);
 if(c.expected)q.answer.explanation=esc(String(c.expected).slice(0,5000));
 if(rich){
  const {explanation,layout,...props}=richProps(rich);
  Object.assign(q,props);q.layout={...q.layout,...layout};
  if(explanation&&(type!=='essay'||key(untag(explanation))===key(c.expected)))q.answer.explanation=explanation;
 }
 q.topicId=String(c.topic||'');q.difficulty=Number(c.difficulty)||3;q.shuffleOptions=c.shuffle!==false;
 if(meta.points??c.points)q.points=Number(meta.points??c.points);
 for(const k of ['disciplineId','categoryId','author','simRef'])if(meta[k])q[k]=meta[k];
 return {question:q,assets:assets.map(({ref,...a})=>a)};
}

// ---------- Questão do editor (banco) → texto ----------
const untag=html=>{
 const t=String(html||'').split(/(\$[^$\n]+\$)/g).map((p,i)=>i%2?p:p.replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|li)>/gi,'\n').replace(/<li[^>]*>/gi,'• ')
  .replace(/<(b|strong)>(\s*)([\s\S]*?)(\s*)<\/\1>/gi,(_,t,a,x,b)=>x?a+'**'+x+'**'+b:a+b).replace(/<(i|em)>(\s*)([\s\S]*?)(\s*)<\/\1>/gi,(_,t,a,x,b)=>x?a+'_'+x+'_'+b:a+b).replace(/<u>(\s*)([\s\S]*?)(\s*)<\/u>/gi,(_,a,x,b)=>x?a+'__'+x+'__'+b:a+b).replace(/<sup>([\s\S]*?)<\/sup>/gi,'^$1^').replace(/<sub>([\s\S]*?)<\/sub>/gi,'~$1~').replace(/<[^>]*>/g,'')).join('');
 return t.replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').trim();
};
// Questão do editor → conteúdo, com a formatação em rich. base: conteúdo anterior (tipo, conteúdo programático, embaralhar…).
export function contentFrom(q,assets=[],base=blankContent()){
 const images={},names=new Map();
 const nameOf=b=>{
  if(names.has(b.assetId))return names.get(b.assetId);
  const a=assets.find(x=>x.id===b.assetId),url=safeImage(a?.url);if(!url)return null;
  const first=String(a.name||b.alt||'').replace(/\.(png|jpe?g|webp|svg)$/i,'').replace(/[\[\]\n]/g,' ').trim().slice(0,60)||'Figura';
  let name=first;for(let i=2;images[name]&&images[name].url!==url;i++)name=first+' '+i;
  images[name]={url,width:a.width||null,height:a.height||null,size:Number(b.widthPercent)||70};names.set(b.assetId,name);
  return name;
 };
 const known=l=>(l||[]).filter(b=>b.type==='image'?nameOf(b):TEXTUAL.includes(b.type)||b.type==='callout');
 const text=l=>known(l).map(b=>sourceOf(b,names.get(b.assetId))).filter(Boolean).join('\n').trim();
 const rich=l=>known(l).map(b=>({type:b.type==='callout'?'support':b.type,...(b.type==='image'?{image:names.get(b.assetId)}:{content:String(b.content||'')}),...extras(b)}));
 const type=q.type==='calculation'?'essay':q.type==='multiple_choice'&&base.type==='matching'?'matching':q.type;
 const statement=text(q.statement),options=type==='essay'?[]:(q.options||[]).map(o=>({text:text(o.content),correct:Boolean(q.answer?.correctOptionIds?.includes(o.id))}));
 const expected=type==='essay'?untag(q.answer?.explanation):'',lettered=['multiple_choice','matching'].includes(type)&&(statement||options.some(o=>o.text));
 return {...base,type,images,statement,options,expected,
  text:statement+(lettered?'\n\n'+options.map((o,i)=>LETTERS[i]+') '+o.text).join('\n'):'')+(expected?'\n\nResposta esperada: '+expected:''),
  rich:{statement:rich(q.statement),...(type==='essay'?{}:{options:(q.options||[]).map(o=>rich(o.content))}),...richProps({...q,explanation:q.answer?.explanation})}};
}
// Devolve null quando a questão tem algo que só existe no editor (circuito, gráfico, subitens, várias corretas…).
export function fromEditorQuestion(q,assets=[]){
 const blocks=[...(q.statement||[]),...(q.options||[]).flatMap(o=>o.content||[])];
 if(!['multiple_choice','essay','true_false','calculation'].includes(q.type)||q.subitems?.length||(q.answer?.correctOptionIds?.length||0)>1)return null;
 if(blocks.some(b=>b.type==='image'?!safeImage(assets.find(a=>a.id===b.assetId)?.url):![...TEXTUAL,'callout'].includes(b.type)))return null;
 return contentFrom(q,assets,blankContent({topic:q.topicId||'',difficulty:q.difficulty||3,points:q.points||null,shuffle:q.shuffleOptions!==false}));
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
  if(tag==='u')return wrap('__');if(tag==='sup')return wrap('^');if(tag==='sub')return wrap('~');
  if(tag==='b'||tag==='strong'||(tag==='span'&&(w==='bold'||Number(w)>=600)))return wrap('**');
  if(tag==='i'||tag==='em')return wrap('_');
  if(tag==='li')return '\n• '+t;
  return /^(p|div|h\d|ul|ol|tr|section|article)$/.test(tag)?'\n'+inner.trim()+'\n':inner;
 };
 const walk2=n=>[...n.childNodes].map(walk).join('');
 return plain(walk2(doc.body)).replace(/[ \t]+\n/g,'\n').replace(/\n[ \t]+/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}
