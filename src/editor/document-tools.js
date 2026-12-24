// Exportar, importar, imprimir, versões, pontuação e estatísticas.
import {doc,store,ui} from './core.js';
import {format,levels,score} from '../models.js';
import {categoryDot,esc} from '../render.js';
import {input,label,select} from '../fields.js';
import {evenPoints,statistics} from '../services.js';
import {applyImport,exportPayload,fileName,fingerprint} from '../transfer.js';
import {objective,render} from './sheet.js';
import {paintStatus} from './account.js';
import {categoriesOf} from './categories.js';
import {docName} from './document-list.js';

const questionsOf=d=>d.items.filter(i=>i.kind==='question');
const percent=(part,whole)=>whole?Math.round(part/whole*100)+'%':'—';
const randomCode=()=>Math.random().toString(36).slice(2,8).toUpperCase();
function markExported(documentId){
 const d=store.data.docs.find(d=>d.id===documentId);
 if(!d)return;
 store.data.settings.exports={...store.data.settings.exports,[documentId]:fingerprint(d)};
 store.persist().catch(()=>{});
 paintStatus();
}
export async function exportDocument(){
 const d=doc();
 const text=JSON.stringify(exportPayload(store.data,d),null,1);
 const name=fileName(docName(d));
 try{
  if(window.showSaveFilePicker){
   const handle=await window.showSaveFilePicker({suggestedName:name,types:[{description:'Avaliação do Prancheta',accept:{'application/json':['.json']}}]});
   const writable=await handle.createWritable();
   await writable.write(text);await writable.close();
  }else{
   const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
   const link=Object.assign(document.createElement('a'),{href:url,download:name});
   document.body.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  markExported(d.id);
  ui.notice='Avaliação exportada em '+name+'.';paintStatus();
 }catch(error){
  if(error.name==='AbortError')return;
  ui.notice='Falha ao exportar: '+error.message;paintStatus();
 }
}
export async function importFile(file){
 try{
  const json=JSON.parse(await file.text());
  let opened;
  store.change(s=>{opened=applyImport(s,json);});
  ui.selected=null;ui.preview=false;
  render();
  markExported(opened);
  ui.notice='Importado de '+file.name+'.';paintStatus();
 }catch(error){
  ui.notice='Não foi possível importar '+file.name+': '+(error instanceof SyntaxError?'o arquivo não é um JSON válido.':error.message);
  paintStatus();
 }
}
export function keyForm(){
 const missing=questionsOf(doc()).filter(q=>objective(q)&&!q.answer.correctOptionIds.length).length;
 return '<form id="key-form"><p class="hint">Cria uma nova avaliação com as respostas. A avaliação original não é alterada.</p>'+
  (missing?'<p class="warning">'+missing+' '+(missing===1?'questão objetiva está':'questões objetivas estão')+' sem resposta marcada.</p>':'')+
  label('Tipo de gabarito',select('commented',[['0','Simples: só as respostas'],['1','Comentado: com resolução e critérios']],'0'))+
  '<button class="primary">Gerar gabarito</button></form>';
}
export function versionsForm(){
 return '<form id="versions-form"><p class="hint">Cria cópias da avaliação com a ordem embaralhada e um gabarito único com todas as versões. A avaliação original não é alterada.</p>'+
  label('Quantidade de versões',select('count',[[2,'2 versões (A e B)'],[3,'3 versões (A a C)'],[4,'4 versões (A a D)'],[5,'5 versões (A a E)']],2))+
  label('Código do embaralhamento',input('seed',randomCode(),'text','maxlength="20" aria-describedby="seed-hint"'))+
  '<p class="hint" id="seed-hint">Use o mesmo código para gerar exatamente as mesmas versões de novo.</p>'+
  '<label class="check-field"><input type="checkbox" name="mixQuestions" checked><span>Embaralhar a ordem das questões</span></label>'+
  '<label class="check-field"><input type="checkbox" name="mixOptions" checked><span>Embaralhar as alternativas (Verdadeiro/Falso não muda)</span></label>'+
  '<button class="primary">Gerar versões</button></form>';
}
export function distributeForm(){
 if(evenPoints(doc()))return '<p>Nesta avaliação todas as questões são de múltipla escolha e os pontos não aparecem ao lado delas. Por isso, o valor já é repartido por igual, automaticamente.</p><p class="hint">Para escolher o valor de cada questão, ative <b>Pontos ao lado das questões</b> em Dados da avaliação.</p>';
 const d=doc(),locked=questionsOf(d).filter(q=>q.pointsLocked).length;
 return '<form id="distribute-form"><p class="hint">Reparte o valor da avaliação ('+(d.target==null?'não definido':format(Math.round(d.target*100))+' pts')+') entre as questões. '+
  (locked?locked+' '+(locked===1?'questão mantém':'questões mantêm')+' a pontuação atual.':'Para manter a nota de uma questão, marque “Manter esta pontuação” nas propriedades dela.')+' Dá para desfazer.</p>'+
  label('Forma de distribuir',select('mode',[['equal','Igual para todas as questões'],['proportional','Proporcional às pontuações atuais']],'equal'))+
  label('Arredondamento',select('step',[[10,'Décimos (0,1)'],[1,'Centésimos (0,01)']],10))+
  '<p class="warning" role="status"></p><button class="primary">Distribuir</button></form>';
}
export function statsView(){
 const d=doc(),s=statistics(d),count=questionsOf(d).length;
 if(!count)return '<p>Esta avaliação ainda não tem questões.</p>';
 const avg=s.average?levels[Math.min(4,Math.max(0,Math.round(s.average)-1))]+' ('+s.average.toLocaleString('pt-BR',{maximumFractionDigits:1})+' de 5)':'—';
 const bar=(part,whole)=>'<span class="bar"><i style="width:'+(whole?part/whole*100:0)+'%"></i></span>';
 const card=(title,value)=>'<div><small>'+esc(title)+'</small><b>'+value+'</b></div>';
 const topics=[...s.topics].sort((a,b)=>b[1]-a[1]);
 return '<div class="stats"><div class="stat-cards">'+
  card('Questões',count)+card('Total',format(s.sum)+' pts')+card('Tempo estimado',s.minutes+' min')+card('Dificuldade média',esc(avg))+
  '</div><h3>Tipo de questão</h3><table><tr><th>Tipo</th><th>Pontos</th><th>%</th><th></th></tr>'+
  '<tr><td>Objetivas</td><td>'+format(s.objective)+'</td><td>'+percent(s.objective,s.sum)+'</td><td>'+bar(s.objective,s.sum)+'</td></tr>'+
  '<tr><td>Discursivas e cálculo</td><td>'+format(s.discursive)+'</td><td>'+percent(s.discursive,s.sum)+'</td><td>'+bar(s.discursive,s.sum)+'</td></tr></table>'+
  '<h3>Dificuldade</h3><table><tr><th>Nível</th><th>Questões</th><th>Pontos</th><th></th></tr>'+
  s.rows.map((r,i)=>'<tr><td>'+levels[i]+'</td><td>'+r.count+'</td><td>'+format(r.points)+'</td><td>'+bar(r.points,s.sum)+'</td></tr>').join('')+'</table>'+
  (categoriesOf(d).length?'<h3>Categorias</h3><table><tr><th>Categoria</th><th>Questões</th><th>Pontos</th><th>%</th></tr>'+[...categoriesOf(d),{id:'',name:'Sem categoria'}].map(c=>{const qs=questionsOf(d).filter(q=>(q.categoryId||'')===c.id);return qs.length?'<tr><td>'+(c.id?categoryDot(c):'')+esc(c.name)+'</td><td>'+qs.length+'</td><td>'+format(qs.reduce((a,q)=>a+score(q),0))+'</td><td>'+percent(qs.reduce((a,q)=>a+score(q),0),s.sum)+'</td></tr>':'';}).join('')+'</table>':'')+
  '<h3>Conteúdos</h3><table><tr><th>Conteúdo</th><th>Pontos</th><th>%</th></tr>'+
  topics.map(([t,p])=>'<tr><td>'+esc(t)+'</td><td>'+format(p)+'</td><td>'+percent(p,s.sum)+'</td></tr>').join('')+'</table></div>';
}
// Folha A4 na orientação da avaliação ao imprimir ou salvar em PDF.
const pageStyle=document.head.appendChild(document.createElement('style'));
let screenTitle=document.title;

// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initDocumentTools(){
 window.addEventListener('beforeprint',()=>{
  if(ui.batch){pageStyle.textContent='@page{size:A4 portrait;margin:0}';screenTitle=document.title;document.title=ui.batch;return;}// impressão em lote
  const d=doc();
  pageStyle.textContent='@page{size:A4 '+(d.orientation==='landscape'?'landscape':'portrait')+';margin:0}';
  screenTitle=document.title;document.title=docName(d);
 });
 window.addEventListener('afterprint',()=>{document.title=screenTitle;});
}
