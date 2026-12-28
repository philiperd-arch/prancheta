// Verificação ortográfica com um dicionário no formato do Hunspell (.aff com as terminações, .dic com as palavras).
// Procura a palavra tirando a terminação e o prefixo, sem montar a lista de todas as formas (seriam milhões).
// Não depende do navegador: roda num Worker (worker.js) e nos testes.
const cap=w=>w[0].toUpperCase()+w.slice(1);
export function createSpeller(aff,dic){
 const suffixes=new Map(),prefixes=new Map(),rep=[],near=new Map(),breaks=[];
 let forbidden='',noSuggest='',cross={};
 for(const line of aff.split(/\r?\n/)){
  const p=line.split(/\s+/),k=p[0];
  if(k==='SFX'||k==='PFX'){
   if(/^\d+$/.test(p[3])&&p.length<5){cross[k+p[1]]=p[2]==='Y';continue;}
   const add=p[3]==='0'?'':p[3].split('/')[0],strip=p[2]==='0'?'':p[2],cond=!p[4]||p[4]==='.'?null:new RegExp(k==='SFX'?p[4]+'$':'^'+p[4],'u');
   const map=k==='SFX'?suffixes:prefixes;
   if(!map.has(add))map.set(add,[]);
   map.get(add).push({flag:p[1],strip,cond,cross:cross[k+p[1]]});
  }else if(k==='REP'&&p[2])rep.push([p[1],p[2].replace(/_/g,' ')]);
  else if(k==='MAP'&&!/^\d/.test(p[1]))for(const c of p[1])near.set(c,[...p[1]].filter(x=>x!==c&&(x===x.toUpperCase())===(c===c.toUpperCase())));
  else if(k==='BREAK'&&!/^\d/.test(p[1]))breaks.push(p[1]);
  else if(k==='FORBIDDENWORD')forbidden=p[1];
  else if(k==='NOSUGGEST')noSuggest=p[1];
 }
 const words=new Map();
 for(const line of dic.split(/\r?\n/).slice(1)){
  if(!line)continue;
  const i=line.indexOf('/'),w=i<0?line:line.slice(0,i),f=i<0?'':line.slice(i+1).split(/\s/)[0];
  words.set(w,words.has(w)?words.get(w)+f:f);
 }
 const maxS=Math.max(...[...suffixes.keys()].map(x=>x.length)),maxP=Math.max(...[...prefixes.keys()].map(x=>x.length));
 const has=(root,flag,flag2)=>{const f=words.get(root);return f!==undefined&&f.includes(flag)&&(!flag2||f.includes(flag2))&&!(forbidden&&f.includes(forbidden));};
 // Terminação: tira o que ela acrescenta, devolve o que ela tirou e confere se a palavra-base aceita essa regra.
 function bySuffix(w,prefixFlag){
  for(let n=0;n<=Math.min(maxS,w.length);n++){
   const rules=suffixes.get(n?w.slice(-n):'');
   if(rules)for(const r of rules){
    if(prefixFlag&&!r.cross)continue;
    const root=w.slice(0,w.length-n)+r.strip;
    if(root&&has(root,r.flag,prefixFlag)&&(!r.cond||r.cond.test(root)))return true;
   }
  }
  return false;
 }
 function known(w){
  const f=words.get(w);
  if(f!==undefined)return !(forbidden&&f.includes(forbidden));
  if(bySuffix(w))return true;
  for(let n=1;n<=Math.min(maxP,w.length-1);n++){
   const rules=prefixes.get(w.slice(0,n));
   if(rules)for(const r of rules){
    const root=r.strip+w.slice(n);
    if(r.cond&&!r.cond.test(root))continue;
    if(has(root,r.flag)||(r.cross&&bySuffix(root,r.flag)))return true;
   }
  }
  return false;
 }
 // Início de frase e título em maiúsculas valem; nome próprio escrito com minúscula, não.
 function form(w){
  if(known(w))return true;
  const low=w.toLowerCase();
  if(w===low)return false;
  if(w===w.toUpperCase())return known(low)||known(cap(low));
  return w===cap(low)&&known(low);
 }
 function check(w){
  if(!w||form(w))return true;
  const parts=w.split('-');
  return parts.length>1&&parts.every(p=>p&&form(p));
 }
 const ABC='aeosirnmtudlcpgbfvhãáçqéíjzxóêúõâôàkwy';
 function near1(w){
  const out=[];
  for(let i=0;i<w.length-1;i++)out.push(w.slice(0,i)+w[i+1]+w[i]+w.slice(i+2));
  for(let i=0;i<=w.length;i++)for(const c of ABC)out.push(w.slice(0,i)+c+w.slice(i));
  for(let i=0;i<w.length;i++)out.push(w.slice(0,i)+w.slice(i+1));
  for(let i=0;i<w.length;i++)for(const c of ABC)if(c!==w[i])out.push(w.slice(0,i)+c+w.slice(i+1));
  return out;
 }
 // Trocas de acento e de cedilha, até três na mesma palavra.
 function accents(w){
  let all=new Set([w]),step=[w];
  for(let k=0;k<3;k++){const next=[];for(const x of step)for(let i=0;i<x.length;i++)for(const c of near.get(x[i])||[]){const y=x.slice(0,i)+c+x.slice(i+1);if(!all.has(y)&&all.size<4000){all.add(y);next.push(y);}}step=next;}
  all.delete(w);return [...all];
 }
 function replaced(w){
  const out=[];
  for(const [from,to] of rep)for(let i=w.indexOf(from);i>=0;i=w.indexOf(from,i+1))out.push(w.slice(0,i)+to+w.slice(i+from.length));
  return out;
 }
 const base=w=>w.normalize('NFD').replace(/\p{M}/gu,'');
 function suggest(word,limit=5){
  const low=word.toLowerCase(),found=new Map();
  // Com hífen, só o que o dicionário tem inteiro; em duas palavras, nada de pedaços soltos ("correm ti").
  const whole=p=>/^(a|à|e|é|o|as|os|às|ao|da|de|do|em|na|no|se|um|com|por|sem|que)$/.test(p)||p.length>4;
  const ok=x=>!/^\s|\s$|--/.test(x)&&(x.includes('-')&&!low.includes('-')?known(x)&&x.split('-').every(p=>p.length>2||/^(se|me|te|lo|la|os|as|o|a|no|na)$/.test(p)):x.split(' ').every(p=>check(p)&&(!x.includes(' ')||whole(p))&&!(noSuggest&&words.get(p)?.includes(noSuggest))));
  const add=(list,rank)=>{for(const x of list)if(x&&x!==low&&!found.has(x)&&ok(x))found.set(x,rank);};
  const marks=accents(low);
  add(marks,0);
  if(known(cap(low)))found.set(cap(low),0);
  const reps=replaced(low),swap=x=>x.length===low.length&&[...x].filter((c,i)=>c!==low[i]).length===1;
  add(reps.filter(x=>!swap(x)),1);add(reps.filter(swap),2);
  const one=near1(low);add(one,2);
  if(found.size<3)add(reps.flatMap(x=>x.includes(' ')?[]:replaced(x).filter(y=>!y.includes(' '))),3);
  if(!found.size){for(const x of [...marks.slice(0,30),...reps.slice(0,30)])add(near1(x),4);}
  if(!found.size)add(one.slice(0,700).flatMap(x=>near1(x).slice(0,x.length+60)),5);
  // Duas palavras coladas: "dacorrente".
  if(found.size<3)for(let i=1;i<low.length;i++){const a=low.slice(0,i),b=low.slice(i);if((a.length>2||/^(a|e|o|à|é|da|de|do|em|na|no|se|um|ao|as|os)$/.test(a))&&b.length>2&&known(a)&&known(b))found.has(a+' '+b)||found.set(a+' '+b,4);}
  const score=x=>{const r=found.get(x);let s=r*10;
   if(base(x)===base(low))s-=6;
   if(x[0]!==low[0]&&base(x[0])!==base(low[0]))s+=8;
   s+=Math.abs(x.length-low.length)*1.5;
   if(r===2&&x.length===low.length&&[...x].sort().join('')===[...low].sort().join(''))s-=6;// letras trocadas de lugar
   if(r===2&&x.length===low.length+1)s-=2;// faltou uma letra
   if(x.slice(0,-1)===low.slice(0,-1)&&/[ie]{2}|[ou]{2}/.test(low.at(-1)+x.at(-1)))s-=8;// "correnti": som do fim
   if(/[A-ZÀ-Ú]/.test(x))s+=5;
   if(x.includes(' '))s+=r===1?4:8;
   if(x.includes('-')&&!low.includes('-'))s+=12;
   return s;};
  const list=[...found.keys()].sort((a,b)=>score(a)-score(b)).slice(0,limit);
  if(word.length>1&&word===word.toUpperCase())return list.map(x=>x.toUpperCase());
  return word[0]!==low[0]?list.map(cap):list;
 }
 return {check,suggest,size:words.size};
}
