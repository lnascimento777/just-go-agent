// ============================================================
// WHATSAPP.JS — Envia mensagens e PDF via Twilio
// ============================================================
// Instalar: npm install twilio

import twilio from 'twilio';

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

const FROM = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';

// ── Envia texto simples ────────────────────────────────────
export async function enviarTexto(para, texto) {
  return client.messages.create({
    from: FROM,
    to: `whatsapp:${para}`,
    body: texto
  });
}

// ── Envia opções como texto numerado (Twilio não suporta botões interativos nativos) ──
export async function enviarBotoes(para, texto, botoes) {
  const opcoes = botoes.map((b, i) => `${i + 1}. ${b.title}`).join('\n');
  return client.messages.create({
    from: FROM,
    to: `whatsapp:${para}`,
    body: `${texto}\n\n${opcoes}`
  });
}

// ── Envia PDF via URL pública ──────────────────────────────
export async function enviarPDF(para, urlPDF, _nomeArquivo) {
  return client.messages.create({
    from: FROM,
    to: `whatsapp:${para}`,
    mediaUrl: [urlPDF]
  });
}
