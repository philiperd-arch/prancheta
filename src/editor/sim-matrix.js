// Matriz de Cobertura: disciplinas nas linhas, avaliações nas colunas, e o painel de detalhes da célula.
import {S,ICONS,NO_FILTER,act,actIcon,byClass,chip,dateBR,doubtsOf,esc,icon,marks,meter,opt,people,quickCount,ready,shared,visible,when} from './sim-state.js';
import {CELL_STATUS,MODALITIES,SHIFTS,SHORT_MODALITY,coverage,examName,overdue,percent,shortExam,summary} from '../linking.js';
import {KINDS,levelName} from '../question-text.js';
import {paintPreview} from '../question-editor.js';

const SMALL={pending:'Pendente',draft:'Elaborando',sent:'Em revisão',changes:'Ajustes',approved:'Aprovada',conflict:'Repetida'};
export const uniq=list=>[...new Set(list.filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b),'pt-BR',{numeric:true}));
export function statCards(s){
 const card=(tone,ic,label,n)=>'<div class="sa-stat '+tone+'">'+icon(ic)+'<div><small>'+label+'</small><b>'+n+'</b></div></div>',of=(a,b)=>a+'<em> de '+b+'</em>';
 return '<section class="sa-stats" aria-label="Resumo">'+card('blue','file','Entregues',of(s.assigned,s.wanted))+card(s.sent?'orange':'gray','history','Para revisar',s.sent)+card('green','shield','Aprovadas',of(s.approved,s.wanted))+card('green','circleCheck','Provas prontas',of(s.ready,s.exams))+'</section>';
}
const filtersOn=()=>Object.keys(NO_FILTER).filter(k=>k!=='quick'&&S.filters[k]!==NO_FILTER[k]).length;
// Botão que abre os filtros: fica no título de cada tela, com a quantidade em uso.
export const filterButton=()=>{const n=filtersOn();return actIcon('more-filters','funnel','Filtrar','aria-expanded="'+S.more+'"',n?'Filtrar: '+n+(n===1?' filtro em uso':' filtros em uso'):'Filtrar por curso, turma, disciplina…',n?'is-on':'')+(n||S.filters.quick!=='all'?act('clear-filters','close','Limpar filtros'):'');};
// Os filtros ficam recolhidos; chips: atalhos por situação, só no quadro geral (os que têm alguma questão).
export function filterBar(chips=false){
 if(!chips&&!S.more)return '';
 const f=S.filters,e=S.data.exams,sel=(k,label,items)=>'<label>'+label+'<select data-sa-filter="'+k+'">'+opt('',label==='Disciplina'||label==='Turma'||label==='Situação'||label==='Modalidade'?'Todas':'Todos',f[k])+items.map(([v,t])=>opt(v,t,f[k])).join('')+'</select></label>',same=l=>uniq(l).map(x=>[x,x]);
 const dis=[...new Map(S.data.requests.map(r=>[r.disciplineId,r.discipline]))].sort((a,b)=>a[1].localeCompare(b[1],'pt-BR'));
 const teachers=[...new Map(S.data.requests.map(r=>[r.invite||'none',r.teacher||'Sem professor']))].sort((a,b)=>a[1].localeCompare(b[1],'pt-BR'));
 return '<section class="sa-filters">'+(chips?'<div class="sa-quick"><div class="sa-quick" role="group" aria-label="Mostrar">'+[['all','Todas'],['todo','Falta fazer'],['sent','Para revisar'],['changes','Devolvidas'],['conflict','Repetidas ou parecidas']].filter(([k])=>k==='all'||f.quick===k||quickCount(k)).map(([k,t])=>'<button type="button" data-sa="quick" data-k="'+k+'" aria-pressed="'+(f.quick===k)+'">'+t+(k==='all'?'':' <em>'+quickCount(k)+'</em>')+'</button>').join('')+'</div>'+filterButton()+'</div>':'')+
  (S.more?'<div class="sa-filter-row">'+sel('course','Curso',same(e.map(x=>x.course)))+sel('year','Ano',same(e.map(x=>x.year)))+sel('shift','Turno',uniq(e.map(x=>x.shift)).map(x=>[x,SHIFTS[x]]))+sel('className','Turma',same(e.map(x=>x.className)))+sel('discipline','Disciplina',dis)+sel('modality','Modalidade',Object.entries(MODALITIES))+sel('status','Situação',Object.entries(CELL_STATUS).filter(([k])=>k!=='none'))+sel('teacher','Professor',teachers)+sel('due','Prazo',[['late','Atrasados'],['week','Próximos 7 dias'],['none','Sem prazo']])+
   (chips?'<label>Agrupar turmas por<select data-sa-group>'+opt('shift','Turno',S.group)+opt('course','Curso',S.group)+opt('year','Ano',S.group)+'</select></label>':'')+'</div>':'')+'</section>';
}
// Questões repetidas onde não podem ou muito parecidas: aparecem sobre o quadro com o filtro correspondente.
function problemList(v){
 const bad=v.cells.filter(c=>c.status==='conflict'),doubts=S.data.doubts||[];
 return bad.length||doubts.length?'<section class="sa-card">'+bad.map(c=>'<p class="sa-alert bad">'+icon('warning')+'<span><b>'+esc(c.request.discipline)+' · '+esc(shortExam(S.m.ix.exams.get(c.request.examId)))+':</b> '+esc(c.links.find(x=>x.conflicts.length)?.conflicts[0].reason||'')+'</span>'+act('cell',null,'Resolver','data-r="'+c.request.id+'"')+'</p>').join('')+doubts.map(d=>{const a=S.m.ix.questions.get(d.a),b=S.m.ix.questions.get(d.b);return a&&b?'<p class="sa-alert">'+icon('eye')+'<span>'+a.code+' e '+b.code+' são '+Math.round(d.score*100)+'% parecidas e estão em provas que não podem repetir questões.</span>'+act('compare','eye','Comparar','data-a="'+a.id+'" data-b="'+b.id+'"')+'</p>':'';}).join('')+'</section>':'';
}
const groupOf={shift:e=>[ 'MVNI'.indexOf(e.shift),SHIFTS[e.shift],'<i class="sun '+e.shift+'"></i>'],course:e=>[e.course,e.course||'Sem curso',''],year:e=>[e.year,e.year||'Sem ano','']};
export function cellHtml(c,v,mk){
 const r=c.request,e=S.m.ix.exams.get(r.examId),late=overdue(r.due)&&c.assigned<c.wanted,doubt=c.links.some(x=>doubtsOf(x.question.id).length),codes=c.links.map(x=>x.question.code);
 const label=r.discipline+', '+examName(e)+': '+CELL_STATUS[c.status]+', '+c.assigned+' de '+c.wanted+(codes.length?', '+codes.join(', '):'')+(late?', prazo vencido':'')+(doubt?', questão parecida com outra':'')+(shared(c)?', questão compartilhada':'');
 const cls=['sa-cell',c.status,v.hit.has(r.id)?'':'dim',S.sel?.requestId===r.id?'sel':'',mk.same.has(r.id)?'same':'',mk.clash.has(r.id)?'clash':''].join(' ');
 return '<td><button type="button" class="'+cls+'" data-sa="cell" data-r="'+r.id+'" title="'+esc(label)+'" aria-label="'+esc(label)+'"><span class="codes">'+(codes.length?esc(codes.slice(0,2).join(' '))+(codes.length>2?' +'+(codes.length-2):''):c.assigned+'/'+c.wanted)+'</span><span class="mini">'+icon(ICONS[c.status])+SMALL[c.status]+'</span>'+
  (c.wanted>1?'<i class="bar"><b style="width:'+c.coverage+'%"></b></i>':'')+'<span class="flags">'+(shared(c)?icon('diagram'):'')+(late||doubt?icon('warning'):'')+'</span></button></td>';
}
function matrixTable(v){
 if(!v.exams.length)return '<p class="sa-empty">Nenhuma avaliação com estes filtros.</p>';
 const g=groupOf[S.group],mk=marks(),inOrder=byClass(),exams=[...v.exams].sort((a,b)=>{const x=g(a)[0],y=g(b)[0];return (x>y)-(x<y)||inOrder(a,b);});
 const groups=[];for(const e of exams){const [k,name,ic]=g(e);if(groups.at(-1)?.k!==k)groups.push({k,name,ic,n:0});groups.at(-1).n++;}
 const starts=new Set();let at=0;for(const x of groups){starts.add(at);at+=x.n;}
 const foot=(name,key)=>'<tr><th scope="row">'+name+'<small class="sa-row-n">'+percent(coverage(v.cells)[key])+'</small></th><td class="num">'+percent(coverage(v.cells)[key])+'</td>'+exams.map(e=>{const c=coverage(v.cells.filter(c=>c.request.examId===e.id));return '<td>'+meter(c[key],percent(Math.round(c[key])))+'</td>';}).join('')+'</tr>';
 return '<div class="sa-scroll" data-keep="matrix"><table class="sa-matrix"><thead><tr class="g"><th rowspan="2" class="corner">Disciplina</th><th rowspan="2" class="n-col">Entregues</th>'+groups.map(x=>'<th colspan="'+x.n+'">'+x.ic+esc(x.name)+'</th>').join('')+'</tr><tr>'+
  exams.map((e,i)=>'<th scope="col" class="'+(starts.has(i)?'start ':'')+e.modality+'"><button type="button" data-sa="exam" data-e="'+e.id+'" title="'+esc(examName(e)+' · '+[e.course,e.year,SHIFTS[e.shift]].filter(Boolean).join(' · '))+'">'+esc(e.className)+'<small>'+SHORT_MODALITY[e.modality]+(e.status==='final'?' '+icon('shield'):ready(e.id)?' '+icon('circleCheck'):'')+'</small></button></th>').join('')+'</tr></thead><tbody>'+
  v.disciplines.map(d=>{const row=coverage(v.cells.filter(c=>c.request.disciplineId===d.id));return '<tr><th scope="row" title="'+esc(d.name)+'">'+esc(d.name)+'<small class="sa-row-n">'+row.assigned+' de '+row.wanted+'</small></th><td class="num" title="Entregues / pedidas">'+row.assigned+'/'+row.wanted+'</td>'+exams.map(e=>{const c=S.m.cellOf(d.id,e.id);return c?cellHtml(c,v,mk):'<td><button type="button" class="sa-cell none'+(S.sel&&!S.sel.requestId&&S.sel.examId===e.id&&S.sel.disciplineId===d.id?' sel':'')+'" data-sa="none" data-e="'+e.id+'" data-d="'+esc(d.id)+'" title="'+esc(d.name+', '+examName(e))+': não se aplica" aria-label="'+esc(d.name+', '+examName(e))+': não se aplica">—</button></td>';}).join('')+'</tr>';}).join('')+'</tbody><tfoot>'+foot('Entregues','coverage')+foot('Aprovadas','approval')+'</tfoot></table></div>';
}
export function disciplineTable(v){
 return '<div class="sa-scroll" data-keep="matrix"><table class="sa-table"><thead><tr><th>Disciplina</th><th>Pedidas</th><th>Entregues</th><th>Aprovadas</th><th>Faltam</th><th>Professores</th><th>Aprovação</th></tr></thead><tbody>'+v.disciplines.map(d=>{
  const cells=v.cells.filter(c=>c.request.disciplineId===d.id),s=summary(S.m,cells);
  return '<tr><td><b>'+esc(d.name)+'</b></td><td>'+s.wanted+'</td><td>'+s.assigned+'</td><td>'+s.approved+'</td><td>'+s.pending+'</td><td>'+esc(uniq(cells.map(c=>c.request.teacher||'Sem professor')).join(', '))+'</td><td>'+meter(s.approval)+'</td></tr>';}).join('')+'</tbody></table></div>';
}
const legend=()=>'<details class="sa-legend-box"'+(S.legend?' open':'')+'><summary>Legenda</summary><div class="sa-legend">'+['approved','sent','changes','draft','pending','conflict'].map(chip).join('')+'<span>'+icon('diagram')+'Compartilhada</span><span>'+icon('warning')+'Atenção</span><span>— Não se aplica</span></div></details>';
export function matrixView(){
 const v=visible();
 return statCards(summary(S.m,v.cells))+filterBar(true)+(S.filters.quick==='conflict'?problemList(v):'')+'<div class="sa-split'+(S.sel?' open':'')+'"><section class="sa-board"><div class="sa-board-head"><div role="tablist" class="ic-tabs">'+[['class','Por turma'],['discipline','Por disciplina']].map(([k,t])=>'<button type="button" role="tab" data-sa="tab" data-k="'+k+'" aria-selected="'+(S.tab===k)+'">'+t+'</button>').join('')+'</div>'+legend()+'</div>'+
  (S.tab==='class'?matrixTable(v):disciplineTable(v))+'</section>'+(S.sel?'<aside class="sa-panel" data-keep="panel" aria-label="Detalhes">'+panelHtml()+'</aside>':'')+'</div>';
}
// ---------- Painel da célula ----------
export const EVENTS={create:'Criada',link:'Atribuída',unlink:'Desvinculada',sent:'Enviada para revisão',approved:'Aprovada',changes:'Ajuste pedido',edit:'Editada pelo organizador',reopen:'Reaberta pelo professor',duplicate:'Duplicada',delete:'Excluída',teacher:'Professor alterado',due:'Prazo alterado',setup:'Simulado configurado',doc:'Prova montada',final:'Avaliação finalizada','reopen-exam':'Avaliação reaberta'};
const info=rows=>'<dl class="sa-info">'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
export function questionActions(q,r,{final=false}={}){
 const x='data-q="'+q.id+'"'+(r?' data-r="'+r.id+'"':'');
 return '<div class="sa-actions">'+actIcon('view','eye','Ver',x,'Ver a questão inteira')+actIcon('edit','pencil','Editar',x,'Editar a questão')+(r&&!final?actIcon('replace','refresh','Trocar',x,'Trocar por outra questão')+actIcon('unlink','close','Tirar da prova',x,'Tirar da prova','danger'):'')+'</div>'+
  (q.status==='sent'?'<div class="sa-review">'+act('approve','circleCheck','Aprovar','class="primary" '+x)+act('ask-changes','undo','Pedir ajustes',x)+'</div>':q.status==='approved'&&!final?'<div class="sa-review">'+act('ask-changes','undo','Pedir ajustes',x)+'</div>':'')+
  (S.asking===q.id?'<form class="sa-ask" data-sa-form="changes" data-q="'+q.id+'"><label>O que precisa mudar?<textarea name="note" rows="3" required autofocus></textarea></label><div>'+'<button class="primary">Devolver ao professor</button>'+act('ask-cancel',null,'Cancelar')+'</div></form>':'');
}
export const doubtHtml=q=>doubtsOf(q.id).map(d=>{const o=S.m.ix.questions.get(d.a===q.id?d.b:d.a);return '<p class="sa-alert">'+icon('warning')+'<span>Muito parecida com '+esc(o?.code||'outra questão')+' ('+Math.round(d.score*100)+'%), usada em avaliação que não pode repetir questões.</span>'+act('compare','eye','Comparar','data-a="'+d.a+'" data-b="'+d.b+'"')+'</p>';}).join('');
function panelHtml(){
 const s=S.sel,e=S.m.ix.exams.get(s.examId),head=t=>'<header><h2>'+t+'</h2>'+act('close-panel','close','','aria-label="Fechar o painel" title="Fechar"')+'</header>';
 if(!s.requestId&&!s.disciplineId){// avaliação inteira
  const c=coverage(S.m.examCells(e.id));
  return head(esc(examName(e)))+info([['Curso',esc(e.course||'—')],['Ano',esc(e.year||'—')],['Turno',SHIFTS[e.shift]],['Questões',c.assigned+' de '+c.wanted],['Aprovadas',c.approved],['Situação',e.status==='final'?'Finalizada':ready(e.id)?'Pronta para montar':'Em andamento']])+meter(c.coverage)+'<div class="sa-actions">'+act('go','layout','Montar as provas','data-v="exams"')+'</div>';
 }
 if(!s.requestId){
  const d=S.data.requests.find(r=>r.disciplineId===s.disciplineId);
  return head('Não se aplica')+'<p><b>'+esc(d?.discipline||'')+'</b> não foi pedida para '+esc(examName(e))+'.</p>'+(e.status==='final'?'':'<form class="sa-ask" data-sa-form="request"><label>Pedir questões desta disciplina<input type="number" name="count" min="1" max="50" value="1"></label><label>Professor<select name="who">'+opt('','Sem professor',d?.invite)+people().map(p=>opt(p.value,p.name,d?.invite)).join('')+'</select></label><button class="primary">Pedir questões</button></form>');
 }
 const list=people(),c=S.m.cells.find(x=>x.request.id===s.requestId),r=c.request,final=e.status==='final';
 const picked=c.links.find(x=>x.question.id===s.questionId)||c.links[0],q=picked?.question;
 const others=q?(S.m.ix.byQuestion.get(q.id)||[]).filter(l=>l.requestId!==r.id):[],origin=q?.originId&&S.m.ix.questions.get(q.originId);
 const log=(S.data.events||[]).filter(x=>x.requestId===r.id||(q&&x.questionId===q.id)).slice(0,14);
 return head('Detalhes')+'<div class="sa-where"><b>'+esc(r.discipline)+'</b><span>'+esc(shortExam(e))+' · '+SHIFTS[e.shift]+'</span>'+chip(c.status)+'<small>'+esc([e.course,e.year].filter(Boolean).join(' · '))+'</small></div>'+
  '<div class="sa-fields"><label>Professor<select data-sa-set="invite"'+(final?' disabled':'')+'>'+opt('','Sem professor',r.invite)+(r.invite&&!list.some(p=>p.value===r.invite)?opt(r.invite,r.teacher||'Professor',r.invite):'')+list.map(p=>opt(p.value,p.name,r.invite)).join('')+'</select></label><label>Prazo<input type="date" data-sa-set="due" value="'+esc(r.due||'')+'"'+(final?' disabled':'')+' class="'+(overdue(r.due)&&c.assigned<c.wanted?'late':'')+'"></label><label>Quantidade<input type="number" min="1" max="50" data-sa-set="count" value="'+r.count+'"'+(final?' disabled':'')+'></label></div>'+
  '<div class="sa-progress"><span>Entregues '+c.assigned+'/'+c.wanted+' · Aprovadas '+c.approved+'/'+c.wanted+'</span>'+meter(c.coverage)+'</div>'+
  (r.notes?'<p class="hint">'+esc(r.notes)+'</p>':'')+
  (c.links.length>1?'<div class="sa-qtabs" role="tablist">'+c.links.map(x=>'<button type="button" role="tab" data-sa="pick-q" data-q="'+x.question.id+'" aria-selected="'+(x===picked)+'" class="'+(x.conflicts.length?'conflict':x.question.status)+'">'+icon(ICONS[x.conflicts.length?'conflict':x.question.status])+x.question.code+'</button>').join('')+'</div>':'')+
  (q?'<section class="sa-q"><div class="sa-q-head"><b>'+q.code+'</b>'+chip(q.status)+(others.length?'<span class="sa-share">'+icon('diagram')+'Compartilhada ('+(others.length+1)+')</span>':'')+'</div>'+
   picked.conflicts.map(k=>'<p class="sa-alert bad">'+icon('warning')+'<span>'+esc(k.reason)+'</span></p>').join('')+doubtHtml(q)+
   (q.status==='changes'&&q.note?'<p class="sa-alert">'+icon('undo')+'<span>Ajuste pedido: '+esc(q.note)+'</span></p>':'')+
   '<div class="sa-paper" data-preview="'+q.id+'" data-zoom="60"></div><small class="sa-meta">'+esc([KINDS[q.content?.type],q.content?.topic,levelName(q.content),q.author,'versão '+q.version].filter(Boolean).join(' · '))+(origin?' · cópia de '+origin.code:'')+'</small>'+questionActions(q,r,{final})+
   (others.length?'<h3>Também usada em</h3><ul class="sa-list">'+others.map(l=>'<li><button type="button" class="linkish" data-sa="cell" data-r="'+l.requestId+'" data-q="'+q.id+'">'+esc(examName(S.m.ix.exams.get(l.examId)))+'</button></li>').join('')+'</ul>':'')+'</section>':'')+
  (final?'<p class="hint">Avaliação finalizada: a versão usada na prova está guardada.</p>':'<div class="sa-actions">'+(c.missing?act('pick','library','Escolher questão','class="primary" data-r="'+r.id+'"'):'')+(r.invite?actIcon('remind','mail',c.assigned<c.wanted?'Lembrar professor':'Escrever ao professor','data-t="'+esc(r.invite)+'"'):'')+(c.links.length?'':actIcon('drop-request','trash','Não pedir mais','data-r="'+r.id+'"','Não pedir mais estas questões','danger'))+'</div>')+
  '<details class="sa-log"'+(S.logOpen?' open':'')+'><summary>Histórico</summary>'+(log.length?'<ul>'+log.map(x=>'<li><b>'+esc(EVENTS[x.kind]||x.kind)+'</b> <span>'+esc(x.by||'')+' · '+when(x.at)+'</span>'+(x.note?'<small>'+esc(x.kind==='due'&&x.note?dateBR(x.note):x.note)+'</small>':'')+'</li>').join('')+'</ul>':'<p class="hint">Sem registros.</p>')+'</details>';
}
// Prévias pequenas espalhadas pela tela (data-preview = questão).
export function paintPreviews(root,find=id=>S.m?.ix.questions.get(id)||S.bank?.list?.find(q=>q.id===id)){
 for(const box of root.querySelectorAll('[data-preview]')){const q=find(box.dataset.preview);if(q?.content)paintPreview(box,q.content,{zoom:Number(box.dataset.zoom)||50,answer:true,number:q.seq||1});}
}
