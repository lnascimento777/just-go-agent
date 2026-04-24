# 🌍 Roteiro IA — Bot WhatsApp

Bot que gera roteiros de viagem personalizados e envia o PDF direto no WhatsApp.

## Fluxo da conversa

```
Usuário manda qualquer msg
      ↓
Bot mostra menu de perfis (Mochileiro / Explorador / Luxo)
      ↓
Usuário escolhe 1, 2 ou 3
      ↓
Bot pede o destino
      ↓
Usuário digita "5 dias em Kyoto com foco em templos"
      ↓
IA gera o roteiro (~15s)
      ↓
Puppeteer gera o PDF estilizado
      ↓
Bot envia preview + PDF no WhatsApp
      ↓
Bot oferece ajustes (mudar perfil, adicionar dias, novo destino)
```

---

## Stack

| Camada | Tecnologia |
|---|---|
| Servidor | Node.js + Fastify |
| Canal | Meta Cloud API (WhatsApp oficial) |
| Sessão | Redis (ioredis) |
| IA | Anthropic Claude Sonnet |
| PDF | Puppeteer (Chromium headless) |
| Deploy | Railway / Render |

---

## Setup — Passo a Passo

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

```bash
cp .env.example .env
```

Edite o `.env`:

```env
ANTHROPIC_API_KEY=sk-ant-...        # console.anthropic.com
META_VERIFY_TOKEN=meu_token_aqui    # qualquer string que você inventar
META_ACCESS_TOKEN=EAAxxxxx...       # painel Meta Developers
META_PHONE_NUMBER_ID=1234567890     # painel Meta Developers
REDIS_URL=redis://localhost:6379
SERVER_URL=https://sua-url.ngrok.io # URL pública do servidor
PORT=3000
```

### 3. Instalar e rodar Redis

```bash
# Mac
brew install redis && redis-server

# Ubuntu
sudo apt install redis-server && redis-server

# Docker
docker run -d -p 6379:6379 redis
```

### 4. Rodar o bot

```bash
npm run dev
```

### 5. Expor para a internet (desenvolvimento)

```bash
# Instale o ngrok: https://ngrok.com
ngrok http 3000
```

Copie a URL gerada (ex: `https://abc123.ngrok.io`) e:
- Cole em `SERVER_URL` no `.env`
- Configure no painel Meta Developers como URL do webhook

### 6. Configurar o Webhook na Meta

1. Acesse https://developers.facebook.com/apps/
2. Crie um app do tipo "Business"
3. Adicione o produto "WhatsApp"
4. Em **Configuration > Webhook**:
   - URL: `https://sua-url.ngrok.io/webhook`
   - Verify Token: o mesmo valor de `META_VERIFY_TOKEN`
5. Assine os eventos: `messages`

---

## Estrutura do projeto

```
whatsapp-roteiro-ia/
├── src/
│   ├── server.js       ← servidor Fastify + webhook handler
│   ├── flow.js         ← state machine da conversa
│   ├── session.js      ← sessão por número (Redis)
│   ├── profiles.js     ← perfis de viajante + detecção
│   ├── generate.js     ← chama a API Anthropic
│   ├── pdf.js          ← gera PDF com Puppeteer
│   └── whatsapp.js     ← envia msgs/PDF via Meta API
├── pdfs/               ← PDFs gerados (auto-criado)
├── .env.example
├── package.json
└── README.md
```

---

## Deploy em produção (Railway)

```bash
# Instale a CLI do Railway
npm install -g @railway/cli

# Login e deploy
railway login
railway init
railway add redis
railway up
```

Configure as variáveis de ambiente no dashboard do Railway e atualize `SERVER_URL` com a URL gerada.

---

## Comandos do bot

| Usuário digita | Bot faz |
|---|---|
| qualquer coisa | Mostra menu de perfis |
| `1` / `mochileiro` | Seleciona perfil budget |
| `2` / `explorador` | Seleciona perfil médio |
| `3` / `luxo` | Seleciona perfil premium |
| destino + dias | Gera roteiro e PDF |
| `reiniciar` / `novo` | Reseta a conversa |
| `menu` / `0` | Volta ao menu inicial |
