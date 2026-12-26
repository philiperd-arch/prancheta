// Turmas sempre em ordem alfabética (2M2 antes de 2M10); a que ainda está sem nome fica no fim.
export const byName=(a,b)=>{const x=String(a||'').trim(),y=String(b||'').trim();return !x-!y||x.localeCompare(y,'pt-BR',{numeric:true});};
export const byClassName=(a,b)=>byName(a.name,b.name);
