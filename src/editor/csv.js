// Planilha .csv que abre certo no Excel em português (separador ; e acentos).
const csv=rows=>'\ufeff'+rows.map(r=>r.map(x=>{let s=String(x??'');if(/^[=+\-@\t]/.test(s))s="'"+s;return /[";\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}).join(';')).join('\r\n');
export function saveCsv(name,rows){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}));
 a.download=name.replace(/[\\/:*?"<>|]+/g,' ')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
