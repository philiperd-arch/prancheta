// Link pessoal do professor: abre o portal dos simulados ou, se só houver pedidos avulsos, a página de sempre.
import cloudConfig from '../cloud-config.js';
import {publicRpc} from '../cloud.js';

const token=decodeURIComponent(location.hash.slice(1)).trim();
let wantsOld=false;
try{wantsOld=sessionStorage.getItem('prancheta.avulsos')==='1';sessionStorage.removeItem('prancheta.avulsos');}catch{}
const ask=name=>cloudConfig.url&&token.length>=32?publicRpc(cloudConfig,name,{p_token:token}).catch(()=>null):null;
const [sim,old]=await Promise.all([ask('collab_get'),ask('invite_get')]);
if(sim?.simulados?.length&&!wantsOld){
 await import('../colaborador/base.js');
 const {startPortal}=await import('../colaborador/app.js');
 await startPortal(document.getElementById('app'),token,sim,{old:Boolean(old?.requests?.length)});
}else{
 await import('./app.js');
 if(sim?.simulados?.length){
  const b=document.createElement('button');
  b.className='back-portal';b.textContent='← Voltar aos simulados';b.addEventListener('click',()=>location.reload());
  document.body.prepend(b);
 }
}
