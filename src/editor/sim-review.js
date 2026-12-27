// Revisão de questões: fila por situação, aprovação ou devolução com comentário e sugestão de vínculos.
import {S,act,actIcon,api,change,chip,countTabs,esc,icon,visible} from './sim-state.js';
import {doubtHtml,filterBar,filterButton} from './sim-matrix.js';
import {examName,shortExam} from '../linking.js';
import {KINDS,contentProblems,levelName} from '../question-text.js';
import {suggestLinks} from '../central.js';
import {SHOW} from '../features.js';

const NAMES={sent:'Para revisar',changes:'Devolvidas',approved:'Aprovadas',draft:'Sendo escritas'},TABS=Object.keys(NAMES),LIMIT=60;
export function reviewView(){
 const v=visible(),tab=S.reviewTab||'sent',all=[...new Map(v.cells.flatMap(c=>c.links.map(x=>[x.question.id,x.question]))).values()],of=s=>all.filter(q=>q.status===s);
 const list=of(tab).sort((a,b)=>String(a.sentAt||a.updatedAt).localeCompare(String(b.sentAt||b.updatedAt))),ids=new Set(all.map(q=>q.id)),tips=SHOW.simTips?suggestLinks(S.m).filter(x=>ids.has(x.question.id)):[];
 const by=new Map();for(const t of tips){if(!by.has(t.question.id))by.set(t.question.id,[]);by.get(t.question.id).push(t.request);}
 return filterBar()+
  (tips.length?'<section class="sa-card"><div class="sa-card-head"><h2>Aproveitar em outras turmas</h2>'+act('link-all','check','Vincular todas ('+tips.length+')','class="primary"')+'</div><p class="hint">Questões prontas que cabem em vagas abertas de outras provas do mesmo ano, dentro das regras de turno e modalidade.</p><ul class="sa-tips">'+[...by].map(([id,l])=>{const q=S.m.ix.questions.get(id);return '<li><b>'+q.code+'</b><span>'+esc(q.discipline)+'</span>'+l.map(r=>act('link-one','plus',esc(shortExam(S.m.ix.exams.get(r.examId))),'data-q="'+id+'" data-r="'+r.id+'" title="Vincular em '+esc(examName(S.m.ix.exams.get(r.examId)))+(r.teacher?' (vaga de '+esc(r.teacher)+')':'')+'"')).join('')+'</li>';}).join('')+'</ul></section>':'')+
  '<section class="sa-card"><div class="sa-card-head">'+countTabs('review-tab',TABS.map(k=>[k,NAMES[k],of(k).length,{sent:'todo',changes:'todo',approved:'ok'}[k]]).filter(x=>x[2]||x[0]==='sent'||x[0]===tab),tab,'Situação da questão')+'<div class="sa-actions">'+filterButton()+'</div></div>'+
  (list.length?'<div class="sa-queue">'+list.slice(0,LIMIT).map(card).join('')+'</div>'+(list.length>LIMIT?'<p class="hint">Mostrando as primeiras '+LIMIT+' de '+list.length+'. Use os filtros para ver as outras.</p>':''):'<p class="sa-empty">'+(tab==='sent'?'Nenhuma questão esperando revisão.':'Nenhuma questão nesta situação.')+'</p>')+'</section>';
}
function card(q){
 const at=(S.m.ix.byQuestion.get(q.id)||[]).map(l=>shortExam(S.m.ix.exams.get(l.examId))).join(', '),bad=contentProblems(q.content),x='data-q="'+q.id+'"',c=q.content;
 return '<article><header><b>'+q.code+'</b><span>'+esc(q.discipline)+' · '+esc(q.author||'')+'</span>'+chip(q.status)+'</header><small>'+esc([KINDS[c.type],c.topic,levelName(c)].filter(Boolean).join(' · '))+'</small><small>'+icon('diagram')+' '+esc(at)+'</small><div class="sa-paper" data-preview="'+q.id+'" data-zoom="55"></div>'+
  bad.map(t=>'<p class="sa-alert bad">'+icon('warning')+'<span>'+esc(t)+'</span></p>').join('')+doubtHtml(q)+(q.status==='changes'&&q.note?'<p class="sa-alert">'+icon('undo')+'<span><b>Você pediu:</b> '+esc(q.note)+'</span></p>':'')+
  '<div class="sa-actions">'+(q.status==='sent'?act('approve','circleCheck','Aprovar','class="primary" '+x):'')+(['sent','approved'].includes(q.status)?act('ask-changes','undo','Pedir ajustes',x):'')+actIcon('edit','pencil','Editar',x,'Editar a questão')+'</div>'+
  (S.asking===q.id?'<form class="sa-ask" data-sa-form="changes" data-q="'+q.id+'"><label>O que precisa mudar?<textarea name="note" rows="3" required></textarea></label><div><button class="primary">Devolver ao professor</button>'+act('ask-cancel',null,'Cancelar')+'</div></form>':'')+'</article>';
}
export function linkTips(q,r){
 const shown=new Set(visible().cells.flatMap(c=>c.links.map(x=>x.question.id)));
 const list=q?[{q,r}]:suggestLinks(S.m).filter(t=>shown.has(t.question.id)).map(t=>({q:t.question.id,r:t.request.id}));
 return change(async()=>{for(const x of list)await api('sim_link',{p_question:x.q,p_request:x.r});},list.length===1?'Questão vinculada.':list.length+' vínculos criados.');
}
