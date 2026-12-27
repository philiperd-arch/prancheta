// Central de impressão: provas, cartões-resposta e gabaritos de várias turmas num PDF só, com conferência dos gabaritos.
import {S,act,actIcon,byClass,esc,icon,opt,paint,store,visible,when} from './sim-state.js';
import {infoTip} from './tips.js';
import {filterBar,filterButton} from './sim-matrix.js';
import {docOf,examStage} from './sim-views.js';
import {batchPrint} from './batch-print.js';
import {MODALITIES,SHIFTS,examName} from '../linking.js';
import {keyProblems,printKey,printedOk} from '../central.js';
import {checkDocument} from '../check.js';

const GROUPS={shift:['Turno',e=>SHIFTS[e.shift]],course:['Curso',e=>e.course||'Sem curso'],className:['Turma',e=>e.className],modality:['Modalidade',e=>MODALITIES[e.modality]]};
// Ao abrir, já vêm marcadas as provas montadas que ainda não foram impressas.
function what(){
 const p=S.print??={exam:true,cards:false,keys:true,duplex:false,group:'shift',picked:new Set(),open:'',sim:'',more:false},built=S.data.exams.filter(docOf);
 if(p.sim!==S.simId&&built.length){p.sim=S.simId;p.picked=new Set(built.filter(e=>!printedOk(docOf(e))).map(e=>e.id));}
 return p;
}
export function problems(e,d=docOf(e)){
 if(!d)return [];
 const key=keyProblems(d,S.m.ix.questions),order=new Map(d.items.filter(i=>i.kind==='question').map((q,i)=>[q.id,i+1]));
 return [...key,...checkDocument(d,{assets:store.data.assets}).filter(x=>x.level==='error'&&x.code!=='key').map(x=>({level:'error',text:(order.has(x.itemId)?'Questão '+order.get(x.itemId)+': ':'')+x.text}))];
}
export function printView(){
 const p=what(),rows=visible().exams.map(e=>{const s=examStage(e);return {e,...s,issues:problems(e,s.doc)};}),can=rows.filter(r=>r.doc);
 for(const k of [...p.picked])if(!can.some(r=>r.e.id===k))p.picked.delete(k);
 const of=GROUPS[p.group][1],order=e=>p.group==='shift'?'MVNI'.indexOf(e.shift)+'':of(e),groups=new Map(),inOrder=byClass();
 for(const r of [...can].sort((a,b)=>order(a.e).localeCompare(order(b.e),'pt-BR',{numeric:true})||inOrder(a.e,b.e))){const k=of(r.e);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
 const box=(k,t)=>'<label class="sa-check"><input type="checkbox" data-sa-print="'+k+'"'+(p[k]?' checked':'')+'> '+t+'</label>',n=p.picked.size,miss=rows.length-can.length;
 if(!can.length)return filterBar()+'<section class="sa-card">'+(S.more?'<div class="sa-card-head">'+filterButton()+'</div>':'')+'<p class="sa-empty">Nenhuma prova montada ainda.<br><br>'+act('go','layout','Montar as provas','class="primary" data-v="exams"')+'</p></section>';
 return filterBar()+'<section class="sa-card"><div class="sa-card-head"><div class="sa-print">'+box('exam','Provas')+box('keys','Gabaritos')+'</div><div class="sa-actions">'+infoTip('Na janela de impressão, escolha Salvar como PDF ou a impressora.')+filterButton()+act('print-go','printer','Gerar PDF ('+n+(n===1?' prova)':' provas)'),'class="primary"'+(n&&(p.exam||p.cards||p.keys)?'':' disabled'))+'</div></div>'+
  '<details class="sa-more"'+(p.more?' open':'')+'><summary>Mais opções</summary><div class="sa-print">'+box('cards','Cartões-resposta separados')+box('duplex','Frente e verso (cada prova começa em folha nova)')+'<label class="sa-inline">Organizar por <select data-sa-print="group">'+Object.entries(GROUPS).map(([k,[t]])=>opt(k,t,p.group)).join('')+'</select></label></div></details>'+
  (miss?'<p class="sa-alert">'+icon('info')+'<span>'+(miss===1?'1 prova ainda não foi montada':miss+' provas ainda não foram montadas')+'.</span>'+act('go',null,'Montar as provas','data-v="exams"')+'</p>':'')+
  (rows.length?'<div class="sa-scroll"><table class="sa-table"><thead><tr><th>'+act('print-all',null,p.picked.size===can.length?'Nenhuma':'Todas','title="Marcar ou desmarcar todas"')+'</th><th>Prova</th><th>Situação</th><th>Gabarito</th><th>Impressa em</th><th></th></tr></thead><tbody>'+[...groups].map(([k,l])=>{
   const ok=l.filter(r=>r.doc);
   return '<tr class="sa-group-row"><td><input type="checkbox" data-sa-print-group="'+esc(ok.map(r=>r.e.id).join(' '))+'"'+(ok.length&&ok.every(r=>p.picked.has(r.e.id))?' checked':'')+(ok.length?'':' disabled')+' aria-label="Marcar '+esc(k)+'"></td><td colspan="5"><b>'+esc(k)+'</b> · '+l.length+(l.length===1?' prova':' provas')+'</td></tr>'+l.map(({e,doc,state,issues})=>{
    const id='data-e="'+e.id+'"',bad=issues.filter(i=>i.level==='error').length,mark=doc?.simExam?.printed;
    return '<tr><td><input type="checkbox" data-sa-print-pick="'+e.id+'"'+(p.picked.has(e.id)?' checked':'')+(doc?'':' disabled')+' aria-label="Marcar '+esc(examName(e))+'"></td><td><b>'+esc(examName(e))+'</b><small>'+esc([e.course,e.year].filter(Boolean).join(' · '))+'</small></td><td>'+(doc?state==='stale'?'<span class="st changes">Desatualizada</span>':'<span class="st approved">'+(state==='final'?'Finalizada':'Montada')+'</span>':'<span class="st">'+(state==='missing'?'Não está neste computador':'Não montada')+'</span>')+'</td><td>'+
     (doc?issues.length?'<button type="button" class="linkish '+(bad?'late':'')+'" data-sa="print-issues" '+id+' aria-expanded="'+(p.open===e.id)+'">'+(bad?bad+(bad===1?' erro':' erros'):issues.length+(issues.length===1?' aviso':' avisos'))+'</button>':icon('circleCheck')+' Sem problemas':'—')+'</td><td>'+(printedOk(doc)?when(mark.at):mark?'<span class="late">Mudou depois de '+when(mark.at)+'</span>':'—')+'</td><td class="sa-actions">'+(doc?actIcon('open-doc','folder','Abrir no editor',id)+(printedOk(doc)?actIcon('print-unmark','undo','Desmarcar',id,'Desmarcar: marcar como não impressa'):''):'')+'</td></tr>'+
     (p.open===e.id?'<tr class="sub"><td></td><td colspan="5"><ul class="sa-list">'+issues.map(i=>'<li class="'+(i.level==='error'?'late':'')+'">'+esc(i.text)+'</li>').join('')+'</ul></td></tr>':'');}).join('');}).join('')+'</tbody></table></div>':'<p class="sa-empty">Nenhuma avaliação com estes filtros.</p>')+'</section>';
}
export function printInput(t){
 const p=what();
 if(t.dataset.saPrint==='group')p.group=t.value;
 else if(t.dataset.saPrint)p[t.dataset.saPrint]=t.checked;
 else if(t.dataset.saPrintPick)t.checked?p.picked.add(t.dataset.saPrintPick):p.picked.delete(t.dataset.saPrintPick);
 else for(const id of t.dataset.saPrintGroup.split(' '))t.checked?p.picked.add(id):p.picked.delete(id);
 paint.main();
}
export function printAll(){const p=what(),l=visible().exams.filter(docOf);p.picked=new Set(p.picked.size===l.length?[]:l.map(e=>e.id));paint.main();}
export function printIssues(id){const p=what();p.open=p.open===id?'':id;paint.main();}
// A marca fica na própria prova (e vai para os outros computadores com ela), sem ocupar o Desfazer.
function mark(docs,on){
 const at=new Date().toISOString();
 for(const d of docs)if(d.simExam){if(on)d.simExam.printed={at,key:printKey(d)};else delete d.simExam.printed;}
 store.persist().catch(()=>{});
}
export function unmark(e){mark([docOf(e)],false);paint.main();}
export async function printGo(){
 const p=what(),inOrder=byClass(),of=GROUPS[p.group][1],order=e=>p.group==='shift'?'MVNI'.indexOf(e.shift)+'':of(e);
 const list=visible().exams.filter(e=>p.picked.has(e.id)&&docOf(e)).sort((a,b)=>order(a).localeCompare(order(b),'pt-BR',{numeric:true})||inOrder(a,b));
 const bad=list.filter(e=>problems(e).some(i=>i.level==='error')),old=list.filter(e=>examStage(e).state==='stale');
 if((bad.length||old.length)&&!confirm([bad.length&&'Com erro na conferência: '+bad.map(examName).join(', ')+'.',old.length&&'Com questão para atualizar: '+old.map(examName).join(', ')+'.'].filter(Boolean).join('\n')+'\n\nGerar mesmo assim?'))return;
 S.busy=true;paint.notice();
 const options={exam:p.exam,cards:p.cards,keys:p.keys,duplex:p.duplex};
 try{
  const docs=list.map(docOf);
  await batchPrint(list.map(e=>({doc:docOf(e),name:examName(e),note:[S.data.simulado.title,e.course,e.year].filter(Boolean).join(' · ')})),options,{title:S.data.simulado.title,step:(i,n)=>{S.progress='Preparando '+i+' de '+n+'…';paint.notice();}});
  if(p.exam)mark(docs,true);
  S.notice={kind:options.warnings?'error':'ok',text:options.warnings?'Confira as folhas: '+options.warnings.join(' '):p.exam?'Provas marcadas como impressas. Se você cancelou a impressão, use Desmarcar.':'Documentos gerados.'};
 }catch(e){S.notice={kind:'error',text:'Não foi possível preparar a impressão: '+e.message};}
 S.busy=false;S.progress='';paint.all();
}
