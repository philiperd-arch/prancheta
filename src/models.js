export const id = () => crypto.randomUUID();
export const clone = structuredClone;
export const types = {multiple_choice:'Múltipla escolha',multiple_response:'Múltiplas respostas',true_false:'Verdadeiro ou falso',essay:'Discursiva',calculation:'Cálculo',fill:'Preenchimento de lacunas',matching:'Associação de colunas',graph:'Interpretação de gráfico',circuit:'Interpretação de circuito',drawing:'Construção de diagrama',subitems:'Questão com subitens'};
export const blockTypes = {text:'Texto',title:'Título',subtitle:'Subtítulo',image:'Imagem',math:'Equação',table:'Tabela',graph:'Gráfico',circuit:'Circuito',diagram:'Diagrama de blocos',answer:'Espaço de resposta',notes:'Área de anotações',callout:'Caixa de destaque',support:'Texto de apoio',separator:'Separador',draft:'Rascunho',cover:'Capa','answer-card':'Cartão-resposta',break:'Quebra de página'};
export const levels = ['Muito fácil','Fácil','Médio','Difícil','Muito difícil'];
export const disciplines = ['Comandos Elétricos','Controle Automático','Eletrônica Analógica','Eletrônica de Potência','Eletricidade Básica','Automação Industrial'];
export const templates = [
 ['traditional','Tradicional','#193f59','#edf3f6',11,1],
 ['technical','Infográfico técnico','#0b6966','#e9f6f2',10,2],
 ['study','Material de estudo','#25457b','#edf3fb',11,2],
 ['adapted','Avaliação adaptada','#25374a','#f0f3f7',15,1],
 ['lab','Roteiro de laboratório','#69501b','#f8f3e7',11,1]
].map(([id,name,primary,secondary,size,columns])=>({id,name,primary,secondary,size,columns,font:'Arial',titleSize:22,margin:16,gap:id==='adapted'?7:4,border:id!=='traditional',radius:2,header:true,footer:true,numbers:true,scoreStyle:'badge'}));
export const block = (type='text',content='') => ({id:id(),type,content,widthPercent:70,alignment:'center'});
export const option = content => ({id:id(),content:[block('text',content)]});
export function question(type='multiple_choice', content=''){
 const now=new Date().toISOString();
 const options = type==='true_false' ? ['Verdadeiro','Falso'].map(option) : ['multiple_choice','multiple_response'].includes(type) ? [option(''),option('')] : [];
 return {schemaVersion:1,id:id(),kind:'question',type,disciplineId:disciplines[0],topicId:'',subtopic:'',difficulty:3,points:1,estimatedMinutes:3,statement:[block('text',content)],options,answer:{correctOptionIds:[],explanation:'',criteria:[]},subitems:[],tags:[],layout:{columns:1,keepTogether:true},shuffleOptions:true,createdAt:now,updatedAt:now};
}
export function documentModel(title='Nova avaliação'){
 return {schemaVersion:1,id:id(),title,subtitle:'',institution:'EEEM Arnulpho Mattos',discipline:disciplines[0],teacher:'',className:'',date:'',target:10,orientation:'portrait',templateId:'traditional',distribution:'auto',items:[],goals:[null,null,null,null,null]};
}
export function seed(){
 const doc=documentModel('Avaliação de Comandos Elétricos');
 doc.subtitle='Dispositivos de comando e proteção';
 const a=question('multiple_choice','Qual é a principal função do relé térmico em um circuito de partida de motor?');
 a.options=['Inverter o sentido de rotação do motor.','Proteger o motor contra sobrecarga.','Reduzir a tensão de alimentação.','Temporizar o acionamento do motor.'].map(option);
 a.answer={correctOptionIds:[a.options[1].id],explanation:'O relé térmico detecta sobrecargas prolongadas e abre o circuito de comando.',criteria:[]};
 Object.assign(a,{points:2,topicId:'Dispositivos de comando',subtopic:'Relés térmicos',difficulty:1});
 const b=question('multiple_choice','Em uma partida direta, qual componente realiza a manobra do circuito de potência a partir de um sinal no circuito de comando?');
 b.options=['Fusível.','Botoeira.','Contator.','Relé térmico.'].map(option);
 b.answer.correctOptionIds=[b.options[2].id]; b.answer.explanation='A bobina do contator aciona os contatos principais.';
 Object.assign(b,{points:3,topicId:'Partidas de motores',subtopic:'Partida direta',difficulty:2});
 const c=question('essay','Explique a função do contato auxiliar normalmente aberto no circuito de selo e descreva o que ocorre ao pressionar a botoeira de parada.');
 Object.assign(c,{points:5,topicId:'Dispositivos de comando',subtopic:'Contatores',difficulty:3,responseLines:4});
 c.answer.explanation='O contato auxiliar mantém a bobina energizada após soltar a botoeira de partida. A botoeira de parada abre o circuito e desenergiza a bobina.';
 c.answer.criteria=[{description:'Explicação do circuito de selo',points:3},{description:'Comportamento ao pressionar a parada',points:2}];
 const diagram={id:'selo-exemplo',name:'Comando de partida direta',width:410,height:110,grid:10,nodes:[{id:'s1',symbol:'na',label:'S1',x:100,y:55},{id:'k1',symbol:'coil',label:'K1',x:220,y:55},{id:'f1',symbol:'nf',label:'S0',x:330,y:55}],wires:[{a:'s1',ap:1,b:'k1',bp:0},{a:'k1',ap:1,b:'f1',bp:0}]};
 return {active:doc.id,docs:[{...doc,items:[a,b,c].map(copyQuestion)}],bank:[a,b,c],templates:clone(templates),assets:[],diagrams:[diagram],disciplines:[...disciplines],topics:[['Comandos Elétricos','Motores elétricos','Corrente nominal'],['Comandos Elétricos','Controle lógico','Ladder']],settings:{zoom:85,margins:false}};
}
export const copyQuestion = q => ({...clone(q),id:id(),sourceId:q.sourceId||q.id});
// Cópia de uma questão ou bloco com identificação própria (inclusive das alternativas).
export function freshItem(source){
 const copy=structuredClone(source);
 copy.id=id();
 const optionMap=new Map();
 for(const b of copy.statement||[])b.id=id();
 for(const o of copy.options||[]){const n=id();optionMap.set(o.id,n);o.id=n;for(const b of o.content||[])b.id=id();}
 if(copy.answer?.correctOptionIds)copy.answer.correctOptionIds=copy.answer.correctOptionIds.map(x=>optionMap.get(x)||x);
 delete copy.comments;
 if(copy.kind==='question')copy.createdAt=copy.updatedAt=new Date().toISOString();
 return copy;
}
export const cents = points => Math.round((Number(points)||0)*100);
export const score = q => q.subitems?.length ? q.subitems.reduce((sum,s)=>sum+cents(s.points),0) : cents(q.points);
export const total = d => d.items.filter(i=>i.kind==='question').reduce((sum,q)=>sum+score(q),0);
export const format = (n,decimalPlaces=2) => (n/100).toLocaleString('pt-BR',{minimumFractionDigits:decimalPlaces,maximumFractionDigits:decimalPlaces});
