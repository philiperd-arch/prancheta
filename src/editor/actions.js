// Formulários e botões: o que cada data-action faz.
import {deviceText} from './touch-text.js';
import {itemLabel} from './reorder.js';
import {printSheet} from './batch-print.js';
import {app,button,client,dialog,doc,get,item,nobody,pages,store,ui} from './core.js';
import {block,blockTypes,id,option,question,types} from '../models.js';
import {documentTypes} from '../header.js';
import {esc} from '../render.js';
import {input,label,select} from '../fields.js';
import {distribute,letters} from '../services.js';
import {checkMargins,marginPresets} from '../margins.js';
import {fromEditor} from '../richtext.js';
import {answerKey,versions} from '../transfer.js';
import {editedQuestion,reviewOf,sentQuestions} from '../requests.js';
import {disciplinesFor,newId} from '../simulado.js';
import {checkDocument} from '../check.js';
import {paintAccount,paintGate,paintStatus,showAccount,toggleSaveDetails} from './account.js';
import {baseTypes,goSheet,move,mutate,previewZoom,render,setPreviewFit,show,togglePreview,withPages} from './sheet.js';
import {paintOutline} from './outline.js';
import {isRich} from './rich-field.js';
import {categoryRow,nextCategoryColor,openCategories,saveCategories} from './categories.js';
import {changeQuestionType,inspector} from './inspector.js';
import {distributeForm,exportDocument,importFile,keyForm,statsView,versionsForm} from './document-tools.js';
import {closeMarginMenu,marginsForm,openMarginMenu} from './margin-menu.js';
import {askTrash,openTrash,plain,restoreTrash,showTrash,trashTitle} from './trash.js';
import {organizeForm,organizeQuestions} from './organize-dialog.js';
import {insertImages} from './insert-image.js';
import {canInline,finishInline,startInline} from './inline-edit.js';
import {headerSelected,mutateItem,selectHeader,selectItem} from './selection.js';
import {bankText,insertFromBank,paintBank,showBank} from './bank.js';
import {spellAction} from './spell-check.js';
import {doReplaceAll,goToItem,paintFindResults,showCheck,showFind} from './check-find.js';
import {cancelRequest,cancelMarked} from './request-cancel.js';
import {answerRecovery,clearRow,copyToClipboard,createRequestFrom,editRequest,importKeys,inviteRenew,inviteRevoke,markInviteSent,openRow,paintReview,moveAllRows,stepRow,paintSum,reqCache,requestRow,reviewCache,saveReview,showCorrectionMail,showInviteMail,showRequestForm,showRequestReview,showRequests} from './requests-dialog.js';
import {askAgain,dropUnmet} from './unmet.js';
import {catalog,catalogAction,showCatalog,importBatch,paintPlanForm,planDraft,plural,resumePlanForm,savePlan,showImportBatch,showPlanForm,suggestAll} from './exam-plan.js';
import {sendAll,startCentralSend,extendLink,saveWaitingDue,pickTab} from './invite-center.js';
import {addPastedQuestions,showPaste} from './paste-dialog.js';
import {addComment,mutateComments} from './comments.js';
import {restoreVersion,showHistory} from './history.js';
import {MANY,docList,docName,importFinalAssessment,newDocumentForm,paintStart} from './document-list.js';
import {addAnswerCard,addCover} from './answer-card.js';
import {copyCard,sendCurrent} from './invite-view.js';
import {mailSetupAction} from './auto-mail.js';
import {mode,phone,setMode,setZoom,toggleView,view,zoomNow,zoomToWidth} from './view.js';
import {documentFrom,insertAt,makeModel,modelsOf,oneColumn} from '../document-models.js';
import {openProp} from './inspector.js';
import {EMBED} from '../embed.js';



// Liga os eventos desta parte. O main.js chama na ordem certa: ela decide qual tecla ou clique é tratado primeiro.
export function initActions(){
 app.addEventListener('input',e=>{
  const field=e.target;
  const rich=isRich(field);
  const form=rich?field.closest('form'):field.form;
  const name=rich?field.dataset.name:field.name;
  if(form?.id!=='properties'||!name)return;
  const invalid=form.querySelector(':invalid');
  const message=form.querySelector('[role="status"]');
  message.hidden=!invalid;
  message.textContent=invalid?.validationMessage??'';
  if(!rich&&!field.validity.valid)return;
  const value=rich?fromEditor(field.innerHTML):field.type==='number'?(field.value===''?null:field.valueAsNumber):field.value;
  if(name==='categoryId'&&value==='__new'){
   field.value=item()?.categoryId||'';
   openCategories({assignTo:ui.selected,addNew:true});
   return;
  }
  if(name==='optionCount'){
   const q=item(),n=Number(value);
   const filled=q.options.slice(n).filter(o=>(o.content||[]).some(b=>b.type!=='text'||plain(b.content)));
   if(filled.length&&!confirm('Com '+n+' alternativas, '+(filled.length===1?'1 alternativa preenchida será apagada':filled.length+' alternativas preenchidas serão apagadas')+' (as últimas da lista).\n\nContinuar? Dá para desfazer com Ctrl+Z.')){field.value=String(q.options.length);return;}
  }
  const correct=name==='correct'?new FormData(field.form).getAll('correct'):null;
  store.change(state=>{
   const d=state.docs.find(d=>d.id===state.active);
   // Aba Avaliação ou Página: muda a avaliação, mesmo com uma questão selecionada.
   const q=form.dataset.scope==='doc'?null:d.items.find(i=>i.id===ui.selected);
   if(!q){
    if(['showDiscipline','showTeacher','showScore','showGradeLabel','showQuestionPoints','categoryLegend'].includes(name)){d[name]=field.type==='checkbox'?field.checked:value==='1';return;}
    if(name==='docType'){const preset=documentTypes.find(t=>t[0]===value);if(preset){d.docType=value;Object.assign(d,preset[2]);}return;}
    d[name]=name==='columns'?Number(value):typeof value==='string'?value.trim():value;
    if(name==='title'&&!d.title)d.title='Nova avaliação';
    return;
   }
   if(name==='blockSpan'){
    q.layout??={};
    if(value==='auto')delete q.layout.span;
    else q.layout.span=value==='full';
    if(q.kind==='question')q.updatedAt=new Date().toISOString();
    return;
   }
   if(q.kind!=='question'){
    if(name==='content')q.content=value;
    else if(name==='hyphenate')q.hyphenate=field.checked;
    else if(name==='cardColumns'){if(value==='auto')delete q.cardColumns;else q.cardColumns=Number(value);}
    else if(name==='textAlign'){if(value==='left')delete q.textAlign;else q.textAlign=value;}
    else q[name]=value;
    return;
   }
   if(name==='categoryId'){if(value)q.categoryId=value;else delete q.categoryId;}
   else if(name==='hyphenate')q.hyphenate=field.checked;
   else if(name==='textAlign'){if(value==='justify')delete q.textAlign;else q.textAlign=value;}
   else if(name==='hidePoints'){if(value==='1')q.hidePoints=true;else delete q.hidePoints;}
   else if(name==='pointsLocked'){if(field.type==='checkbox'?field.checked:value==='1')q.pointsLocked=true;else delete q.pointsLocked;}
   else if(name==='keepTogether'){q.layout??={};q.layout.keepTogether=field.type==='checkbox'?field.checked:value!=='0';if(value==='columns')q.layout.splitColumns=true;else delete q.layout.splitColumns;}
   else if(name==='optionCount'){
    const n=Math.max(2,Math.min(8,Number(value)||4));
    while(q.options.length<n)q.options.push(option(''));
    const gone=q.options.splice(n).map(o=>o.id);
    q.answer.correctOptionIds=q.answer.correctOptionIds.filter(x=>!gone.includes(x));
   }
   else if(name==='optionOrder'){q.layout??={};if(value==='row')q.layout.order='row';else delete q.layout.order;}
   else if(name==='optionColumns'){q.layout??={};if(value==='1')delete q.layout.columns;else q.layout.columns=value==='auto'?'auto':Number(value);}
   else if(name==='type')changeQuestionType(q,value);
   else if(name==='correct')q.answer.correctOptionIds=correct;
   else if(name==='explanation')q.answer.explanation=value;
   else if(name.startsWith('statementAlt'))q.statement[Number(name.slice(12))].alt=value;
   else if(name.startsWith('statementWidth'))q.statement[Number(name.slice(14))].widthPercent=value;
   else if(name.startsWith('statement'))q.statement[Number(name.slice(9))].content=value;
   else if(name.startsWith('subitem')){
    const [,property,index]=/^subitem(Text|Points|Lines)(\d+)$/.exec(name);
    q.subitems[Number(index)][{Text:'content',Points:'points',Lines:'lines'}[property]]=value;
   }
   else if(name.startsWith('option')){
    const {content}=q.options[Number(name.slice(6))];
    if(!content.length)content.push(block());
    content[0].content=value;
   }else q[name]=value;
   q.updatedAt=new Date().toISOString();
  });
  render({preserveInspector:!['showDiscipline','showTeacher','showScore','showGradeLabel','showQuestionPoints','docType'].includes(name)&&name!=='optionCount'&&name!=='optionColumns'&&name!=='type'&&name!=='categoryId'&&name!=='cardColumns'&&name!=='correct'});
  if(!rich&&!field.isConnected)get('#properties [name="'+name+'"]'+(field.type==='radio'||field.type==='checkbox'?'[value="'+CSS.escape(field.value)+'"]':''))?.focus({preventScroll:true});
 });
 app.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='paste-form'){addPastedQuestions(e.target);return;}
  if(e.target.id==='request-form'){createRequestFrom(e.target);return;}
  if(e.target.id==='batch-form'){e.preventDefault();importBatch(e.target);return;}
  if(e.target.id==='find-form'){paintFindResults();return;}
  if(e.target.id==='table-form'){
   const index=Number(e.target.dataset.index),value=new FormData(e.target).get('table');
   dialog.close();
   mutateItem(q=>{if(q.statement[index])q.statement[index].content=value;},null);
   return;
  }
  if(e.target.id==='login-form'){
   const form=e.target,data=new FormData(form),warn=form.querySelector('.warning'),submit=form.querySelector('button.primary');
   submit.disabled=true;warn.textContent='Entrando…';
   client.signIn(data.get('email'),data.get('password')).then(async()=>{
    await ui.sync.reset();
    paintAccount();dialog.close();
    await ui.sync.run();dispatchEvent(new Event('prancheta-login'));
   },error=>{warn.textContent=error.message;submit.disabled=false;});
   return;
  }
  if(e.target.id==='create-document'){
   const data=new FormData(e.target);
   if(data.get('from')===MANY){import('./sim-area.js').then(m=>m.openArea(data.get('title').trim()));return;}
   const next=documentFrom(data.get('from'),data.get('title').trim()||'Nova avaliação',store.data);
   ui.selected=null;ui.preview=false;
   mutate((_,s)=>{s.docs.push(next);s.active=next.id;});
   dialog.close();
  }
  const data=new FormData(e.target);
  if(e.target.id==='model-form'){
   const name=data.get('name').trim(),old=modelsOf(store.data).find(m=>m.name.toLowerCase()===name.toLowerCase());
   if(!name||(old&&!confirm('Já existe o modelo “'+old.name+'”. Trocar pelo novo?')))return;
   store.change(s=>{
    const d=s.docs.find(x=>x.id===s.active),model=makeModel(d,{name,withQuestions:data.get('withQuestions')==='1'});
    s.templates=[...s.templates.filter(t=>t.id!==old?.id),model];
   });
   dialog.close();ui.notice='Modelo “'+name+'” salvo. Ele aparece em Arquivo → Novo.';paintStatus();
   return;
  }
  if(e.target.id==='key-form'){
   const key=answerKey(doc(),data.get('commented')==='1');
   ui.selected=null;ui.preview=false;
   mutate((_,s)=>{s.docs.push(key);s.active=key.id;});
   ui.notice='Gabarito criado. A avaliação original continua disponível em Abrir.';paintStatus();
   dialog.close();
  }
  if(e.target.id==='versions-form'){
   const {list,key}=versions(doc(),{count:Number(data.get('count')),seed:String(data.get('seed')).trim(),mixQuestions:data.has('mixQuestions'),mixOptions:data.has('mixOptions')});
   ui.selected=null;ui.preview=false;
   mutate((_,s)=>{s.docs.push(...list,key);s.active=list[0].id;});
   ui.notice=list.length+' versões e o gabarito das versões foram criados. Veja todos em Abrir.';paintStatus();
   dialog.close();
  }
  if(e.target.id==='categories-form'){saveCategories(e.target);return;}
  if(e.target.id==='organize-form'){organizeQuestions(e.target);return;}
  if(e.target.id==='margins-form'){
   const read=name=>Math.round(Number(String(data.get(name)).replace(',','.'))*100)/10;
   const m={top:read('top'),bottom:read('bottom'),left:read('left'),right:read('right'),mirror:data.has('mirror')};
   const error=checkMargins(m,doc().orientation);
   const status=e.target.querySelector('[role="status"]');
   if(error){status.textContent=error;return;}
   mutate((d,st)=>{d.margins=m;st.settings.lastCustomMargins=m;});
   dialog.close();
  }
  if(e.target.id==='distribute-form'){
   const status=e.target.querySelector('[role="status"]');
   try{
    store.change(s=>distribute(s.docs.find(d=>d.id===s.active),data.get('mode'),Number(data.get('step'))));
    render();dialog.close();
   }catch(error){status.textContent=error.message;}
  }
 });
 app.addEventListener('change',async e=>{
  if(e.target.name==='from'&&e.target.form?.id==='create-document')paintStart(e.target.form);
  if(e.target.id==='import-file'&&e.target.files.length){
   const file=e.target.files[0];
   e.target.value='';
   await importFile(file);
   return;
  }
  if(e.target.id!=='question-image-files'||!e.target.files.length)return;
  const files=Array.from(e.target.files);
  e.target.value='';
  const at=ui.pendingImageAt,opt=ui.pendingImageOption;ui.pendingImageAt=null;ui.pendingImageOption=null;
  await insertImages(files,at,opt);
 });
 app.addEventListener('click',e=>{
  if(ui.marginMenuOpen&&!e.target.closest('#margin-menu,#margin-button'))closeMarginMenu();
  const documentField=e.target.closest('[data-document-field]');
  if(documentField&&!ui.preview){
   if(e.target.closest('[data-header-text][contenteditable]'))return;// clique dentro do texto em edição
   if(!headerSelected||ui.selected||ui.propTab!=='doc')selectHeader();// já selecionado: não redesenha o painel (mantém o foco)
   return;
  }
  const control=e.target.closest('[data-action],[data-select],[data-item]');
  if(!control)return;
  const action=control.dataset.action;
  if(!action){
   if(ui.preview)return;
   const picked=control.dataset.select||control.dataset.item,now=Date.now();
   if(ui.inline&&picked===ui.inline.id)return;// clique dentro do texto em edição (o duplo clique é tratado no mousedown)
   selectItem(picked);
   // Clique no painel da esquerda: leva a folha até a questão.
   if(control.dataset.select){
    const go=()=>mode()==='table'?get('#table-view tr[data-q="'+CSS.escape(picked)+'"]')?.scrollIntoView({block:'nearest',behavior:'smooth'}):pages.querySelector('[data-item="'+CSS.escape(picked)+'"]')?.scrollIntoView({block:'start',behavior:'smooth'});
    requestAnimationFrame(go);
   }
   return;
  }
  if(action==='new')show('Nova avaliação',newDocumentForm());
  if(action==='mode')setMode(control.dataset.mode);
  if(action==='save-model')show('Salvar como modelo','<form id="model-form"><p class="hint">Guarda o cabeçalho, as disciplinas, a pontuação, as margens e a diagramação desta avaliação, para começar outras a partir dela.</p>'+
   label('Nome do modelo',input('name',docName(doc()),'text','required maxlength="80" autofocus'))+label('O que guardar',select('withQuestions',[['0','Só a estrutura, sem as questões'],['1','A estrutura e as questões']],'0'))+'<button class="primary">Salvar modelo</button></form>');
  if(action==='model-use')show('Nova avaliação',newDocumentForm('model:'+control.dataset.id));
  if(action==='model-delete'){
   const m=modelsOf(store.data).find(t=>t.id===control.dataset.id);
   if(m&&confirm('Excluir o modelo “'+m.name+'”?\n\nAs avaliações criadas com ele não mudam. '+deviceText('Dá para desfazer com Ctrl+Z.'))){store.change(s=>{s.templates=s.templates.filter(t=>t.id!==m.id);});render();show('Minhas avaliações',docList(),null);}
  }
  if(action==='open')show('Minhas avaliações',docList(),null);
  if(action==='save-details')toggleSaveDetails();
  if(action==='score-details')openProp('doc','Pontuação','target');
  if(action==='edit-title')openProp('doc','Identificação','title');
  if(action.startsWith('view-'))toggleView(action.slice(5));
  if(action==='zoom-fit')zoomToWidth();
  if(action==='zoom-100')setZoom(100);
  if(action==='prop-tab'){ui.propTab=control.dataset.tab;inspector();}
  if(action==='import-final')importFinalAssessment(control);
  if(action==='close')dialog.close();
  if(action==='save')store.persist().catch(()=>{});
  if(action==='import')get('#import-file').click();
  if(action==='account')showAccount();
  if(action==='sync-now')ui.sync?.run();
  if(action==='comment-add')addComment();
  if(action==='comment-resolve'||action==='comment-delete'){
   const cid=control.dataset.id;
   if(action==='comment-delete'&&!confirm('Apagar este comentário?'))return;
   mutateComments(list=>action==='comment-delete'?list.filter(c=>c.id!==cid):list.map(c=>c.id===cid?{...c,resolved:!c.resolved}:c));
  }
  if(action==='history')showHistory();
  if(action==='bank')showBank();
  if(action==='bank-insert')insertFromBank([control.dataset.id]);
  if(action==='bank-insert-selected')insertFromBank([...dialog.querySelectorAll('.bank-list input[type=checkbox]:checked')].map(c=>c.value));
  if(action==='bank-delete'){
   const entry=(store.data.bank||[]).find(q=>q.id===control.dataset.id);
   if(entry&&confirm('Tirar esta questão do banco?\n\n'+bankText(entry).slice(0,120)+'\n\nAs avaliações que já usam a questão não mudam.')){
    store.change(s=>{s.bank=(s.bank||[]).filter(q=>q.id!==entry.id);});
    paintOutline();paintBank();
   }
  }
  if(action==='history-restore'||action==='history-copy')restoreVersion(control.dataset.source,control.dataset.ref,action==='history-copy');
  if(action==='sign-out'&&confirm('Sair da conta?\n\nAs avaliações continuam neste navegador, mas deixam de ser sincronizadas até você entrar de novo.')){
   client.signOut();ui.cloudState='signed-out';ui.sync.reset();paintAccount();paintStatus();paintGate();
  }
  if(action==='export')exportDocument();
  if(action==='print'){
   // Antes de imprimir, avisa se a verificação encontrou erros.
   const errors=checkDocument(doc(),{assets:store.data.assets}).filter(i=>i.level==='error');
   if(errors.length&&!control.dataset.force){showCheck(true);return;}
   dialog.open&&dialog.close();
   withPages(printSheet);
  }
  if(action==='check-doc')showCheck();
  if(action==='find')showFind();
  if(action.startsWith('spell-'))spellAction(action,control);
  if(action==='paste-questions')showPaste();
  if(action==='cat-up'||action==='cat-down'){const li=control.closest('li');if(action==='cat-up'&&li.previousElementSibling)li.parentNode.insertBefore(li,li.previousElementSibling);if(action==='cat-down'&&li.nextElementSibling)li.parentNode.insertBefore(li.nextElementSibling,li);}
  if(action==='sim-area')import('./sim-area.js').then(m=>m.openArea());
  if(action==='requests'){ui.sendQueue=null;showRequests();}
  if(action.startsWith('cg-'))catalogAction(action,control);
  if(action==='plan-edit')showPlanForm();
  if(action==='catalog'){if(control.dataset.tab)ui.catTab=control.dataset.tab;showCatalog();}
  if(action==='plan-catalog'){ui.catTab='teachers';showCatalog();}
  if(action==='plan-back')resumePlanForm();
  if(action==='plan-add'&&planDraft){planDraft.parts.push({id:newId('p'),disciplineId:'',count:5,teacherId:'',auto:true});paintPlanForm();}
  if(action==='plan-del'&&planDraft){planDraft.parts.splice(Number(control.dataset.i),1);paintPlanForm();}
  if(action==='plan-linked'&&planDraft){
   const have=new Set(planDraft.parts.map(p=>p.disciplineId));
   const add=disciplinesFor(catalog(),planDraft.courseId,planDraft.yearId).filter(x=>!have.has(x.id));
   planDraft.parts=planDraft.parts.filter(p=>p.disciplineId||p.requestId);
   for(const x of add)planDraft.parts.push({id:newId('p'),disciplineId:x.id,count:5,teacherId:'',auto:true});
   suggestAll();paintPlanForm();
   if(!add.length)dialog.querySelector('#plan-form .warning').textContent='Todas as disciplinas deste curso e ano já estão na lista. Para mudar em quais cursos e anos cada uma é dada, abra Cadastros → Disciplinas.';
  }
  if(action==='plan-save'||action==='plan-request')savePlan(action==='plan-request');
  if(action==='central-send')startCentralSend();
  if(action==='central-auto')sendAll();
  if(action==='am-send')sendCurrent(control);
  else if(action.startsWith('am-'))mailSetupAction(action,control);
  if(action==='send-next'&&ui.sendQueue){ui.sendQueue.i++;if(ui.sendQueue.i<ui.sendQueue.tokens.length)showInviteMail(ui.sendQueue.tokens[ui.sendQueue.i]);else{const n=ui.sendQueue.tokens.length;ui.sendQueue=null;ui.centralOff=null;ui.centralMsg=plural(n,'convite preparado','convites preparados')+'.';showRequests();}}
  if(action==='import-batch')showImportBatch();
  if(action==='rq-approve-all'||action==='rq-approve-item'){
   const {r}=reviewCache,only=control.dataset.item;
   const keys=sentQuestions(r).filter(x=>(!only||x.itemId===only)&&['pending','resubmitted'].includes(reviewOf(r,x.key))).map(x=>x.key);
   if(keys.length)saveReview(rv=>{const at=new Date().toISOString();for(const k of keys)rv[k]={...(rv[k]||{}),status:'approved',at};},plural(keys.length,'questão aprovada','questões aprovadas')+'.');
  }
  if(action==='rq-edit'){const box=control.closest('.rq-card').querySelector('.rq-edit');box.hidden=!box.hidden;if(!box.hidden)box.querySelector('textarea').focus();}
  if(action==='rq-edit-save'){
   const {r}=reviewCache,key=control.dataset.key,x=sentQuestions(r).find(y=>y.key===key);
   const text=control.closest('.rq-edit').querySelector('textarea').value;
   const q=x&&editedQuestion(r.review[key]?.edited||x.q,text,r.items?.find(it=>it.id===x.itemId)?.type);
   if(!q)alert('Não foi possível reconhecer a questão. Escreva o enunciado e as alternativas a) b) c)…, com * depois da correta.');
   else saveReview(rv=>{rv[key]={...(rv[key]||{}),edited:q,editedAt:new Date().toISOString(),editedBy:client?.user||''};},'Questão editada. O original enviado pelo professor continua guardado.');
  }
  if(action==='rq-edit-undo')saveReview(rv=>{const k=control.dataset.key;if(rv[k]){delete rv[k].edited;delete rv[k].editedAt;delete rv[k].editedBy;}},'Edição desfeita: vale a questão como o professor enviou.');
  if(action==='request-new')showRequestForm();
  if(action==='request-mail')showInviteMail(control.dataset.token);
  if(action==='request-review')showRequestReview(control.dataset.id);
  if(action==='rq-import')importKeys([control.dataset.key]);
  if(action==='rq-import-again')importKeys([control.dataset.key],true);
  if(action==='rq-import-selected'){const keys=[...dialog.querySelectorAll('.rq-pick:checked')].map(c=>c.value);if(!keys.length){alert('Marque as questões que quer importar.');}else importKeys(keys);}
  if(action==='rq-approve')saveReview(rv=>{rv[control.dataset.key]={...(rv[control.dataset.key]||{}),status:'approved',at:new Date().toISOString()};});
  if(action==='rq-reject')saveReview(rv=>{rv[control.dataset.key]={...(rv[control.dataset.key]||{}),status:'rejected',at:new Date().toISOString()};});
  if(action==='rq-unfix')saveReview(rv=>{rv[control.dataset.key]={...(rv[control.dataset.key]||{}),status:'pending',at:new Date().toISOString()};});
  if(action==='rq-fix'){const box=control.closest('.rq-card').querySelector('.rq-fix');box.hidden=!box.hidden;if(!box.hidden)box.querySelector('textarea').focus();}
  if(action==='rq-fix-send'){
   const note=control.closest('.rq-card').querySelector('.rq-fix textarea').value.trim();
   if(!note){alert('Escreva o que precisa mudar: a pessoa vê esta observação.');}
   else saveReview(rv=>{rv[control.dataset.key]={...(rv[control.dataset.key]||{}),status:'correction',note,at:new Date().toISOString()};},'Questão devolvida para correção. Avise a pessoa pelo botão “Escrever e-mail”.');
  }
  if(action==='rq-mail')showCorrectionMail();
  if(action==='rq-back')paintReview();
  if(action==='link-due'){const box=control.closest('.ic-link').querySelector('.ic-extend');box.hidden=!box.hidden;if(!box.hidden)box.querySelector('input').focus();}
  if(action==='central-tab')pickTab(control.dataset.tab);
  if(action==='request-cancel')cancelRequest(control.dataset.id);
  if(action==='request-cancel-go')cancelMarked(control);
  if(action==='request-add-row'){const last=[...dialog.querySelectorAll('.req-item-row')].pop();get('#req-rows')?.insertAdjacentHTML('beforeend',requestRow({docId:control.dataset.doc||last?.querySelector('[name="docId"]')?.value},{withDoc:!control.dataset.doc}));const rows=[...dialog.querySelectorAll('.req-item-row')];rows.forEach(paintSum);openRow(rows.at(-1));}
  if(action==='request-row-open'){const row=control.closest('.req-item-row');openRow(row.classList.contains('closed')?row:null);}
  if(action==='request-step')stepRow(control);
  if(action==='request-doc-all')moveAllRows(control);
  if(action==='request-clear-row')clearRow(control.closest('.req-item-row'));
  if(action==='unmet-ask')askAgain(control);
  if(action==='unmet-drop')dropUnmet(control);
  if(action==='request-missing')editRequest(control.dataset.id,true);
  if(action==='request-rec')answerRecovery(control);
  if(action==='request-edit')editRequest(control.dataset.id);
  if(action==='invite-sent')markInviteSent(control.dataset.token);
  if(action==='invite-gmail'||action==='copy-card'){if(copyCard(action==='invite-gmail'))markInviteSent(control.dataset.token);else e.preventDefault();}
  if(action==='invite-revoke')inviteRevoke(control.dataset.token);
  if(action==='waiting-due'){const box=control.closest('article').querySelector('.ic-due');box.hidden=!box.hidden;if(!box.hidden)box.querySelector('input').focus();}
  if(action==='waiting-due-save')saveWaitingDue(control);
  if(action==='link-extend'||action==='link-forever')extendLink(control,action==='link-forever');
  if(action==='invite-renew')inviteRenew(control.dataset.token);
  if(action==='request-del-row'){const rows=dialog.querySelectorAll('.req-item-row');if(rows.length>1||control.closest('[data-more]'))control.closest('.req-item-row').remove();}
  if(action==='copy-invite'){copyToClipboard(get('#invite-body')?.value||'','Mensagem copiada.');if(control.dataset.token)markInviteSent(control.dataset.token);}
  if(action==='copy-link'){copyToClipboard(control.dataset.link,'Link copiado.');markInviteSent(control.dataset.token);}
  if(action==='go-item'){dialog.close();goToItem(control.dataset.id);ui.backToReview=Boolean(control.dataset.review);paintStatus();}
  if(action==='replace-all')doReplaceAll();
  if(action==='answer-key')show('Gerar gabarito',keyForm());
  if(action==='versions')show('Gerar versões',versionsForm());
  if(action==='distribute')show('Distribuir pontos',distributeForm());
  if(action==='categories')openCategories({assignTo:item()?.kind==='question'?ui.selected:null});
  if(action==='cat-add'){
   const list=dialog.querySelector('.cat-list');
   const used=[...list.querySelectorAll('.cat-color')].map(i=>i.value);
   list.insertAdjacentHTML('beforeend',categoryRow({id:'new-'+id(),name:'',color:nextCategoryColor(used)},0));
   list.lastElementChild.querySelector('.cat-name').focus();
  }
  if(action==='cat-del'){
   const row=control.closest('.cat-row'),count=row.querySelector('.cat-count').textContent;
   if(!count||confirm('Excluir a categoria “'+(row.querySelector('.cat-name').value||'sem nome')+'”? '+count+' ficarão sem categoria.'))row.remove();
  }
  if(action==='answer-card')addAnswerCard();
  if(action==='cover')addCover();
  if(action==='organize')show('Otimizar páginas',organizeForm());
  if(action==='stats')show('Análise da avaliação',statsView());
  if(action==='phone-grader'){
   const card=doc().items.some(i=>i.type==='answer-card');
   show('Corrigir pelo celular','<div class="phone-help">'+
    (card?'':'<p class="check-warn">Esta prova ainda não tem cartão-resposta. Use <b>Avaliação → Cartão-resposta</b>; o cartão sai com o código de leitura no canto.</p>')+
    '<ol><li>No computador, abra o atalho <b>Abrir corretor no celular.bat</b> (na pasta do editor). A janela mostra o endereço para digitar no celular.</li>'+
    '<li>Com o celular no mesmo Wi-Fi, abra esse endereço no Chrome e toque em <b>Adicionar à tela inicial</b>.</li>'+
    '<li>No app, cadastre a turma (cole a lista de nomes), toque em <b>Fotografar cartão</b>, confira as respostas, escolha o aluno e salve a nota.</li>'+
    '<li>Na aba <b>Notas</b>, exporte a planilha (CSV) para o Excel ou para o diário.</li></ol>'+
    '<p class="hint">O código no canto do cartão guarda a prova, o gabarito e os pontos: <b>imprima o cartão depois de terminar o gabarito</b>. Se mudar o gabarito ou os pontos, imprima de novo.</p></div>');
  }
  if(action==='document'){if(ui.inline)finishInline({silent:true});selectHeader();get('#pages .paper-header')?.scrollIntoView({block:'nearest',behavior:'smooth'});
   // No modo Questões do celular o cabeçalho não aparece: as configurações abrem no painel.
   if(phone()&&mode()!=='page')toggleView('right',true);}
  if(action==='preview')togglePreview();
  if(action==='pv-prev')goSheet(-1);
  if(action==='pv-next')goSheet(1);
  if(action==='pv-fit-width')setPreviewFit('width');
  if(action==='pv-fit-page')setPreviewFit('page');
  if(action==='pv-smaller'||action==='pv-larger')setPreviewFit(Math.min(220,Math.max(30,Math.round(previewZoom()*100/5)*5+(action==='pv-larger'?10:-10))));
  if(action==='undo'){store.undo();ui.selected=nobody();render();ui.notice='Desfeito.';paintStatus();}
  if(action==='redo'){store.redo();ui.selected=nobody();render();}
  if(action==='margins'){mutate((_,s)=>{s.settings.margins=!s.settings.margins;});if(ui.marginMenuOpen)openMarginMenu();}
  if(action==='margin-menu'){if(ui.marginMenuOpen)closeMarginMenu();else openMarginMenu();}
  if(action==='set-margins'){
   const preset=control.dataset.preset;
   const value=preset==='last'?store.data.settings.lastCustomMargins:marginPresets.find(p=>p.id===preset)?.margins;
   closeMarginMenu();
   mutate(d=>{if(value)d.margins={...value};else delete d.margins;});
  }
  if(action==='custom-margins'){closeMarginMenu();show('Margens personalizadas',marginsForm());}
  if(['smaller','larger'].includes(action)&&mode()==='pages')setZoom(view.thumb+(action==='larger'?5:-5));
  else if((EMBED||phone())&&['smaller','larger'].includes(action))setZoom(zoomNow()+(action==='larger'?10:-10));
  else if(['smaller','larger'].includes(action))mutate((_,s)=>{s.settings.zoom=Math.min(150,Math.max(35,s.settings.zoom+(action==='larger'?10:-10)));});
  if(action==='rename-doc'){
   const target=store.data.docs.find(d=>d.id===control.dataset.id);
   const row=control.closest('.doc-row');
   if(!target||!row)return;
   row.innerHTML='<input class="doc-rename" data-id="'+esc(target.id)+'" value="'+esc(docName(target))+'" maxlength="120" aria-label="Novo nome da avaliação"><span class="hint doc-rename-hint">Enter salva · Esc cancela</span>';
   const field=row.querySelector('input');field.focus();field.select();
   return;
  }
  if(action==='delete-doc'){
   const target=store.data.docs.find(d=>d.id===control.dataset.id);
   if(target&&store.data.docs.length>1&&confirm('Excluir a avaliação “'+target.title+'”?\n\nSe excluir por engano, use Desfazer.')){
    if(target.id===store.data.active)ui.selected=null;
    mutate((_,s)=>{
     s.docs=s.docs.filter(d=>d.id!==target.id);
     if(s.active===target.id)s.active=s.docs[0].id;
    });
    show('Minhas avaliações',docList(),null);
   }
  }
  if(action==='open-doc'){
   ui.selected=null;ui.preview=false;mutate((_,s)=>{s.active=control.dataset.id;});dialog.close();
  }
  if(action==='add-question')show('Nova questão',(phone()&&item()?'<p class="hint">Entra depois de: '+esc(itemLabel(item().id))+'</p>':'')+'<div class="add-menu"><div class="add-grid">'+baseTypes.map(type=>button('insert','file',esc(types[type]),'data-kind="question" data-type="'+type+'"')).join('')+'</div></div>');
  if(action==='add'){
   const block_=type=>[type,blockTypes[type],'block'];
   const groups=[
    ['Questões','file',baseTypes.map(type=>[type,types[type],'question'])],
    ['Textos','notebook',['title','subtitle','text','callout'].map(block_)],
    ['Espaços para o aluno','layout',[block_('answer'),block_('notes'),block_('draft'),['draft-column','Rascunho (uma coluna)','block']]],
    ['Página','minus',[block_('separator'),block_('break'),['cover','Capa','block'],['answer-card','Cartão-resposta','block']]]
   ];
   show('Inserir elemento','<div class="add-menu">'+groups.map(([title,symbol,list])=>'<section class="add-group"><h3>'+esc(title)+'</h3><div class="add-grid">'+list.map(([type,name,kind])=>button('insert',symbol,esc(name),'data-kind="'+kind+'" data-type="'+type+'"')).join('')+'</div></section>').join('')+'</div>');
  }
  if(action==='insert'&&control.dataset.type==='answer-card'){dialog.close();addAnswerCard();return;}
  if(action==='insert'&&control.dataset.type==='cover'){dialog.close();addCover();return;}
  if(action==='insert'){
   const next=control.dataset.kind==='question'?question(control.dataset.type,'Digite o enunciado aqui.'):control.dataset.type==='draft-column'?{...block('draft'),layout:{span:false}}:block(control.dataset.type);
   // Entra logo abaixo da questão (ou bloco) selecionada; sem seleção, no fim da prova.
   const list=doc().items,at=insertAt(list,ui.selected);
   // Mesma largura do item anterior (sem contar quebras de página, capa e cartão-resposta).
   const previous=list.slice(0,at).reverse().find(i=>!['break','cover','answer-card'].includes(i.type));
   if(!previous)oneColumn(doc(),[next]);
   if(control.dataset.type!=='draft-column'&&control.dataset.type!=='break'&&previous?.layout&&'span' in previous.layout){
    next.layout={...next.layout,span:previous.layout.span};
   }
   ui.selected=next.id;mutate(d=>d.items.splice(at,0,next));dialog.close();
   if(canInline(next))startInline(next.id,{select:true});
   else{goToItem(next.id);get('#properties textarea')?.focus({preventScroll:true});}
  }
  if(action==='shuffle-options'&&item()?.kind==='question'){
   const q=item();
   if(q.options.length<2||q.type==='true_false')return;
   const shuffle=list=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
   // Alternativas travadas (por exemplo "Todas as anteriores") ficam no lugar.
   const movable=q.options.filter(o=>!o.locked);
   let order;
   for(let tries=0;tries<10;tries++){
    const mixed=shuffle(movable);
    order=q.options.map(o=>o.locked?o:mixed.shift());
    if(order.some((o,i)=>o.id!==q.options[i].id))break;
   }
   const ids=order.map(o=>o.id);
   mutate(d=>{
    const target=d.items.find(i=>i.id===q.id);
    target.options=ids.map(id=>target.options.find(o=>o.id===id));
    target.updatedAt=new Date().toISOString();
   });
   const now=item(),right=now.options.flatMap((o,i)=>now.answer.correctOptionIds.includes(o.id)?[letters(i)]:[]);
   ui.notice='Alternativas embaralhadas.'+(right.length?' Gabarito agora: '+right.join(', ')+'.':'')+' Use Desfazer para voltar.';paintStatus();
  }
  if(action==='delete-item')askTrash(control.dataset.id);
  if(action==='remove'&&item())askTrash(ui.selected);
  if(action==='trash')showTrash();
  if(action==='restore-trash')restoreTrash(control.dataset.id);
  if(action==='toggle-trash'){
   const entryId=control.dataset.id;
   if(openTrash.has(entryId))openTrash.delete(entryId);else openTrash.add(entryId);
   const scroll=get('.trash-list')?.scrollTop||0;
   showTrash();
   const list=get('.trash-list');if(list)list.scrollTop=scroll;
  }
  if(action==='purge-trash'){
   const entry=(store.data.trash||[]).find(t=>t.id===control.dataset.id);
   if(entry&&confirm('Excluir definitivamente “'+trashTitle(entry)+'”?\n\nEsta ação não pode ser desfeita.')){
    store.change(s=>{s.trash=s.trash.filter(t=>t.id!==entry.id);});
    render();showTrash();
   }
  }
  if(action==='empty-trash'){
   const n=(store.data.trash||[]).length;
   if(n&&confirm('Esvaziar a lixeira e excluir definitivamente '+(n===1?'1 item':n+' itens')+'?\n\nEsta ação não pode ser desfeita.')){
    store.change(s=>{s.trash=[];});
    render();showTrash();
   }
  }
  if(action==='up'||action==='down'){
   const i=doc().items.findIndex(q=>q.id===ui.selected);
   move(i,i+(action==='up'?-1:1));
  }
 });
}
