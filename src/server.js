// ============================================================
// SERVER.JS — Servidor principal com webhook do Twilio
// ============================================================

import 'dotenv/config';
import Fastify from 'fastify';
import fastifyFormbody from '@fastify/formbody';
import fastifyStatic from '@fastify/static';
import { processarMensagem } from './flow.js';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { mkdirSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const PDFS_DIR = resolve(__dirname, '../pdfs');
mkdirSync(PDFS_DIR, { recursive: true });

const app = Fastify({ logger: true });

// Twilio envia application/x-www-form-urlencoded
app.register(fastifyFormbody);

// Serve os PDFs gerados publicamente (Twilio precisa acessar para enviar)
app.register(fastifyStatic, { root: PDFS_DIR, prefix: '/pdfs/' });

// ── Health check ──────────────────────────────────────────
app.get('/', async () => ({ status: 'ok', service: 'just-go-agent' }));

// ── WEBHOOK: Recebe mensagens do Twilio (POST) ────────────
// Twilio envia: From, To, Body, MessageSid, NumMedia
app.post('/webhook', async (req, reply) => {
  // Responde 200 imediatamente (Twilio aguarda ≤15s)
  reply.status(200).send('');

  try {
    const { From, Body, MessageSid } = req.body || {};
    if (!From || !Body?.trim()) return;

    // Twilio envia "whatsapp:+5511999999999" — remove o prefixo
    const numero = From.replace('whatsapp:', '');

    processarMensagem(numero, Body.trim(), MessageSid).catch(err => {
      app.log.error({ err, numero }, 'Erro ao processar mensagem');
    });
  } catch (err) {
    app.log.error(err, 'Erro no webhook');
  }
});

// ── Inicia o servidor ─────────────────────────────────────
const PORT = Number(process.env.PORT) || 3000;

app.listen({ port: PORT, host: '0.0.0.0' }, (err) => {
  if (err) { app.log.error(err); process.exit(1); }
  console.log(`
╔══════════════════════════════════════════╗
║          just-go-agent 🌍                ║
╠══════════════════════════════════════════╣
║  Servidor: http://localhost:${PORT}         ║
║  Webhook:  POST /webhook                 ║
║  PDFs:     /pdfs/:filename               ║
╠══════════════════════════════════════════╣
║  Para expor localmente use ngrok:        ║
║  ngrok http ${PORT}                         ║
║  Cole a URL no Twilio Sandbox Webhook    ║
╚══════════════════════════════════════════╝
  `);
});
