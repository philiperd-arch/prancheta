// Leitura do cartão-resposta numa foto: acha as quatro marcas pretas e o código de leitura,
// corrige a perspectiva e mede quanto cada bolinha está preenchida. Não depende do navegador
// (recebe os pixels em tons de cinza), para poder ser testado no computador.
import {ARUCO_4X4,CODE_SIZES,CODE_BORDER,CODE_QUIET,codeSide,decodeGrid} from '../cardcode.js';

export function grayFrom(rgba,width,height){
 const g=new Uint8Array(width*height);
 for(let i=0,j=0;i<g.length;i++,j+=4)g[i]=(rgba[j]*77+rgba[j+1]*150+rgba[j+2]*29)>>8;
 return {w:width,h:height,g};
}

// Pixels escuros em relação à vizinhança (aguenta sombra e luz desigual).
function darkMask({w,h,g}){
 const S=new Float64Array((w+1)*(h+1));
 for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){row+=g[y*w+x];S[(y+1)*(w+1)+x+1]=S[y*(w+1)+x+1]+row;}}
 const r=Math.max(8,Math.round(Math.min(w,h)/26));
 const m=new Uint8Array(w*h);
 for(let y=0;y<h;y++){
  const y0=Math.max(0,y-r),y1=Math.min(h,y+r+1);
  for(let x=0;x<w;x++){
   const x0=Math.max(0,x-r),x1=Math.min(w,x+r+1);
   const sum=S[y1*(w+1)+x1]-S[y0*(w+1)+x1]-S[y1*(w+1)+x0]+S[y0*(w+1)+x0];
   const mean=sum/((x1-x0)*(y1-y0));
   if(g[y*w+x]<mean*0.78&&g[y*w+x]<170)m[y*w+x]=1;
  }
 }
 return m;
}

// Pontos extremos em 16 direções: os cantos de um quadrado aparecem entre eles em qualquer rotação da foto.
const DIRS=Array.from({length:16},(_,k)=>[Math.cos(k*Math.PI/8),Math.sin(k*Math.PI/8)]);
// Quatro cantos (em sentido horário, começando pelo mais perto do canto de cima à esquerda da foto):
// o ponto mais longe do centro, o mais longe dele, e os mais afastados de cada lado da diagonal.
function quadCorners(c){
 const P=c.pts.filter(Boolean),d2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2;
 let a=P[0];for(const p of P)if(d2(p,[c.cx,c.cy])>d2(a,[c.cx,c.cy]))a=p;
 let b=a;for(const p of P)if(d2(p,a)>d2(b,a))b=p;
 const side=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 let pc=a,pd=a;for(const p of P){if(side(p)>side(pc))pc=p;if(side(p)<side(pd))pd=p;}
 const q=[a,pc,b,pd].sort((u,v)=>Math.atan2(u[1]-c.cy,u[0]-c.cx)-Math.atan2(v[1]-c.cy,v[0]-c.cx));
 let s=0;for(let i=1;i<4;i++)if(q[i][0]+q[i][1]<q[s][0]+q[s][1])s=i;
 return q.slice(s).concat(q.slice(0,s));
}
// Regiões escuras ligadas: tamanho, caixa e os quatro cantos.
function components(m,w,h){
 const label=new Int32Array(w*h);
 const out=[];
 const stack=new Int32Array(w*h);
 for(let start=0;start<w*h;start++){
  if(!m[start]||label[start])continue;
  const id=out.length+1;
  let sp=0;stack[sp++]=start;label[start]=id;
  const c={area:0,minx:w,maxx:0,miny:h,maxy:0,sx:0,sy:0,
   ext:new Float64Array(DIRS.length).fill(-Infinity),pts:new Array(DIRS.length),p:{}};
  while(sp){
   const i=stack[--sp],x=i%w,y=(i-x)/w;
   c.area++;c.sx+=x;c.sy+=y;
   if(x<c.minx)c.minx=x;if(x>c.maxx)c.maxx=x;if(y<c.miny)c.miny=y;if(y>c.maxy)c.maxy=y;
   for(let k=0;k<DIRS.length;k++){const v=x*DIRS[k][0]+y*DIRS[k][1];if(v>c.ext[k]){c.ext[k]=v;c.pts[k]=[x,y];}}
   if(x>0&&m[i-1]&&!label[i-1]){label[i-1]=id;stack[sp++]=i-1;}
   if(x<w-1&&m[i+1]&&!label[i+1]){label[i+1]=id;stack[sp++]=i+1;}
   if(y>0&&m[i-w]&&!label[i-w]){label[i-w]=id;stack[sp++]=i-w;}
   if(y<h-1&&m[i+w]&&!label[i+w]){label[i+w]=id;stack[sp++]=i+w;}
  }
  if(c.area<12)continue;
  c.cx=c.sx/c.area;c.cy=c.sy/c.area;
  const q=quadCorners(c);
  c.p={tl:q[0],tr:q[1],br:q[2],bl:q[3]};
  c.quad=Math.abs(q.reduce((a,p,k)=>{const n=q[(k+1)%4];return a+p[0]*n[1]-n[0]*p[1];},0))/2;
  c.bw=c.maxx-c.minx+1;c.bh=c.maxy-c.miny+1;
  out.push(c);
 }
 return out;
}

// Homografia (4 pontos): leva (u,v) do cartão para a foto.
export function homography(src,dst){
 const A=[],B=[];
 for(let k=0;k<4;k++){
  const [u,v]=src[k],[x,y]=dst[k];
  A.push([u,v,1,0,0,0,-u*x,-v*x]);B.push(x);
  A.push([0,0,0,u,v,1,-u*y,-v*y]);B.push(y);
 }
 // Eliminação de Gauss.
 for(let i=0;i<8;i++){
  let p=i;for(let r=i+1;r<8;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;
  [A[i],A[p]]=[A[p],A[i]];[B[i],B[p]]=[B[p],B[i]];
  for(let r=0;r<8;r++){
   if(r===i)continue;
   const f=A[r][i]/A[i][i];
   for(let c=i;c<8;c++)A[r][c]-=f*A[i][c];
   B[r]-=f*B[i];
  }
 }
 const h=B.map((b,i)=>b/A[i][i]);
 return (u,v)=>{const z=h[6]*u+h[7]*v+1;return [(h[0]*u+h[1]*v+h[2])/z,(h[3]*u+h[4]*v+h[5])/z];};
}

const sample=({w,h,g},x,y)=>{
 const xi=Math.max(0,Math.min(w-2,Math.floor(x))),yi=Math.max(0,Math.min(h-2,Math.floor(y)));
 const fx=Math.max(0,Math.min(1,x-xi)),fy=Math.max(0,Math.min(1,y-yi)),i=yi*w+xi;
 return g[i]*(1-fx)*(1-fy)+g[i+1]*fx*(1-fy)+g[i+w]*(1-fx)*fy+g[i+w+1]*fx*fy;
};

// Limiar de Otsu para uma lista de valores de cinza.
function otsu(values){
 const hist=new Array(256).fill(0);for(const v of values)hist[Math.max(0,Math.min(255,Math.round(v)))]++;
 const n=values.length;let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];
 let sb=0,wb=0,best=0,t=128;
 for(let i=0;i<256;i++){
  wb+=hist[i];if(!wb)continue;const wf=n-wb;if(!wf)break;
  sb+=i*hist[i];const mb=sb/wb,mf=(sum-sb)/wf,between=wb*wf*(mb-mf)**2;
  if(between>best){best=between;t=i;}
 }
 return t+0.5;
}

// Lê o código: quatro rotações possíveis; a certa tem o canto de cima à esquerda preto.
// corners: cantos da moldura. Se já vierem na orientação do cartão (achada pelos ArUco), a leitura
// direta é tentada primeiro; as outras rotações ficam só de reserva.
function readCode(img,frame,oriented=null){
 const corners=oriented||[frame.p.tl,frame.p.tr,frame.p.br,frame.p.bl];
 const rot=(grid,k)=>{let g=grid;for(let i=0;i<k;i++)g=g[0].map((_,c)=>g.map(row=>row[c]).reverse());return g;};
 let lastError=null;
 // O tamanho do código (células por lado) não é conhecido: tenta cada um; o CRC confirma o certo.
 for(const N of CODE_SIZES){
  const S=codeSide(N),o=CODE_BORDER+CODE_QUIET;
  const H=homography([[0,0],[S,0],[S,S],[0,S]],corners);
  const cell=(r,c)=>{let t=0;for(const [a,b] of [[.5,.5],[.38,.38],[.62,.38],[.38,.62],[.62,.62]]){const [x,y]=H(o+c+a,o+r+b);t+=sample(img,x,y);}return t/5;};
  const raw=Array.from({length:N},(_,r)=>Array.from({length:N},(_,c)=>cell(r,c)));
  // Limiar local: compara cada célula com a média da vizinhança (aguenta luz desigual e desfoque).
  const local=raw.map((row,r)=>row.map((v,c)=>{let s=0,n=0;for(let i=Math.max(0,r-3);i<=Math.min(N-1,r+3);i++)for(let j=Math.max(0,c-3);j<=Math.min(N-1,c+3);j++){s+=raw[i][j];n++;}return v-s/n;}));
  const t0=otsu(raw.flat());
  const tries=[g=>g.map(row=>row.map(v=>v<t0?1:0)),...[-8,8,-16,16].map(d=>g=>g.map(row=>row.map(v=>v<t0+d?1:0))),()=>local.map(row=>row.map(v=>v<0?1:0)),()=>local.map(row=>row.map(v=>v<-4?1:0))];
  for(const make of tries){
   const bits=make(raw);
   for(let k=0;k<4;k++){
    const g=rot(bits,k);
    let dark=0;for(let r=0;r<3;r++)for(let c=0;c<3;c++)dark+=g[r][c];
    if(dark<7)continue;
    try{
     const card=decodeGrid(g);
     // Preto de referência: a moldura do código.
     const ink=[[1,1],[S-1,1],[S-1,S-1],[1,S-1],[S/2,1],[1,S/2],[S-1,S/2],[S/2,S-1]].map(([a,b])=>{const [x,y]=H(a,b);return sample(img,x,y);});
     return {card,turns:k,corners,black:ink.reduce((s,v)=>s+v,0)/ink.length};
    }catch(e){lastError=e;}
   }
  }
 }
 throw lastError||new Error('Não encontrei o canto de referência do código.');
}

// Marcadores ArUco 4×4 (DICT_4X4_50): moldura preta + grade 4×4. Lê cada região quadrada candidata,
// confere a moldura e compara com os números 0–3 nas quatro rotações (aceita 1 célula errada).
const rotate4=b=>b[0].map((_,c)=>b.map(row=>row[c]).reverse());
const ARUCO_ROT=ARUCO_4X4.map(b=>{const out=[b];for(let k=1;k<4;k++)out.push(rotate4(out[k-1]));return out;});
function readMarker(img,c){
 const H=homography([[0,0],[6,0],[6,6],[0,6]],[c.p.tl,c.p.tr,c.p.br,c.p.bl]);
 const v=[];
 for(let r=0;r<6;r++)for(let k=0;k<6;k++){
  let t=0;for(const [a,b] of [[.5,.5],[.35,.35],[.65,.35],[.35,.65],[.65,.65]]){const [x,y]=H(k+a,r+b);t+=sample(img,x,y);}
  v.push(t/5);
 }
 const lo=Math.min(...v),hi=Math.max(...v);
 if(hi-lo<40)return null;
 const t=(lo+hi)/2,bit=i=>v[i]<t?1:0;
 let borderWhite=0;
 for(let r=0;r<6;r++)for(let k=0;k<6;k++)if((r===0||r===5||k===0||k===5)&&!bit(r*6+k))borderWhite++;
 if(borderWhite>2)return null;
 const inner=[1,2,3,4].map(r=>[1,2,3,4].map(k=>bit(r*6+k)));
 let best=null;
 ARUCO_ROT.forEach((rots,id)=>rots.forEach(b=>{
  let d=0;for(let r=0;r<4;r++)for(let k=0;k<4;k++)if(b[r][k]!==inner[r][k])d++;
  if(d<=1&&(!best||d<best.d))best={id,d};
 }));
 return best;
}
function findAruco(img,comps,minSide,skip){
 const found={};
 for(const c of comps){
  if(skip(c)||c.bw<minSide*0.012||c.bw>minSide*0.15||c.bw/c.bh<0.6||c.bw/c.bh>1.66)continue;
  const fill=c.area/c.quad;
  if(fill<0.45||fill>1.25)continue;
  const m=readMarker(img,c);
  if(!m)continue;
  const name=['tl','tr','br','bl'][m.id];
  if(!found[name]||found[name].d>m.d)found[name]={size:Math.sqrt(c.quad),cx:(c.p.tl[0]+c.p.tr[0]+c.p.br[0]+c.p.bl[0])/4,cy:(c.p.tl[1]+c.p.tr[1]+c.p.br[1]+c.p.bl[1])/4,d:m.d,area:c.area};
 }
 const names=['tl','tr','br','bl'],have=names.filter(n=>found[n]);
 if(have.length<3)return null;
 // Um canto coberto: completa o paralelogramo com os outros três.
 if(have.length===3){
  const miss=names.find(n=>!found[n]),i=names.indexOf(miss);
  const a=found[names[(i+1)%4]],b=found[names[(i+2)%4]],c=found[names[(i+3)%4]];
  found[miss]={cx:a.cx+c.cx-b.cx,cy:a.cy+c.cy-b.cy,guessed:true};
 }
 return found;
}

// Imagem → resultado. img = {w,h,g} em tons de cinza.
export function readCard(img,{fallback=null,debug=null}={}){
 const m=darkMask(img);
 const comps=components(m,img.w,img.h);
 const minSide=Math.min(img.w,img.h);
 // Código: moldura quadrada e vazada (pouca tinta em relação à área).
 const frames=comps.filter(c=>c.bw>minSide*0.06&&c.bh>minSide*0.06&&c.bw/c.bh>0.6&&c.bw/c.bh<1.66&&c.area/c.quad<0.6&&c.area/c.quad>0.12)
  .sort((a,b)=>b.quad-a.quad);
 let code=null,err=null;
 // 1º) ArUco: dá a orientação do cartão; o código é procurado à direita dos marcadores (ou acima, nos cartões
 // impressos antes) e lido já na posição certa.
 const A=findAruco(img,comps,minSide,()=>false);
 if(A){
  const toCard=homography([[A.tl.cx,A.tl.cy],[A.tr.cx,A.tr.cy],[A.br.cx,A.br.cy],[A.bl.cx,A.bl.cy]],[[0,0],[1,0],[1,1],[0,1]]);
  const side=({uv:[u,v]})=>u>0.9&&u<2.5&&v>-0.3&&v<1.3, top=({uv:[u,v]})=>v<0.1&&v>-1.5;
  const near=frames.map(f=>({f,uv:toCard(f.cx,f.cy)})).filter(x=>side(x)||top(x)).sort((a,b)=>(side(b)-side(a))||b.f.quad-a.f.quad);
  for(const {f} of near.slice(0,4)){
   // Canto do código que fica em cima à esquerda no cartão; os outros seguem em sentido horário.
   const q=[f.p.tl,f.p.tr,f.p.br,f.p.bl];
   let k=0,best=Infinity;q.forEach((p,i)=>{const [u,v]=toCard(p[0],p[1]);if(u+v<best){best=u+v;k=i;}});
   try{code=readCode(img,f,q.slice(k).concat(q.slice(0,k)));code.frame=f;code.turns=(code.turns+k)%4;break;}catch(e){err=e;}
  }
 }
 // 2º) Sem ArUco (cartões antigos) ou se não deu certo: procura o código sozinho, em qualquer rotação.
 if(!code)for(const f of frames.slice(0,6)){
  try{code=readCode(img,f);code.frame=f;break;}catch(e){err=e;}
 }
 // 3º) Código ilegível (foto desfocada), mas com os marcadores: usa o gabarito da última prova lida.
 if(!code&&A&&fallback){
  const ink=[];
  for(const k of ['tl','tr','br','bl']){const c=A[k];if(c.guessed)continue;for(let dy=-6;dy<=6;dy+=3)for(let dx=-6;dx<=6;dx+=3)ink.push(sample(img,c.cx+dx*c.size/14,c.cy+dy*c.size/14));}
  ink.sort((a,b)=>a-b);
  code={card:fallback,black:ink[Math.floor(ink.length*0.15)]??40,fromFallback:true,frame:{minx:0,maxx:-1,miny:0,maxy:-1}};
 }
 if(!code)throw new Error(frames.length?'Não consegui ler o código do cartão. Tire a foto mais de perto, com boa luz e sem sombra.':'Não achei o código do cartão na foto. Enquadre o cartão inteiro, de frente.');
 // Marcas: quadrados cheios, de tamanho parecido. Num quadrado, os pontos extremos são os cantos
 // (área ≈ área do quadrilátero); numa bolinha preenchida a razão passa de 1,5.
 const inFrame=c=>c.cx>code.frame.minx&&c.cx<code.frame.maxx&&c.cy>code.frame.miny&&c.cy<code.frame.maxy;
 if(debug)debug.comps=comps.filter(c=>c.bw>minSide*0.008&&c.bw<minSide*0.12).map(c=>({cx:c.cx,cy:c.cy,bw:c.bw,bh:c.bh,area:c.area,r:c.area/c.quad}));
 // Cantos do cartão: marcadores ArUco (número 0 a 3 em cada canto). Cartões antigos: quadrados pretos.
 const N=A||findAruco(img,comps,minSide,inFrame)||(()=>{
 // Quadrado de verdade: preto também no meio de cada lado (uma bolinha com X ou letra falha aqui).
 const solid=c=>{
  const q=[c.p.tl,c.p.tr,c.p.br,c.p.bl];
  let ok=0;
  for(const a of [0.22,0.5,0.78])for(const b of [0.22,0.5,0.78]){
   const x=(q[0][0]*(1-a)+q[1][0]*a)*(1-b)+(q[3][0]*(1-a)+q[2][0]*a)*b;
   const y=(q[0][1]*(1-a)+q[1][1]*a)*(1-b)+(q[3][1]*(1-a)+q[2][1]*a)*b;
   if(m[Math.round(y)*img.w+Math.round(x)])ok++;
  }
  return ok>=8;
 };
 const marks=comps.filter(c=>!inFrame(c)&&c.bw>minSide*0.008&&c.bw<minSide*0.12&&c.bw/c.bh>0.6&&c.bw/c.bh<1.66&&c.area/c.quad>0.85&&c.area/c.quad<1.25&&solid(c))
  .sort((a,b)=>b.area-a.area).slice(0,16);
 if(marks.length<4)return null;
 // Direções do cartão na foto, pela orientação do código.
 const [ctl,ctr,cbr,cbl]=code.corners;
 const turn=(arr,k)=>arr.slice(k).concat(arr.slice(0,k));
 const [qtl,qtr,qbr,qbl]=turn([ctl,ctr,cbr,cbl],(4-code.turns)%4);
 const right=[(qtr[0]+qbr[0]-qtl[0]-qbl[0])/2,(qtr[1]+qbr[1]-qtl[1]-qbl[1])/2];
 const down=[(qbl[0]+qbr[0]-qtl[0]-qtr[0])/2,(qbl[1]+qbr[1]-qtl[1]-qtr[1])/2];
 // Melhor grupo de 4: maior área, tamanhos parecidos.
 let best=null;
 const n=marks.length;
 for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)for(let c=b+1;c<n;c++)for(let d=c+1;d<n;d++){
  const set=[marks[a],marks[b],marks[c],marks[d]];
  const areas=set.map(s=>s.area);if(Math.max(...areas)>Math.min(...areas)*2.2)continue;
  const cx=set.reduce((s,p)=>s+p.cx,0)/4,cy=set.reduce((s,p)=>s+p.cy,0)/4;
  const named={};
  for(const p of set){
   const px=(p.cx-cx)*right[0]+(p.cy-cy)*right[1],py=(p.cx-cx)*down[0]+(p.cy-cy)*down[1];
   named[(py<0?'t':'b')+(px<0?'l':'r')]=p;
  }
  if(Object.keys(named).length<4)continue;
  const q=[named.tl,named.tr,named.br,named.bl];
  const area=Math.abs(q.reduce((s,p,k)=>{const nn=q[(k+1)%4];return s+p.cx*nn.cy-nn.cx*p.cy;},0))/2;
  if(!best||area>best.area)best={area,named};
 }
 if(!best)return null;
 return best.named;
 })();
 if(!N)throw new Error('Não achei os marcadores dos quatro cantos do cartão. Enquadre o cartão inteiro, com os cantos aparecendo.');
 const H=homography([[0,0],[1,0],[1,1],[0,1]],[[N.tl.cx,N.tl.cy],[N.tr.cx,N.tr.cy],[N.br.cx,N.br.cy],[N.bl.cx,N.bl.cy]]);
 // Branco do papel e preto da tinta, medidos no próprio cartão.
 const black=code.black;
 const card=code.card,L=card.layout;
 const paperSamples=[];
 for(let k=0;k<40;k++){const [x,y]=H(0.1+0.8*(k%8)/7,0.02+0.96*Math.floor(k/8)/4);paperSamples.push(sample(img,x,y));}
 paperSamples.sort((a,b)=>a-b);
 const white=paperSamples[Math.floor(paperSamples.length*0.75)];
 const limit=black+(white-black)*0.45;
 // Bolinhas: fração da parte central que está escura.
 const rows=[];let i=0;
 for(const col of L.cols){
  for(let j=0;j<col.rows;j++,i++){
   const q=card.rows[i];if(!q)break;
   const v=L.y0+j*L.dy;
   const fills=[],tones=[],rings=[],centers=[],uv=[];
   for(let k=0;k<q.count;k++){
    const u=col.x0+k*L.dx;
    let dark=0,total=0;const seen=[];
    for(let a=-0.62;a<=0.62;a+=0.124)for(let b=-0.62;b<=0.62;b+=0.124){
     if(a*a+b*b>0.62*0.62)continue;
     const [x,y]=H(u+a*L.rx,v+b*L.ry);
     const g=sample(img,x,y);seen.push(g);
     total++;if(g<limit)dark++;
    }
    seen.sort((a,b)=>a-b);tones.push(seen[seen.length>>1]);
    const ring=Array.from({length:24},(_,n)=>sample(img,...H(u+1.25*L.rx*Math.cos(n*Math.PI/12),v+1.25*L.ry*Math.sin(n*Math.PI/12)))).sort((a,b)=>a-b);
    rings.push(ring[12]);
    fills.push(dark/total);centers.push(H(u,v));uv.push([u,v]);
   }
   const marked=fills.flatMap((f,k)=>f>=0.7?[k]:[]);
   const doubt=fills.some(f=>f>=0.3&&f<0.7);
   rows.push({...q,fills,tones,rings,centers,uv,marked,doubt,radius:[L.rx,L.ry]});
  }
 }
 markFaint(rows,black);
 const corners=[N.tl,N.tr,N.br,N.bl].map(p=>[p.cx,p.cy]);
 return {exam:{id:card.examId,title:card.title,total:card.total},card,fromFallback:!!code.fromFallback,rows:rows.map(grade),corners,toImage:H};
}

// Marca clara (lápis): não chega a contar como tinta, mas é mais escura que as bolinhas vazias em volta.
// Compara com as 8 vazias mais próximas e com o papel em volta dela, para a sombra da foto não enganar. Usa o tom do meio da bolinha:
// um risquinho ou esbarrão não muda esse tom, e lápis bem apagado fica abaixo do limite.
export const FAINT=0.2;
export function markFaint(rows,black){
 const empty=rows.flatMap(r=>r.fills.flatMap((f,k)=>f<0.3?[{r,k,uv:r.uv[k],tone:r.tones[k]}]:[]));
 for(const r of rows){
  r.faint=r.fills.flatMap((f,k)=>{
   if(f>=0.7)return [];
   const near=empty.filter(e=>e.r!==r||e.k!==k).map(e=>({t:e.tone,d:Math.hypot((e.uv[0]-r.uv[k][0])/r.radius[0],(e.uv[1]-r.uv[k][1])/r.radius[1])})).sort((a,b)=>a.d-b.d).slice(0,8).map(e=>e.t).sort((a,b)=>a-b);
   if(near.length<3)return [];
   const paper=Math.min(near[near.length>>1],r.rings[k]);
   return (paper-r.tones[k])/Math.max(1,paper-black)>FAINT?[k]:[];
  });
  if(r.faint.length)r.doubt=true;
  delete r.tones;delete r.rings;
 }
 return rows;
}

// Acerto: exatamente as alternativas do gabarito (em branco, rasura ou dupla marcação = errado).
export function grade(r){
 const set=[...r.marked].sort().join(','),key=[...r.answer].sort().join(',');
 const status=!r.marked.length?'blank':(r.type!=='mr'&&r.marked.length>1)?'multiple':'ok';
 return {...r,status,correct:!!key&&status==='ok'&&set===key};
}
export function summary(rows){
 const hits=rows.filter(r=>r.correct).length;
 const points=Math.round(rows.reduce((s,r)=>s+(r.correct?r.points:0),0)*100)/100;
 const max=Math.round(rows.reduce((s,r)=>s+r.points,0)*100)/100;
 return {hits,count:rows.length,points,max};
}
