// Margens da folha em milímetros.
export const marginPresets = [
 {id:'template',name:'Padrão do modelo',margins:null},
 {id:'normal',name:'Normal',margins:{top:25,bottom:25,left:30,right:30}},
 {id:'narrow',name:'Estreita',margins:{top:12.7,bottom:12.7,left:12.7,right:12.7}},
 {id:'moderate',name:'Moderada',margins:{top:25.4,bottom:25.4,left:19.1,right:19.1}},
 {id:'wide',name:'Larga',margins:{top:25.4,bottom:25.4,left:50.8,right:50.8}},
 {id:'mirrored',name:'Espelhada',margins:{top:25.4,bottom:25.4,left:31.8,right:25.4,mirror:true}}
];

export const pageSize = orientation => orientation==='landscape'?{width:297,height:210}:{width:210,height:297};

const number = (n,fallback) => Number.isFinite(Number(n))&&Number(n)>=0?Number(n):fallback;

// Margens efetivas de um documento. Sem configuração própria, usa a margem do modelo nos quatro lados.
export function resolveMargins(doc,template){
 const base=Number(template?.margin)||16;
 const m=doc?.margins;
 if(!m)return {top:base,bottom:base,left:base,right:base,mirror:false};
 return {top:number(m.top,base),bottom:number(m.bottom,base),left:number(m.left,base),right:number(m.right,base),mirror:Boolean(m.mirror)};
}

// Em margens espelhadas, "left" é a interna e "right" a externa; nas páginas pares os lados trocam.
export function pageMargins(margins,pageNumber){
 if(!margins.mirror||pageNumber%2)return margins;
 return {...margins,left:margins.right,right:margins.left};
}

export const sameMargins = (a,b) => Boolean(a&&b)&&['top','bottom','left','right'].every(k=>Math.abs(a[k]-b[k])<0.05)&&Boolean(a.mirror)===Boolean(b.mirror);

// Retorna uma mensagem de erro, ou vazio se as margens deixam uma área útil razoável.
export function checkMargins(m,orientation){
 const {width,height}=pageSize(orientation);
 if(['top','bottom','left','right'].some(k=>!Number.isFinite(m[k])||m[k]<0))return 'Informe valores iguais ou maiores que zero.';
 if(width-m.left-m.right<60)return 'As margens laterais deixam menos de 6 cm de largura útil.';
 if(height-m.top-m.bottom<80)return 'As margens superior e inferior deixam menos de 8 cm de altura útil.';
 return '';
}

export const cm = mm => (Math.round(mm*10)/100).toLocaleString('pt-BR',{maximumFractionDigits:2})+' cm';
