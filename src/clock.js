// Relógio do Prancheta: sempre o horário de Brasília (GMT-3), qualquer que seja o fuso do aparelho.
// O supabase.sql usa o mesmo fuso para saber se um link venceu.
export const ZONE='America/Sao_Paulo';
// Dia em Brasília (aaaa-mm-dd) de um momento; sem dizer nada, hoje.
export const dayOf=(at=new Date())=>new Date(at).toLocaleDateString('sv-SE',{timeZone:ZONE});
