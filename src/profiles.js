// ============================================================
// PERFIS DE VIAJANTE
// Mesma lógica do portal web, adaptada para WhatsApp
// ============================================================

export const PROFILES = {
  budget: {
    key: 'budget',
    emoji: '🎒',
    label: 'Mochileiro',
    descricao: 'Hostels, street food, transporte público',
    preco: '€ baixo custo',
    keywords: [
      'barato','econômico','económico','low cost','mochila',
      'mochileiro','hostel','albergue','orçamento','grana curta',
      'sem gastar','cheap','budget','acessível','pouco dinheiro'
    ],
    prompt: `PERFIL: MOCHILEIRO / LOW COST
- Hospedagem: hostels, guesthouses, albergues (abaixo de US$30/noite)
- Alimentação: mercados locais, street food, lanchonetes populares — sempre com preço em moeda local
- Transporte: metrô, ônibus, trem local, caminhadas — NUNCA táxi como primeira opção
- Atrações: priorize gratuitas ou baratas (parques, mirantes, museus com entrada livre)
- Tom: dicas de como economizar, onde comprar barato, o que evitar
- Sempre indique o custo aproximado de cada item`
  },

  mid: {
    key: 'mid',
    emoji: '🌍',
    label: 'Explorador',
    descricao: 'Hotéis 3-4★, restaurantes locais, custo-benefício',
    preco: '€€ custo médio',
    keywords: ['confortável', 'custo benefício', 'intermediário', 'razoável'],
    prompt: `PERFIL: EXPLORADOR / CUSTO MÉDIO
- Hospedagem: hotéis 3-4 estrelas, pousadas charmosas (US$60-150/noite)
- Alimentação: restaurantes locais bem avaliados, bistrôs
- Transporte: mix de público + Uber/táxi quando conveniente
- Atrações: principais pontos com ingresso, boa relação custo-benefício
- Tom: equilibrado, indica quando vale pagar mais e quando não vale`
  },

  luxury: {
    key: 'luxury',
    emoji: '✨',
    label: 'Luxo',
    descricao: 'Hotéis 5★, fine dining, experiências exclusivas',
    preco: '€€€ premium',
    keywords: [
      'luxo','luxury','5 estrelas','cinco estrelas','premium',
      'exclusivo','high end','sofisticado','melhor hotel',
      'fine dining','spa','suite','vip','primeira classe'
    ],
    prompt: `PERFIL: LUXO / PREMIUM
- Hospedagem: hotéis 5 estrelas — mencione nomes reais (Four Seasons, Aman, Oberoi, Taj, Rosewood)
- Alimentação: restaurantes Michelin ou referência local — mencione nomes reais
- Transporte: transfer privativo, carro com motorista
- Atrações: experiências privadas e exclusivas — guia especializado, acesso VIP
- Extras: spa, sommelier, curadoria de experiências
- Tom: sofisticado, destaque o que torna cada experiência única`
  }
};

// Detecta perfil pelo texto livre do usuário
export function detectarPerfil(texto) {
  const t = texto.toLowerCase();
  for (const [key, p] of Object.entries(PROFILES)) {
    if (p.keywords.some(kw => t.includes(kw))) return key;
  }
  return null;
}

// Monta o menu de seleção de perfil (texto WhatsApp)
export function menuPerfis() {
  return `Olá! Sou o *Roteiro IA* ✈️\n\nVou criar um roteiro de viagem personalizado e enviar o PDF direto aqui.\n\nPrimeiro, qual é o seu estilo de viagem?\n\n1️⃣ *Mochileiro* — hostels, street food, experiências gratuitas\n2️⃣ *Explorador* — hotéis 3-4★, boa relação custo-benefício\n3️⃣ *Luxo* — hotéis 5★, fine dining, experiências exclusivas\n\nResponda com *1*, *2* ou *3*`;
}
