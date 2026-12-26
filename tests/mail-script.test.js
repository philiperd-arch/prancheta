import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {cleanMailerUrl,mailScript} from '../src/mail-script.js';
import {createClient} from '../src/cloud.js';

const URL_='https://script.google.com/macros/s/AKfycbTESTE_0123456789-abc/exec';
// Roda o script com um Google e um Supabase de mentira.
function google({user='dono@x.br',invites={T1:{email:'prof@x.br',active:true},T2:{email:'fora@x.br',active:false}},quota=100}={}){
 const sent=[];
 const box=vm.createContext({JSON,String,encodeURIComponent,
  ContentService:{MimeType:{JSON:'json'},createTextOutput:t=>({text:t,setMimeType(){return this;}})},
  MailApp:{getRemainingDailyQuota:()=>quota-sent.length,sendEmail:(to,subject,body,o)=>sent.push({to,subject,body,html:o?.htmlBody})},
  UrlFetchApp:{fetch:(u,o)=>{
   const ok=o.headers.Authorization==='Bearer bom'&&o.headers.apikey==='chave',t=new URL(u).searchParams.get('token')?.slice(3),out=(c,d)=>({getResponseCode:()=>c,getContentText:()=>JSON.stringify(d)});
   if(!ok)return out(401,{});return u.includes('/auth/')?out(200,{email:user}):out(200,invites[t]?[invites[t]]:[]);
  }}});
 vm.runInContext(mailScript({url:'https://p.supabase.co/',key:'chave',email:'Dono@x.br'}),box);
 return {sent,post:p=>JSON.parse(box.doPost({postData:{contents:JSON.stringify(p)}}).text)};
}
const convite={acao:'convite',acesso:'bom',convite:'T1',assunto:'Pedido',texto:'Olá',html:'<b>Olá</b>'};

test('script: manda o convite só para o e-mail do cadastro',()=>{
 const g=google(),r=g.post({...convite,to:'outro@x.br'});
 assert.equal(r.ok,true);assert.equal(r.restam,99);
 assert.deepEqual({...g.sent[0]},{to:'prof@x.br',subject:'Pedido',body:'Olá',html:'<b>Olá</b>'});
});
test('script: recusa quem não é a conta dona, acesso inválido, convite cancelado ou inexistente e limite do dia',()=>{
 for(const [g,p] of [[google({user:'outro@x.br'}),convite],[google(),{...convite,acesso:'ruim'}],[google(),{...convite,convite:'T2'}],[google(),{...convite,convite:'nada'}],[google({quota:0}),convite],[google(),{...convite,acao:'x'}]]){
  const r=g.post(p);assert.equal(r.ok,false);assert.ok(r.erro);assert.equal(g.sent.length,0);
 }
});
test('script: o teste vai só para a própria conta',()=>{
 const g=google();assert.equal(g.post({acao:'teste',acesso:'bom'}).ok,true);assert.equal(g.sent[0].to,'Dono@x.br');
});
test('endereço do envio: só o do Apps Script',()=>{
 assert.equal(cleanMailerUrl(' '+URL_+'?x=1 '),URL_);
 assert.ok(cleanMailerUrl('https://script.google.com/a/macros/escola.br/s/AKfycbTESTE_0123456789-abc/exec'));
 for(const u of ['','https://script.google.com/macros/s/AKfycbTESTE_0123456789-abc/dev','https://script.google.com.mal.br/macros/s/AKfycbTESTE_0123456789-abc/exec','http://script.google.com/macros/s/AKfycbTESTE_0123456789-abc/exec','https://mal.br/?https://script.google.com/macros/s/AKfycbTESTE_0123456789-abc/exec'])assert.equal(cleanMailerUrl(u),'');
});
test('cliente: o acesso da conta só vai para o Apps Script',async()=>{
 const calls=[],store={getItem:()=>JSON.stringify({access:'bom',refresh:'r',expires:Date.now()+9e6,email:'dono@x.br'}),setItem(){},removeItem(){}};
 let reply='{"ok":true,"restam":5}';
 const c=createClient({url:'https://p.supabase.co',key:'chave'},{storage:store,fetch:async(u,o)=>{calls.push([u,o]);return new Response(reply);}});
 await assert.rejects(c.mailer('https://mal.br/exec',{}));assert.equal(calls.length,0);
 assert.equal((await c.mailer(URL_,{acao:'teste'})).restam,5);assert.equal(JSON.parse(calls[0][1].body).acesso,'bom');assert.match(calls[0][1].headers['Content-Type'],/^text\/plain/);
 reply='<html>Faça login</html>';await assert.rejects(c.mailer(URL_,{}),e=>e.stop===true);
 reply='{"ok":false,"erro":"Cancelado"}';await assert.rejects(c.mailer(URL_,{}),e=>e.message==='Cancelado'&&!e.stop);
});
