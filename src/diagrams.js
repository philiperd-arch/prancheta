const escape = value => String(value??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shapes={
 na:'<path d="M-25 0h15m0-10v20m20-20v20m0-10h15"/>',
 nf:'<path d="M-25 0h15m0-10v20m20-20v20m0-10h15M-14 12L14-12"/>',
 coil:'<path d="M-25 0h10m30 0h10"/><rect x="-15" y="-10" width="30" height="20"/>'
};
export function diagramSvg(diagram){
 const nodes=new Map(diagram.nodes.map(n=>[n.id,n]));
 const wires=diagram.wires.map(w=>{
  const a=nodes.get(w.a),b=nodes.get(w.b);
  if(!a||!b)return '';
  const x=Number(a.x)+(w.ap===1?25:-25), dest=Number(b.x)+(w.bp===1?25:-25);
  return '<path d="M'+x+' '+Number(a.y)+'H'+(x+dest)/2+'V'+Number(b.y)+'H'+dest+'"/>';
 });
 const components=diagram.nodes.map(n=>'<g transform="translate('+Number(n.x)+' '+Number(n.y)+')">'+(shapes[n.symbol]||shapes.coil)+'<text y="-17" text-anchor="middle" fill="currentColor" stroke="none">'+escape(n.label)+'</text></g>');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+Number(diagram.width)+' '+Number(diagram.height)+'" role="img" aria-label="'+escape(diagram.name)+'"><g fill="none" stroke="currentColor" stroke-width="2">'+wires.join('')+components.join('')+'</g></svg>';
}