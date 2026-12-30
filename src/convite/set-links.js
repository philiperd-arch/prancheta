// Linhas entre os cartões das turmas que já usam as mesmas questões (conjuntos A, B… de question-sets.js).
// Passam pelo vão entre a prova regular e a recuperação. Quem ainda não aproveitou nenhuma questão fica sem linha.
// Pontilhada enquanto falta questão nas duas turmas ou aproveitar alguma; cheia quando está tudo pronto e aproveitado.
import {sameSent} from '../requests.js';
// cards: [{id, letter, tone, row, col, want, full, list}] (full: todas prontas) → [{a, b, tone, part}]. Cada conjunto fica ligado com o menor número de linhas, entre as turmas mais próximas.
export function setLinks(cards){
 const out=[],common=(a,b)=>a.list.filter(q=>b.list.some(x=>sameSent(x,q))).length,shares=(a,b)=>common(a,b)>0;
 const whole=(a,b)=>a.full&&b.full&&common(a,b)>=Math.min(a.want,b.want);
 for(const letter of new Set(cards.map(c=>c.letter))){
  const left=cards.filter(c=>c.letter===letter),done=left.splice(0,1);
  while(left.length){
   const [best]=done.flatMap(a=>left.map(b=>{const on=shares(a,b);return {a,b,on,cost:on?Math.abs(a.row-b.row):1000};})).sort((x,y)=>x.cost-y.cost);
   if(best.on)out.push({a:best.a.id,b:best.b.id,tone:best.a.tone,part:!whole(best.a,best.b)});
   done.push(...left.splice(left.indexOf(best.b),1));
  }
 }
 return out;
}
const n=x=>Math.round(x*10)/10;
// De um lado ao outro do vão, um S; na mesma coluna, um arco que sai e volta.
export function linkPath(a,b){
 const w=b.x-a.x;
 if(Math.abs(w)<2)return 'M'+n(a.x)+' '+n(a.y)+'C'+n(a.x+a.bend)+' '+n(a.y)+' '+n(a.x+a.bend)+' '+n(b.y)+' '+n(b.x)+' '+n(b.y);
 return 'M'+n(a.x)+' '+n(a.y)+'C'+n(a.x+w*.4)+' '+n(a.y)+' '+n(b.x-w*.4)+' '+n(b.y)+' '+n(b.x)+' '+n(b.y);
}
function draw(box){
 const at=box.getBoundingClientRect(),cards=[...box.querySelectorAll('[data-card]')],left=cards.find(c=>c.dataset.col==='0')?.getBoundingClientRect(),right=cards.find(c=>c.dataset.col==='1')?.getBoundingClientRect(),svg=box.querySelector('.set-lines');
 const gap=left&&right?right.left-left.right:0;
 if(gap<8){svg.innerHTML='';return;}// tela muito estreita: um cartão embaixo do outro, sem vão
 const end=id=>{const c=cards.find(x=>x.dataset.card===id),band=c.querySelector('.set-band').getBoundingClientRect(),first=c.dataset.col==='0';
  return {x:(first?left.right:right.left)-at.left,y:band.top+band.height/2-at.top,bend:gap*(first?.85:-.85)};};
 svg.setAttribute('viewBox','0 0 '+n(at.width)+' '+n(at.height));
 svg.innerHTML=JSON.parse(box.dataset.links).map(l=>{const a=end(l.a),b=end(l.b);
  return '<g class="l-'+l.tone+(l.part?' part':'')+'"><path d="'+linkPath(a,b)+'"/>'+[a,b].map(p=>'<circle cx="'+n(p.x)+'" cy="'+n(p.y)+'" r="3.5"/>').join('')+'</g>';}).join('');
}
const watch=typeof ResizeObserver==='undefined'?null:new ResizeObserver(list=>{for(const e of list)if(e.target.isConnected)draw(e.target);});
// Depois de cada desenho da tela inicial; se os cartões mudam de tamanho, as linhas acompanham.
export function drawSetLinks(root){watch?.disconnect();for(const box of root.querySelectorAll('.pair[data-links]')){draw(box);watch?.observe(box);}}
