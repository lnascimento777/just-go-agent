// ============================================================
// SESSION.JS — Gerencia estado da conversa por número
// Cada número de WhatsApp tem sua própria sessão no Redis
// TTL de 30 minutos de inatividade
// ============================================================

import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
const TTL = 60 * 30; // 30 minutos

// Estados possíveis da conversa
export const ESTADOS = {
  INICIO:        'INICIO',         // Nunca interagiu ou sessão expirou
  AGUARDA_PERFIL:'AGUARDA_PERFIL', // Bot mandou menu, aguarda 1/2/3
  AGUARDA_DESTINO:'AGUARDA_DESTINO',// Perfil definido, aguarda destino
  GERANDO:       'GERANDO',        // IA está gerando o roteiro
  COMPLETO:      'COMPLETO',       // Roteiro entregue, aguarda próximo pedido
};

// Lê a sessão do número
export async function getSession(numero) {
  const raw = await redis.get(`sess:${numero}`);
  if (!raw) return { estado: ESTADOS.INICIO, perfil: null, historico: [] };
  return JSON.parse(raw);
}

// Salva a sessão com TTL renovado
export async function setSession(numero, dados) {
  await redis.setex(`sess:${numero}`, TTL, JSON.stringify(dados));
}

// Reseta a sessão (novo roteiro)
export async function resetSession(numero) {
  await redis.del(`sess:${numero}`);
}
