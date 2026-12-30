// Gaveta sobre a matriz: ver, editar, comparar e escolher questões sem sair do lugar.
import {dayOf} from '../clock.js';
import {S,act,actIcon,api,catalog,change,dateBR,esc,icon,opt,paint,say,when} from './sim-state.js';
import {paintPreviews} from './sim-matrix.js';
import {examName,indexData,linkProblem,requestType} from '../linking.js';
import {SHOW} from '../features.js';
import {DIFFICULTY,KINDS,LETTERS,answerOf,blankContent,contentProblems,fromEditorQuestion,changeType,levelName,setAnswer,shortText,trimOptions} from '../question-text.js';
import {MATCHING_MODEL,cleanContent,paintPreview} from '../question-editor.js';
import {createStudio} from '../question-studio.js';
import {store} from './core.js';

let editor=null;
// flush: o que acabou de ser digitado no editor embutido ainda pode não ter chegado aqui.
export const drawerDirty=()=>{if(S.drawer?.kind==='edit')editor?.flush();return Boolean(S.drawer?.dirty);};
export function openDrawer(d){if(drawerDirty()&&!confirm('Descartar as alterações da questão aberta?'))return false;S.drawer=d;paint.drawer();return true;}
export function closeDrawer(){if(drawerDirty()&&!confirm('Descartar as alterações desta questão?'))return;S.drawer=null;paint.drawer();}
const find=id=>S.m?.ix.questions.get(id)||S.bank?.list?.find(q=>q.id===id);
const shell=(title,body,foot='')=>'<div class="sa-drawer-head"><h2>'+title+'</h2>'+act('close-drawer','close','','aria-label="Fechar" title="Fechar"')+'</div><p class="sa-drawer-note" role="status" hidden></p><div class="sa-drawer-body">'+body+'</div>'+(foot?'<div class="sa-drawer-foot">'+foot+'</div>':'');
export function drawerNote(text){const n=document.querySelector('.sa-drawer-note');if(n){n.textContent=text;n.hidden=!text;}else say(text,'error');}

// ---------- Editar ou criar ----------
export function editQuestion(id){const q=find(id);if(q)openDrawer({kind:'edit',id,version:q.version,content:q.content,status:q.status,code:q.code||'Questão do banco',discipline:q.disciplineId});}
export const newQuestion=(discipline,requestId='')=>openDrawer({kind:'edit',id:null,content:changeType(blankContent(),requestType(S.m?.ix.requests.get(requestId))||'multiple_choice',MATCHING_MODEL),discipline,requestId,code:'Nova questão'});
function editHtml(d){
 const c=d.content,links=d.id?(S.m?.ix.byQuestion.get(d.id)||[]).map(l=>examName(S.m.ix.exams.get(l.examId))):[],name=catalog().disciplines.find(x=>x.id===d.discipline)?.name||find(d.id)?.discipline||'';
 return shell((d.id?'Editar ':'')+esc(d.code)+' <small>'+esc(name)+'</small>',
  (links.length?'<p class="sa-alert">'+icon('diagram')+'<span>A mudança vale para '+(links.length>1?'todas as avaliações em aberto que usam esta questão: ':'')+esc(links.join(', '))+'.'+(d.status==='approved'?' Como ela já estava aprovada, volta para revisão.':'')+'</span></p>':d.id?'':'<p class="hint">A questão entra no banco compartilhado já aprovada'+(d.requestId?' e é atribuída a esta solicitação':'')+'.</p>')+
  '<div class="sa-fields wide q"><label>Tipo<select data-qm="type">'+Object.entries(KINDS).map(([k,n])=>opt(k,n,c.type)).join('')+'</select></label><label>Conteúdo<input data-qm="topic" maxlength="120" value="'+esc(c.topic||'')+'"></label>'+(SHOW.level?'<label>Dificuldade<select data-qm="difficulty">'+DIFFICULTY.map((n,i)=>opt(i+1,n,c.difficulty||3)).join('')+'</select></label>':'')+'<label>Gabarito<select data-qm="answer" id="sa-answer"></select></label></div>'+
  '<div class="sa-edit" id="sa-editor"></div>',
  act('close-drawer',null,'Cancelar')+act('save-question','save',d.id?'Salvar questão':d.requestId?'Criar e atribuir':'Guardar no banco','class="primary"'));
}
function answers(){const s=document.querySelector('#sa-answer'),c=S.drawer.content;if(!s)return;s.closest('label').hidden=c.type==='essay';s.innerHTML=opt('','—',answerOf(c)??'')+(c.options||[]).map((_,i)=>opt(i,c.type==='true_false'?['Verdadeiro','Falso'][i]:LETTERS[i],answerOf(c)??'')).join('');}
function mountEditor(root){
 const d=S.drawer;
 editor=createStudio({onError:drawerNote,onChange(c){if(S.drawer!==d)return;d.content=c;d.dirty=true;answers();}});
 editor.mount(root.querySelector('#sa-editor'));editor.set(d.content);answers();
}
export function drawerInput(t){
 const k=t.dataset.qm;if(!k||!editor)return;
 if(k==='answer')editor.update(c=>setAnswer(c,t.value===''?-1:Number(t.value)));
 else if(k==='type')editor.update(c=>changeType(c,t.value,MATCHING_MODEL));
 else editor.update(c=>({...c,[k]:k==='difficulty'?Number(t.value):t.value.trim()}));
}
export async function saveQuestion(){
 if(editor&&trimOptions(editor.content)!==editor.content)editor.update(trimOptions);
 const d=S.drawer,miss=contentProblems(d.content);
 if(miss.length&&(!d.id||['sent','approved'].includes(d.status)))return drawerNote(miss.join(' '));
 const content=cleanContent(d.content);let made='';
 const ok=await change(async()=>{
  if(d.id)return api('sim_edit',{p_question:d.id,p_version:d.version,p_content:content});
  const name=catalog().disciplines.find(x=>x.id===d.discipline)?.name||S.data?.requests.find(r=>r.disciplineId===d.discipline)?.discipline;
  if(!name)throw Error('Escolha a disciplina.');
  made=await api('sim_bank_add',{p_discipline_id:d.discipline,p_discipline:name,p_author:'',p_content:content});
  if(d.requestId)await api('sim_link',{p_question:made,p_request:d.requestId});
 },d.id?(d.status==='approved'?'Questão alterada. Ela voltou para revisão.':'Questão alterada.'):d.requestId?'Questão criada e atribuída.':'Questão guardada no banco compartilhado.');
 if(ok){S.drawer=null;S.bank=null;paint.all();return;}
 // A questão nova pode ter sido criada e só a atribuição falhar: não cria outra ao tentar de novo.
 if(made){S.drawer=null;S.bank=null;paint.drawer();say('A questão foi guardada no banco, mas não pôde ser atribuída: '+(S.lastError?.message||''),'error');return;}
 drawerNote(S.lastError?.status===409?'Esta questão foi alterada por outra pessoa enquanto você editava. Copie o seu texto, feche e abra de novo.':S.lastError?.message||'Não foi possível salvar.');
}
// ---------- Ver, versões e comparar ----------
export async function viewQuestion(id){
 if(!openDrawer({kind:'view',id,versions:null}))return;
 const d=S.drawer;
 try{d.versions=await api('sim_versions_of',{p_question:id});}catch(e){d.versions=[];}
 if(S.drawer===d)paint.drawer();
}
function viewHtml(d){
 const q=find(d.id);if(!q)return shell('Questão','<p class="hint">Questão não encontrada.</p>');
 return shell(esc(q.code||'Questão do banco')+' <small>'+esc(q.discipline)+'</small>','<div class="sa-view"><div class="sa-paper big" id="sa-big"></div><aside><h3>Versões</h3>'+(d.versions===null?'<p class="hint">Carregando…</p>':'<ul class="sa-list">'+[{version:q.version,reason:'Versão atual',at:q.updatedAt,by:q.author,now:true},...d.versions].map((v,i)=>'<li><button type="button" class="sa-version" data-sa="version" data-i="'+(i-1)+'" aria-pressed="'+((d.at??-1)===i-1)+'"><b>'+esc(v.reason||'Versão '+v.version)+'</b><small>versão '+v.version+' · '+esc(v.by||'')+' · '+when(v.at)+'</small></button></li>').join('')+'</ul>')+'</aside></div>',actIcon('edit','pencil','Editar','data-q="'+q.id+'"','Editar a questão')+act('close-drawer',null,'Fechar'));
}
function compareHtml(d){
 const a=find(d.a),b=find(d.b),box=q=>'<div><h3>'+q.code+' <small>'+esc(q.author||'')+'</small></h3><small>'+esc((S.m.ix.byQuestion.get(q.id)||[]).map(l=>examName(S.m.ix.exams.get(l.examId))).join(', '))+'</small><div class="sa-paper big" data-preview="'+q.id+'" data-zoom="70"></div></div>';
 if(!a||!b)return shell('Comparar','<p class="hint">Questão não encontrada.</p>');
 const okOne=[b,a].find(q=>['sent','approved'].includes(q.status));
 return shell('Questões parecidas','<p class="sa-alert">'+icon('warning')+'<span>Elas estão em avaliações que não podem repetir questões. Se forem a mesma questão com pequenas mudanças, desvincule uma delas ou peça ajuste.</span></p><div class="sa-compare">'+box(a)+box(b)+'</div>',act('close-drawer',null,'Fechar')+(okOne?act('distinct','check','São diferentes, pode manter','class="primary" data-q="'+okOne.id+'" data-status="'+okOne.status+'"'):''));
}
// ---------- Escolher questão para uma solicitação ----------
export function pickQuestion(requestId,replace=''){
 const r=S.m.ix.requests.get(requestId);if(!openDrawer({kind:'pick',requestId,replace,q:'',topic:'',level:'',type:'',use:'',list:null}))return;
 const d=S.drawer;
 api('sim_bank',{p_discipline:r.disciplineId}).then(l=>{d.list=l;},e=>{d.list=[];d.error=e.message;}).then(()=>{if(S.drawer===d)paint.drawer();});
}
export const plainText=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const matches=(q,f)=>(!f.q||plainText(f.q).split(/\s+/).every(w=>plainText([q.code,q.content?.statement,q.content?.topic,q.author,...(q.content?.options||[]).map(o=>o.text)].join(' ')).includes(w)))&&(!f.topic||q.content?.topic===f.topic)&&(!f.level||String(q.content?.difficulty)===f.level)&&(!f.type||q.content?.type===f.type);
function candidates(d){
 const r=S.m.ix.requests.get(d.requestId),here=S.data.questions.filter(q=>q.disciplineId===r.disciplineId&&q.hash&&q.id!==d.replace),known=new Set(here.map(q=>q.id));
 const own=(store.data.bank||[]).map(q=>({own:q}));
 return {r,here,bank:(d.list||[]).filter(q=>!known.has(q.id)&&q.id!==d.replace),own};
}
const filters=(d,list)=>{const topics=[...new Set(list.map(q=>q.content?.topic).filter(Boolean))].sort();return '<div class="sa-filter-row"><label class="grow">Buscar<input type="search" data-pf="q" value="'+esc(d.q)+'" placeholder="Texto, conteúdo ou professor"></label><label>Conteúdo<select data-pf="topic">'+opt('','Todos',d.topic)+topics.map(t=>opt(t,t,d.topic)).join('')+'</select></label>'+(SHOW.level?'<label>Dificuldade<select data-pf="level">'+opt('','Todas',d.level)+DIFFICULTY.map((n,i)=>opt(i+1,n,d.level)).join('')+'</select></label>':'')+'<label>Tipo<select data-pf="type">'+opt('','Todos',d.type)+Object.entries(KINDS).map(([k,n])=>opt(k,n,d.type)).join('')+'</select></label><label>Utilização<select data-pf="use">'+opt('','Todas',d.use)+opt('new','Nunca usada',d.use)+opt('used','Já usada',d.use)+'</select></label></div>';};
export function pickList(d=S.drawer){
 const {r,here,bank,own}=candidates(d);
 // Ao substituir, a questão atual sai antes de conferir as regras.
 const ix=d.replace?indexData({...S.data,links:S.data.links.filter(l=>!(l.questionId===d.replace&&l.requestId===r.id))}):S.m.ix;
 const used=q=>q.usage?q.usage.length:(S.m.ix.byQuestion.get(q.id)||[]).length,ok=q=>matches(q,d)&&(!d.use||(d.use==='new')===!used(q));
 const row=q=>{const why=linkProblem(ix,q,r),on=d.pick===q.id;return '<li class="'+(on?'on':'')+(why?' off':'')+'"><button type="button" class="sa-pick" data-sa="pick-open" data-q="'+q.id+'" aria-expanded="'+on+'"><b>'+(q.code?q.code+' · ':'')+esc(shortText(q.content,130))+'</b><small>'+esc([KINDS[q.content?.type],q.content?.topic,levelName(q.content),q.author].filter(Boolean).join(' · '))+' · '+(used(q)?'usada '+used(q)+'×':'nunca usada')+(q.usage?.[0]?' (última: '+esc(q.usage[0].simulado)+', '+dateBR(dayOf(q.usage[0].at))+')':'')+'</small>'+(why?'<small class="why">'+icon('close')+esc(why)+'</small>':'')+'</button>'+(on?'<div class="sa-paper" data-preview="'+q.id+'" data-zoom="62"></div>':'')+act('use',why?'close':'check',d.replace?'Substituir por esta':'Usar esta','data-q="'+q.id+'"'+(why?' disabled title="'+esc(why)+'"':' class="primary"'))+'</li>';};
 const part=(title,l,none)=>'<h3>'+title+' <small>'+l.length+'</small></h3>'+(l.length?'<ul class="sa-picks">'+l.slice(0,60).map(row).join('')+'</ul>':'<p class="hint">'+none+'</p>');
 const mineList=own.filter(x=>!d.q||plainText(JSON.stringify(x.own.statement)).includes(plainText(d.q))).slice(0,40);
 return part('Neste simulado',here.filter(ok),'Nenhuma questão desta disciplina.')+(d.list?part('Banco compartilhado',bank.filter(ok),d.error?esc(d.error):'Nenhuma questão encontrada.'):'<p class="hint">Carregando o banco…</p>')+
  '<details class="sa-log"'+(d.ownOpen?' open':'')+'><summary>Banco do editor ('+own.length+')</summary><p class="hint">Questões guardadas no seu editor. Ao usar, uma cópia vai para o banco compartilhado como '+esc(r.discipline)+'.</p><ul class="sa-picks">'+mineList.map(x=>{const c=ownContent(x.own);return '<li><div class="sa-pick"><b>'+esc(c?shortText(c,130):'(questão com elementos que só existem no editor)')+'</b>'+(c?'':'<small class="why">Tem circuito, gráfico, subitens ou mais de uma resposta: insira direto na prova.</small>')+'</div>'+act('use-own','check','Usar esta','data-id="'+esc(x.own.id)+'"'+(c?'':' disabled'))+'</li>';}).join('')+'</ul></details>';
}
export const ownContent=q=>{const c=fromEditorQuestion(q,store.data.assets);return c&&!contentProblems(c).length?c:null;};
function pickHtml(d){
 const {r,here,bank}=candidates(d),e=S.m.ix.exams.get(r.examId),old=d.replace&&find(d.replace);
 return shell((old?'Substituir '+old.code:'Buscar no banco')+' <small>'+esc(r.discipline)+' · '+esc(examName(e))+'</small>',filters(d,[...here,...bank])+'<div id="sa-picks">'+pickList(d)+'</div>',act('close-drawer',null,'Cancelar')+act('new-question','plus','Escrever nova questão','data-r="'+r.id+'"'));
}
export function drawerFilter(t){const d=S.drawer;d[t.dataset.pf]=t.value;const box=document.querySelector('#sa-picks');box.innerHTML=pickList(d);paintPreviews(box,find);}
export function useQuestion(id){const d=S.drawer;return done(change(()=>api('sim_link',{p_question:id,p_request:d.requestId,p_replace:d.replace||null}),d.replace?'Questão substituída.':'Questão atribuída.'),id);}
export function useOwn(id){
 const d=S.drawer,q=(store.data.bank||[]).find(x=>x.id===id),c=ownContent(q),r=S.m.ix.requests.get(d.requestId);let made='';
 return done(change(async()=>{made=await api('sim_bank_add',{p_discipline_id:r.disciplineId,p_discipline:r.discipline,p_author:q.author||'',p_content:c});await api('sim_link',{p_question:made,p_request:r.id,p_replace:d.replace||null});},'Questão atribuída.'));
}
async function done(job,id){if(await job){S.drawer=null;if(id&&S.sel)S.sel.questionId=id;paint.all();}else drawerNote(S.lastError?.message||'Não foi possível atribuir.');}

export function paintDrawer(root){
 if(S.drawer?.kind==='edit')editor?.flush();
 const d=S.drawer;root.hidden=!d;if(!d){root.innerHTML='';editor=null;return;}
 const top=root.querySelector('.sa-drawer-body')?.scrollTop||0;
 root.innerHTML={edit:editHtml,view:viewHtml,compare:compareHtml,pick:pickHtml}[d.kind](d);
 root.querySelector('.sa-drawer-body').scrollTop=top;
 if(d.kind==='edit')mountEditor(root);
 if(d.kind==='view'){const q=find(d.id),v=d.versions?.[d.at??-1];if(q)paintPreview(root.querySelector('#sa-big'),(v||q).content,{zoom:90,answer:true});}
 paintPreviews(root,find);
}
