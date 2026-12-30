// Portal do professor para simulados com várias turmas: escreve a questão, vê a prévia e vincula às turmas.
// Aberto pelo mesmo link pessoal dos pedidos (convite.html#chave), quando há solicitações deste tipo.
import '../hover-name.js';
import {startUnderline} from '../spell/underline.js';
import {dayOf} from '../clock.js';
import '@fontsource-variable/inter';
import './base.js';
import '../question-editor.css';
import './colaborador.css';
import cloudConfig from '../cloud-config.js';
import {publicRpc} from '../cloud.js';
import {esc} from '../render.js';
import {icon} from '../icons.js';
import {dateBR} from '../requests.js';
import {MODALITIES,QUESTION_STATUS,SHIFTS,buildMatrix,coverage,examName,indexData,linkProblem,overdue,percent,questionCode,requestType,shortExam} from '../linking.js';
import {SHOW} from '../features.js';
import {DIFFICULTY,KINDS,LETTERS,answerOf,blankContent,changeType,contentProblems,levelName,readContent,setAnswer,shortText,trimOptions} from '../question-text.js';
import {MATCHING_MODEL,cleanContent,paintPreview} from '../question-editor.js';
import {createStudio} from '../question-studio.js';
import {watchVersion} from '../new-version.js';
import '../new-version.css';
import {listOpen} from '../select-menu.js';

let token='',app=null,data=null,simId='',view='edit',side='link',currentId='',studio=null,studioFor='',notice={text:'',kind:''},bank=null,bankPick='',bankFilter={q:'',topic:'',level:'',type:'',use:''},target='',hasOldRequests=false,closedGroups=new Set();
const work=new Map();// questões abertas: id → {id,disciplineId,content,version,status,note,dirty,saving,conflict}
let prefs={right:340,...(()=>{try{return JSON.parse(localStorage.getItem('prancheta.colaborador')||'{}');}catch{return {};}})()};
const keepPrefs=()=>{try{localStorage.setItem('prancheta.colaborador',JSON.stringify(prefs));}catch{}};
const call=(name,args={})=>publicRpc(cloudConfig,name,{p_token:token,...args});
const get=s=>app.querySelector(s);
const act=(name,symbol,text,attrs='')=>'<button type="button" data-act="'+name+'" '+attrs+'>'+(symbol?icon(symbol):'')+(text?'<span>'+text+'</span>':'')+'</button>';
const option=(v,text,cur)=>'<option value="'+esc(v)+'"'+(String(v)===String(cur??'')?' selected':'')+'>'+esc(text)+'</option>';

// ---------- Dados ----------
const simulado=()=>data.simulados.find(s=>s.id===simId);
const requestsHere=()=>data.requests.filter(r=>r.simuladoId===simId);
function here(){// só o simulado aberto, com as questões ainda não gravadas
 const known=new Set(data.questions.map(q=>q.id));
 return {exams:data.exams.filter(e=>e.simuladoId===simId),requests:requestsHere(),links:data.links.filter(l=>l.simuladoId===simId),
  questions:[...data.questions.map(q=>({...q,code:q.codes?.[simId]?questionCode(q.codes[simId]):''})),...[...work.values()].filter(w=>!known.has(w.id)&&w.simuladoId===simId).map(w=>({...w,mine:true,hash:null,code:'Nova'}))]};
}
const mine=()=>here().questions.filter(q=>q.mine&&(q.simuladoId===simId||q.codes?.[simId]));
const current=()=>work.get(currentId);
function open(id){
 const q=data.questions.find(x=>x.id===id);
 if(!work.has(id)&&q)work.set(id,{id,simuladoId:simId,disciplineId:q.disciplineId,content:q.content,version:q.version,status:q.status,note:q.note});
 currentId=id;
}
const locked=w=>!w||['sent','approved'].includes(w.status);
// Rascunho no navegador: protege o que ainda não chegou ao servidor (sem internet, aba fechada).
const idb=new Promise(ok=>{try{const r=indexedDB.open('prancheta-convite',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts');r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null);}catch{ok(null);}});
async function keepLocal(){const db=await idb;if(!db)return;try{db.transaction('drafts','readwrite').objectStore('drafts').put([...work.values()].filter(w=>w.dirty).map(({saving,...w})=>w),token+':simulados');}catch{}}
async function readLocal(){const db=await idb;if(!db)return [];return new Promise(ok=>{const t=db.transaction('drafts').objectStore('drafts').get(token+':simulados');t.onsuccess=()=>ok(t.result||[]);t.onerror=()=>ok([]);});}

async function load(){
 const next=await call('collab_get');
 data=next;
 if(!data.simulados.some(s=>s.id===simId))simId=data.simulados[0]?.id||'';
 for(const [id,w] of work){
  const q=data.questions.find(x=>x.id===id);
  if(!q){if(w.version)work.delete(id);continue;}
  w.status=q.status;w.note=q.note;
  if(w.dirty){if(w.version!==q.version&&!w.saving)w.conflict=true;continue;}
  Object.assign(w,{content:q.content,version:q.version,disciplineId:q.disciplineId});
 }
 if(!currentId||(!work.has(currentId)&&!data.questions.some(q=>q.id===currentId)))currentId='';
}
const pendingRequest=()=>{const m=buildMatrix(here());return m.cells.find(c=>c.missing>0)?.request||requestsHere()[0];};
// Quem define o tipo é quem pede. wanted: tipos pedidos na disciplina; defined: algum deles foi escolhido de fato (pedidos antigos não têm).
function askedTypes(disciplineId){
 const list=requestsHere().filter(r=>r.disciplineId===disciplineId).map(requestType);
 return {wanted:[...new Set(list.map(t=>t||'multiple_choice'))],defined:list.length>0&&list.every(Boolean)};
}
const wrongType=w=>{const {wanted,defined}=askedTypes(w.disciplineId);return defined&&!wanted.includes(w.content.type)?wanted:null;};
const isBlank=c=>!c.text.trim()||(c.type==='matching'&&c.text===MATCHING_MODEL)||(!c.statement.trim()&&(c.type==='true_false'||!c.options.some(o=>o.text.trim())));
const typed=(type,c=blankContent())=>changeType({...c,...(isBlank(c)?{text:'',statement:'',options:[]}:{})},type,MATCHING_MODEL);
// Questão ainda em branco: passa para o tipo pedido.
function fitType(w,prefer=''){
 const {wanted}=askedTypes(w.disciplineId),type=prefer||(wanted.includes(w.content.type)?w.content.type:wanted[0]);
 if(type&&!locked(w)&&isBlank(w.content)&&w.content.type!==type)w.content=typed(type,w.content);
}
const typeFor=(disciplineId,r)=>requestType(r||buildMatrix(here()).cells.find(c=>c.missing>0&&c.request.disciplineId===disciplineId)?.request)||askedTypes(disciplineId).wanted[0]||'multiple_choice';
function newQuestion(disciplineId=current()?.disciplineId||pendingRequest()?.disciplineId,content=null,r=null){
 content??=typed(typeFor(disciplineId,r));
 const w={id:crypto.randomUUID(),simuladoId:simId,disciplineId,content,version:0,status:'draft',note:'',dirty:false};
 work.set(w.id,w);currentId=w.id;return w;
}
function ensureCurrent(){
 const list=mine();
 if(currentId&&list.some(q=>q.id===currentId)){open(currentId);return;}
 const next=list.find(q=>q.status==='changes')||list.find(q=>q.status==='draft')||list.at(-1);
 if(next)open(next.id);else newQuestion();
}
// ---------- Salvamento automático ----------
let saveTimer=null;const running=new Map();
function touch(w){w.dirty=true;keepLocal();paintSave();clearTimeout(saveTimer);saveTimer=setTimeout(()=>saveAll().catch(()=>{}),900);}
function saveOne(w){
 if(running.has(w.id))return running.get(w.id).then(()=>w.dirty?saveOne(w):undefined);
 if(!w.dirty||w.conflict)return Promise.resolve();
 if(!w.version&&!w.content.text.trim())return Promise.resolve();// questão nova ainda em branco
 const sent=w.content,discipline=w.disciplineId;
 w.saving=true;w.error='';paintSave();
 const job=call('collab_save',{p_question:w.id,p_version:w.version,p_simulado:w.simuladoId,p_discipline:discipline,p_content:cleanContent(sent)}).then(q=>{
  w.version=q.version;w.status=q.status;w.dirty=w.content!==sent||w.disciplineId!==discipline;
  const i=data.questions.findIndex(x=>x.id===w.id),row={...(data.questions[i]||{codes:{},mine:true}),...q,content:sent};
  row.simuladoId??=w.simuladoId;
  if(i<0){data.questions.push(row);return named();}
  data.questions[i]=row;
 },e=>{
  w.error=e.message;if(e.status===409)w.conflict=true;throw e;
 }).finally(()=>{w.saving=false;running.delete(w.id);keepLocal();paintSave();paintSide();paintProgress();});
 running.set(w.id,job);
 return job.then(()=>w.dirty?saveOne(w):undefined);
}
// Questão recém-criada: busca o nome dela no simulado (Q-A, Q-B…).
async function named(){try{await load();}catch{return;}const el=get('.co-code'),q=here().questions.find(x=>x.id===currentId);if(el&&q?.code)el.textContent=q.code;const d=get('[data-act=duplicate]');if(d&&current()?.version)d.disabled=false;}
const saveAll=()=>Promise.all([...work.values()].filter(w=>w.dirty).map(saveOne));
async function refresh(){await load();if(view==='edit')ensureCurrent();render();}
// Faz uma mudança no servidor: antes grava o que estiver pendente e depois traz os dados novos.
let busy=false;
async function change(job,ok=''){
 if(busy)return false;
 if(current()?.conflict){say('Resolva primeiro o aviso de versão diferente desta questão.','error');return false;}
 busy=true;app.classList.add('busy');
 try{await saveAll();await job();await refresh();say(ok,'ok');return true;}
 catch(e){say(e.message,'error');try{await refresh();}catch{}return false;}
 finally{busy=false;app.classList.remove('busy');}
}
function say(text,kind=''){notice={text,kind};const n=get('#co-notice');if(n){n.textContent=text;n.className='co-notice '+kind;n.hidden=!text;}}

// ---------- Tela ----------
const NAV=[['edit','logo','Gestão de Questões'],['requests','quote','Minhas Solicitações'],['questions','book','Minhas Questões'],...(SHOW.teacherBank?[['bank','library','Banco de Questões']]:[]),['help','info','Orientações']];
const TITLES={edit:['Gestão de Questões (Colaborador)',SHOW.teacherBank?'Elabore, reutilize e atribua questões às suas turmas.':'Escreva as questões e atribua às suas turmas.'],requests:['Minhas Solicitações','O que foi pedido a você, por disciplina e turma.'],questions:['Minhas Questões','Todas as suas questões deste simulado.'],bank:['Banco de Questões','Questões liberadas e as que você já fez, para usar de novo.'],help:['Orientações','Como escrever e vincular as questões.']};
function render(){
 studio?.park();
 if(!data.simulados.length){app.innerHTML='<main class="co-empty"><h1>Olá, '+esc(data.name)+'!</h1><p>Não há solicitações em aberto para você agora.</p></main>';return;}
 const [title,sub]=TITLES[view];
 app.className='co-app';
 app.innerHTML='<header class="co-top"><div class="co-brand">'+icon('logo')+'<div><b>Prancheta</b><small>Colaboração de Questões</small></div></div><div class="co-title">'+icon('users')+'<div><h1>'+title+'</h1><small>'+sub+'</small></div></div>'+
  '<label class="co-sim">'+icon('quote')+'<select data-act="sim" aria-label="Simulado">'+data.simulados.map(s=>option(s.id,s.title,simId)).join('')+'</select></label><span class="co-avatar" title="'+esc(data.name)+'">'+esc((data.name||'?')[0].toUpperCase())+'</span></header>'+
  '<div class="co-body"><nav class="co-nav" aria-label="Seções"><div class="co-menu">'+NAV.map(([k,ic,label])=>'<button type="button" data-act="view" data-view="'+k+'"'+(view===k?' aria-current="page"':'')+' title="'+label+'">'+icon(ic)+'<span>'+label+'</span>'+(k==='requests'?'<em class="co-badge"></em>':'')+'</button>').join('')+
  (hasOldRequests?'<button type="button" data-act="old" title="Pedidos avulsos">'+icon('mail')+'<span>Pedidos avulsos</span></button>':'')+'</div><section class="co-progress" id="co-progress"></section></nav><main class="co-main '+view+'"><p id="co-notice" class="co-notice '+notice.kind+'" role="status"'+(notice.text?'':' hidden')+'>'+esc(notice.text)+'</p>'+({edit:editView,requests:requestsView,questions:questionsView,bank:bankPage,help:helpView})[view]()+'</main></div>';
 paintProgress();
 if(view==='edit')mountEditor();
}
function paintProgress(){
 const box=get('#co-progress');if(!box)return;
 const m=buildMatrix(here()),c=coverage(m.cells),qs=mine(),n=s=>qs.filter(q=>q.status===s).length;
 const badge=get('.co-badge');if(badge){badge.textContent=c.pending;badge.hidden=!c.pending;}
 box.innerHTML='<h2>'+icon('chart')+' Meu progresso</h2><dl>'+[['Solicitações recebidas',c.wanted],['Atendidas',c.assigned],['Pendentes',c.pending]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'+meter(c.coverage)+
  '<dl class="minor">'+[['Questões únicas',qs.filter(q=>q.hash).length],['Em elaboração',n('draft')],['Enviadas',n('sent')],['Aprovadas',n('approved')],['Para ajustar',n('changes')]].map(([k,v])=>'<div'+(k==='Para ajustar'&&v?' class="alert"':'')+'><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
}
const meter=(value,text=percent(value))=>'<div class="co-meter"><i><b style="width:'+Math.min(100,value)+'%"></b></i><span>'+text+'</span></div>';
const chip=s=>'<span class="st '+s+'">'+icon({draft:'pencil',sent:'history',changes:'undo',approved:'circleCheck',pending:'close',conflict:'warning'}[s])+(s==='pending'?'Pendente':s==='conflict'?'Incompatível':QUESTION_STATUS[s])+'</span>';

// ---------- Questão e turmas ----------
// Um tipo pedido: só informa. Mais de um na mesma disciplina: a pessoa diz a qual pedido a questão responde.
function typeHtml(w,dis){
 const {wanted}=askedTypes(w.disciplineId);
 return wanted.length>1?'<div class="co-kinds" role="radiogroup" aria-label="Tipo pedido que esta questão atende">'+wanted.map(k=>'<button type="button" role="radio" data-act="kind" data-kind="'+k+'" aria-checked="'+(w.content.type===k)+'"'+dis+'>'+KINDS[k]+'</button>').join('')+'</div><small class="co-by">Tipos pedidos nesta disciplina: escolha qual você vai atender.</small>':
  '<b class="co-type">'+KINDS[w.content.type]+'</b><small class="co-by">Definido por quem pediu a questão.</small>';
}
function editView(){
 ensureCurrent();fitType(current());
 const w=current(),list=mine(),at=list.findIndex(q=>q.id===w.id),q=list[at],lock=locked(w),c=w.content,own=[...new Map(requestsHere().map(r=>[r.disciplineId,r.discipline]))];
 const dis=lock?' disabled':'';
 return '<section class="co-head"><div class="co-row"><b class="co-code">'+esc(q?.code||'Nova')+'</b><h2>Questão '+(at+1)+' de '+list.length+'</h2>'+chip(w.status)+'<span class="grow"></span>'+
  act('prev','chevronLeft','Anterior','title="Questão anterior"'+(at<=0?' disabled':''))+act('next','chevronRight','Próxima','title="Próxima questão"'+(at>=list.length-1?' disabled':''))+act('new','plus','Nova questão','class="primary"')+(SHOW.teacherDuplicate?act('duplicate','copy','Duplicar','title="Criar outra questão a partir desta, para modificar"'+(w.version?'':' disabled')):'')+act('delete','trash','','class="danger" title="Excluir esta questão" aria-label="Excluir esta questão"'+dis)+'</div>'+
  '<div class="co-row"><span class="lbl">Tipo:</span>'+typeHtml(w,dis)+'</div>'+
  '<div class="co-row meta"><label>Disciplina<select data-meta="discipline"'+dis+'>'+own.map(([id,n])=>option(id,n,w.disciplineId)).join('')+'</select></label><label class="wide">Conteúdo<input data-meta="topic" maxlength="120" value="'+esc(c.topic||'')+'" placeholder="Ex.: Malha fechada"'+dis+'></label>'+(SHOW.level?'<label>Dificuldade<select data-meta="difficulty"'+dis+'>'+DIFFICULTY.map((n,i)=>option(i+1,n,c.difficulty||3)).join('')+'</select></label>':'')+'</div></section>'+
  (w.status==='changes'&&w.note?'<p class="co-note">'+icon('warning')+'<span><b>Ajuste pedido:</b> '+esc(w.note)+'</span></p>':'')+
  (lock?'<p class="co-note calm">'+icon('info')+'<span>'+(w.status==='sent'?'Questão enviada: o organizador está revisando.':'Questão aprovada.')+' Para mudar o texto, toque no lápis; ela precisará de nova revisão.</span>'+act('reopen','pencil','','class="co-edit" title="Reabrir para editar" aria-label="Reabrir para editar"')+'</p>':'')+
  (!lock&&wrongType(w)?'<p class="co-note">'+icon('warning')+'<span>Esta questão é do tipo '+KINDS[w.content.type]+', mas o pedido é de '+wrongType(w).map(k=>KINDS[k]).join(' ou ')+'.</span>'+wrongType(w).map(k=>act('kind',null,'Mudar para '+KINDS[k],'data-kind="'+k+'"')).join('')+'</p>':'')+
  '<p class="co-note" id="co-conflict" hidden></p>'+
  '<div class="co-panes" style="--right:'+prefs.right+'px"><section class="co-pane" id="co-editor" aria-label="Questão"></section>'+
  '<div class="co-split" data-split="right" role="separator" aria-orientation="vertical" aria-label="Largura do painel de turmas" tabindex="0"></div><aside class="co-pane co-side" id="co-side" aria-label="Vinculação às turmas"></aside></div>'+
  '<footer class="co-foot"><button type="button" data-act="expected" id="co-expected"'+dis+'>'+icon('circleCheck')+'<span>Resposta esperada</span></button><label class="co-answer">'+icon('circleCheck')+'Gabarito:<select data-meta="answer" id="co-answer"'+dis+'></select></label>'+(SHOW.teacherShuffle?'<label class="co-switch"><input type="checkbox" data-meta="shuffle"'+(c.shuffle!==false?' checked':'')+dis+'> Embaralhar alternativas na prova</label>':'')+'<span id="co-save" class="co-save" role="status"></span><span class="grow"></span>'+act('save','save','Salvar rascunho',dis)+act('finish','check','Finalizar e vincular','class="primary big"'+dis)+'</footer>';
}
// A folha de edição é uma só e passa de uma questão para a outra; a tela em volta é que é redesenhada.
function mountEditor(){
 const w=current();
 studio??=createStudio({fixedType:true,rolls:true,onError:m=>say(m,'error'),
  onChange(c){const w=current();if(!w||locked(w))return;w.content=c;touch(w);paintAnswer();},
  onMany(texts){
   const w=current();
   if(!confirm('O texto tem '+texts.length+' questões. Criar uma questão para cada uma?'))return false;
   const [first,...rest]=texts;
   w.content=readContent(w.content,first);touch(w);
   for(const t of rest)touch(newQuestion(w.disciplineId,readContent(blankContent({type:w.content.type}),t)));
   currentId=w.id;render();say(texts.length+' questões criadas. Use Anterior e Próxima para conferir cada uma.','ok');
  }});
 studio.mount(get('#co-editor'));
 studio.set(w.content,{lock:locked(w),number:Math.max(1,mine().findIndex(q=>q.id===w.id)+1),same:studioFor===w.id});
 studioFor=w.id;
 paintAnswer();paintSide();paintSave();
}
function paintAnswer(){
 const s=get('#co-answer'),c=current()?.content;if(!s||!c)return;
 s.closest('.co-answer').hidden=c.type==='essay';get('#co-expected').hidden=c.type!=='essay';
 s.innerHTML=option('','—',answerOf(c)??'')+(c.options||[]).map((_,i)=>option(i,c.type==='true_false'?['Verdadeiro','Falso'][i]:LETTERS[i],answerOf(c)??'')).join('');
}
function paintSave(){
 const el=get('#co-save'),w=current();if(!el||!w)return;
 el.className='co-save '+(w.error?'error':w.dirty||w.saving?'busy':'ok');
 el.textContent=w.conflict?'Não salvo: há outra versão':w.error?'Não salvo: '+w.error:w.saving||w.dirty&&w.content.text.trim()?'Salvando…':w.version?'Salvo':'';
 const box=get('#co-conflict');
 if(box&&box.hidden===Boolean(w.conflict)){box.hidden=!w.conflict;box.innerHTML=w.conflict?icon('warning')+'<span>Esta questão foi alterada em outro lugar (outra aba, outro aparelho ou pelo organizador).</span>'+act('take-server',null,'Usar a versão de lá')+act('keep-mine',null,'Manter a minha'):'';}
}
// ---------- Painel de vinculação ----------
function requestRow(ix,q,r,m){
 const exam=ix.exams.get(r.examId),links=ix.byRequest.get(r.id)||[],has=links.some(l=>l.questionId===q.id),why=has?'':linkProblem(ix,q,r);
 const part=coverage(m.examCells(r.examId)),codes=links.filter(l=>l.questionId!==q.id).map(l=>ix.questions.get(l.questionId)).filter(Boolean),conflict=links.find(l=>l.questionId===q.id&&m.conflicts.has(l.id));
 return '<li class="co-req'+(has?' on':why?' off':'')+(target===r.id?' target':'')+'"><div class="co-req-main"><b>'+esc(exam.className)+'</b> <span>– '+MODALITIES[exam.modality]+'</span><small>'+esc([exam.course,exam.year].filter(Boolean).join(' · '))+(requestType(r)?' · '+KINDS[requestType(r)]:'')+(r.due?' · <span class="'+(overdue(r.due)&&part.pending?'late':'')+'">até '+dateBR(r.due)+'</span>':'')+'</small></div>'+
  '<div class="co-req-meter" title="Suas solicitações nesta avaliação">'+meter(part.coverage,part.assigned+'/'+part.wanted+' ('+percent(part.coverage)+')')+'</div>'+
  (has?'<button type="button" class="co-assigned" data-act="unlink" data-q="'+q.id+'" data-r="'+r.id+'" title="Clique para desvincular"'+(exam.status==='final'?' disabled':'')+'>'+icon('circleCheck')+'<span>Atribuída</span></button>':'<button type="button" class="co-assign" data-act="link" data-q="'+q.id+'" data-r="'+r.id+'"'+(why?' disabled':'')+' title="'+esc(why||'Usar esta questão nesta avaliação')+'">'+icon(why?'close':'plus')+'<span>'+(why?'Bloqueada':'Atribuir')+'</span></button>')+
  (codes.length?'<small class="co-with">'+(codes.length>1?'Questões':'Questão')+' atribuída: '+codes.map(x=>x.mine?'<button type="button" class="linkish" data-act="open" data-id="'+x.id+'">'+x.code+'</button>':esc(x.code||'do banco')).join(', ')+'</small>':'')+
  (conflict?'<small class="co-why bad">'+esc(m.conflicts.get(conflict.id)[0].reason)+'</small>':why?'<small class="co-why">'+esc(why)+'</small>':'')+'</li>';
}
function requestGroups(q){
 const d=here();if(!d.questions.some(x=>x.id===q.id))d.questions.push(q);
 const m=buildMatrix(d),list=d.requests.filter(r=>r.disciplineId===q.disciplineId);
 return ['M','V','N','I'].map(s=>({s,rows:list.filter(r=>m.ix.exams.get(r.examId)?.shift===s)})).filter(g=>g.rows.length).map(g=>{
  g.rows.sort((a,b)=>{const x=m.ix.exams.get(a.examId),y=m.ix.exams.get(b.examId);return x.className.localeCompare(y.className,'pt-BR')||(x.modality<y.modality?1:-1);});
  const n=new Set(g.rows.map(r=>m.ix.exams.get(r.examId).className)).size;
  return '<details class="co-shift '+g.s+'" data-shift="'+g.s+'"'+(closedGroups.has(g.s)?'':' open')+'><summary><i class="sun" aria-hidden="true"></i>'+SHIFTS[g.s]+' ('+n+(n===1?' turma)':' turmas)')+icon('chevron')+'</summary><ul>'+g.rows.map(r=>requestRow(m.ix,q,r,m)).join('')+'</ul></details>';
 }).join('')||'<p class="hint">Não há solicitação desta disciplina para você neste simulado.</p>';
}
const RULES=[[1,'Pode usar a mesma questão em turmas e cursos diferentes do mesmo turno.'],[1,'Pode usar em outro turno, trocando a modalidade: regular em um, recuperação no outro.'],[0,'Não pode usar na recuperação do mesmo turno da prova regular.'],[0,'Não pode usar em provas regulares de turnos diferentes (nem em duas recuperações de turnos diferentes).'],[0,(SHOW.teacherDuplicate?'Duplicar':'Copiar a questão')+' não muda a regra: a cópia só vale como outra questão depois de modificada.']];
const rulesHtml=()=>'<section class="co-rules"><h4>'+icon('info')+' Regras de vinculação</h4><ul>'+RULES.map(([ok,t])=>'<li class="'+(ok?'yes':'no')+'">'+icon(ok?'circleCheck':'close')+'<span>'+t+'</span></li>').join('')+'</ul></section>';
function paintSide(){
 const box=get('#co-side'),w=current();if(!box||!w)return;
 const top=box.scrollTop,q=here().questions.find(x=>x.id===w.id)||{...w,hash:null},name=requestsHere().find(r=>r.disciplineId===w.disciplineId)?.discipline||'';
 box.innerHTML=(SHOW.teacherBank?'<div class="co-side-tabs" role="tablist"><button type="button" role="tab" data-act="side" data-side="link" aria-selected="'+(side==='link')+'">'+icon('diagram')+'<span>Vincular à(s) turma(s)</span></button><button type="button" role="tab" data-act="side" data-side="bank" aria-selected="'+(side==='bank')+'">'+icon('library')+'<span>Buscar no banco</span></button></div>':'')+
  (side==='bank'?bankHtml(w.disciplineId):'<h3>Vinculação da questão</h3><p class="hint">Escolha as turmas em que esta questão será usada.</p><p class="co-disc">'+icon('book')+' Disciplina: <b>'+esc(name)+'</b></p>'+requestGroups({...q,disciplineId:w.disciplineId})+rulesHtml());
 box.scrollTop=top;
}
// ---------- Banco ----------
async function loadBank(discipline){
 if(bank?.discipline===discipline&&!bank.error)return;
 bank={discipline,list:null};bankPick='';
 try{const list=await call('collab_bank',{p_discipline:discipline});if(bank.discipline===discipline)bank.list=list;}catch(e){bank={discipline,list:[],error:e.message};}
 if(view==='edit')paintSide();else if(view==='bank')render();
}
const plainText=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function bankList(){
 const f=bankFilter;
 return (bank?.list||[]).filter(q=>q.id!==(view==='edit'?currentId:'')&&(!f.q||plainText(f.q).split(/\s+/).every(w=>plainText(q.content.statement+' '+q.content.topic+' '+(q.content.options||[]).map(o=>o.text).join(' ')).includes(w)))&&(!f.topic||q.content.topic===f.topic)&&(!f.level||String(q.content.difficulty)===f.level)&&(!f.type||q.content.type===f.type)&&(!f.use||(f.use==='new')===!q.usage.length));
}
function bankHtml(discipline){
 if(bank?.discipline!==discipline)queueMicrotask(()=>loadBank(discipline));
 const topics=[...new Set((bank?.list||[]).map(q=>q.content.topic).filter(Boolean))].sort(),f=bankFilter,req=data.requests.find(r=>r.id===target&&r.disciplineId===discipline);
 return '<div class="co-bank"><p class="co-disc">'+icon('book')+' '+esc(requestsHere().find(r=>r.disciplineId===discipline)?.discipline||'')+(req?' · para <b>'+esc(shortExam(data.exams.find(e=>e.id===req.examId)))+'</b>':'')+'</p>'+
  '<div class="co-bank-filters"><input type="search" data-bank="q" value="'+esc(f.q)+'" placeholder="Buscar no texto" aria-label="Buscar no banco"><select data-bank="topic" aria-label="Conteúdo">'+option('','Todos os conteúdos',f.topic)+topics.map(t=>option(t,t,f.topic)).join('')+'</select>'+(SHOW.level?'<select data-bank="level" aria-label="Dificuldade">'+option('','Dificuldade',f.level)+DIFFICULTY.map((n,i)=>option(i+1,n,f.level)).join('')+'</select>':'')+'<select data-bank="type" aria-label="Tipo">'+option('','Todos os tipos',f.type)+Object.entries(KINDS).map(([k,n])=>option(k,n,f.type)).join('')+'</select><select data-bank="use" aria-label="Utilização">'+option('','Já usada ou não',f.use)+option('new','Nunca usada',f.use)+option('used','Já usada',f.use)+'</select></div><div id="co-bank-list">'+bankRows()+'</div></div>';
}
function bankRows(){
 if(!bank?.list)return '<p class="hint">Carregando…</p>';
 if(bank.error)return '<p class="co-why bad">'+esc(bank.error)+'</p>';
 const list=bankList();
 if(!list.length)return '<p class="hint">Nenhuma questão encontrada.</p>';
 return '<ul class="co-bank-list">'+list.map(q=>'<li class="'+(bankPick===q.id?'on':'')+'"><button type="button" class="co-bank-item" data-act="bank-pick" data-id="'+q.id+'" aria-expanded="'+(bankPick===q.id)+'"><b>'+esc(shortText(q.content,110))+'</b><small>'+esc([KINDS[q.content.type],q.content.topic,levelName(q.content),q.mine?'sua':q.author].filter(Boolean).join(' · '))+' · '+(q.usage.length?'usada '+q.usage.length+'×, a última em '+esc(q.usage[0].simulado):'nunca usada')+'</small></button>'+
  (bankPick===q.id?'<div class="co-bank-open"><div class="co-bank-paper" data-paper="'+q.id+'"></div>'+(q.usage.length?'<details><summary>Histórico de utilização</summary><ul>'+q.usage.slice(0,12).map(u=>'<li>'+esc(u.simulado)+' · '+esc(u.exam)+' · '+dateBR(dayOf(u.at))+'</li>').join('')+'</ul></details>':'')+requestGroups({...q})+act('bank-copy','copy','Duplicar para modificar','data-id="'+q.id+'"')+'</div>':'')+'</li>').join('')+'</ul>';
}
function paintBank(){const box=get('#co-bank-list');if(!box)return;box.innerHTML=bankRows();drawBankPaper();}
function drawBankPaper(){const p=app.querySelector('[data-paper]'),q=p&&bank?.list?.find(x=>x.id===p.dataset.paper);if(q)paintPreview(p,q.content,{zoom:60,answer:true});}
function bankPage(){
 const own=[...new Map(requestsHere().map(r=>[r.disciplineId,r.discipline]))],d=own.some(([id])=>id===bank?.discipline)?bank.discipline:own[0]?.[0];
 requestAnimationFrame(drawBankPaper);
 return '<section class="co-card"><label class="co-inline">Disciplina <select data-act="bank-discipline">'+own.map(([id,n])=>option(id,n,d)).join('')+'</select></label>'+bankHtml(d)+'</section>';
}
// ---------- Outras seções ----------
function requestsView(){
 const m=buildMatrix(here()),w=current();
 const by=new Map();for(const c of m.cells){if(!by.has(c.request.discipline))by.set(c.request.discipline,[]);by.get(c.request.discipline).push(c);}
 const order=c=>{const e=m.ix.exams.get(c.request.examId);return e.className+' '+(e.modality==='regular'?0:1);};
 for(const l of by.values())l.sort((a,b)=>order(a).localeCompare(order(b),'pt-BR',{numeric:true}));
 return [...by].map(([name,cells])=>'<section class="co-card"><h2>'+esc(name)+'</h2><div class="co-scroll"><table class="co-table co-asked"><thead><tr><th>Avaliação</th><th>Turno</th><th>Prazo</th><th>Questões</th><th>Situação</th><th>Atender com</th></tr></thead><tbody>'+cells.map(c=>{
  const e=m.ix.exams.get(c.request.examId),why=w&&w.version&&!c.links.some(x=>x.question.id===w.id)?linkProblem(m.ix,m.ix.questions.get(w.id)||{...w,hash:null},c.request):'-';
  return '<tr><td><b>'+esc(examName(e))+'</b><small>'+esc([e.course,e.year,c.request.notes].filter(Boolean).join(' · '))+'</small></td><td data-th="Turno">'+SHIFTS[e.shift]+'</td><td data-th="Prazo" class="'+(c.missing&&overdue(c.request.due)?'late':'')+'">'+(c.request.due?dateBR(c.request.due):'—')+'</td><td data-th="Questões">'+c.assigned+'/'+c.wanted+' '+c.links.map(x=>x.question.mine?'<button type="button" class="linkish" data-act="open" data-id="'+x.question.id+'">'+x.question.code+'</button>':esc(x.question.code||'do banco')).join(' ')+'</td><td data-th="Situação">'+chip(c.status)+'</td><td class="co-actions">'+(c.missing&&e.status!=='final'?act('request-new','plus','Nova questão','data-r="'+c.request.id+'"')+(why===''?act('link','diagram','Usar a aberta','data-q="'+w.id+'" data-r="'+c.request.id+'"'):'')+(SHOW.teacherBank?act('request-bank','library','Buscar no banco','data-r="'+c.request.id+'"'):''):'')+'</td></tr>';}).join('')+'</tbody></table></div></section>').join('');
}
function rowTools(q){
 const lock=locked(work.get(q.id)||q),named=' a questão '+esc(q.code||'nova');
 return act('open','pencil','','class="co-edit" data-id="'+q.id+'" title="'+(lock?'Abrir':'Editar')+' a questão" aria-label="'+(lock?'Abrir':'Editar')+named+'"')+
  act('delete','trash','','class="co-del" data-id="'+q.id+'" title="'+(lock?'Já enviada: reabra a questão para poder excluir':'Excluir a questão')+'" aria-label="Excluir'+named+'"'+(lock?' disabled':''));
}
function questionsView(){
 const m=buildMatrix(here()),list=mine();
 return '<section class="co-card"><div class="co-scroll"><table class="co-table co-mine"><thead><tr><th>Questão</th><th>Disciplina</th><th>Situação</th><th>Usada em</th><th></th></tr></thead><tbody>'+list.map(q=>{
  const links=m.ix.byQuestion.get(q.id)||[],bad=links.some(l=>m.conflicts.has(l.id)),from=q.originId&&m.ix.questions.get(q.originId);
  return '<tr><td><b>'+esc(q.code||'Nova')+'</b> '+esc(shortText(work.get(q.id)?.content||q.content,90)||'(em branco)')+(from?'<small>cópia de '+esc(from.code||'outra questão')+(q.hash&&q.hash===from.hash?' – ainda idêntica: segue as regras da original':'')+'</small>':'')+'</td><td>'+esc(q.discipline||requestsHere().find(r=>r.disciplineId===q.disciplineId)?.discipline||'')+'</td><td>'+chip(bad?'conflict':q.status)+'</td><td>'+(links.map(l=>esc(shortExam(m.ix.exams.get(l.examId)))).join(', ')||'<span class="co-none">—</span>')+'</td><td class="co-actions">'+rowTools(q)+'</td></tr>';}).join('')+'</tbody></table></div></section>';
}
// No celular não há clique, Ctrl+V nem painel ao lado.
const forPhone=t=>matchMedia('(max-width:920px)').matches?t.replaceAll('Clique','Toque').replaceAll('clique','toque').replace('cole com Ctrl+V, arraste para a folha ou use','use').replace('No painel da direita','Em <b>Vinculação da questão</b>, abaixo da folha').replace('ao lado da folha','acima da folha'):t;
function helpView(){
 return forPhone('<section class="co-card co-help"><h2>Como escrever</h2><ul><li>Clique na folha e escreva: ela mostra a questão como sai na prova. Para marcar a resposta correta, clique na letra da alternativa.</li><li>Na aba <b>Formatação</b> estão negrito, subscrito, símbolos, alinhamento e equação. Na aba <b>Inserir</b>, imagem, tabela, equação centralizada e texto de apoio.</li><li>Equações: clique em <b>Equação</b> e monte com os botões. Para mudar uma equação, clique nela.</li><li>Imagens: cole com Ctrl+V, arraste para a folha ou use <b>Inserir → Imagem</b>. Clique na imagem para cortar, mudar o tamanho ou alinhar.</li><li>Questão pronta em outro lugar: cole na folha em branco. A Prancheta separa o enunciado, as alternativas <code>A)</code> <code>B)</code> <code>C)</code> e o <code>Gabarito: B</code>. Se colar várias questões numeradas, ela cria uma para cada.</li><li><b>Colar ou editar como texto</b> abre a mesma questão em texto simples, ao lado da folha.</li></ul><h2>Do rascunho à prova</h2><ol><li>Escreva a questão. Ela é salva sozinha.</li><li>No painel da direita, clique em <b>Atribuir</b> nas turmas em que ela será usada.</li><li>Clique em <b>Finalizar e vincular</b> para enviar à revisão. Se algo precisar mudar, ela volta para você com a observação do organizador.</li></ol>')+rulesHtml()+'</section>';
}

// ---------- Ações ----------
const go=(v)=>{view=v;say('');render();};
async function onAct(el){
 studio?.flush();
 const a=el.dataset.act,w=current();
 if(a==='view'){if(el.dataset.view==='bank')bank=null;go(el.dataset.view);}
 else if(a==='old'){try{sessionStorage.setItem('prancheta.avulsos','1');}catch{}location.reload();}
 else if(a==='side'){side=el.dataset.side;if(side==='link')target='';else if(bank)bank=bank.error?null:bank;paintSide();drawBankPaper();}
 else if(a==='prev'||a==='next'){const l=mine(),i=l.findIndex(q=>q.id===currentId)+(a==='next'?1:-1);if(l[i]){saveAll().catch(()=>{});open(l[i].id);say('');render();}}
 else if(a==='new'||a==='request-new'){
  const r=data.requests.find(x=>x.id===el.dataset.r);saveAll().catch(()=>{});
  const blank=mine().find(q=>!q.version&&isBlank(work.get(q.id)?.content||blankContent()));
  if(blank){currentId=blank.id;if(r){current().disciplineId=r.disciplineId;fitType(current(),typeFor(r.disciplineId,r));}}else newQuestion(r?.disciplineId,null,r);
  target=r?.id||'';side='link';go('edit');studio.focus();
 }
 else if(a==='open'){open(el.dataset.id);go('edit');}
 else if(a==='request-bank'){const r=data.requests.find(x=>x.id===el.dataset.r);target=r.id;bank=null;const open_=mine().find(q=>q.disciplineId===r.disciplineId);if(open_)open(open_.id);else newQuestion(r.disciplineId,null,r);side='bank';go('edit');}
 else if(a==='kind'){
  const type=el.dataset.kind;if(w.content.type===type||!askedTypes(w.disciplineId).wanted.includes(type))return;
  if(type==='essay'&&w.content.options.some(o=>o.text.trim())&&!confirm('Mudar para dissertativa? As alternativas passam a fazer parte do enunciado.'))return;
  studio.update(c=>typed(type,c));render();
 }
 else if(a==='expected')studio.showAnswer();
 else if(a==='save'){if(!w.content.text.trim())return say('A questão está em branco.','error');touch(w);clearTimeout(saveTimer);saveAll().then(()=>say('Rascunho salvo.','ok'),e=>say(e.message,'error'));}
 else if(a==='link'){const q=el.dataset.q,r=el.dataset.r;if(q===currentId&&!w.content.text.trim())return say('Escreva a questão antes de atribuir.','error');await change(()=>call('collab_link',{p_question:q,p_request:r}),'Questão atribuída.');if(view==='edit'&&side==='bank'){bank=null;paintSide();}}
 else if(a==='unlink')await change(()=>call('collab_unlink',{p_question:el.dataset.q,p_request:el.dataset.r}),'Questão desvinculada.');
 else if(a==='duplicate'||a==='bank-copy'){let id='';if(await change(async()=>{id=await call('collab_duplicate',{p_question:el.dataset.id||w.id,p_simulado:simId});},'')){open(id);side='link';go('edit');say('Cópia criada. Enquanto o conteúdo for o mesmo, ela segue as regras da original: modifique antes de usar em outro lugar.','ok');}}
 else if(a==='delete'){
  // Na lista, a lixeira traz a questão da linha; na folha, vale a que está aberta.
  const before=currentId;if(el.dataset.id)open(el.dataset.id);
  const x=current();if(locked(x)){currentId=before;return;}
  const used=data.links.filter(l=>l.questionId===x.id).length,code=el.dataset.id&&mine().find(q=>q.id===x.id)?.code,after=before===x.id?'':before;
  if(x.content.text.trim()&&!confirm('Excluir '+(code?'a questão '+code:'esta questão')+'?'+(used?'\n\nEla será retirada de '+used+(used===1?' avaliação.':' avaliações.'):'')+'\n\nNão dá para desfazer.')){currentId=before;return;}
  if(!x.version&&!running.has(x.id)){work.delete(x.id);currentId=after;keepLocal();render();}
  else{currentId=before;await change(async()=>{await call('collab_delete',{p_question:x.id});work.delete(x.id);currentId=after;},'Questão excluída.');}
 }
 else if(a==='reopen'){if(w.status==='approved'&&!confirm('Reabrir uma questão aprovada?\n\nEla volta para “Em elaboração” e precisará ser enviada e aprovada de novo.'))return;await change(()=>call('collab_reopen',{p_question:w.id}),'Questão reaberta.');}
 else if(a==='finish'){
  if(trimOptions(w.content)!==w.content)studio.update(trimOptions);
  if(wrongType(w))return say('O pedido é de questão do tipo '+wrongType(w).map(k=>KINDS[k]).join(' ou ')+'.','error');
  const miss=contentProblems(w.content);if(miss.length)return say(miss.join(' '),'error');
  if(!data.links.some(l=>l.questionId===w.id)){side='link';paintSide();get('#co-side').classList.add('flash');setTimeout(()=>get('#co-side')?.classList.remove('flash'),1200);return say('Falta vincular: clique em Atribuir em pelo menos uma turma, no painel da direita.','error');}
  await change(()=>call('collab_send',{p_question:w.id}),'Questão enviada para revisão.');
 }
 else if(a==='take-server'){w.dirty=false;w.conflict=false;w.error='';await refresh();}
 else if(a==='keep-mine'){await load();const q=data.questions.find(x=>x.id===w.id);if(q){w.version=q.version;w.conflict=false;w.error='';if(locked(w)){say('A questão já foi enviada ou aprovada. Reabra para editar.','error');w.dirty=false;return render();}w.dirty=true;saveAll().catch(()=>{});render();}}
 else if(a==='bank-pick'){bankPick=bankPick===el.dataset.id?'':el.dataset.id;paintBank();}
}
function onChange(e){
 studio?.flush();
 const t=e.target,w=current();
 if(t.dataset.act==='sim'){saveAll().catch(()=>{});simId=t.value;currentId='';bank=null;target='';render();return;}
 if(t.dataset.act==='bank-discipline'){bank={discipline:t.value,list:null};loadBank0(t.value);return;}
 if(t.dataset.bank&&t.dataset.bank!=='q'){bankFilter[t.dataset.bank]=t.value;paintBank();return;}
 const k=t.dataset.meta;if(!k||!w)return;
 if(k==='answer'){studio.update(c=>setAnswer(c,t.value===''?-1:Number(t.value)));return;}
 if(k==='discipline'){
  if(data.links.some(l=>l.questionId===w.id)){say('Desvincule a questão das turmas antes de mudar a disciplina.','error');t.value=w.disciplineId;return;}
  w.disciplineId=t.value;bank=null;fitType(w);touch(w);render();return;
 }
 const v=k==='shuffle'?t.checked:k==='difficulty'?Number(t.value):t.value.trim();
 studio.update(c=>({...c,[k]:v}));
}
const loadBank0=d=>{bank=null;loadBank(d);render();};
function dragSplit(e){
 const s=e.target.closest('[data-split]');if(!s)return;
 e.preventDefault();const box=s.parentElement,r=box.getBoundingClientRect();
 document.body.classList.add('co-dragging');
 const move=x=>{
  prefs.right=Math.round(Math.max(280,Math.min(560,r.right-x)));
  box.style.setProperty('--right',prefs.right+'px');
 };
 const on=ev=>move(ev.clientX),off=()=>{document.body.classList.remove('co-dragging');removeEventListener('pointermove',on);removeEventListener('pointerup',off);keepPrefs();};
 addEventListener('pointermove',on);addEventListener('pointerup',off);
}
// old: há também pedidos avulsos no mesmo link.
export async function startPortal(host,key,first,{old=false}={}){
 startUnderline({roots:'.qe-sheet,.sheet',skip:'.question-heading,.q-heading,.lines,.answer-card,small'});
 token=key;app=host;hasOldRequests=old;document.title='Questões – Prancheta';
 data=first;simId=(data.simulados.find(s=>coverage(buildMatrix({...data,exams:data.exams,requests:data.requests.filter(r=>r.simuladoId===s.id),links:data.links.filter(l=>l.simuladoId===s.id),questions:data.questions}).cells).pending)||data.simulados[0])?.id||'';
 for(const w of await readLocal()){
  const q=data.questions.find(x=>x.id===w.id);
  if(w.version&&(!q||locked(q)))continue;
  work.set(w.id,{...w,conflict:Boolean(q&&q.version!==w.version),error:''});
 }
 app.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(b)onAct(b);});
 app.addEventListener('change',onChange);
 app.addEventListener('input',e=>{if(e.target.dataset.bank==='q'){bankFilter.q=e.target.value;paintBank();}});
 app.addEventListener('toggle',e=>{const s=e.target.dataset?.shift;if(s&&e.target.isConnected)e.target.open?closedGroups.delete(s):closedGroups.add(s);},true);
 app.addEventListener('pointerdown',dragSplit);
 app.addEventListener('keydown',e=>{const s=e.target.dataset?.split;if(!s||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const d=e.key==='ArrowRight'?1:-1;prefs.right=Math.max(280,Math.min(560,prefs.right-d*20));const b=e.target.parentElement;b.style.setProperty('--right',prefs.right+'px');keepPrefs();});
 watchVersion(()=>{studio?.flush();return saveAll();});
 addEventListener('beforeunload',e=>{studio?.flush();if([...work.values()].some(w=>w.dirty&&w.content.text.trim()))e.preventDefault();});
 // Volta da internet ou da janela: grava o que faltou e busca novidades (sem mexer em quem está digitando).
 const sync=()=>{if(document.visibilityState!=='visible'||busy)return;saveAll().then(async()=>{const typing=listOpen()||app.contains(document.activeElement)&&/^(TEXTAREA|INPUT|SELECT|IFRAME)$/.test(document.activeElement.tagName);if([...work.values()].some(w=>w.dirty&&w.content.text.trim()))return;const before=JSON.stringify([data.requests,data.links,data.questions.map(q=>[q.id,q.version,q.status,q.note])]);await load();if(JSON.stringify([data.requests,data.links,data.questions.map(q=>[q.id,q.version,q.status,q.note])])===before)return;if(typing){paintSide();paintProgress();}else render();}).catch(()=>{});};
 addEventListener('online',sync);addEventListener('focus',sync);setInterval(sync,45000);
 render();
 if([...work.values()].some(w=>w.dirty))saveAll().catch(()=>{});
}
