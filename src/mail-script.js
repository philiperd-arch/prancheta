// Envio automático: o código que a pessoa cola no Google Apps Script (script.google.com), na conta dela.
// O site não consegue mandar e-mail sozinho; este script roda no Google, como a própria pessoa, e manda.
// Quem protege: o script só aceita quem está na conta CONTA do Prancheta, e o destinatário vem do cadastro
// de convites no Supabase (não do pedido), então ele não serve para escrever a qualquer endereço.
export const MAILER_URL=/^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/[\w-]{20,}\/exec$/;
export const cleanMailerUrl=v=>{const u=String(v||'').trim().split(/[?#]/)[0];return MAILER_URL.test(u)?u:'';};
export function mailScript({url,key,email}){
 const q=v=>JSON.stringify(String(v||''));
 return `// Prancheta: envio dos convites pelo seu Gmail.
// Cole tudo isto em script.google.com e implante como "App da Web"
// (executar como: Eu; quem pode acessar: Qualquer pessoa).

const CONTA = ${q(email)}; // só esta conta do Prancheta pode enviar
const SERVIDOR = ${q(String(url||'').replace(/\/+$/,''))};
const CHAVE = ${q(key)}; // chave pública do projeto

function doPost(e) {
  let r;
  try {
    r = atender(JSON.parse(e.postData.contents));
  } catch (erro) {
    r = { ok: false, erro: String((erro && erro.message) || erro) };
  }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function atender(p) {
  const eu = consultar('/auth/v1/user', p.acesso);
  if (!eu || String(eu.email).toLowerCase() !== CONTA.toLowerCase()) {
    return { ok: false, parar: true, erro: 'Este script só envia para a conta ' + CONTA + ' do Prancheta.' };
  }
  if (p.acao === 'teste') {
    MailApp.sendEmail(CONTA, 'Prancheta: envio automático ligado', 'Tudo certo! Os convites do Prancheta agora podem sair direto do seu Gmail.');
    return { ok: true, restam: MailApp.getRemainingDailyQuota() };
  }
  if (p.acao !== 'convite') return { ok: false, erro: 'Pedido desconhecido.' };
  if (MailApp.getRemainingDailyQuota() < 1) {
    return { ok: false, parar: true, erro: 'O limite de e-mails por dia do Gmail acabou. Tente de novo amanhã.' };
  }
  const achados = consultar('/rest/v1/question_invites?select=email,active&token=eq.' + encodeURIComponent(p.convite), p.acesso);
  const convite = achados && achados[0];
  if (!convite) return { ok: false, erro: 'Convite não encontrado.' };
  if (convite.active === false) return { ok: false, erro: 'O acesso desta pessoa está cancelado.' };
  const opcoes = p.html ? { htmlBody: String(p.html) } : {};
  MailApp.sendEmail(convite.email, String(p.assunto), String(p.texto), opcoes);
  return { ok: true, restam: MailApp.getRemainingDailyQuota() };
}

// Pergunta ao servidor do Prancheta com o acesso de quem clicou em enviar.
function consultar(caminho, acesso) {
  const r = UrlFetchApp.fetch(SERVIDOR + caminho, {
    headers: { apikey: CHAVE, Authorization: 'Bearer ' + acesso },
    muteHttpExceptions: true
  });
  return r.getResponseCode() === 200 ? JSON.parse(r.getContentText()) : null;
}
`;
}
