// Resultados: junta as notas do corretor do celular com as provas e mostra desempenho por disciplina, questão e aluno.
import {S,act,client,esc,icon,meter,opt,paint,store} from './sim-state.js';
import {uniq} from './sim-matrix.js';
import {saveCsv} from './csv.js';
import {hash16} from '../cardcode.js';
import {examName} from '../linking.js';
import {analyse} from '../central.js';

const num=(n,d=2)=>Number(n||0).toLocaleString('pt-BR',{maximumFractionDigits:d});
// Notas guardadas online pelo corretor. São buscadas uma vez; Atualizar busca de novo.
export function resultsReady(){
 if(S.res||!client?.user)return Boolean(S.res?.exams);
 const r=S.res={exams:null,classes:new Map(),error:''};
 client.correctorItems().then(l=>{
  r.exams=new Map();
  for(const x of l||[]){if(x.key?.startsWith('exam:'))r.exams.set(x.key.slice(5),x.data);else if(x.key?.startsWith('class:'))r.classes.set(x.key.slice(6),x.data?.name||'');}
 },e=>{r.error=e.message;r.exams=new Map();}).then(()=>{if(S.res===r&&['results','home'].includes(S.view))paint.main();});
 return false;
}
export const examRecord=doc=>{const r=S.res?.exams?.get(String(hash16(doc.id)));return r&&Object.keys(r.results||{}).length?r:null;};
// Provas com nota: as do simulado aberto e as outras do editor.
function sources(){
 const mine=(S.data?.exams||[]).map(e=>({e,doc:store.data.docs.find(d=>d.id===e.docId)})).filter(x=>x.doc&&examRecord(x.doc)).map(x=>({id:x.doc.id,name:examName(x.e),doc:x.doc,record:examRecord(x.doc)})),ids=new Set(mine.map(x=>x.id));
 return {mine,others:store.data.docs.filter(d=>!ids.has(d.id)&&examRecord(d)).map(d=>({id:d.id,name:d.title,doc:d,record:examRecord(d)}))};
}
let last=null;
function current(){
 const {mine,others}=sources(),pick=S.resPick&&(S.resPick==='sim'?mine.length:[...mine,...others].some(x=>x.id===S.resPick))?S.resPick:mine.length?'sim':others[0]?.id||'';
 const list=pick==='sim'?mine:[...mine,...others].filter(x=>x.id===pick);
 return {mine,others,pick,list,name:pick==='sim'?S.data.simulado.title:list[0]?.name||''};
}
export function resultsView(){
 if(!resultsReady())return '<p class="sa-empty">Buscando as notas…</p>';
 const c=current(),head='<div class="sa-actions">'+act('phone','phone','Corrigir pelo celular')+'<a class="button" href="./corretor.html" target="_blank" rel="noopener">'+icon('listChecks')+'<span>Abrir corretor</span></a></div>';
 if(S.res.error)return '<section class="sa-card"><h2>Resultados</h2><p class="sa-alert bad">'+icon('warning')+'<span>'+esc(S.res.error)+'</span></p></section>';
 if(!c.list.length)return '<section class="sa-card"><div class="sa-card-head"><h2>Resultados</h2>'+head+'</div><p>Ainda não há notas. Corrija os cartões-resposta pelo celular, com o corretor conectado à mesma conta, e as notas aparecem aqui.</p><p class="hint">Só entram provas que estão neste editor e têm cartão-resposta.</p></section>';
 const x=last=analyse(c.list,{classes:S.res.classes}),fig=(n,v,s='')=>'<div class="sa-fig"><div><small>'+n+'</small><b>'+v+'</b>'+(s?'<em>'+s+'</em>':'')+'</div></div>',notes=x.items.filter(i=>i.note),tab=S.resTab||'items',maxes=new Set(x.students.map(s=>s.max));
 const table={items:itemsTable,students:studentsTable,classes:classesTable}[tab];
 return '<section class="sa-card"><div class="sa-card-head"><label class="sa-inline"><b>Resultados de</b> <select data-sa-res>'+(c.mine.length?opt('sim','Todo o simulado ('+c.mine.length+(c.mine.length===1?' prova)':' provas)'),c.pick)+'<optgroup label="Provas do simulado">'+c.mine.map(m=>opt(m.id,m.name,c.pick)).join('')+'</optgroup>':'')+(c.others.length?'<optgroup label="Outras avaliações">'+c.others.map(m=>opt(m.id,m.name,c.pick)).join('')+'</optgroup>':'')+'</select></label>'+head+'</div>'+
  '<div class="sa-figs four">'+fig('Alunos corrigidos',x.students.length)+fig('Nota média',num(x.mean),maxes.size===1&&x.max?'de '+num(x.max):'')+fig('Acerto médio',x.rate+'%')+fig('Com 60% da nota ou mais',x.passed+' de '+x.students.length)+'</div>'+
  (x.skipped.length?'<p class="sa-alert">'+icon('warning')+'<span>'+esc(x.skipped.join(', '))+': a prova mudou depois de corrigida (outra quantidade de questões). As notas entram na conta, mas não a análise por questão.</span></p>':'')+'</section>'+
  '<div class="sa-two"><section class="sa-card"><h2>Acerto por disciplina</h2>'+(x.disciplines.length?'<table class="sa-table tight"><tbody>'+x.disciplines.map(d=>'<tr title="'+d.hits+' acertos em '+d.n+' respostas"><td>'+esc(d.name)+'<small>'+d.questions+(d.questions===1?' questão':' questões')+'</small></td><td class="sa-wide">'+meter(d.rate,d.rate+'%')+'</td></tr>').join('')+'</tbody></table>':'<p class="hint">Sem dados por questão.</p>')+'</section>'+
  '<section class="sa-card"><h2>Questões para conferir</h2>'+(notes.length?'<ul class="sa-list">'+notes.sort((a,b)=>'bwi'.indexOf(a.note.level[0])-'bwi'.indexOf(b.note.level[0])).slice(0,8).map(i=>'<li class="'+(i.note.level==='bad'?'late':'')+'"><b>'+label(i,c)+'</b> '+esc(i.note.text)+'</li>').join('')+'</ul>':'<p class="hint">Nada chamou atenção. Os avisos aparecem a partir de 5 alunos por questão.</p>')+'</section></div>'+
  '<section class="sa-card"><div class="sa-card-head"><div class="sa-tabs" role="tablist">'+[['items','Questões'],['students','Alunos'],['classes','Turmas']].map(([k,t])=>'<button type="button" role="tab" data-sa="res-tab" data-k="'+k+'" aria-selected="'+(tab===k)+'">'+t+'</button>').join('')+'</div>'+act('res-csv','download','Baixar planilha')+'</div>'+table(x,c)+'</section>';
}
const label=(i,c)=>{const q=S.m?.ix.questions.get(i.questionId);return esc(c.pick==='sim'?(q?q.code:'Questão '+i.where[0].number+' de '+i.where[0].name):'Questão '+i.number+(q?' ('+q.code+')':''));};
function itemsTable(x,c){
 if(!x.items.length)return '<p class="sa-empty">Sem dados por questão.</p>';
 return '<div class="sa-scroll"><table class="sa-table"><thead><tr><th>Questão</th><th>Disciplina</th><th>Gabarito</th><th>Acertos</th><th>O que os alunos marcaram</th><th title="Diferença de acerto entre o terço com as maiores notas e o terço com as menores">Separa quem sabe</th><th></th></tr></thead><tbody>'+x.items.map(i=>'<tr><td><b>'+label(i,c)+'</b>'+(c.pick==='sim'?'<small>'+esc(i.where.map(w=>w.name+', nº '+w.number).join(' · '))+'</small>':'')+'</td><td>'+esc(i.discipline)+'</td><td>'+esc(i.answer||'—')+'</td><td class="sa-wide">'+meter(i.rate,i.rate+'%')+'</td><td class="sa-dist">'+i.names.map(l=>{const n=i.marks[l]||0,p=Math.round(n/i.n*100),ok=i.answer.includes(l);return '<span class="'+(ok?'ok':'')+'" title="'+l+(ok?' (gabarito)':'')+': '+n+' de '+i.n+'"><i style="height:'+Math.max(2,Math.round(p*.26))+'px"></i>'+l+(ok?'✓':'')+' '+p+'%</span>';}).join('')+(i.blank?'<span title="'+i.blank+' em branco">Branco '+Math.round(i.blank/i.n*100)+'%</span>':'')+'</td><td>'+(i.power==null?'—':i.power+' pontos')+'</td><td>'+(i.note?'<small class="'+(i.note.level==='bad'?'late':'')+'">'+esc(i.note.text)+'</small>':'')+'</td></tr>').join('')+'</tbody></table></div>';
}
const byName=l=>[...l].sort((a,b)=>a.className.localeCompare(b.className,'pt-BR',{numeric:true})||a.name.localeCompare(b.name,'pt-BR'));
function studentsTable(x){
 return '<div class="sa-scroll"><table class="sa-table"><thead><tr><th>Aluno</th><th>Turma</th><th>Prova</th><th>Acertos</th><th>Acerto</th><th>Nota</th></tr></thead><tbody>'+byName(x.students).map(s=>'<tr><td><b>'+esc(s.name)+'</b></td><td>'+esc(s.className||'—')+'</td><td>'+esc(s.exam)+'</td><td>'+s.hits+' de '+s.count+'</td><td class="sa-wide">'+meter(s.rate,s.rate+'%')+'</td><td><b>'+num(s.grade)+'</b></td></tr>').join('')+'</tbody></table></div>';
}
function classesTable(x){
 return '<div class="sa-scroll"><table class="sa-table"><thead><tr><th>Turma</th><th>Alunos</th><th>Nota média</th><th>Menor</th><th>Maior</th><th>Acerto médio</th></tr></thead><tbody>'+uniq(x.students.map(s=>s.className||'Sem turma')).map(k=>{const l=x.students.filter(s=>(s.className||'Sem turma')===k),g=l.map(s=>s.grade),r=Math.round(l.reduce((a,s)=>a+s.rate,0)/l.length);return '<tr><td><b>'+esc(k)+'</b></td><td>'+l.length+'</td><td>'+num(g.reduce((a,b)=>a+b,0)/l.length)+'</td><td>'+num(Math.min(...g))+'</td><td>'+num(Math.max(...g))+'</td><td class="sa-wide">'+meter(r,r+'%')+'</td></tr>';}).join('')+'</tbody></table></div>';
}
export function resultsCsv(){
 const x=last,c=current(),tab=S.resTab||'items',dec=n=>String(Math.round(n*100)/100).replace('.',',');if(!x)return;
 if(tab==='students'){
  const dis=x.disciplines.map(d=>d.name);
  saveCsv(c.name+' - Notas',[['Aluno','Turma','Prova','Acertos','Questões','Nota',...dis.map(d=>d+' (%)')],...byName(x.students).map(s=>{const l=[...s.answers.values()];return [s.name,s.className,s.exam,s.hits,s.count,dec(s.grade),...dis.map(d=>{const q=l.filter(a=>a.discipline===d);return q.length?Math.round(q.filter(a=>a.right).length/q.length*100):'';})];})]);
 }else if(tab==='classes')saveCsv(c.name+' - Turmas',[['Turma','Alunos','Nota média','Acerto médio (%)'],...uniq(x.students.map(s=>s.className||'Sem turma')).map(k=>{const l=x.students.filter(s=>(s.className||'Sem turma')===k);return [k,l.length,dec(l.reduce((a,s)=>a+s.grade,0)/l.length),Math.round(l.reduce((a,s)=>a+s.rate,0)/l.length)];})]);
 else saveCsv(c.name+' - Questões',[['Questão','Onde','Disciplina','Gabarito','Respostas','Acertos','Acerto (%)',...'ABCDEFGHVF'.split('').filter(l=>x.items.some(i=>i.names.includes(l))).filter((l,i,a)=>a.indexOf(l)===i),'Em branco','Observação'],...x.items.map(i=>[S.m?.ix.questions.get(i.questionId)?.code||'Questão '+i.number,i.where.map(w=>w.name+' nº '+w.number).join(' | '),i.discipline,i.answer,i.n,i.hits,i.rate,...'ABCDEFGHVF'.split('').filter(l=>x.items.some(k=>k.names.includes(l))).filter((l,k,a)=>a.indexOf(l)===k).map(l=>i.marks[l]||0),i.blank,i.note?.text||''])]);
}
