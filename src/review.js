// Central de revisão: junta a verificação da avaliação em itens de conferência e conta as letras do gabarito.
// Não depende do navegador; as medidas da folha chegam prontas em `sheet`.
import {checkDocument} from './check.js';
import {format,total} from './models.js';

// Quantas vezes cada letra é a resposta certa (só múltipla escolha com uma correta).
export function keyDistribution(d){
 const letters=[];let number=0,count=0;
 for(const q of d.items){
  if(q.kind!=='question')continue;
  number++;
  if(q.type!=='multiple_choice')continue;
  while(letters.length<q.options.length)letters.push({letter:'ABCDEFGH'[letters.length],questions:[]});
  const right=q.options.flatMap((o,i)=>q.answer?.correctOptionIds?.includes(o.id)?[i]:[]);
  if(right.length!==1)continue;
  letters[right[0]].questions.push({id:q.id,number});count++;
 }
 const expected=letters.length?count/letters.length:0,most=Math.max(0,...letters.map(l=>l.questions.length));
 // Desigual: uma letra com o dobro do esperado, ou uma letra que nunca é a certa numa prova com questões de sobra.
 const uneven=count>=5&&((most>=3&&most>=expected*2)||(count>=letters.length*2&&letters.some(l=>!l.questions.length)));
 return {letters,count,uneven};
}

const worst=list=>list.some(i=>i.level==='error')?'error':list.some(i=>i.level==='warn')?'warn':list.length?'info':'ok';
// sheet: {count, outside:[ids], oversize:[ids], card:null|{fits,code}}
export function reviewDocument(d,{assets=[],sheet=null}={}){
 const issues=checkDocument(d,{assets}),of=code=>issues.filter(i=>i.code===code);
 const questions=d.items.filter(i=>i.kind==='question'),n=questions.length,checks=[];
 const add=(id,ok,bad,list,level=worst(list))=>checks.push({id,level,title:level==='ok'?ok:bad,items:list});
 if(d.showScore===false&&d.showQuestionPoints===false)checks.push({id:'score',level:'off',title:'Avaliação sem pontuação',items:[]});
 else add('score','Pontuação total correta','Pontuação a acertar',of('score'));
 if(n)checks.push({id:'numbers',level:'ok',title:n===1?'Questão numerada':'Questões numeradas de 1 a '+n,items:[]});
 add('text','Enunciados e alternativas preenchidos','Textos a completar',of('text'));
 add('key','Gabaritos preenchidos','Gabaritos a conferir',of('key'));
 add('repeat','Sem questões ou alternativas repetidas','Textos repetidos',of('repeat'));
 const cats=d.categories||[];
 if(cats.length){
  const list=questions.filter(q=>!cats.some(c=>c.id===q.categoryId)).map(q=>({level:'warn',itemId:q.id,text:'Sem disciplina ou categoria.'}));
  add('discipline','Disciplinas identificadas','Questões sem disciplina',list);
 }else if(d.showDiscipline!==false)add('discipline','Disciplina identificada','Disciplina não informada',String(d.discipline||'').trim()?[]:[{level:'warn',itemId:null,text:'O campo Disciplina do cabeçalho está vazio.'}]);
 const where=ids=>[...new Set(ids)];
 const images=of('image').concat(where(sheet?.outside||[]).map(itemId=>({level:'error',itemId,text:'Imagem passa da área útil da folha.'})));
 add('images','Imagens dentro das margens',images.some(i=>i.level==='error')?'Imagens a corrigir':'Imagens sem descrição',images);
 if(sheet)add('pages','Conteúdo cabe nas folhas','Conteúdo não cabe na folha',where(sheet.oversize).map(itemId=>({level:'error',itemId,text:'É maior que a área útil de uma folha.'})));
 const card=d.items.find(i=>i.type==='answer-card');
 if(!card)checks.push({id:'card',level:'off',title:'Sem cartão-resposta',items:[]});
 else if(sheet){
  const list=[];
  if(!sheet.card?.fits)list.push({level:'error',itemId:card.id,text:'O cartão-resposta não cabe na folha.'});
  if(!sheet.card?.code)list.push({level:'error',itemId:card.id,text:'O cartão está sem o código de leitura: faltam questões objetivas ou há questões demais.'});
  add('card','Cartão-resposta compatível com o celular','Cartão-resposta com problema',list);
 }
 const other=issues.filter(i=>!['score','text','key','repeat','image'].includes(i.code));
 if(other.length)add('other','','Outros pontos',other);
 const key=keyDistribution(d);
 return {questions:n,sum:format(total(d)),target:Number(d.target)?format(Math.round(d.target*100)):'',pages:sheet?.count??null,checks,key,
  errors:checks.reduce((s,c)=>s+c.items.filter(i=>i.level==='error').length,0),warnings:checks.reduce((s,c)=>s+c.items.filter(i=>i.level==='warn').length,0)};
}
