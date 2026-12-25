import test from 'node:test';
import assert from 'node:assert/strict';
import {answerOf,blankContent,contentProblems,fromEditorQuestion,parseSource,readContent,setAnswer,splitQuestions,toEditorQuestion} from '../src/question-text.js';

const PNG='data:image/png;base64,iVBORw0KGgo=';
const MOTOR='Questão 2 - Considere o sistema de controle de um motor.\nPara um degrau de\n10 V, determine o erro.\n\n![Diagrama de blocos]\n\nParâmetros:\n• K = 100 rpm/V\n- H = 0,1 V/rpm\n\nA) 0 rpm\nB) 5 rpm\nC) 10 rpm\nD) 50 rpm\nE) 100 rpm\nGabarito: B';
test('reconhece enunciado, alternativas e gabarito; números no começo da linha não abrem outra questão',()=>{
 const p=parseSource(MOTOR);
 assert.match(p.statement,/^Considere[\s\S]*\n10 V, determine/);
 assert.deepEqual(p.options.map(o=>o.text),['0 rpm','5 rpm','10 rpm','50 rpm','100 rpm']);
 assert.equal(p.answer,1);
 assert.equal(splitQuestions(MOTOR).length,1);
});
test('alternativas na mesma linha, asterisco na correta e lista de letras no enunciado',()=>{
 assert.deepEqual(parseSource('Qual?\na) 10 b) 20 c) 30').options.map(o=>o.text),['10','20','30']);
 const p=parseSource('Observe:\na) relé\nb) contator\nQual manobra o motor?\na) só o primeiro\nb) só o segundo *');
 assert.equal(p.answer,1);assert.equal(p.options.length,2);assert.match(p.statement,/a\) relé/);
 assert.equal(parseSource('Escolha **A** tensão\nA) **1 V**\nB) 2 V').answer,null);
});
test('dissertativa mantém as letras no enunciado e guarda a resposta esperada',()=>{
 const c=readContent(blankContent({type:'essay'}),'Explique:\na) o relé\nb) o contator\nResposta esperada: proteção\ne manobra');
 assert.equal(c.options.length,0);assert.match(c.statement,/b\) o contator/);assert.equal(c.expected,'proteção\ne manobra');
});
test('escolher o gabarito tira a marca do texto; V ou F tem as duas alternativas',()=>{
 let c=setAnswer(readContent(blankContent(),MOTOR),3);
 assert.equal(answerOf(c),3);assert.doesNotMatch(c.text,/Gabarito/);
 c=readContent(c,c.text+' ');assert.equal(answerOf(c),3);
 assert.equal(answerOf(readContent(blankContent({type:'true_false'}),'O relé protege.\nGabarito: F')),1);
});
test('separa várias questões coladas',()=>{
 assert.equal(splitQuestions('1) Um?\na) x\nb) y\n2) Dois?\na) x\nb) y\nQuestão 3\nExplique.').length,3);
 assert.equal(splitQuestions('1) Observe a lista:\n2) sem alternativas antes').length,1);
});
test('vira questão do editor com imagem, tabela, texto de apoio e equação, sem HTML de fora',()=>{
 const c=readContent(blankContent({images:{Fig:{url:PNG,width:10,height:5}},topic:'Malha',difficulty:4}),'> Notícia <b>x</b>\n> Fonte: Jornal\nTexto **forte** <script>\n$$V=RI$$\n| A | B |\n|---|---|\n| 1 | 2 |\n![Fig]\nA) ![Fig]\nB) dois *');
 const {question:q,assets}=toEditorQuestion(c,{points:0.5});
 assert.deepEqual(q.statement.map(b=>b.type),['support','text','math','table','image']);
 assert.equal(q.statement[0].source,'Jornal');assert.match(q.statement[0].content,/&lt;b&gt;/);
 assert.match(q.statement[1].content,/<b>forte<\/b> &lt;script&gt;/);assert.equal(q.statement[3].content,'A|B\n1|2');
 assert.equal(assets.length,1);assert.deepEqual(q.options[0].content.map(b=>b.type),['text','image']);
 assert.deepEqual(q.answer.correctOptionIds,[q.options[1].id]);assert.equal(q.points,.5);assert.equal(q.difficulty,4);
});
test('questão do banco vai e volta pelo texto',()=>{
 const c=readContent(blankContent({images:{Fig:{url:PNG,width:10,height:5}}}),'Valor de **V** com $R=2$ e x^2^\n![Fig]\nA) um\nB) dois *');
 const {question:q,assets}=toEditorQuestion(c),back=fromEditorQuestion(q,assets);
 assert.equal(back.statement,c.statement);assert.deepEqual(back.options,c.options);
 assert.equal(fromEditorQuestion({...q,type:'circuit'},assets),null);
});
test('pendências antes de enviar',()=>{
 assert.deepEqual(contentProblems(blankContent()),['Escreva o enunciado.','Escreva as alternativas: A), B), C)…']);
 const c=readContent(blankContent(),'Veja ![Fig]\nA) um\nB)');
 assert.deepEqual(contentProblems(c),['A imagem “Fig” não foi colocada.','Há alternativa vazia.','Escolha o gabarito.']);
 assert.deepEqual(contentProblems(readContent(blankContent(),'Qual?\nA) um\nB) dois\nResposta: A')),[]);
});

// ---------- Formatação que o texto não mostra (content.rich) ----------
const PX='data:image/png;base64,iVBORw0KGgo=';
test('folha do editor: a questão vai e volta com sublinhado, corte, alinhamento e colunas',async()=>{
 const {contentFrom,toEditorQuestion,readContent,standardize,blankContent}=await import('../src/question-text.js');
 const {question,option,block}=await import('../src/models.js');
 const q=question('multiple_choice','Um <u>rele</u> <b>forte</b>');
 q.statement.push({...block('image'),assetId:'a1',widthPercent:55,cropTop:10,alignment:'left'},{...block('math','P=V'),inline:false});
 q.options=[option('Sim'),option('Não')];q.answer.correctOptionIds=[q.options[1].id];q.layout={...q.layout,columns:2};q.textAlign='center';
 const c=contentFrom(q,[{id:'a1',name:'motor.png',url:PX,width:10,height:5}]);
 assert.equal(c.statement,'Um rele **forte**\n![motor]\n$$P=V$$');
 const back=toEditorQuestion(JSON.parse(JSON.stringify(standardize(c)))).question;
 assert.equal(back.statement[0].content,'Um <u>rele</u> <b>forte</b>');
 assert.equal(back.statement[1].cropTop,10);assert.equal(back.statement[1].widthPercent,55);assert.equal(back.statement[1].alignment,'left');
 assert.equal(back.layout.columns,2);assert.equal(back.textAlign,'center');
 assert.deepEqual(back.answer.correctOptionIds,[back.options[1].id]);
 // Texto mudado: o trecho mudado perde o sublinhado; o resto (corte da imagem) continua.
 const other=toEditorQuestion(readContent(c,c.text.replace('Um rele','Outro rele'))).question;
 assert.equal(other.statement[0].content,'Outro rele <b>forte</b>');assert.equal(other.statement[1].cropTop,10);
 assert.equal(contentFrom(question('multiple_choice',''),[],blankContent()).text,'');
});
test('folha do editor: formatação vinda de fora não leva HTML perigoso',async()=>{
 const {toEditorQuestion,blankContent}=await import('../src/question-text.js');
 const evil='a<img src=x onerror=alert(1)><b onclick=x>b</b><script>1</script>';
 const {question:q}=toEditorQuestion({...blankContent(),statement:evil,options:[],rich:{statement:[{type:'text',content:evil},{type:'circuit',content:'x'}],explanation:evil,layout:{columns:'9" x',span:'x'},textAlign:'x"'}});
 const all=JSON.stringify(q);
 assert.doesNotMatch(all,/<(img|script|b )/);assert.equal(q.textAlign==='x"',false);assert.notEqual(q.layout.columns,'9" x');
});
test('trocar o tipo e tirar alternativas em branco do fim',async()=>{
 const {blankContent,changeType,readContent,trimOptions}=await import('../src/question-text.js');
 const c=readContent(blankContent(),'Qual?\n\nA) um\nB) dois\nC) \nD) ');
 const t=trimOptions(c);assert.equal(t.options.length,2);assert.equal(t.text,'Qual?\n\nA) um\nB) dois');assert.equal(trimOptions(t),t);
 assert.equal(changeType(readContent(blankContent(),'Qual?\n\nA) \nB) '),'essay').statement,'Qual?');
});
