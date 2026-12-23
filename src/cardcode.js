// Código de leitura impresso no cartão-resposta: um quadrado de células pretas/brancas que guarda
// a prova (identificação e título), o gabarito, os pontos e a posição das bolinhas.
// Usado pelo editor (para desenhar) e pelo corretor do celular (para ler). Não depende do navegador.

// O código usa o menor tamanho (células por lado) em que os dados cabem: com menos células, cada uma
// fica maior no papel (a moldura tem sempre o mesmo tamanho) e a leitura aguenta foto desfocada.
export const CODE_SIZES=[14,16,18,20,22,24,26,28,30,32,34,36];
export const CODE_N=36;           // tamanho máximo
export const CODE_BORDER=2;       // espessura da moldura preta, em células
export const CODE_QUIET=1;        // faixa branca entre a moldura e os dados, em células
export const CODE_SIDE=CODE_N+2*(CODE_BORDER+CODE_QUIET);
export const codeSide=N=>N+2*(CODE_BORDER+CODE_QUIET);
const ANCHOR=3;                   // cantos reservados (3×3): o de cima à esquerda é preto, os outros brancos
const VERSION=1;
const bitsFor=n=>n<=1?0:Math.ceil(Math.log2(n));
const CHARS=' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-.,/()+:ºª#=!?';
const FIX=16383;                  // posições normalizadas em 14 bits

export const reserved=(r,c,N=CODE_N)=>{
 const top=r<ANCHOR,bottom=r>=N-ANCHOR,left=c<ANCHOR,right=c>=N-ANCHOR;
 return (top||bottom)&&(left||right);
};
export const capacity=(N=CODE_N)=>{let n=0;for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(!reserved(r,c,N))n++;return n;};

function crc16(bits){
 let crc=0xffff;
 for(const b of bits){
  const top=(crc>>15)&1;
  crc=(crc<<1)&0xffff;
  if(top^b)crc^=0x1021;
 }
 return crc;
}
export function hash16(text){
 let h=0x811c9dc5;
 for(const ch of String(text)){h^=ch.codePointAt(0);h=Math.imul(h,0x01000193)>>>0;}
 return (h^(h>>>16))&0xffff;
}
const plainTitle=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().split('').map(ch=>CHARS.includes(ch)?ch:' ').join('').replace(/ +/g,' ').trim();

class Writer{
 constructor(){this.bits=[];}
 put(value,n){value=Math.max(0,Math.min(2**n-1,Math.round(value)));for(let i=n-1;i>=0;i--)this.bits.push((value>>i)&1);}
}
class Reader{
 constructor(bits){this.bits=bits;this.i=0;}
 get(n){let v=0;for(let k=0;k<n;k++){if(this.i>=this.bits.length)throw new Error('código incompleto');v=v*2+this.bits[this.i++];}return v;}
}

// card = {examId, title, total, rows:[{number,type:'mc'|'mr'|'tf',count,answer:[índices],points}],
//         layout:{y0,dy,dx,rx,ry,cols:[{x0,rows}]}}  (posições normalizadas pelas marcas: 0..1)
export function encodeCard(card){
 const build=title=>{
  const w=new Writer();
  w.put(VERSION,3);
  w.put(card.examId,16);
  const t=plainTitle(title).slice(0,31);
  w.put(t.length,5);for(const ch of t)w.put(CHARS.indexOf(ch),6);
  const rows=card.rows;
  w.put(rows.length,7);
  // Números das questões: primeiro número e os saltos (questões discursivas ficam fora do cartão).
  w.put(rows[0]?.number||1,7);
  const jumps=[];rows.forEach((r,i)=>{if(i&&r.number!==rows[i-1].number+1)jumps.push([i,r.number]);});
  w.put(jumps.length,6);for(const [i,n] of jumps){w.put(i,7);w.put(n,7);}
  // Tabela de pontos (até 8 valores diferentes, em centésimos).
  const values=[...new Set(rows.map(r=>Math.round((r.points||0)*100)))].slice(0,8);
  w.put(values.length,4);for(const v of values)w.put(v,14);
  const pbits=bitsFor(values.length);
  // Número de alternativas mais comum; cada linha só guarda o seu se for diferente.
  const counts=rows.filter(r=>r.type!=='tf').map(r=>r.count);
  const common=counts.sort((a,b)=>counts.filter(x=>x===b).length-counts.filter(x=>x===a).length)[0]||5;
  w.put(common-1,3);
  for(const r of rows){
   w.put({mc:0,mr:1,tf:2}[r.type]??0,2);
   if(r.type!=='tf'){
    if(r.count===common)w.put(0,1);else{w.put(1,1);w.put(Math.max(1,r.count)-1,3);}
   }
   // Múltipla escolha e V/F: índice da correta (7 = sem gabarito); múltipla resposta: uma marca por alternativa.
   if(r.type==='mr')for(let k=0;k<r.count;k++)w.put(r.answer.includes(k)?1:0,1);
   else if(r.type==='tf')w.put(r.answer.length?r.answer[0]+1:0,2);
   else w.put(r.answer.length?r.answer[0]:7,3);
   w.put(Math.max(0,values.indexOf(Math.round((r.points||0)*100))),pbits);
  }
  const L=card.layout;
  for(const v of [L.y0,L.dy,L.dx,L.rx,L.ry])w.put(v*FIX,14);
  w.put(L.cols.length,3);
  for(const c of L.cols){w.put(c.x0*FIX,14);w.put(c.rows,7);}
  w.put(Math.round((card.total||0)*100),14);
  const crc=crc16(w.bits);w.put(crc,16);
  return w.bits;
 };
 // Menor tamanho que comporta os dados; o título é encurtado (ou omitido) antes de aumentar o código.
 // Sem título, qual o menor tamanho; o título (inteiro ou encurtado) entra se couber nesse tamanho
 // ou no seguinte, sem deixar as células pequenas demais.
 const fit=b=>CODE_SIZES.findIndex(n=>b.length<=capacity(n));
 const base=fit(build(''));
 if(base<0)return null;
 let bits=build(''),N=CODE_SIZES[base];
 for(const t of [card.title,plainTitle(card.title).slice(0,18)]){
  const b=build(t),i=fit(b);
  if(i>=0&&i<=base+1){bits=b;N=CODE_SIZES[i];break;}
 }
 const cap=capacity(N);
 // Completa com bits pseudoaleatórios (fica mais fácil achar a moldura na foto).
 let seed=0x2f6b;
 while(bits.length<cap){seed=(seed*1103515245+12345)&0x7fffffff;bits.push((seed>>16)&1);}
 const grid=Array.from({length:N},()=>Array(N).fill(0));
 let k=0;
 for(let r=0;r<N;r++)for(let c=0;c<N;c++){
  if(reserved(r,c,N)){grid[r][c]=r<ANCHOR&&c<ANCHOR?1:0;continue;}
  // Mistura simples para não formar grandes áreas pretas ou brancas.
  grid[r][c]=bits[k++]^((r+c)%2===0?1:0)^(r%3===0?1:0);
 }
 return grid;
}

export function decodeGrid(grid){
 const bits=[],N=grid.length;
 for(let r=0;r<N;r++)for(let c=0;c<N;c++){
  if(reserved(r,c,N))continue;
  bits.push(grid[r][c]^((r+c)%2===0?1:0)^(r%3===0?1:0));
 }
 const R=new Reader(bits);
 if(R.get(3)!==VERSION)throw new Error('versão de código desconhecida');
 const examId=R.get(16);
 const tl=R.get(5);let title='';for(let i=0;i<tl;i++)title+=CHARS[R.get(6)]||' ';
 const n=R.get(7);
 const first=R.get(7);
 const jn=R.get(6);const jumps=new Map();for(let i=0;i<jn;i++){const at=R.get(7);jumps.set(at,R.get(7));}
 const vn=R.get(4);const values=[];for(let i=0;i<vn;i++)values.push(R.get(14)/100);
 const pbits=bitsFor(vn);
 const common=R.get(3)+1;
 const rows=[];let number=first;
 for(let i=0;i<n;i++){
  if(i)number=jumps.has(i)?jumps.get(i):number+1;
  const type=['mc','mr','tf','mc'][R.get(2)];
  const count=type==='tf'?2:(R.get(1)?R.get(3)+1:common);
  const answer=[];
  if(type==='mr'){for(let k=0;k<count;k++)if(R.get(1))answer.push(k);}
  else if(type==='tf'){const v=R.get(2);if(v)answer.push(v-1);}
  else{const v=R.get(3);if(v<7)answer.push(v);}
  const points=values[pbits?R.get(pbits):0]??0;
  rows.push({number,type,count,answer,points});
 }
 const L={};for(const key of ['y0','dy','dx','rx','ry'])L[key]=R.get(14)/FIX;
 const cn=R.get(3);L.cols=[];for(let i=0;i<cn;i++)L.cols.push({x0:R.get(14)/FIX,rows:R.get(7)});
 const total=R.get(14)/100;
 const used=R.i;
 const crc=R.get(16);
 if(crc16(bits.slice(0,used))!==crc)throw new Error('código ilegível');
 return {examId,title,rows,layout:L,total};
}

// Desenho em SVG (unidades = células), usado pelo editor.
export function codeSvg(grid){
 const N=grid.length,S=codeSide(N),o=CODE_BORDER+CODE_QUIET;
 let path='';
 for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(grid[r][c])path+='M'+(o+c)+' '+(o+r)+'h1v1h-1z';
 const b=CODE_BORDER;
 const frame='M0 0H'+S+'V'+S+'H0Z M'+b+' '+b+'V'+(S-b)+'H'+(S-b)+'V'+b+'Z';
 return '<svg viewBox="0 0 '+S+' '+S+'" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><path d="'+frame+'" fill="#000" fill-rule="evenodd"/><path d="'+path+'" fill="#000"/></svg>';
}

// Marcadores dos cantos: ArUco padrão (dicionário DICT_4X4_50 do OpenCV), um número por canto:
// 0 = cima/esquerda, 1 = cima/direita, 2 = baixo/direita, 3 = baixo/esquerda. 1 = célula preta.
export const ARUCO_4X4=[
 [[0,1,0,0],[1,0,1,0],[1,1,0,0],[1,1,0,1]],
 [[1,1,1,1],[0,0,0,0],[0,1,1,0],[0,1,0,1]],
 [[1,1,0,0],[1,1,0,0],[1,1,0,1],[0,0,1,0]],
 [[0,1,1,0],[0,1,1,0],[1,0,1,1],[1,0,0,1]]
];
export const CORNER_IDS={tl:0,tr:1,br:2,bl:3};
// Desenho em SVG: moldura preta de uma célula em volta da grade 4×4 (6×6 células no total).
export function arucoSvg(id){
 const bits=ARUCO_4X4[id];
 let path='M0 0h6v6h-6z';
 let white='';
 bits.forEach((row,r)=>row.forEach((b,c)=>{if(!b)white+='M'+(c+1)+' '+(r+1)+'h1v1h-1z';}));
 return '<svg viewBox="0 0 6 6" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><path d="'+path+'" fill="#000"/><path d="'+white+'" fill="#fff"/></svg>';
}
