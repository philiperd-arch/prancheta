// Corretor de cartões-resposta (celular): fotografa o cartão, lê as respostas, mostra o que foi lido,
// deixa conferir/corrigir, e guarda a nota do aluno escolhido na lista da turma. Exporta planilha (CSV).
import '../hover-name.js';
import {ZONE,dayOf} from '../clock.js';
import {byClassName} from '../class-order.js';
import '@fontsource-variable/inter';
import './corretor.css';
import {icon} from '../icons.js';
import {grayFrom,readCard,grade,summary} from './omr.js';
import cloudConfig from '../cloud-config.js';
import {createClient} from '../cloud.js';
import {createCorretorSync} from './sync.js';
import {appSwitch,initAppSwitch} from '../app-switch.js';
import {watchVersion} from '../new-version.js';
import '../new-version.css';
import {listOpen} from '../select-menu.js';

const KEY='corretor.v1';
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{};}catch{return {};}};
let db=Object.assign({classes:[],exams:{},classId:null},load());
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(db));}catch{alert('Não foi possível salvar no celular (memória cheia?).');}};
const save=()=>{store();sync?.schedule();};

// ---------- Conta online (mesma conta do editor): turmas e notas aparecem no celular e no computador ----------
const client=cloudConfig.url&&cloudConfig.key?createClient(cloudConfig,{table:'/rest/v1/corretor_items'}):null;
let syncState='',syncError='';
const sync=client?createCorretorSync({
 client,
 getDb:()=>db,
 changed(){
  store();
  // Não redesenha enquanto a pessoa digita (lista de alunos, busca, discursivas): aparece no próximo toque.
  const el=document.activeElement;
  if(!listOpen()&&(!el||!/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))render();
 },
 loadBase:()=>{try{return JSON.parse(localStorage.getItem('corretor.sync.base')||'[]');}catch{return [];}},
 saveBase:b=>{try{localStorage.setItem('corretor.sync.base',JSON.stringify(b));}catch{}},
 onStatus(state,e){
  syncState=state;syncError=e?.message||'';
  if(e&&(e.code==='PGRST205'||e.code==='42P01'||/tabela/.test(syncError)))syncError='A tabela das notas (corretor_items) ainda não existe no Supabase. Rode o arquivo supabase.sql de novo no SQL Editor do Supabase.';
  if(e?.status===401&&!client.user){sync.reset();render();return;}
  const el=document.querySelector('[data-sync-status]');
  if(el)el.outerHTML=syncLine();
 }
}):null;
const syncLine=()=>'<p class="muted" data-sync-status>'+(
 syncState==='syncing'?'Sincronizando…':
 syncState==='error'?'<span class="sync-err">Não sincronizou: '+esc(syncError)+'</span>':
 sync?.lastSync?'Sincronizado às '+sync.lastSync.toLocaleTimeString('pt-BR',{timeZone:ZONE,hour:'2-digit',minute:'2-digit'}):'')+'</p>';
function syncNow(){if(client?.user)sync.run();}
const uid=()=>Math.random().toString(36).slice(2,10);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(n,d=2)=>Number(n||0).toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:d});
const LETTERS='ABCDEFGH';
const optName=(r,k)=>r.type==='tf'?['V','F'][k]:LETTERS[k];
const app=document.getElementById('app');

let tab='corrigir';
let scan=null;        // leitura atual: {exam, rows, image, bounds, extra, studentId}
let busy=false,message='',saved='';
let examView=null;    // prova aberta na aba Notas

const cls=()=>db.classes.find(c=>c.id===db.classId)||db.classes[0]||null;

// ---------- Leitura da foto ----------
async function readPhoto(file){
 busy=true;message='';saved='';scan=null;render();
 await new Promise(r=>setTimeout(r,30));
 try{
  const url=URL.createObjectURL(file);
  const img=await new Promise((ok,fail)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>fail(new Error('Não consegui abrir a foto.'));i.src=url;});
  const max=2600,s=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
  const w=Math.round(img.naturalWidth*s),h=Math.round(img.naturalHeight*s);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,0,0,w,h);
  URL.revokeObjectURL(url);
  const data=ctx.getImageData(0,0,w,h).data;
  // Se o código não puder ser lido, usa a última prova lida (mesmo cartão de uma pilha de provas).
  const result=readCard(grayFrom(data,w,h),{fallback:db.lastCard||null});
  if(!result.fromFallback)db.lastCard=result.card;
  // Imagem para mostrar: o cartão "desentortado" e sempre de pé (a foto pode estar girada ou inclinada).
  const view=uprightView(ctx.getImageData(0,0,w,h),result);
  scan={exam:result.exam,rows:result.rows,image:view.canvas,view,extra:'',studentId:null,fallback:!!result.fromFallback};
  keepScan();
  rememberExam(scan.exam,scan.rows);
 }catch(e){message=e.message||String(e);}
 busy=false;render();
}
// A leitura atual fica guardada na sessão: se a página recarregar (por exemplo, quando o celular
// libera memória depois de usar a câmera), o resultado volta em vez de sumir.
function keepScan(){
 try{
  if(!scan){sessionStorage.removeItem('corretor.scan');return;}
  const {image,view,...rest}=scan;
  sessionStorage.setItem('corretor.scan',JSON.stringify({...rest,img:image.toDataURL('image/jpeg',0.8),view:view.params}));
 }catch{}
}
async function restoreScan(){
 try{
  const d=JSON.parse(sessionStorage.getItem('corretor.scan')||'null');
  if(!d)return;
  const img=await new Promise((ok,fail)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=fail;i.src=d.img;});
  const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;canvas.getContext('2d').drawImage(img,0,0);
  const {img:_,view,...rest}=d;
  scan={...rest,image:canvas,view:viewMath(view)};
  tab='corrigir';render();
 }catch{}
}
function rememberExam(exam,rows){
 const e=db.exams[exam.id]||(db.exams[exam.id]={results:{}});
 e.title=exam.title||e.title||'Prova '+exam.id.toString(16).toUpperCase();
 e.total=exam.total;e.max=summary(rows).max;e.count=rows.length;
 e.numbers=rows.map(r=>r.number);
 e.seen=Date.now();
 save();
}

// ---------- Telas ----------
function render(){
 // Com a conta online configurada, turmas e notas só aparecem depois do login.
 if(client&&!client.user){
  app.innerHTML='<header class="top"><div class="brand">'+icon('logo')+'<div>Prancheta<small>Corretor de cartões</small></div></div>'+appSwitch('corretor')+'</header><main>'+accountCard()+'</main>';
  return;
 }
 // A lista de alunos continua onde estava (a mesma turma e a mesma busca).
 const list=app.querySelector('.students'),at=list?.scrollTop||0,key=list?.dataset.key;
 app.innerHTML='<header class="top"><div class="brand">'+icon('logo')+'<div>Prancheta<small>Corretor de cartões</small></div></div>'+appSwitch('corretor')+
  (tab==='corrigir'&&scan?'<button class="ghost" data-act="new-scan">Novo cartão</button>':'')+'</header>'+
  '<main>'+({corrigir:screenScan,turmas:screenClasses,notas:screenGrades}[tab])()+'</main>'+
  '<nav class="tabs">'+[['corrigir','Corrigir',iconCam],['turmas','Turmas',iconPeople],['notas','Notas',iconList]].map(([k,n,ic])=>'<button data-tab="'+k+'"'+(tab===k?' class="on"':'')+'>'+ic()+'<span>'+n+'</span></button>').join('')+'</nav>';
 if(scan&&tab==='corrigir'){
  drawOverlay();drawStrip();
  const now=app.querySelector('.students');if(now&&now.dataset.key===key)now.scrollTop=at;
 }
}
const iconCam=()=>'<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const iconPeople=()=>'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.8a3.4 3.4 0 0 1 0 6.5M18 14.8c2 .7 3.2 2.4 3.6 5.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const iconList=()=>'<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

function classSelect(){
 if(!db.classes.length)return '<div class="empty-class">Cadastre a turma em <b>Turmas</b> para escolher o aluno depois da leitura.</div>';
 const c=cls();
 return '<label class="field"><span>Turma</span><select data-act="class">'+[...db.classes].sort(byClassName).map(x=>'<option value="'+x.id+'"'+(x.id===c?.id?' selected':'')+'>'+esc(x.name)+' ('+x.students.length+')</option>').join('')+'</select></label>';
}

function screenScan(){
 if(busy)return '<section class="card center"><div class="spinner"></div><p>Lendo o cartão…</p></section>';
 if(!scan)return '<section class="card">'+classSelect()+
  '<label class="big-btn">'+iconCam()+'<span>Fotografar cartão</span><input type="file" accept="image/*" capture="environment" data-act="photo" hidden></label>'+
  '<label class="link-btn">Escolher foto da galeria<input type="file" accept="image/*" data-act="photo" hidden></label>'+
  (saved?'<p class="saved">'+esc(saved)+'</p>':'')+(message?'<p class="error">'+esc(message)+'</p>':'')+
  '<ul class="tips"><li>Cartão inteiro na foto, de frente, com as <b>quatro marcas pretas</b> e o <b>código</b> do canto aparecendo.</li><li>Luz boa e sem sombra em cima das bolinhas.</li><li>Pode deixar a mesa aparecer em volta; o app corrige a inclinação.</li></ul></section>';
 const s=summary(scan.rows);
 const extra=Number(String(scan.extra).replace(',','.'))||0;
 const c=cls(),exam=db.exams[scan.exam.id];
 const discursive=scan.exam.total>s.max+0.001;
 const done=c?c.students.filter(st=>exam?.results?.[st.id]):[];
 const filter=(scan.filter||'').toLowerCase();
 const students=c?c.students.filter(st=>!filter||st.name.toLowerCase().includes(filter)):[];
 const issues=scan.rows.filter(r=>r.doubt||r.status!=='ok').length;
 return '<section class="card result">'+
  '<div class="exam-title">'+esc(scan.exam.title||'Prova')+'</div>'+
  '<div class="score"><div><b>'+s.hits+'</b><small>de '+s.count+' acertos</small></div><div><b>'+num(s.points+extra)+'</b><small>nota'+(discursive||extra?' (objetiva '+num(s.points)+(extra?' + '+num(extra):'')+')':'')+' de '+num(discursive?scan.exam.total:s.max)+'</small></div></div>'+
  (scan.fallback?'<p class="warn">Não consegui ler o código deste cartão; usei o gabarito da última prova lida (<b>'+esc(scan.exam.title||'Prova')+'</b>). Confira se é a mesma prova.</p>':'')+
  (issues?'<p class="warn">'+issues+' '+(issues>1?'questões precisam':'questão precisa')+' de conferência (em laranja). Toque na questão para corrigir.</p>':'')+
  '<canvas id="photo" class="photo"></canvas>'+
  '<div class="answers">'+scan.rows.map((r,i)=>{
   const mark=r.marked.map(k=>optName(r,k)).join('')||'—';
   const key=r.answer.map(k=>optName(r,k)).join('')||'?';
   const state=r.status==='blank'?'em branco':r.status==='multiple'?'dupla marcação':'';
   return '<button class="ans '+(r.doubt||r.status!=='ok'?'check':r.correct?'ok':'bad')+'" data-act="fix" data-i="'+i+'"><span class="n">'+String(r.number).padStart(2,'0')+'</span><span class="m">'+mark+'</span><span class="k">'+(r.correct?'✓':state||'gab. '+key)+'</span></button>'+(scan.fix===i?fixPanel(r,i):'');
  }).join('')+'</div>'+
  (discursive?'<label class="field"><span>Pontos das questões discursivas (opcional)</span><input inputmode="decimal" data-act="extra" value="'+esc(scan.extra)+'" placeholder="0"></label>':'')+
  '</section>'+
  '<section class="card">'+classSelect()+
  (c?'<input class="search" type="search" data-act="filter" placeholder="Buscar aluno" value="'+esc(scan.filter||'')+'">'+
   '<p class="muted">'+done.length+' de '+c.students.length+' já corrigidos nesta prova.</p>'+
   '<div class="students" data-key="'+esc(c.id+'|'+filter)+'">'+students.map(st=>{const g=exam?.results?.[st.id];return '<button class="student'+(scan.studentId===st.id?' on':'')+(g?' done':'')+'" data-act="student" data-id="'+st.id+'"><span>'+esc(st.name)+'</span>'+(g?'<small>'+num(g.grade)+'</small>':'')+'</button>';}).join('')+(students.length?'':'<p class="muted">Nenhum aluno encontrado.</p>')+'</div>':'')+
  '<button class="primary" data-act="save"'+(scan.studentId?'':' disabled')+'>'+(scan.studentId?'Salvar nota de '+esc(c?.students.find(s=>s.id===scan.studentId)?.name||''):'Escolha o aluno')+'</button>'+
  '</section>';
}
function fixPanel(r,i){
 return '<div class="fix"><canvas id="strip" aria-label="Esta questão no cartão"></canvas><div><b>Questão '+String(r.number).padStart(2,'0')+'</b> — toque no que o aluno marcou'+(r.type==='mr'?' (pode ser mais de uma)':'')+':</div>'+
  '<div class="fix-opts">'+Array.from({length:r.count},(_,k)=>'<button data-act="mark" data-i="'+i+'" data-k="'+k+'" class="'+(r.marked.includes(k)?'on':'')+(r.answer.includes(k)?' key':'')+'">'+optName(r,k)+'</button>').join('')+
  '<button data-act="mark" data-i="'+i+'" data-k="-1" class="blank">Em branco</button></div>'+
  '<small>Leitura: '+r.fills.map((f,k)=>optName(r,k)+' '+Math.round(f*100)+'%'+(r.faint?.includes(k)&&f<0.3?' (marca clara)':'')).join(' · ')+' · gabarito '+(r.answer.map(k=>optName(r,k)).join('')||'—')+'</small>'+
  '<button class="ghost small" data-act="fix-close">Pronto</button></div>';
}
// Leva cada ponto do cartão (u,v, de 0 a 1 entre os marcadores) para a foto e copia o pixel:
// o resultado é o cartão reto e na orientação certa, com um pouco de margem.
// Contas da imagem endireitada (guardadas à parte para poder refazer depois de recarregar a página).
function viewMath(p){
 return {params:p,toView:(u,v)=>[(u+p.m)/(1+2*p.m)*p.W,(v+p.mv)/(1+2*p.mv)*p.H],scaleU:p.W/(1+2*p.m),scaleV:p.H/(1+2*p.mv)};
}
function uprightView(src,result){
 const [tl,tr,br,bl]=result.corners,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const aspect=(dist(tl,bl)+dist(tr,br))/(dist(tl,tr)+dist(bl,br)||1);
 const m=0.06,mv=m/aspect;
 const W=Math.min(1100,Math.round(dist(tl,tr)*(1+2*m))||1100);
 const H=Math.round(W*aspect*(1+2*mv)/(1+2*m));
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');
 const out=ctx.createImageData(W,H),o=out.data,d=src.data,sw=src.width,sh=src.height;
 for(let y=0;y<H;y++){
  const v=-mv+(y+0.5)/H*(1+2*mv);
  for(let x=0;x<W;x++){
   const u=-m+(x+0.5)/W*(1+2*m);
   const [px,py]=result.toImage(u,v);
   const i=(y*W+x)*4;
   const xi=Math.round(px),yi=Math.round(py);
   if(xi<0||yi<0||xi>=sw||yi>=sh){o[i]=o[i+1]=o[i+2]=235;o[i+3]=255;continue;}
   const j=(yi*sw+xi)*4;
   o[i]=d[j];o[i+1]=d[j+1];o[i+2]=d[j+2];o[i+3]=255;
  }
 }
 ctx.putImageData(out,0,0);
 return {canvas,...viewMath({W,H,m,mv})};
}
function drawOverlay(){
 const cv=document.getElementById('photo');if(!cv)return;
 const img=scan.image;cv.width=img.width;cv.height=img.height;
 const ctx=cv.getContext('2d');ctx.drawImage(img,0,0);
 for(const r of scan.rows){
  const check=r.doubt||r.status!=='ok';
  const rx=r.radius[0]*scan.view.scaleU*1.15,ry=r.radius[1]*scan.view.scaleV*1.15;
  ctx.lineWidth=Math.max(2,Math.min(rx,ry)*0.24);
  r.uv.forEach(([u,v],k)=>{
   const [x,y]=scan.view.toView(u,v);
   const marked=r.marked.includes(k),key=r.answer.includes(k);
   if(!marked&&!key&&!(check&&(r.fills[k]>=0.3||r.faint?.includes(k))))return;
   ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
   ctx.strokeStyle=check?'#e8890c':marked?(r.correct?'#1f9d55':'#d64545'):'#1f9d55';
   ctx.setLineDash(!marked&&key?[rx*0.5,rx*0.35]:[]);
   ctx.stroke();
  });
 }
 ctx.setLineDash([]);
}

// No quadro de correção, o pedaço do cartão com a linha da questão, para conferir sem voltar à foto.
function drawStrip(){
 const cv=document.getElementById('strip'),r=scan.rows[scan.fix];if(!cv)return;
 const at=r.uv.map(([u,v])=>scan.view.toView(u,v)),rx=r.radius[0]*scan.view.scaleU,ry=r.radius[1]*scan.view.scaleV,xs=at.map(p=>p[0]),ys=at.map(p=>p[1]);
 const x=Math.max(0,Math.min(...xs)-rx*5),y=Math.max(0,Math.min(...ys)-ry*1.6),w=Math.min(scan.image.width,Math.max(...xs)+rx*2.5)-x,h=Math.min(scan.image.height,Math.max(...ys)+ry*1.6)-y;
 cv.width=Math.round(w*2);cv.height=Math.round(h*2);
 cv.getContext('2d').drawImage(scan.image,x,y,w,h,0,0,cv.width,cv.height);
}

function screenClasses(){
 const editing=db.classes.find(c=>c.id===screenClasses.edit);
 if(screenClasses.edit==='new'||editing){
  const c=editing||{name:'',students:[]};
  return '<section class="card"><h2>'+(editing?'Editar turma':'Nova turma')+'</h2>'+
   '<label class="field"><span>Nome da turma</span><input data-f="name" value="'+esc(c.name)+'" placeholder="Ex.: 2º Eletrotécnica A"></label>'+
   '<label class="field"><span>Alunos — um por linha (pode colar da planilha ou do diário)</span><textarea data-f="students" rows="12" placeholder="Ana Souza&#10;Bruno Lima&#10;…">'+esc(c.students.map(s=>s.name).join('\n'))+'</textarea></label>'+
   '<p class="muted">Números e colunas extras no começo da linha são ignorados. A ordem da lista é a ordem de chamada.</p>'+
   '<div class="row"><button class="primary" data-act="class-save">Salvar turma</button><button class="ghost" data-act="class-cancel">Cancelar</button></div>'+
   (editing?'<button class="danger" data-act="class-delete">'+icon('trash')+'<span>Excluir turma</span></button>':'')+'</section>';
 }
 return '<section class="card"><h2>Turmas</h2>'+
  (db.classes.length?'<div class="list">'+[...db.classes].sort(byClassName).map(c=>'<button class="list-item" data-act="class-edit" data-id="'+c.id+'"><span>'+esc(c.name)+'</span><small>'+c.students.length+' alunos</small></button>').join('')+'</div>':'<p class="muted">Nenhuma turma ainda.</p>')+
  '<button class="primary" data-act="class-new">'+icon('plus')+'<span>Nova turma</span></button></section>'+
  accountCard()+
  '<section class="card"><h2>Cópia de segurança</h2><p class="muted">'+(client?.user?'Além da conta online, você pode guardar uma cópia em arquivo.':'Sem a conta online, turmas e notas ficam guardadas só neste celular, neste endereço.')+' Faça uma cópia de vez em quando (e antes de trocar de celular ou de endereço).</p>'+
  '<div class="row"><button class="ghost" data-act="backup">Salvar cópia</button><label class="ghost">Restaurar cópia<input type="file" accept=".json,application/json" data-act="restore" hidden></label></div></section>';
}
function accountCard(){
 if(!client)return '';
 if(client.user)return '<section class="card"><h2>Conta online</h2><p class="muted">Conectado como <b>'+esc(client.user)+'</b>. Turmas e notas aparecem em todo aparelho em que você entrar com esta conta (celular e computador).</p>'+
  syncLine()+'<div class="row"><button class="ghost" data-act="sync-now">Sincronizar agora</button><button class="ghost" data-act="sign-out">Sair</button></div></section>';
 return '<section class="card"><h2>Entrar</h2><p class="muted">Entre com o mesmo e-mail e senha do editor. Turmas e notas ficam na sua conta e aparecem no celular e no computador.</p>'+
  '<label class="field"><span>E-mail</span><input type="email" data-f="email" autocomplete="username"></label>'+
  '<label class="field"><span>Senha</span><input type="password" data-f="password" autocomplete="current-password"></label>'+
  (syncError&&syncState==='error'?'<p class="error">'+esc(syncError)+'</p>':'')+
  '<button class="primary" data-act="sign-in">Entrar</button></section>';
}
// "12 - Ana Souza", "12\tAna Souza", "Ana Souza;12" → "Ana Souza"
function parseNames(text){
 return String(text||'').split(/\r?\n/).map(line=>{
  const parts=line.split(/[\t;]/).map(p=>p.trim()).filter(Boolean);
  const name=parts.find(p=>/[A-Za-zÀ-ú]/.test(p))||'';
  return name.replace(/^\d+\s*[-.)º°]*\s*/,'').replace(/\s+/g,' ').trim();
 }).filter(Boolean);
}

function screenGrades(){
 const exams=Object.entries(db.exams).sort((a,b)=>(b[1].seen||0)-(a[1].seen||0));
 if(examView&&db.exams[examView]){
  const e=db.exams[examView],c=cls();
  const rows=c?c.students.map((s,i)=>({n:i+1,s,g:e.results[s.id]})):[];
  const done=rows.filter(r=>r.g);
  const avg=done.length?done.reduce((a,r)=>a+r.g.grade,0)/done.length:0;
  return '<section class="card"><button class="ghost small" data-act="exam-back">'+icon('arrowLeft')+'<span>Provas</span></button><h2>'+esc(e.title)+'</h2>'+classSelect()+
   (c?'<p class="muted">'+done.length+' de '+rows.length+' corrigidos'+(done.length?' · média '+num(avg):'')+'</p>'+
   '<table class="grades"><thead><tr><th>Nº</th><th>Aluno</th><th>Acertos</th><th>Nota</th><th></th></tr></thead><tbody>'+
   rows.map(r=>'<tr class="'+(r.g?'':'missing')+'"><td>'+r.n+'</td><td>'+esc(r.s.name)+'</td><td>'+(r.g?r.g.hits+'/'+r.g.count:'')+'</td><td><b>'+(r.g?num(r.g.grade):'')+'</b></td><td>'+(r.g?'<button class="x" data-act="grade-del" data-id="'+r.s.id+'" title="Apagar nota" aria-label="Apagar nota de '+esc(r.s.name)+'">'+icon('trash')+'</button>':'')+'</td></tr>').join('')+
   '</tbody></table>'+
   '<button class="primary" data-act="export">'+icon('download')+'<span>Exportar planilha (CSV)</span></button>':'')+
   '<button class="danger" data-act="exam-delete">'+icon('trash')+'<span>Apagar todas as notas desta prova</span></button></section>';
 }
 return '<section class="card"><h2>Notas por prova</h2>'+
  (exams.length?'<div class="list">'+exams.map(([id,e])=>'<button class="list-item" data-act="exam-open" data-id="'+id+'"><span>'+esc(e.title)+'</span><small>'+Object.keys(e.results).length+' notas</small></button>').join('')+'</div>':'<p class="muted">Nenhuma prova corrigida ainda. As provas aparecem aqui depois do primeiro cartão lido.</p>')+'</section>';
}

function exportCsv(){
 const e=db.exams[examView],c=cls();if(!e||!c)return;
 const nums=e.numbers||[];
 const head=['Nº','Aluno','Acertos','Nota objetiva','Discursivas','Nota','Data',...nums.map(n=>'Q'+String(n).padStart(2,'0'))];
 const cell=v=>{const t=String(v??'');return /[;"\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;};
 const dec=n=>n==null||n===''?'':String(Math.round(n*100)/100).replace('.',',');
 const lines=[head.join(';')].concat(c.students.map((s,i)=>{
  const g=e.results[s.id];
  return [i+1,s.name,g?g.hits:'',g?dec(g.points):'',g&&g.extra?dec(g.extra):'',g?dec(g.grade):'',g?new Date(g.date).toLocaleDateString('pt-BR',{timeZone:ZONE}):'',...nums.map((_,k)=>g?.answers?.[k]??'')].map(cell).join(';');
 }));
 const name=(e.title+' - '+c.name).replace(/[\\/:*?"<>|]+/g,' ').trim()+'.csv';
 const blob=new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});
 const file=new File([blob],name,{type:'text/csv'});
 if(navigator.canShare?.({files:[file]}))navigator.share({files:[file],title:name}).catch(e=>{if(e.name!=='AbortError')download(blob,name);});
 else download(blob,name);
}
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();
 setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);
}

// ---------- Ações ----------
app.addEventListener('click',e=>{
 const t=e.target.closest('[data-tab],[data-act]');if(!t)return;
 if(t.dataset.tab){tab=t.dataset.tab;screenClasses.edit=null;render();return;}
 const act=t.dataset.act;
 if(act==='new-scan'){scan=null;message='';keepScan();render();}
 else if(act==='fix'){scan.fix=scan.fix===Number(t.dataset.i)?null:Number(t.dataset.i);render();document.querySelector('.fix')?.scrollIntoView({block:'nearest',behavior:'smooth'});}
 else if(act==='fix-close'){scan.fix=null;render();}
 else if(act==='mark'){
  const i=Number(t.dataset.i),k=Number(t.dataset.k),r=scan.rows[i];
  let marked=k<0?[]:r.type==='mr'?(r.marked.includes(k)?r.marked.filter(x=>x!==k):[...r.marked,k].sort()):[k];
  scan.rows[i]=grade({...r,marked,doubt:false});keepScan();
  render();
 }
 else if(act==='student'){scan.studentId=t.dataset.id;keepScan();render();}
 else if(act==='save')saveGrade();
 else if(act==='class-new'){screenClasses.edit='new';render();}
 else if(act==='class-edit'){screenClasses.edit=t.dataset.id;render();}
 else if(act==='class-cancel'){screenClasses.edit=null;render();}
 else if(act==='class-save'){
  const name=app.querySelector('[data-f="name"]').value.trim();
  const names=parseNames(app.querySelector('[data-f="students"]').value);
  if(!name){alert('Dê um nome para a turma.');return;}
  let c=db.classes.find(x=>x.id===screenClasses.edit);
  if(!c){c={id:uid(),name,students:[]};db.classes.push(c);}
  c.name=name;
  // Mantém o identificador de quem já estava (as notas continuam ligadas ao aluno).
  const old=new Map(c.students.map(s=>[s.name.toLowerCase(),s]));
  c.students=names.map(n=>old.get(n.toLowerCase())||{id:uid(),name:n});
  db.classId=c.id;screenClasses.edit=null;save();render();
 }
 else if(act==='class-delete'){
  const c=db.classes.find(x=>x.id===screenClasses.edit);
  if(c&&confirm('Excluir a turma '+c.name+'? As notas já salvas continuam nas provas.')){db.classes=db.classes.filter(x=>x!==c);if(db.classId===c.id)db.classId=db.classes[0]?.id||null;screenClasses.edit=null;save();render();}
 }
 else if(act==='exam-open'){examView=t.dataset.id;render();}
 else if(act==='exam-back'){examView=null;render();}
 else if(act==='export')exportCsv();
 else if(act==='sync-now')syncNow();
 else if(act==='sign-in'){
  const email=app.querySelector('[data-f="email"]').value,password=app.querySelector('[data-f="password"]').value;
  if(!email||!password){alert('Preencha o e-mail e a senha.');return;}
  t.disabled=true;t.textContent='Entrando…';
  client.signIn(email,password).then(()=>{syncError='';syncState='';sync.reset();render();return sync.run();})
   .catch(err=>{syncState='error';syncError=err.message;render();});
 }
 else if(act==='sign-out'){if(confirm('Sair da conta? Turmas e notas continuam neste aparelho, mas deixam de sincronizar.')){client.signOut();sync.reset();syncState='';render();}}
 else if(act==='backup')download(new Blob([JSON.stringify(db)],{type:'application/json'}),'corretor-copia-'+dayOf()+'.json');
 else if(act==='grade-del'){const e=db.exams[examView];if(confirm('Apagar a nota deste aluno?')){delete e.results[t.dataset.id];save();render();}}
 else if(act==='exam-delete'){if(confirm('Apagar todas as notas desta prova?')){delete db.exams[examView];examView=null;save();render();}}
});
app.addEventListener('change',e=>{
 const act=e.target.dataset.act;
 if(act==='photo'&&e.target.files[0])readPhoto(e.target.files[0]);
 if(act==='restore'&&e.target.files[0])e.target.files[0].text().then(t=>{
  try{const d=JSON.parse(t);if(!Array.isArray(d.classes)||typeof d.exams!=='object')throw 0;
   if(!confirm('Restaurar a cópia? As turmas e notas deste aparelho'+(client?.user?' e da conta online':'')+' serão substituídas.'))return;
   db=Object.assign({classes:[],exams:{},classId:null},d);save();render();}
  catch{alert('Este arquivo não é uma cópia do corretor.');}
 });
 if(act==='class'){db.classId=e.target.value;save();if(scan)scan.studentId=null;render();}
 if(act==='extra'){scan.extra=e.target.value;keepScan();render();}
});
app.addEventListener('input',e=>{
 if(e.target.dataset.act==='filter'){scan.filter=e.target.value;const pos=e.target.selectionStart;render();const f=app.querySelector('[data-act="filter"]');f.focus();f.setSelectionRange(pos,pos);}
});

function saveGrade(){
 const c=cls();if(!scan?.studentId||!c)return;
 const st=c.students.find(s=>s.id===scan.studentId);
 const e=db.exams[scan.exam.id]||(rememberExam(scan.exam,scan.rows),db.exams[scan.exam.id]);
 if(e.results[st.id]&&!confirm(st.name+' já tem nota nesta prova ('+num(e.results[st.id].grade)+'). Substituir?'))return;
 const s=summary(scan.rows),extra=Number(String(scan.extra).replace(',','.'))||0;
 e.results[st.id]={name:st.name,classId:c.id,hits:s.hits,count:s.count,points:s.points,extra,grade:Math.round((s.points+extra)*100)/100,
  answers:scan.rows.map(r=>r.marked.map(k=>optName(r,k)).join('')),date:Date.now()};
 save();
 saved='Nota de '+st.name+' salva: '+num(e.results[st.id].grade)+'. Pode fotografar o próximo cartão.';
 scan=null;keepScan();render();
}

if(!db.classId&&db.classes[0])db.classId=db.classes[0].id;
initAppSwitch();
watchVersion(()=>{if(tab==='turmas'&&screenClasses.edit)throw new Error('salve ou cancele a turma que está editando');keepScan();store();});
render();
restoreScan();
// Sincroniza ao abrir, ao voltar para o app, quando a internet volta e a cada 30 segundos.
if(client){
 syncNow();
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncNow();});
 addEventListener('online',syncNow);
 setInterval(()=>{if(document.visibilityState==='visible')syncNow();},30000);
}
export {parseNames};
