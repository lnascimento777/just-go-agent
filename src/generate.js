// ============================================================
// GENERATE.JS — Chama a API da Anthropic e retorna JSON
// Igual ao portal web, mas roda no servidor Node.js
// ============================================================

import Anthropic from '@anthropic-ai/sdk';
import { PROFILES } from './profiles.js';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function buildPrompt(profileKey) {
  const profile = PROFILES[profileKey];

  return `Você é um especialista em roteiros de viagem personalizados.
Crie um roteiro detalhado adaptado ao perfil abaixo e responda APENAS com JSON válido (sem backticks, sem texto adicional).

${profile.prompt}

Formato (responda SOMENTE este JSON):
{
  "destination": "Cidade, País",
  "subtitle": "Frase poética sobre o destino (max 60 chars)",
  "traveler_profile": "${profileKey}",
  "days": [
    {
      "title": "Título poético do dia",
      "theme": "Tema curto",
      "activities": [
        {
          "time": "09:00",
          "icon": "X",
          "name": "Nome do lugar ou atividade",
          "description": "Descrição prática alinhada ao perfil"
        }
      ]
    }
  ],
  "essential_tips": ["dica 1", "dica 2", "dica 3", "dica 4", "dica 5"],
  "best_time": "Melhor época para visitar",
  "currency": "Moeda local e câmbio em BRL",
  "budget_estimate": "Gasto diário estimado para este perfil"
}

REGRAS CRÍTICAS:
- Use exatamente o número de dias pedido
- Máximo 5 atividades por dia
- Adapte CADA atividade ao perfil — não misture estilos
- Campo icon: use SOMENTE emojis simples: 🌅 ⛵ 🍛 🏛 🎭 🌿 🎨 🚶 🍷 🌙 🎵 🏖 ⛪ 🏔 🕌 ☀ 🌊 🎪 🛶 🔥 🎯 🏡 🚂 🍜 🌺 🧘
- NUNCA use emojis raros ou religiosos específicos`;
}

export async function gerarRoteiro(pedido, profileKey) {
  const msg = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 8000,
    system: buildPrompt(profileKey),
    messages: [{ role: 'user', content: pedido }]
  });

  const text = msg.content[0].text.trim();
  let clean = text.replace(/```json|```/g, '').trim();
  const start = clean.indexOf('{');
  if (start > 0) clean = clean.slice(start);

  try {
    return JSON.parse(clean);
  } catch (e) {
    // Tenta recuperar JSON truncado
    let op = 0, cl = 0;
    for (const ch of clean) {
      if (ch === '{' || ch === '[') op++;
      if (ch === '}' || ch === ']') cl++;
    }
    if (op > cl) {
      const last = clean.lastIndexOf('},{');
      if (last > 0) return JSON.parse(clean.slice(0, last + 1) + ']}]}');
    }
    throw new Error('JSON inválido na resposta da IA');
  }
}
