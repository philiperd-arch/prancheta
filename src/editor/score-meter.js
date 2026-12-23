// Indicador de pontuação: soma das questões comparada com a pontuação da avaliação.
import {get} from './core.js';
import {cents,format,total} from '../models.js';

function scoreState(d){
 const sum=total(d),target=cents(d.target),compare=target>0&&d.showScore!==false,diff=sum-target;
 const points=n=>format(Math.abs(n))+(Math.abs(n)===100?' ponto':' pontos');
 const kind=!compare?'none':diff>0?'over':diff<0?'under':'ok';
 const text={none:'Soma dos pontos das questões',over:points(diff)+' acima da meta',under:points(diff)+' abaixo da meta',ok:'Soma igual à meta'}[kind];
 const full=Math.max(sum,target)||1;
 return {sum,target,compare,kind,text,base:Math.min(sum,target||sum)/full*100,extra:Math.max(0,diff)/full*100};
}
const meter=s=>s.compare?'<span class="score-meter" aria-hidden="true"><i style="width:'+s.base+'%"></i><i class="extra" style="width:'+s.extra+'%"></i></span>':'';
const value=s=>'<b>'+format(s.sum)+'</b><span>'+(s.compare?'/ '+format(s.target)+' ':'')+'pts</span>';
export function scoreCard(d){
 const s=scoreState(d);
 return '<div class="score-card '+s.kind+'"><p class="score-value">'+value(s)+'</p>'+meter(s)+'<p class="score-text">'+s.text+'</p></div>';
}
export function paintScore(d){
 const s=scoreState(d),chip=get('#score-chip');
 chip.className='score-chip '+s.kind;
 chip.title='Pontuação da avaliação: '+s.text+'. Clique para ajustar.';
 chip.innerHTML='<span class="score-line">'+value(s)+'</span>'+meter(s)+(['over','under'].includes(s.kind)?'<small>'+s.text+'</small>':'');
 const card=get('#score-card');
 if(card)card.innerHTML=scoreCard(d);
}
