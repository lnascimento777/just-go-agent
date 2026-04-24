// ============================================================
// PDF.JS — Gera PDF estilizado com Puppeteer (server-side)
// Muito mais bonito que jsPDF — renderiza HTML completo
// ============================================================

import puppeteer from 'puppeteer';
import { PROFILES } from './profiles.js';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { mkdirSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PDFS_DIR = resolve(__dirname, '../pdfs');
mkdirSync(PDFS_DIR, { recursive: true });

function gerarHTML(data, profileKey) {
  const prof = PROFILES[profileKey];
  const cores = {
    budget: { primary: '#2D8A4E', light: '#E8F5ED' },
    mid:    { primary: '#C4622D', light: '#FDF0EA' },
    luxury: { primary: '#A07820', light: '#FDF6E3' },
  };
  const cor = cores[profileKey] || cores.mid;
  const dest = data.destination || 'Destino';
  const city = dest.includes(',') ? dest.split(',')[0].trim() : dest;
  const country = dest.includes(',') ? dest.split(',')[1].trim() : '';

  const diasHTML = (data.days || []).map((day, i) => `
    <div class="day">
      <div class="day-header">
        <div class="day-num">${i + 1}</div>
        <div class="day-title-wrap">
          <div class="day-title">${day.title || `Dia ${i + 1}`}</div>
          ${day.theme ? `<div class="day-theme">${day.theme}</div>` : ''}
        </div>
      </div>
      <div class="activities">
        ${(day.activities || []).map(act => `
          <div class="activity">
            <div class="act-time">${act.time || ''}</div>
            <div class="act-icon">${act.icon || '📍'}</div>
            <div class="act-content">
              <div class="act-name">${act.name || ''}</div>
              ${act.description ? `<div class="act-desc">${act.description}</div>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');

  const dicas = (data.essential_tips || []).map((tip, i) => `
    <div class="tip">
      <div class="tip-num">${i + 1}</div>
      <div class="tip-text">${tip}</div>
    </div>
  `).join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;600&family=DM+Sans:wght@300;400;500&display=swap');
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family:'DM Sans',sans-serif; color:#1A1410; background:#fff; }

  /* ── CAPA ── */
  .cover {
    width:210mm; height:297mm; background:#1A1410;
    display:flex; flex-direction:column; align-items:center; justify-content:center;
    position:relative; overflow:hidden; page-break-after:always;
  }
  .cover::before {
    content:''; position:absolute; top:-60px; left:-60px;
    width:250px; height:250px; border-radius:50%;
    background:${cor.primary}; opacity:.2;
  }
  .cover::after {
    content:''; position:absolute; bottom:-80px; right:-40px;
    width:300px; height:300px; border-radius:50%;
    background:#D4A843; opacity:.12;
  }
  .cover-bar { position:absolute; top:0; left:0; right:0; height:6px; background:${cor.primary}; }
  .cover-label { font-size:10px; letter-spacing:4px; text-transform:uppercase; color:#D4A843; margin-bottom:16px; position:relative; z-index:1; }
  .cover-profile { background:${cor.primary}; color:#fff; border-radius:20px; padding:6px 20px; font-size:12px; font-weight:600; margin-bottom:20px; position:relative; z-index:1; }
  .cover-city { font-family:'Cormorant Garamond',serif; font-size:56px; font-weight:300; color:#fff; text-transform:uppercase; line-height:1; position:relative; z-index:1; text-align:center; }
  .cover-country { font-size:18px; color:#D4A843; margin-top:8px; position:relative; z-index:1; }
  .cover-line { width:80px; height:1px; background:#D4A843; margin:20px auto; position:relative; z-index:1; }
  .cover-subtitle { font-size:13px; font-style:italic; color:#8B7355; position:relative; z-index:1; text-align:center; padding:0 40px; }
  .cover-badge { background:${cor.primary}; color:#fff; border-radius:8px; padding:8px 24px; font-size:11px; font-weight:600; letter-spacing:1px; margin-top:24px; position:relative; z-index:1; }
  .cover-infos { display:flex; gap:12px; margin-top:32px; position:relative; z-index:1; }
  .cover-info { background:#2A2018; border-radius:10px; padding:12px 18px; text-align:left; min-width:130px; }
  .cover-info-label { font-size:9px; letter-spacing:2px; text-transform:uppercase; color:#D4A843; margin-bottom:4px; }
  .cover-info-val { font-size:12px; color:#fff; line-height:1.4; }
  .cover-footer { position:absolute; bottom:20px; font-size:10px; color:#444; z-index:1; }

  /* ── PÁGINAS DE CONTEÚDO ── */
  .page { width:210mm; min-height:297mm; padding:20mm 18mm; }
  .page-header { border-bottom:2px solid ${cor.primary}; padding-bottom:10px; margin-bottom:20px; display:flex; justify-content:space-between; align-items:center; }
  .page-header-dest { font-family:'Cormorant Garamond',serif; font-size:14px; color:#1A1410; }
  .page-header-profile { font-size:10px; color:${cor.primary}; font-weight:600; }

  /* ── DAYS ── */
  .day { margin-bottom:20px; break-inside:avoid; }
  .day-header { background:#1A1410; border-radius:10px; padding:12px 16px; display:flex; align-items:center; gap:12px; margin-bottom:8px; }
  .day-num { background:${cor.primary}; color:#fff; width:32px; height:32px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:13px; font-weight:600; flex-shrink:0; }
  .day-title-wrap { flex:1; }
  .day-title { font-family:'Cormorant Garamond',serif; font-size:18px; color:#fff; }
  .day-theme { font-size:10px; color:#D4A843; margin-top:2px; }

  .activity { display:flex; gap:10px; align-items:flex-start; padding:9px 12px; background:${cor.light}; border-radius:8px; margin-bottom:5px; border-left:3px solid ${cor.primary}; }
  .act-time { font-size:10px; color:${cor.primary}; font-weight:600; min-width:44px; padding-top:2px; }
  .act-icon { font-size:14px; }
  .act-name { font-size:12px; font-weight:600; color:#1A1410; }
  .act-desc { font-size:10px; color:#8B7355; margin-top:2px; line-height:1.45; }

  /* ── DICAS ── */
  .tips-title { font-family:'Cormorant Garamond',serif; font-size:22px; color:#1A1410; margin-bottom:6px; }
  .tips-line { width:60px; height:2px; background:${cor.primary}; margin-bottom:18px; }
  .tip { display:flex; gap:12px; align-items:flex-start; padding:12px; background:${cor.light}; border-radius:10px; margin-bottom:10px; }
  .tip-num { background:${cor.primary}; color:#fff; width:26px; height:26px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:600; flex-shrink:0; }
  .tip-text { font-size:12px; color:#1A1410; line-height:1.6; }

  .banner { background:#1A1410; border-radius:12px; padding:20px; text-align:center; margin-top:24px; }
  .banner-star { font-size:20px; color:#D4A843; }
  .banner-text { font-family:'Cormorant Garamond',serif; font-size:20px; color:#fff; margin-top:6px; }
</style>
</head>
<body>

<!-- CAPA -->
<div class="cover">
  <div class="cover-bar"></div>
  <div class="cover-label">✦ Roteiro de Viagem ✦</div>
  <div class="cover-profile">${prof.emoji} ${prof.label}</div>
  <div class="cover-city">${city}</div>
  ${country ? `<div class="cover-country">${country}</div>` : ''}
  <div class="cover-line"></div>
  ${data.subtitle ? `<div class="cover-subtitle">"${data.subtitle}"</div>` : ''}
  <div class="cover-badge">${data.days?.length || 0} DIAS DE ROTEIRO</div>
  <div class="cover-infos">
    ${data.best_time ? `<div class="cover-info"><div class="cover-info-label">Melhor época</div><div class="cover-info-val">${data.best_time}</div></div>` : ''}
    ${data.currency ? `<div class="cover-info"><div class="cover-info-label">Moeda</div><div class="cover-info-val">${data.currency}</div></div>` : ''}
    ${data.budget_estimate ? `<div class="cover-info"><div class="cover-info-label">Estimativa/dia</div><div class="cover-info-val">${data.budget_estimate}</div></div>` : ''}
  </div>
  <div class="cover-footer">Gerado com Inteligência Artificial · Roteiro IA</div>
</div>

<!-- DIAS -->
<div class="page">
  <div class="page-header">
    <div class="page-header-dest">${dest}</div>
    <div class="page-header-profile">${prof.emoji} ${prof.label}</div>
  </div>
  ${diasHTML}
</div>

<!-- DICAS -->
<div class="page">
  <div class="page-header">
    <div class="page-header-dest">Dicas Essenciais</div>
    <div class="page-header-profile">${prof.emoji} ${prof.label}</div>
  </div>
  <div class="tips-title">✦ Dicas Essenciais</div>
  <div class="tips-line"></div>
  ${dicas}
  <div class="banner">
    <div class="banner-star">✦</div>
    <div class="banner-text">Boas viagens e muitas memórias!</div>
  </div>
</div>

</body>
</html>`;
}

export async function gerarPDF(data, profileKey) {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    const html = gerarHTML(data, profileKey);
    await page.setContent(html, { waitUntil: 'networkidle0' });

    const filename = `roteiro-${Date.now()}.pdf`;
    const filepath = join(PDFS_DIR, filename);

    await page.pdf({
      path: filepath,
      format: 'A4',
      printBackground: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' }
    });

    return filepath;
  } finally {
    await browser.close();
  }
}
