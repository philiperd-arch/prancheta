// Exporta a avaliação para Word (.docx) sem bibliotecas externas: monta o XML do Word e o compacta em ZIP.
import {questionNumber,questionCount} from './util.js';
import {score,format} from './models.js';

// ---- ZIP (sem compressão) ----
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
const crc32=bytes=>{let c=0xffffffff;for(const b of bytes)c=CRC[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;};
const utf8=s=>new TextEncoder().encode(s);
export function zip(files){
 const chunks=[],central=[];let offset=0;
 const u16=n=>[n&255,(n>>>8)&255],u32=n=>[n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255];
 for(const {name,data} of files){
  const bytes=typeof data==='string'?utf8(data):data,nameBytes=utf8(name),crc=crc32(bytes);
  const head=[...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(bytes.length),...u32(bytes.length),...u16(nameBytes.length),...u16(0)];
  chunks.push(new Uint8Array(head),nameBytes,bytes);
  central.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(bytes.length),...u32(bytes.length),...u16(nameBytes.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(offset)]),nameBytes);
  offset+=head.length+nameBytes.length+bytes.length;
 }
 const size=central.reduce((s,c)=>s+c.length,0);
 const end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(size),...u32(offset),...u16(0)]);
 const all=[...chunks,...central,end],out=new Uint8Array(all.reduce((s,c)=>s+c.length,0));
 let p=0;for(const c of all){out.set(c,p);p+=c.length;}
 return out;
}

// ---- Texto com formatação → trechos do Word ----
const xml=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const decode=s=>String(s).replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&amp;/g,'&');
// LaTeX simples em texto legível (o Word recebe a fórmula como texto em itálico).
export function latexText(src){
 let s=String(src||'');
 const map={'\\cdot':'·','\\times':'×','\\div':'÷','\\pm':'±','\\approx':'≈','\\neq':'≠','\\leq':'≤','\\geq':'≥','\\le':'≤','\\ge':'≥','\\Delta':'Δ','\\Omega':'Ω','\\mu':'µ','\\pi':'π','\\alpha':'α','\\beta':'β','\\theta':'θ','\\lambda':'λ','\\varphi':'φ','\\phi':'φ','\\omega':'ω','\\infty':'∞','\\sum':'Σ','\\circ':'°','\\rightarrow':'→','\\to':'→','\\sigma':'σ','\\rho':'ρ','\\eta':'η','\\gamma':'γ','\\epsilon':'ε','\\tau':'τ'};
 const sup={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻','+':'⁺','n':'ⁿ'};
 const sub={'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉'};
 s=s.replace(/\^\{([^{}]*)\}|\^(.)/g,(m,a,b)=>{const t=a??b;return [...t].every(c=>sup[c])?[...t].map(c=>sup[c]).join(''):'^('+t+')';});
 s=s.replace(/_\{([^{}]*)\}|_(.)/g,(m,a,b)=>{const t=a??b;return [...t].every(c=>sub[c])?[...t].map(c=>sub[c]).join(''):t;});
 for(let i=0;i<4;i++){
  s=s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g,(m,x,y)=>(x.length>1?'('+x+')':x)+'/'+(y.length>1?'('+y+')':y)).replace(/\\sqrt\{([^{}]*)\}/g,'√($1)').replace(/\\(?:text|mathrm|overline|left|right)\s*/g,'');
 }
 s=s.replace(/\\[a-zA-Z]+/g,m=>map[m]??m.slice(1));
 return s.replace(/[{}]/g,'').replace(/\s+/g,' ').trim();
}
function runs(html,base={}){
 const out=[];
 const st={b:0,i:0,u:0,sub:0,sup:0};
 const emit=(text,extra={})=>{
  if(!text)return;
  // $…$ dentro do texto: fórmula em itálico
  const parts=String(text).split(/(\$[^$]+\$)/);
  for(const part of parts){
   if(!part)continue;
   const math=/^\$[^$]+\$$/.test(part);
   const t=math?latexText(part.slice(1,-1)):part;
   const pr=[(base.b||st.b)?'<w:b/>':'',(math||base.i||st.i)?'<w:i/>':'',(base.u||st.u)?'<w:u w:val="single"/>':'',st.sub?'<w:vertAlign w:val="subscript"/>':st.sup?'<w:vertAlign w:val="superscript"/>':'',base.size?'<w:sz w:val="'+base.size+'"/>':'',base.color?'<w:color w:val="'+base.color+'"/>':''].join('');
   out.push('<w:r>'+(pr?'<w:rPr>'+pr+'</w:rPr>':'')+'<w:t xml:space="preserve">'+xml(t)+'</w:t></w:r>');
  }
 };
 const tags={b:'b',strong:'b',i:'i',em:'i',u:'u',sub:'sub',sup:'sup'};
 for(const token of String(html||'').split(/(<[^>]+>)/)){
  if(!token)continue;
  const m=token.match(/^<(\/?)([a-z0-9]+)/i);
  if(!m){emit(decode(token).replace(/\u00ad/g,''));continue;}
  const name=m[2].toLowerCase(),closing=m[1]==='/';
  if(name==='br'){out.push('<w:r><w:br/></w:r>');continue;}
  if(['div','p'].includes(name)&&closing){out.push('<w:r><w:br/></w:r>');continue;}
  if(tags[name])st[tags[name]]+=closing?-1:1;
 }
 // tira quebra de linha sobrando no fim
 while(out.length&&out.at(-1)==='<w:r><w:br/></w:r>')out.pop();
 return out.join('');
}
const para=(content,{align,bold,size,spaceAfter=80,spaceBefore=0,indent=0,keepNext=false,border=false,shade=false,pageBreakBefore=false}={})=>
 '<w:p><w:pPr>'+(keepNext?'<w:keepNext/>':'')+(pageBreakBefore?'<w:pageBreakBefore/>':'')+
 (border?'<w:pBdr><w:top w:val="single" w:sz="6" w:space="4" w:color="7F8C99"/><w:left w:val="single" w:sz="6" w:space="4" w:color="7F8C99"/><w:bottom w:val="single" w:sz="6" w:space="4" w:color="7F8C99"/><w:right w:val="single" w:sz="6" w:space="4" w:color="7F8C99"/></w:pBdr>':'')+
 (shade?'<w:shd w:val="clear" w:color="auto" w:fill="F2F5F8"/>':'')+
 '<w:spacing w:before="'+spaceBefore+'" w:after="'+spaceAfter+'"/>'+(indent?'<w:ind w:left="'+indent+'"/>':'')+(align?'<w:jc w:val="'+align+'"/>':'')+'</w:pPr>'+
 (typeof content==='string'?content:'')+'</w:p>';
const text=(t,o={})=>'<w:r><w:rPr>'+(o.b?'<w:b/>':'')+(o.i?'<w:i/>':'')+(o.size?'<w:sz w:val="'+o.size+'"/>':'')+(o.color?'<w:color w:val="'+o.color+'"/>':'')+'</w:rPr><w:t xml:space="preserve">'+xml(t)+'</w:t></w:r>';
const alignOf=v=>({left:'left',center:'center',right:'right',justify:'both'})[v];
const answerLines=n=>Array.from({length:Math.max(0,Math.min(35,n))},()=>'<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1" w:color="9AA7B2"/><w:between w:val="single" w:sz="4" w:space="1" w:color="9AA7B2"/></w:pBdr><w:spacing w:before="0" w:after="0" w:line="400" w:lineRule="exact"/></w:pPr></w:p>').join('');

function table(content){
 const rows=String(content||'').split('\n').filter(r=>r.trim()).map(r=>r.split('|').map(c=>c.trim()));
 if(!rows.length)return '';
 const cols=Math.max(...rows.map(r=>r.length));
 const border='<w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(s=>'<w:'+s+' w:val="single" w:sz="4" w:color="9AA7B2"/>').join('')+'</w:tblBorders>';
 return '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/>'+border+'<w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+Array.from({length:cols},()=>'<w:gridCol/>').join('')+'</w:tblGrid>'+
  rows.map((r,i)=>'<w:tr>'+Array.from({length:cols},(_,c)=>'<w:tc><w:tcPr>'+(i===0?'<w:shd w:val="clear" w:color="auto" w:fill="E9EEF3"/>':'')+'</w:tcPr>'+para(runs(r[c]||'',{b:i===0}),{spaceAfter:0,align:i===0?'center':undefined})+'</w:tc>').join('')+'</w:tr>').join('')+'</w:tbl>'+para('',{spaceAfter:60});
}

export function buildDocx(d,state,{images=new Map()}={}){
 const media=[];
 const landscape=d.orientation==='landscape';
 const pageW=landscape?16838:11906,pageH=landscape?11906:16838,margin=1134;// A4, margens de 2 cm
 const textW=pageW-2*margin;
 const picture=(b)=>{
  const img=images.get(b.assetId);
  if(!img)return '';
  const n=media.length+1,rid='rIdImg'+n;
  media.push({name:'media/image'+n+'.png',bytes:img.bytes,rid});
  const widthTw=textW*Math.max(5,Math.min(100,Number(b.widthPercent)||70))/100;
  const cx=Math.round(widthTw*635),cy=Math.round(cx*img.height/img.width);
  const alt=xml(b.alt||'Imagem');
  return para('<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+n+'" name="Imagem '+n+'" descr="'+alt+'"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="'+n+'" name="image'+n+'.png" descr="'+alt+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>',{align:b.alignment==='left'?'left':b.alignment==='right'?'right':'center',spaceAfter:100})+
   (b.caption?para(runs(b.caption,{i:true,size:18}),{align:'center'}):'');
 };
 const block=(b,align,first='')=>{
  if(b.type==='text')return para(first+runs(b.content),{align,spaceAfter:80});
  if(b.type==='image')return (first?para(first):'')+picture(b);
  if(b.type==='table')return (first?para(first):'')+table(b.content);
  if(b.type==='math')return (first?para(first):'')+para(text(latexText(b.content),{i:true}),{align:'center',spaceAfter:100});
  return first?para(first):'';
 };
 const body=[];
 // Cabeçalho
 const showDisc=d.showDiscipline!==false,showTeacher=d.showTeacher!==false;
 body.push(para(text(d.institution||'',{b:true,size:24}),{align:'center',spaceAfter:40}));
 body.push(para(text(d.title||'Avaliação',{b:true,size:30}),{align:'center',spaceAfter:40}));
 if(d.subtitle)body.push(para(text(d.subtitle,{i:true}),{align:'center',spaceAfter:120}));
 const info=[showDisc&&d.discipline?['Disciplina: ',d.discipline]:null,showTeacher?['Professor(a): ',d.teacher||'']:null].filter(Boolean);
 if(info.length)body.push(para(info.map(([k,v],i)=>(i?text('     '):'')+text(k,{b:true})+text(v)).join(''),{spaceAfter:60}));
 body.push(para(text('Nome: ',{b:true})+text('_______________________________________   ')+text('Turma: ',{b:true})+text('________   ')+text('Data: ',{b:true})+text(d.date?new Date(d.date+'T12:00').toLocaleDateString('pt-BR'):'____/____/______'),{spaceAfter:60}));
 body.push(para(text('Valor: ',{b:true})+text(format(Math.round((Number(d.target)||0)*100))+' pts     ')+text('Nota: ',{b:true})+text('__________'),{spaceAfter:200}));
 const totalQ=questionCount(d.items);
 let n=0;
 for(const item of d.items){
  if(item.kind==='question'){
   n++;
   const head=text('Questão '+questionNumber(n,totalQ)+'. ',{b:true})+text('('+format(score(item))+' pts) ',{size:18,color:'5A6B7A'});
   const align=alignOf(item.textAlign)||'both';
   item.statement.forEach((b,i)=>body.push(block(b,align,i===0?head:'')));
   if(!item.statement.length)body.push(para(head));
   if(['multiple_choice','multiple_response','true_false'].includes(item.type)){
    item.options.forEach((o,i)=>{
     const label=item.type==='true_false'?'(   ) ':'ABCDEFGH'[i]+') ';
     const [first,...rest]=o.content||[];
     body.push(para(text(label,{b:item.type!=='true_false'})+(first?.type==='text'?runs(first.content):''),{indent:340,spaceAfter:40}));
     if(first&&first.type!=='text')body.push(block(first,'left'));
     for(const b of rest)body.push(block(b,'left'));
    });
    body.push(para('',{spaceAfter:120}));
   }else if(item.subitems?.length){
    item.subitems.forEach((s,i)=>{
     body.push(para(text('abcdefgh'[i]+') ',{b:true})+runs(s.content)+text('  ('+format(Math.round((Number(s.points)||0)*100))+' pts)',{size:18,color:'5A6B7A'}),{indent:340,spaceAfter:40}));
     body.push(answerLines(s.lines??1));
    });
    body.push(para('',{spaceAfter:120}));
   }else{
    body.push(answerLines(item.responseLines??3));
    body.push(para('',{spaceAfter:120}));
   }
  }else if(item.type==='text')body.push(para(runs(item.content),{align:alignOf(item.textAlign)}));
  else if(item.type==='callout')body.push(para(runs(item.content),{align:alignOf(item.textAlign),border:true,shade:true,spaceAfter:160}));
  else if(item.type==='title')body.push(para(runs(item.content,{b:true,size:28}),{spaceBefore:160,spaceAfter:80,keepNext:true}));
  else if(item.type==='subtitle')body.push(para(runs(item.content,{b:true,size:24}),{spaceBefore:100,spaceAfter:60,keepNext:true}));
  else if(item.type==='break')body.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
  else if(item.type==='draft')body.push(para(text('Rascunho',{i:true,color:'7F8C99'}),{border:true,spaceAfter:1600}));
 }
 const sect='<w:sectPr><w:pgSz w:w="'+pageW+'" w:h="'+pageH+'"'+(landscape?' w:orient="landscape"':'')+'/><w:pgMar w:top="'+margin+'" w:right="'+margin+'" w:bottom="'+margin+'" w:left="'+margin+'" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>';
 const documentXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>'+body.join('')+sect+'</w:body></w:document>';
 const styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
 const files=[
  {name:'[Content_Types].xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'},
  {name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'},
  {name:'docProps/core.xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>'+xml(d.title||'Avaliação')+'</dc:title><dc:creator>Prancheta</dc:creator><dc:language>pt-BR</dc:language></cp:coreProperties>'},
  {name:'word/document.xml',data:documentXml},
  {name:'word/styles.xml',data:styles},
  {name:'word/_rels/document.xml.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'+media.map(m=>'<Relationship Id="'+m.rid+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="'+m.name+'"/>').join('')+'</Relationships>'},
  ...media.map(m=>({name:'word/'+m.name,data:m.bytes}))
 ];
 return zip(files);
}
