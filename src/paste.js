// Lê questões coladas como texto (do Word, de um PDF etc.) e separa enunciado, alternativas e gabarito.
// Formatos aceitos, por exemplo:
//   1) Qual é ...?          Questão 2 - Explique ...      3. (2,0 pts) Calcule ...
//   a) texto  b) texto      (A) texto                     *c) alternativa correta
//   Resposta: B             Gabarito: c
const QUESTION=/^\s*(?:quest[aã]o\s*)?(\d{1,3})\s*(?:[).:–—-]|\s)\s*(.*)$/i;
const QUESTION_WORD=/^\s*quest[aã]o\s*(\d{1,3})\s*[).:–—-]?\s*(.*)$/i;
// Letra sozinha na linha ("A)"): o texto da alternativa vem na linha de baixo.
const OPTION=/^\s*([*✓✔]\s*)?\(?([a-eA-E])\s*(?:[).:–—-]\s+(.*)|[).]\s*)$/;
const OPTION_INLINE=/(?:^|\s)\(?([a-eA-E])\)\s+/g;
const ANSWER=/^\s*(?:resposta|gabarito|alternativa\s+correta|correta)\s*[:=-]?\s*(?:letra\s*)?\(?([a-eA-E])\)?\s*\.?\s*$/i;
const POINTS=/\(\s*(\d+(?:[.,]\d+)?)\s*(?:pts?|pontos?)\.?\s*\)/i;
const MARK=/\s*(?:\(\s*[xX✓✔]\s*\)|\*|✓|✔)\s*$/;

// Texto sem formatação: tira caracteres invisíveis (espaço de largura zero, hífen opcional, marcadores do Word).
const plain=text=>String(text||'').replace(/[\u200b-\u200d\u2060\ufeff\u00ad]/g,'').replace(/[\u00a0\u2007\u202f]/g,' ').replace(/\t/g,' ');
const clean=text=>plain(text).replace(/[ ]+/g,' ').trim();

// Alternativas na mesma linha: "a) 10 b) 20 c) 30".
function splitInlineOptions(line){
 const marks=[...line.matchAll(OPTION_INLINE)];
 if(marks.length<2||marks[0].index>2)return null;
 const letters=marks.map(m=>m[1].toLowerCase());
 if(letters.some((l,i)=>l!=='abcde'[i]))return null;
 return marks.map((m,i)=>clean(line.slice(m.index+m[0].length,marks[i+1]?.index??line.length)));
}

export function looksLikeQuestions(text){
 const lines=String(text||'').split(/\r?\n/);
 return lines.filter(l=>OPTION.test(l)).length>=2||lines.filter(l=>QUESTION_WORD.test(l)).length>=2;
}

export function parseQuestions(text){
 const lines=plain(text).replace(/\r/g,'').split('\n');
 const out=[];
 let q=null,last=null;
 const start=(body='')=>{q={statement:[],options:[],answer:null,points:null};out.push(q);if(body)q.statement.push(body);last='statement';};
 for(const raw of lines){
  const line=clean(raw);
  if(!line){if(last==='statement'&&q?.statement.length)q.statement.push('');continue;}
  const answer=line.match(ANSWER);
  if(answer&&q){q.answer=answer[1].toLowerCase();continue;}
  const inlineOpts=q&&!q.options.length&&/^\s*\(?a\)\s+/i.test(line)?splitInlineOptions(line):null;
  if(inlineOpts){for(const t of inlineOpts)q.options.push({text:t,correct:false});last='option';continue;}
  const opt=line.match(OPTION);
  const numbered=line.match(QUESTION_WORD)||(!opt&&line.match(QUESTION));
  // "1) ..." só abre questão nova se não estiver no meio de alternativas de letras (a, b...).
  if(numbered&&!(opt&&q)&&(!q||q.options.length||q.statement.length)){start(clean(numbered[2]));continue;}
  if(opt&&(q||out.length===0)){
   if(!q)start();
   let body=clean(opt[3]||''),correct=Boolean(opt[1]);
   if(MARK.test(body)){correct=true;body=body.replace(MARK,'').trim();}
   q.options.push({text:body,correct});last='option';continue;
  }
  if(!q)start();
  if(last==='option'&&q.options.length){
   const o=q.options.at(-1);
   if(!o.text&&MARK.test(line)){o.correct=true;o.text=line.replace(MARK,'').trim();}
   else o.text=(o.text+' '+line).trim();
  }
  else q.statement.push(line);
 }
 return out.filter(q=>q.statement.some(Boolean)||q.options.length).map(q=>{
  let statement=q.statement.join('\n').replace(/\n{3,}/g,'\n\n').trim();
  let points=null;
  const p=statement.match(POINTS);
  if(p){points=Number(p[1].replace(',','.'));statement=statement.replace(POINTS,'').replace(/^\s*[-–—:]\s*/,'').trim();}
  const options=q.options.map(o=>({...o}));
  if(q.answer){const i='abcde'.indexOf(q.answer);if(options[i])options.forEach((o,k)=>o.correct=o.correct||k===i);}
  const correct=options.filter(o=>o.correct).length;
  const tf=options.length===2&&options.every(o=>/^(verdadeiro|falso|v|f|certo|errado)\.?$/i.test(o.text));
  const type=!options.length?'essay':tf?'true_false':correct>1?'multiple_response':'multiple_choice';
  return {statement,options,points,type};
 });
}
