// ============================================================
// FLOW.JS — State machine da conversa WhatsApp
// Decide o que fazer com cada mensagem recebida
// ============================================================

import { ESTADOS, getSession, setSession, resetSession } from './session.js';
import { PROFILES, detectarPerfil, menuPerfis } from './profiles.js';
import { gerarRoteiro } from './generate.js';
import { gerarPDF } from './pdf.js';
import { enviarTexto, enviarBotoes, enviarPDF } from './whatsapp.js';

// URL base do seu servidor (para servir o PDF)
// Em dev: URL do ngrok. Em prod: seu domínio
const SERVER_URL = process.env.SERVER_URL || 'http://localhost:3000';

// ── Ponto de entrada: processa uma mensagem recebida ──────
export async function processarMensagem(numero, mensagem, messageId) {
  const sessao = await getSession(numero);

  // Comandos globais que funcionam em qualquer estado
  const texto = mensagem.trim().toLowerCase();
  if (['reiniciar', 'reset', 'novo', 'menu', 'início', 'inicio', '0'].includes(texto)) {
    await resetSession(numero);
    await enviarTexto(numero, menuPerfis());
    await setSession(numero, { estado: ESTADOS.AGUARDA_PERFIL, perfil: null });
    return;
  }

  // Roteamento por estado
  switch (sessao.estado) {
    case ESTADOS.INICIO:
      return handleInicio(numero, mensagem, sessao);

    case ESTADOS.AGUARDA_PERFIL:
      return handlePerfil(numero, mensagem, sessao);

    case ESTADOS.AGUARDA_DESTINO:
      return handleDestino(numero, mensagem, sessao);

    case ESTADOS.GERANDO:
      await enviarTexto(numero, '⏳ Ainda estou gerando seu roteiro, aguarde um momento...');
      return;

    case ESTADOS.COMPLETO:
      return handleCompleto(numero, mensagem, sessao);

    default:
      return handleInicio(numero, mensagem, sessao);
  }
}

// ── ESTADO: INÍCIO ────────────────────────────────────────
async function handleInicio(numero, mensagem, sessao) {
  // Tenta detectar perfil pelo texto antes de mostrar menu
  const perfilDetectado = detectarPerfil(mensagem);

  await enviarTexto(numero, menuPerfis());
  await setSession(numero, {
    ...sessao,
    estado: ESTADOS.AGUARDA_PERFIL,
    perfilSugerido: perfilDetectado
  });
}

// ── ESTADO: AGUARDA PERFIL ────────────────────────────────
async function handlePerfil(numero, mensagem, sessao) {
  const mapa = {
    '1': 'budget', 'mochileiro': 'budget', 'barato': 'budget',
    '2': 'mid', 'explorador': 'mid', 'médio': 'mid', 'medio': 'mid',
    '3': 'luxury', 'luxo': 'luxury', 'premium': 'luxury',
  };

  const chave = mensagem.trim().toLowerCase();
  let perfil = mapa[chave] || detectarPerfil(mensagem);

  if (!perfil) {
    await enviarTexto(numero, 'Por favor, responda com *1*, *2* ou *3*:\n\n1️⃣ Mochileiro\n2️⃣ Explorador\n3️⃣ Luxo');
    return;
  }

  const prof = PROFILES[perfil];
  await enviarTexto(
    numero,
    `${prof.emoji} *${prof.label}* selecionado!\n\n_${prof.descricao}_\n\nAgora me conta: *para onde você quer ir e por quantos dias?*\n\nExemplo: "5 dias em Kyoto com foco em templos e gastronomia"`
  );

  await setSession(numero, { ...sessao, estado: ESTADOS.AGUARDA_DESTINO, perfil });
}

// ── ESTADO: AGUARDA DESTINO ───────────────────────────────
async function handleDestino(numero, mensagem, sessao) {
  if (mensagem.trim().length < 5) {
    await enviarTexto(numero, 'Me conta o destino e quantos dias! Ex: "4 dias em Paris"');
    return;
  }

  const prof = PROFILES[sessao.perfil];

  // Confirma e começa a gerar
  await enviarTexto(
    numero,
    `✅ Entendido!\n\n*Destino:* ${mensagem}\n*Perfil:* ${prof.emoji} ${prof.label}\n\n⏳ Gerando seu roteiro... isso leva cerca de 15 segundos.`
  );

  // Muda estado para GERANDO (evita mensagens duplicadas)
  await setSession(numero, { ...sessao, estado: ESTADOS.GERANDO });

  try {
    // 1. Gera o JSON do roteiro
    const roteiro = await gerarRoteiro(mensagem, sessao.perfil);

    // 2. Gera o PDF com Puppeteer
    await enviarTexto(numero, '📄 Montando seu PDF...');
    const pdfPath = await gerarPDF(roteiro, sessao.perfil);
    const pdfFilename = pdfPath.split('/').pop();

    // 3. Monta preview textual para o WhatsApp
    const preview = montarPreview(roteiro, prof);
    await enviarTexto(numero, preview);

    // 4. Envia o PDF
    const pdfURL = `${SERVER_URL}/pdfs/${pdfFilename}`;
    await enviarPDF(numero, pdfURL, `roteiro-${roteiro.destination?.replace(/[^a-zA-Z]/g,'-').toLowerCase()}.pdf`);

    // 5. Menu pós-entrega
    await enviarTexto(
      numero,
      `Quer fazer algum ajuste?\n\n1️⃣ Mudar perfil (luxo/budget/explorador)\n2️⃣ Adicionar mais dias\n3️⃣ Outro destino\n\nOu me diga o que quer mudar com suas palavras!`
    );

    // 6. Salva roteiro na sessão e muda estado
    await setSession(numero, {
      ...sessao,
      estado: ESTADOS.COMPLETO,
      ultimoRoteiro: roteiro,
      ultimoPDF: pdfPath
    });

  } catch (err) {
    console.error('Erro ao gerar roteiro:', err);
    await enviarTexto(
      numero,
      '❌ Tive um problema ao gerar seu roteiro. Tente novamente!\n\nDigite o destino novamente ou *reiniciar* para recomeçar.'
    );
    await setSession(numero, { ...sessao, estado: ESTADOS.AGUARDA_DESTINO });
  }
}

// ── ESTADO: COMPLETO (pós-entrega) ────────────────────────
async function handleCompleto(numero, mensagem, sessao) {
  const texto = mensagem.trim().toLowerCase();

  // Opções numéricas do menu
  if (texto === '1') {
    await enviarTexto(numero, menuPerfis());
    await setSession(numero, { ...sessao, estado: ESTADOS.AGUARDA_PERFIL });
    return;
  }
  if (texto === '2' && sessao.ultimoRoteiro) {
    const destAtual = sessao.ultimoRoteiro.destination;
    const diasAtuais = sessao.ultimoRoteiro.days?.length || 0;
    await enviarTexto(numero, `Atualmente você tem ${diasAtuais} dias em ${destAtual}.\n\nQuantos dias quer no total?`);
    await setSession(numero, { ...sessao, estado: ESTADOS.AGUARDA_DESTINO });
    return;
  }
  if (texto === '3') {
    await enviarTexto(numero, `${PROFILES[sessao.perfil]?.emoji || '✈️'} Ótimo! Para onde quer ir desta vez?`);
    await setSession(numero, { ...sessao, estado: ESTADOS.AGUARDA_DESTINO });
    return;
  }

  // Texto livre — trata como novo pedido de destino
  await setSession(numero, { ...sessao, estado: ESTADOS.AGUARDA_DESTINO });
  await handleDestino(numero, mensagem, { ...sessao, estado: ESTADOS.AGUARDA_DESTINO });
}

// ── Monta preview textual do roteiro para o WhatsApp ─────
function montarPreview(roteiro, prof) {
  const linhas = [
    `✅ *Roteiro pronto!*\n`,
    `📍 *${roteiro.destination}*`,
    `${prof.emoji} ${prof.label} · ${roteiro.days?.length} dias`,
    `💱 ${roteiro.currency || ''}`,
    `💰 ${roteiro.budget_estimate || ''}\n`,
  ];

  // Mostra apenas o primeiro dia como preview
  const dia1 = roteiro.days?.[0];
  if (dia1) {
    linhas.push(`*Dia 1 — ${dia1.title}*`);
    (dia1.activities || []).slice(0, 3).forEach(a => {
      linhas.push(`${a.icon || '📍'} ${a.time} ${a.name}`);
    });
    if ((dia1.activities || []).length > 3) {
      linhas.push(`_...e mais ${(dia1.activities.length - 3)} atividades_`);
    }
    if ((roteiro.days?.length || 0) > 1) {
      linhas.push(`\n_+ ${roteiro.days.length - 1} dias completos no PDF 👇_`);
    }
  }

  return linhas.join('\n');
}
