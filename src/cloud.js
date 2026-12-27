// Acesso ao Supabase pela API REST (sem bibliotecas extras).
import {MAILER_URL} from './mail-script.js';
const SESSION='prancheta.cloud.session';
const TABLE='/rest/v1/workspace_items';
const INVITES='/rest/v1/question_invites',REQUESTS='/rest/v1/question_requests';
const REQUEST_FIELDS='id,invite_token,doc_id,doc_title,items,message,due,status,review,progress,received,submitted_at,imported_at,created_at,created_by';

export class CloudError extends Error{
 constructor(message,status=0,code=''){super(message);this.status=status;this.code=code;}
}

function explain(status,data){
 const text=String(data?.error_description||data?.msg||data?.message||data?.error||'');
 if(/invalid login credentials|invalid_grant/i.test(text)||data?.error_code==='invalid_credentials')return 'E-mail ou senha incorretos.';
 if(/email not confirmed/i.test(text))return 'Este e-mail ainda não foi confirmado no Supabase.';
 if(data?.code==='PGRST202')return 'Falta ativar esta parte no servidor: rode o arquivo supabase.sql de novo no Supabase.';
 if(/^PT4/.test(data?.code||''))return text;
 if(status===401)return 'Sua sessão expirou. Entre de novo.';
 if(status===403||data?.code==='42501')return 'Este e-mail não tem permissão para editar as avaliações. Peça para incluí-lo na lista de editores.';
 if(status===404&&!data?.code)return 'Endereço do Supabase não encontrado. Confira a url em src/cloud-config.js.';
 if(status===404||data?.code==='42P01'||data?.code==='PGRST205')return 'A tabela de avaliações não foi encontrada. Rode o arquivo supabase.sql no Supabase.';
 if(status===409)return 'Conflito de versão.';
 if(status>=500)return 'O servidor do Supabase não respondeu (ele pode estar pausado). Tente de novo em instantes.';
 return text||'Erro '+status+' no servidor.';
}

export function createClient({url,key},{fetch:http=(...a)=>globalThis.fetch(...a),storage=globalThis.localStorage,table=TABLE}={}){
 // Aceita o endereço com ou sem /rest/v1 no final.
 let root=String(url||'').trim();
 try{root=new URL(root).origin;}catch{root=root.replace(/\/+$/,'');}
 let session=null;
 try{session=JSON.parse(storage?.getItem(SESSION)||'null');}catch{}
 const keep=()=>{try{session?storage.setItem(SESSION,JSON.stringify(session)):storage.removeItem(SESSION);}catch{}};

 async function call(path,options){
  let res;
  try{res=await http(root+path,options);}
  catch{throw new CloudError('Sem conexão com o servidor.',0,'offline');}
  const data=res.status===204?null:await res.json().catch(()=>null);
  if(!res.ok)throw new CloudError(explain(res.status,data),res.status,data?.code||data?.error_code||'');
  return data;
 }
 async function auth(grant,body){
  const data=await call('/auth/v1/token?grant_type='+grant,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(body)});
  session={access:data.access_token,refresh:data.refresh_token,expires:Date.now()+(data.expires_in||3600)*1000,email:data.user?.email||session?.email||''};
  keep();
 }
 async function token(force=false){
  if(!session)throw new CloudError('Entre com seu e-mail e senha para sincronizar.',401,'no_session');
  if(force||Date.now()>session.expires-60000){
   try{await auth('refresh_token',{refresh_token:session.refresh});}
   catch(e){if(e.status&&e.status<500){session=null;keep();e.status=401;}throw e;}
  }
  return session.access;
 }
 const items=table;// tabela das partes (o corretor usa a sua própria)
 async function rest(method,query='',body,prefer,table=items){
  const send=async force=>call(table+query,{method,headers:{apikey:key,Authorization:'Bearer '+await token(force),'Content-Type':'application/json',...(prefer?{Prefer:prefer}:{})},body:body===undefined?undefined:JSON.stringify(body)});
  try{return await send(false);}
  catch(e){if(e.status===401&&e.code!=='no_session')return send(true);throw e;}
 }
 const eq=v=>encodeURIComponent(v);

 return {
  get configured(){return Boolean(root&&key);},
  get user(){return session?.email||null;},
  async signIn(email,password){await auth('password',{email:String(email).trim(),password});return session.email;},
  signOut(){
   const t=session?.access;
   session=null;keep();
   if(t)http(root+'/auth/v1/logout',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+t}}).catch(()=>{});
  },
  // Preferências da própria conta (user_metadata): cada pessoa só lê e muda a sua.
  getMeta:()=>rest('GET','',undefined,undefined,'/auth/v1/user').then(u=>u?.user_metadata||{}),
  setMeta:data=>rest('PUT','',{data},undefined,'/auth/v1/user').then(u=>u?.user_metadata||{}),
  // Envio automático (mail-script.js). O acesso da pessoa vai junto, então só para um endereço do Apps Script.
  // text/plain: o Apps Script não responde à consulta prévia que o navegador faz com application/json.
  async mailer(url,body){
   if(!MAILER_URL.test(url))throw new CloudError('Endereço do envio automático inválido.');
   const acesso=await token();let res,data;
   try{res=await http(url,{method:'POST',redirect:'follow',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...body,acesso})});data=JSON.parse(await res.text());}
   catch{throw Object.assign(new CloudError('O Google não confirmou o envio. Confira a internet e, no script: se “Quem pode acessar” está como “Qualquer pessoa” (e não “Qualquer pessoa com Conta do Google”) e se você autorizou o acesso com as duas caixas marcadas.',0,'mailer'),{stop:true});}
   if(!data?.ok)throw Object.assign(new CloudError(data?.erro||'O script não conseguiu enviar.',0,'mailer'),{stop:!!data?.parar});
   return data;
  },
  list:()=>rest('GET','?select=key,version,updated_at,updated_by'),
  async fetch(keys){
   const out=[];
   for(let i=0;i<keys.length;i+=40){
    const chunk=keys.slice(i,i+40).map(k=>'"'+k.replace(/"/g,'')+'"').join(',');
    out.push(...await rest('GET','?select=key,version,data,updated_at,updated_by&key=in.('+eq(chunk)+')'));
   }
   return out;
  },
  insert:(k,data)=>rest('POST','',{key:k,data},'return=representation').then(r=>r[0]),
  update:(k,data,version)=>rest('PATCH','?key=eq.'+eq(k)+'&version=eq.'+version,{data},'return=representation').then(r=>r[0]||null),
  // Presença: quem está editando qual questão (tabela presence; opcional).
  setPresence:(docId,itemId)=>rest('POST','?on_conflict=email',{email:session?.email,doc_id:docId||null,item_id:itemId||null},'resolution=merge-duplicates,return=minimal','/rest/v1/presence'),
  listPresence:()=>rest('GET','?select=email,doc_id,item_id,updated_at',undefined,undefined,'/rest/v1/presence'),
  // Histórico de versões (tabela workspace_history, preenchida pelo banco a cada gravação).
  history:key=>rest('GET','?key=eq.'+eq(key)+'&select=id,version,updated_by,updated_at&order=updated_at.desc&limit=150',undefined,undefined,'/rest/v1/workspace_history'),
  historyVersion:hid=>rest('GET','?id=eq.'+Number(hid)+'&select=data',undefined,undefined,'/rest/v1/workspace_history').then(r=>r[0]?.data),
  remove:(k,version)=>rest('DELETE','?key=eq.'+eq(k)+'&version=eq.'+version,undefined,'return=representation').then(r=>r[0]||null),
  // Pedidos de questões a outros professores (tabelas question_invites e question_requests).
  listInvites:()=>rest('GET','?select=token,name,email,active,created_at,sent_at,first_access_at,last_access_at,editing_at,expires_at&order=name',undefined,undefined,INVITES),
  saveInvite:invite=>rest('POST','?on_conflict=token',invite,'resolution=merge-duplicates,return=representation',INVITES).then(r=>r[0]),
  updateInvite:(token,patch)=>rest('PATCH','?token=eq.'+eq(token),patch,'return=representation',INVITES).then(r=>r[0]||null),
  listRequests:()=>rest('GET','?select='+REQUEST_FIELDS+'&order=created_at.desc&limit=500',undefined,undefined,REQUESTS),
  getRequest:rid=>rest('GET','?id=eq.'+eq(rid)+'&select='+REQUEST_FIELDS+',submission,history',undefined,undefined,REQUESTS).then(r=>r[0]||null),
  createRequest:req=>rest('POST','',req,'return=representation',REQUESTS).then(r=>r[0]),
  updateRequest:(rid,patch)=>rest('PATCH','?id=eq.'+eq(rid),patch,'return=representation',REQUESTS).then(r=>r[0]||null),
  // Só se a pessoa ainda não enviou (senão devolve null e nada muda).
  updateOpenRequest:(rid,patch)=>rest('PATCH','?id=eq.'+eq(rid)+'&status=eq.open',patch,'return=representation',REQUESTS).then(r=>r[0]||null),
  // Simulados com várias turmas: só por funções do servidor (sim_…), que conferem as regras.
  // Turmas e notas do corretor do celular (aqui só leitura).
  correctorItems:()=>rest('GET','?select=key,data',undefined,undefined,'/rest/v1/corretor_items'),
  rpc:(name,args={})=>rest('POST',name,args,undefined,'/rest/v1/rpc/')
 };
}

// Funções abertas a quem não tem conta (página do convidado): só a chave pública do projeto.
export async function publicRpc({url,key},name,args,{fetch:http=(...a)=>globalThis.fetch(...a)}={}){
 let root=String(url||'').trim();
 try{root=new URL(root).origin;}catch{root=root.replace(/\/+$/,'');}
 let res;
 try{res=await http(root+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(args)});}
 catch{throw new CloudError('Sem conexão com o servidor. Confira a internet e tente de novo.',0,'offline');}
 const data=res.status===204?null:await res.json().catch(()=>null);
 if(!res.ok){
  const msg=String(data?.message||'');
  if(res.status===404||data?.code==='PGRST202')throw new CloudError('O sistema de pedidos ainda não foi ativado. Avise quem enviou o link.',404,data?.code||'');
  throw new CloudError(/^[A-ZÁÉÍÓÚ]/.test(msg)&&!/[{}]/.test(msg)?msg:explain(res.status,data),res.status,data?.code||'');
 }
 return data;
}
