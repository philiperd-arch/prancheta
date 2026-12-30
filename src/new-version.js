// Aviso "Há uma versão nova": a página aberta não percebe sozinha que o site mudou. De tempos em tempos, e ao voltar para ela,
// lê de novo o próprio HTML: os arquivos do site pronto têm um código no nome que muda a cada versão. Não usa nada do servidor.
// No computador (servidor de desenvolvimento) os nomes não têm código, e o aviso não funciona nem faz falta.
// O estilo (new-version.css) é ligado por quem chama, para os testes poderem ler este arquivo.

const EVERY=5*60e3,GAP=60e3,SNOOZE=60*60e3;
// Nomes dos arquivos ligados no HTML: "editor-Ab12.js", "styles-Cd34.css".
export const filesIn=html=>[...String(html||'').matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="[^"]*?assets\/([^"/?#]+\.(?:js|css))"/g)].map(m=>m[1]);
// Há versão nova quando a página do site pede algum arquivo que esta não carregou. Resposta sem nenhum arquivo
// (erro, tela de login do Wi-Fi) não conta.
export const isNewer=(mine,html)=>{const now=filesIn(html);return now.length>0&&now.some(f=>!mine.includes(f));};

// before: guarda o que está sendo feito antes de recarregar. Se falhar, a página não recarrega; o texto do erro aparece no aviso.
export function watchVersion(before=()=>{}){
 const mine=[...document.querySelectorAll('script[src],link[href]')].map(e=>(e.src||e.href).match(/\/assets\/([^/?#]+\.(?:js|css))/)?.[1]).filter(Boolean);
 if(!mine.length)return;
 let last=0,quiet=0,bar=null;
 const close=()=>{bar?.remove();bar=null;};
 function show(){
  if(bar||Date.now()<quiet)return;
  bar=document.createElement('div');bar.className='new-version';bar.setAttribute('role','status');
  bar.innerHTML='<p><b>Há uma versão nova.</b> <span>Seu trabalho será salvo.</span></p><button type="button" class="nv-go">Atualizar</button>'+
   '<button type="button" class="nv-x" title="Agora não" aria-label="Agora não"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>';
  const go=bar.querySelector('.nv-go'),text=bar.querySelector('span');
  bar.querySelector('.nv-x').addEventListener('click',()=>{quiet=Date.now()+SNOOZE;close();});
  go.addEventListener('click',async()=>{
   go.disabled=true;go.textContent='Salvando…';
   try{await before();location.reload();}
   catch(e){text.textContent='Não atualizei: '+(e?.message||'não foi possível salvar')+'.';bar?.classList.add('failed');last=Date.now();setTimeout(close,6000);}// sai da frente dos botões e volta na próxima conferência
   // Também quando a própria tela pergunta se pode sair e a pessoa escolhe ficar.
   setTimeout(()=>{go.disabled=false;go.textContent='Atualizar';},600);
  });
  document.body.append(bar);
 }
 async function check(){
  if(bar||document.hidden||Date.now()-last<GAP||Date.now()<quiet)return;
  last=Date.now();
  try{const r=await fetch(location.pathname,{cache:'no-store'});if(r.ok&&isNewer(mine,await r.text()))show();}catch{}// sem internet: tenta depois
 }
 setTimeout(check,3000);setInterval(check,EVERY);
 addEventListener('focus',check);document.addEventListener('visibilitychange',check);
 // Uma parte da página que ainda não tinha sido aberta já não existe no site: confere na hora.
 addEventListener('vite:preloadError',()=>{last=0;check();});
}
