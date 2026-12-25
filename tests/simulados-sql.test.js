// Regras no servidor: roda o supabase.sql de verdade num PostgreSQL dentro do Node (PGlite).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID as uid} from 'node:crypto';
import {buildMatrix,compatible,indexData,linkProblem,summary} from '../src/linking.js';
import {blankContent,readContent} from '../src/question-text.js';

const lib=await import(process.env.PGLITE||'@electric-sql/pglite').catch(()=>null);
const TA='a'.repeat(43),TB='b'.repeat(43);
async function start(){
 const db=new lib.PGlite();
 // O que o Supabase já traz pronto: papéis, auth.jwt() e a permissão padrão para executar funções novas.
 await db.exec(`create role anon; create role authenticated; create schema auth; grant usage on schema auth to anon, authenticated;
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
  alter default privileges in schema public grant execute on functions to anon, authenticated;`);
 const sql=await readFile(new URL('../supabase.sql',import.meta.url),'utf8');
 await db.exec(sql);await db.exec(sql);// pode rodar de novo sem perder dados
 await db.exec(`insert into public.editors values ('org@x.br'); insert into public.question_invites (token,name,email) values ('${TA}','Ana','ana@x.br'),('${TB}','Beto','beto@x.br');`);
 const as=async(role,email,name,args)=>{
  await db.exec(`set role ${role}; select set_config('request.jwt.claims','${email?JSON.stringify({email}):''}',false);`);
  try{const keys=Object.keys(args);return (await db.query('select public.'+name+'('+keys.map((k,i)=>k+' => $'+(i+1)).join(',')+') v',keys.map(k=>args[k]&&typeof args[k]==='object'?JSON.stringify(args[k]):args[k]))).rows[0].v;}
  finally{await db.exec('reset role');}
 };
 return {db,org:(n,a={})=>as('authenticated','org@x.br',n,a),other:(n,a={})=>as('authenticated','fora@x.br',n,a),ana:(n,a={})=>as('anon','',n,{p_token:TA,...a}),beto:(n,a={})=>as('anon','',n,{p_token:TB,...a})};
}
const text=(t,over={})=>readContent(blankContent(over),t);
const QA='Um motor tem velocidade nominal de 1800 rpm em malha fechada. Qual é o erro estacionário do sistema?\nA) 0 rpm\nB) 5 rpm\nC) 10 rpm\nGabarito: B';
const QB='Cite a função do bloco derivativo em um controlador industrial de temperatura.\nA) antecipar\nB) somar\nC) zerar\nGabarito: A';
async function setup(api,classes=[['3M1AID','M'],['3V1AID','V']],over={}){
 const id=uid(),exams=[],requests=[];
 for(const [className,shift] of classes)for(const modality of ['regular','recovery']){const e={id:uid(),className,shift,modality,course:'Automação',year:'3º ano'};exams.push(e);requests.push({id:uid(),examId:e.id,disciplineId:'ca',discipline:'Controle Automático',count:1,invite:TA,...over});}
 await api.org('sim_save',{p:{id,title:'Simulado 1',exams,requests}});
 return {id,exams,requests,r:(c,m)=>requests[exams.findIndex(e=>e.className===c&&e.modality===m)].id,e:(c,m)=>exams.find(e=>e.className===c&&e.modality===m).id};
}
const save=(api,s,q,content,version=0)=>api.ana('collab_save',{p_question:q,p_version:version,p_simulado:s.id,p_discipline:'ca',p_content:content});

test('simulados no servidor',{skip:lib?false:'PGlite não instalado (pnpm install)'},async t=>{
 const api=await start();
 await t.test('a regra de compatibilidade é a mesma da interface, em todas as combinações',async()=>{
  for(const s1 of 'MVNI')for(const s2 of 'MVNI')for(const m1 of ['regular','recovery'])for(const m2 of ['regular','recovery']){
   const {rows:[x]}=await api.db.query('select public.sim__compat($1,$2,$3,$4) v',[s1,m1,s2,m2]);
   assert.equal(x.v===null,compatible({shift:s1,modality:m1},{shift:s2,modality:m2}));
  }
 });
 await t.test('rascunho do convite: versões, conflito, imagens e link desativado',async()=>{
  assert.deepEqual(await api.beto('invite_draft_get'),{rev:0});
  const a=await api.beto('invite_draft_save',{p_rev:0,p_data:{items:{x:1}},p_refs:['i1']});
  assert.deepEqual(a,{rev:1,missing:['i1']});
  await api.beto('invite_draft_pic_save',{p_ref:'i1',p_pic:{url:'data:image/png;base64,AA'}});
  await assert.rejects(api.beto('invite_draft_pic_save',{p_ref:'i2',p_pic:{url:'http://x'}}),/Imagem inválida/);
  assert.deepEqual(await api.beto('invite_draft_save',{p_rev:0,p_data:{items:{}}}),{conflict:true,rev:1});
  assert.deepEqual(await api.beto('invite_draft_get',{p_rev:0}),{rev:1,data:{items:{x:1}}});
  assert.deepEqual(await api.beto('invite_draft_get',{p_rev:1}),{rev:1});
  assert.deepEqual(Object.keys(await api.beto('invite_draft_pics_get',{p_refs:['i1','i9']})),['i1']);
  // Cada link só vê o seu, e a tabela não abre direto.
  assert.deepEqual(await api.ana('invite_draft_get'),{rev:0});
  await api.db.exec('set role authenticated');await assert.rejects(api.db.query('select * from public.invite_drafts'),/permission denied/);await api.db.exec('reset role');
  await api.db.query('update public.question_invites set active=false where token=$1',[TB]);
  assert.equal(await api.beto('invite_draft_get'),null);
  await assert.rejects(api.beto('invite_draft_save',{p_rev:1,p_data:{}}),/não é válido/);
  await api.db.query('update public.question_invites set active=true where token=$1',[TB]);
 });
 await t.test('exemplo 1: duas questões, quatro solicitações, e as combinações proibidas',async()=>{
  const s=await setup(api),A=uid(),B=uid();
  const a=await save(api,s,A,text(QA));await save(api,s,B,text(QB));
  await api.ana('collab_link',{p_question:A,p_request:s.r('3M1AID','regular')});
  await assert.rejects(api.ana('collab_link',{p_question:A,p_request:s.r('3M1AID','recovery')}),/mesmo turno/);
  await assert.rejects(api.ana('collab_link',{p_question:A,p_request:s.r('3V1AID','regular')}),/regulares de turnos diferentes/);
  await api.ana('collab_link',{p_question:A,p_request:s.r('3V1AID','recovery')});
  await api.ana('collab_link',{p_question:B,p_request:s.r('3V1AID','regular')});
  await api.ana('collab_link',{p_question:B,p_request:s.r('3M1AID','recovery')});
  const d=await api.org('sim_load',{p_simulado:s.id}),sum=summary(buildMatrix(d));
  assert.deepEqual([sum.unique,sum.wanted,sum.assigned,sum.approved,sum.draft],[2,4,4,0,2]);
  assert.deepEqual(d.questions.map(q=>q.seq),[1,2]);
  // Interface e servidor recusam pelos mesmos motivos.
  const ix=indexData(d);for(const q of d.questions)for(const r of d.requests){const why=linkProblem(ix,q,r);assert.ok(why);await assert.rejects(api.org('sim_link',{p_question:q.id,p_request:r.id}),e=>{assert.equal(e.message,why);return true;});}
  // Envio, aprovação, montagem e finalização.
  for(const q of [A,B])await api.ana('collab_send',{p_question:q});
  await assert.rejects(save(api,s,A,text(QA+' '),a.version),/já foi enviada/);
  for(const q of [A,B])await api.org('sim_review',{p_question:q,p_status:'approved'});
  await assert.rejects(api.org('sim_finalize',{p_exam:s.e('3M1AID','regular'),p_versions:{[A]:99}}),/desatualizada/);
  await api.org('sim_finalize',{p_exam:s.e('3M1AID','regular'),p_versions:{[A]:a.version}});
  await assert.rejects(api.ana('collab_unlink',{p_question:A,p_request:s.r('3M1AID','regular')}),/finalizada/);
  // Mudar a questão depois: a avaliação finalizada guarda a versão antiga; as outras pedem nova revisão.
  await api.ana('collab_reopen',{p_question:A});
  await save(api,s,A,text(QA.replace('1800','1750')),a.version);
  const {rows:[x]}=await api.db.query('select snapshot from public.sim_exams where id=$1',[s.e('3M1AID','regular')]);
  assert.match(x.snapshot[0].content.statement,/1800/);
  const after=await api.org('sim_load',{p_simulado:s.id});
  assert.equal(after.questions[0].status,'draft');assert.equal(summary(buildMatrix(after)).approved,3);
 });
 await t.test('cópia idêntica continua presa às mesmas regras, mesmo com mudanças só na aparência',async()=>{
  const s=await setup(api),A=uid();await save(api,s,A,text(QA));
  await api.ana('collab_link',{p_question:A,p_request:s.r('3M1AID','regular')});
  const C=await api.ana('collab_duplicate',{p_question:A,p_simulado:s.id}),bad=()=>assert.rejects(api.ana('collab_link',{p_question:C,p_request:s.r('3V1AID','regular')}),/turnos diferentes/);
  await bad();
  let v=1;
  const fakes=['Questão 7) um  MOTOR tem **velocidade** nominal de\n1800 rpm em malha fechada. Qual é o _erro_ estacionario do sistema?\nA) 0 rpm\nB) 5 rpm\nC) 10 rpm.\nGabarito: B',
   'Um motor tem velocidade nominal de 1800 rpm em malha fechada. Qual é o erro estacionário do sistema?\nA) 10 rpm\nB) 0 rpm\nC) 5 rpm\nGabarito: C'];
  for(const f of fakes){v=(await save(api,s,C,text(f),v)).version;await bad();}
  // Conteúdo diferente: pode, mas voltar ao texto original vira conflito e não dá para enviar.
  v=(await save(api,s,C,text(QB),v)).version;
  await api.ana('collab_link',{p_question:C,p_request:s.r('3V1AID','regular')});
  v=(await save(api,s,C,text(QA),v)).version;
  await assert.rejects(api.ana('collab_send',{p_question:C}),/turnos diferentes/);
  const d=await api.org('sim_load',{p_simulado:s.id}),m=buildMatrix(d);
  assert.equal(m.conflicts.size,2);assert.equal(summary(m).assigned,0);
  assert.equal(d.questions.find(q=>q.id===C).originId,A);
 });
 await t.test('questão muito parecida só é aprovada com a confirmação do organizador',async()=>{
  const s=await setup(api),A=uid();await save(api,s,A,text(QA));
  await api.ana('collab_link',{p_question:A,p_request:s.r('3M1AID','regular')});
  const C=await api.ana('collab_duplicate',{p_question:A,p_simulado:s.id});
  await save(api,s,C,text(QA.replace('1800','1750')),1);
  await api.ana('collab_link',{p_question:C,p_request:s.r('3V1AID','regular')});
  await api.ana('collab_send',{p_question:C});
  assert.equal((await api.org('sim_load',{p_simulado:s.id})).doubts.length,1);
  await assert.rejects(api.org('sim_review',{p_question:C,p_status:'approved'}),/muito parecida/);
  await api.org('sim_review',{p_question:C,p_status:'approved',p_confirm:true});
  assert.equal((await api.org('sim_load',{p_simulado:s.id})).doubts.length,0);
 });
 await t.test('questões já aprovadas que ficam parecidas podem ser confirmadas depois; o e-mail de quem revisa não vai ao professor',async()=>{
  const s=await setup(api),A=uid(),C=uid();await save(api,s,A,text(QA));await save(api,s,C,text(QA.replace('1800','1650')));
  await api.ana('collab_link',{p_question:A,p_request:s.r('3M1AID','regular')});await api.ana('collab_link',{p_question:C,p_request:s.r('3M1AID','recovery')});
  await api.org('sim_unlink',{p_question:C,p_request:s.r('3M1AID','recovery')});await api.org('sim_link',{p_question:C,p_request:s.r('3V1AID','recovery')});
  for(const q of [A,C]){await api.ana('collab_send',{p_question:q});await api.org('sim_review',{p_question:q,p_status:'approved'});}
  await api.org('sim_unlink',{p_question:C,p_request:s.r('3V1AID','recovery')});await api.org('sim_link',{p_question:C,p_request:s.r('3V1AID','regular')});
  assert.equal((await api.org('sim_load',{p_simulado:s.id})).doubts.length,1);
  await api.org('sim_review',{p_question:C,p_status:'approved',p_confirm:true});
  assert.equal((await api.org('sim_load',{p_simulado:s.id})).doubts.length,0);
  await api.org('sim_bank_add',{p_discipline_id:'ca',p_discipline:'Controle Automático',p_author:'',p_content:text('Pergunta do organizador sobre realimentação?\nA) x\nB) y\nGabarito: A')});
  assert.doesNotMatch(JSON.stringify([await api.ana('collab_get'),await api.ana('collab_bank',{p_discipline:'ca'})]),/@x\.br/);
 });
 await t.test('imagem diferente é outra questão; só o nome da imagem, não',async()=>{
  const h=async(name,data)=>(await api.db.query('select public.sim__hash($1) v',[JSON.stringify(text('Veja:\n!['+name+']\nA) 1\nB) 2',{images:{[name]:{url:'data:image/png;base64,'+data}}}))])).rows[0].v;
  assert.equal(await h('a','AAAA'),await h('b','AAAA'));assert.notEqual(await h('a','AAAA'),await h('a','BBBB'));
  const n=async(a)=>(await api.db.query('select public.sim__hash($1) v',[JSON.stringify(text(a+'\nA) 1\nB) 2'))])).rows[0].v;
  assert.equal(await n('x²'),await n('x^2^'));assert.notEqual(await n('10³'),await n('103'));assert.notEqual(await n('1,5 V'),await n('15 V'));
 });
 await t.test('quantidade pedida, versão antiga e disciplina',async()=>{
  const s=await setup(api,[['3M1AID','M']],{count:2}),q=[uid(),uid(),uid()],r=s.r('3M1AID','regular');
  await save(api,s,q[0],text(QA));await save(api,s,q[1],text(QB));await save(api,s,q[2],text('Outra?\nA) x\nB) y\nGabarito: A'));
  await api.ana('collab_link',{p_question:q[0],p_request:r});await api.ana('collab_link',{p_question:q[1],p_request:r});
  await assert.rejects(api.ana('collab_link',{p_question:q[2],p_request:r}),/todas as questões/);
  await assert.rejects(api.org('sim_save',{p:{id:s.id,title:'x',requests:[{...s.requests[0],count:1}]}}),/já tem 2/);
  await assert.rejects(api.org('sim_save',{p:{id:s.id,title:'x',removedExams:[s.exams[0].id]}}),/já tem questões/);
  await save(api,s,q[2],text('Nova?\nA) x\nB) y'),1);
  await assert.rejects(save(api,s,q[2],text('Antiga?\nA) x\nB) y'),1),/alterada em outro lugar/);
  await assert.rejects(api.ana('collab_send',{p_question:q[2]}),/gabarito/);
  await assert.rejects(api.ana('collab_save',{p_question:uid(),p_version:0,p_simulado:s.id,p_discipline:'zz',p_content:text(QA)}),/não tem solicitação/);
  // Substituição que falha não perde a questão antiga.
  await assert.rejects(api.org('sim_link',{p_question:q[1],p_request:r,p_replace:q[0]}),/já está nesta avaliação/);
  assert.equal((await api.org('sim_load',{p_simulado:s.id})).links.length,2);
 });
 await t.test('cada um só alcança o que é seu; tabelas e funções internas fechadas',async()=>{
  const s=await setup(api),A=uid();await save(api,s,A,text(QA));
  const b=await api.beto('collab_get');assert.deepEqual([b.requests.length,b.questions.length,b.simulados.length],[0,0,0]);
  for(const [fn,args] of [['collab_link',{p_question:A,p_request:s.requests[0].id}],['collab_send',{p_question:A}],['collab_delete',{p_question:A}],['collab_bank',{p_discipline:'ca'}],['collab_duplicate',{p_question:A,p_simulado:s.id}]])await assert.rejects(api.beto(fn,args));
  await assert.rejects(api.beto('collab_save',{p_question:A,p_version:1,p_simulado:s.id,p_discipline:'ca',p_content:text(QB)}),/outra pessoa/);
  await assert.rejects(api.other('sim_load',{p_simulado:s.id}),/organizadores/);
  await assert.rejects(api.ana('collab_get',{p_token:'x'.repeat(43)}),/não é válido/);
  const {rows}=await api.db.query(`select p.proname, has_function_privilege('anon',p.oid,'execute') a, has_function_privilege('authenticated',p.oid,'execute') u from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and (p.proname like 'sim\\_%' or p.proname like 'collab\\_%')`);
  for(const f of rows){assert.equal(f.a,f.proname.startsWith('collab_'),f.proname);assert.equal(f.u,!f.proname.startsWith('sim__'),f.proname);}
  for(const table of ['sim_links','sim_questions','sim_requests','sim_exams','sim_simulados'])for(const role of ['anon','authenticated']){
   await api.db.exec('set role '+role);await assert.rejects(api.db.query('select * from public.'+table),/permission denied/);await api.db.exec('reset role');
  }
 });
 await t.test('banco: só aprovadas e liberadas, com histórico de uso, sob as mesmas regras',async()=>{
  const s=await setup(api,[['2M1','M'],['2V1','V']]);
  const n=await api.org('sim_bank_add',{p_discipline_id:'ca',p_discipline:'Controle Automático',p_author:'Beto',p_content:text('Do banco?\nA) x\nB) y\nGabarito: A')});
  await assert.rejects(api.org('sim_bank_add',{p_discipline_id:'ca',p_discipline:'Controle Automático',p_author:'',p_content:text('DO BANCO?\nA) y\nB) x\nGabarito: B')}),/já está no banco/);
  await api.ana('collab_link',{p_question:n,p_request:s.r('2M1','regular')});
  await assert.rejects(api.ana('collab_link',{p_question:n,p_request:s.r('2V1','regular')}),/turnos diferentes/);
  const bank=await api.ana('collab_bank',{p_discipline:'ca'}),q=bank.find(x=>x.id===n);
  assert.equal(q.usage.length,1);assert.equal(q.mine,false);assert.equal('owner' in q,false);
  assert.ok(bank.every(x=>x.mine||x.inBank));
  const got=await api.ana('collab_get');assert.ok(got.questions.some(x=>x.id===n&&!x.mine));assert.equal(JSON.stringify(got).includes(TA),false);
  await assert.rejects(api.ana('collab_reopen',{p_question:n}),/não encontrada/);
 });
 await t.test('devolver para ajustes, reenviar e trocar o professor',async()=>{
  const s=await setup(api,[['4M1','M']]),A=uid();const a=await save(api,s,A,text(QA));
  await assert.rejects(api.ana('collab_send',{p_question:A}),/Vincule/);
  await api.ana('collab_link',{p_question:A,p_request:s.r('4M1','regular')});await api.ana('collab_send',{p_question:A});
  await assert.rejects(api.org('sim_review',{p_question:A,p_status:'changes',p_note:' '}),/precisa mudar/);
  await api.org('sim_review',{p_question:A,p_status:'changes',p_note:'Rever a alternativa C'});
  const got=(await api.ana('collab_get')).questions.find(q=>q.id===A);assert.deepEqual([got.status,got.note],['changes','Rever a alternativa C']);
  await save(api,s,A,text(QA.replace('10 rpm','12 rpm')),a.version);await api.ana('collab_send',{p_question:A});
  await api.org('sim_review',{p_question:A,p_status:'approved'});
  // Edição do organizador numa questão aprovada pede nova aprovação.
  const cur=(await api.org('sim_load',{p_simulado:s.id})).questions[0];
  await api.org('sim_edit',{p_question:A,p_version:cur.version,p_content:text(QA)});
  assert.equal((await api.org('sim_load',{p_simulado:s.id})).questions[0].status,'sent');
  assert.ok((await api.org('sim_versions_of',{p_question:A})).length>=3);
  await api.org('sim_request_set',{p_request:s.r('4M1','recovery'),p_patch:{invite:TB,due:'2026-12-30'}});
  const b=await api.beto('collab_get');assert.equal(b.requests.length,1);assert.equal(b.requests[0].due,'2026-12-30');
  await api.org('sim_delete',{p_simulado:s.id});assert.equal(await api.org('sim_load',{p_simulado:s.id}),null);
 });
 await api.db.close();
});
