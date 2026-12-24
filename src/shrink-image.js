// Reduz uma imagem para no máximo 1600 px antes de guardar no servidor.
export async function shrinkImage(file){
 if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Use uma imagem PNG, JPEG ou WebP.');
 const url=await new Promise((ok,fail)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=()=>fail(Error('Não foi possível ler a imagem.'));f.readAsDataURL(file);});
 const img=new Image();img.src=url;await img.decode().catch(()=>{throw Error('Não foi possível abrir a imagem.');});
 const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.round(img.naturalWidth*scale),h=Math.round(img.naturalHeight*scale);
 if(scale===1&&file.size<350000)return {url,width:w,height:h};
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d'),png=file.type==='image/png'&&w*h<1200*900;// esquema pequeno continua PNG, para não borrar as linhas
 if(!png){g.fillStyle='#fff';g.fillRect(0,0,w,h);}
 g.drawImage(img,0,0,w,h);
 return {url:c.toDataURL(png?'image/png':'image/jpeg',.85),width:w,height:h};
}
