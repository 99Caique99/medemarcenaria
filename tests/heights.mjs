// Confere se cada dobra tem a altura da tela. Uso: CHROME_PATH=... node tests/heights.mjs [url]
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
for (const [w, h] of [[390, 844], [768, 1024], [1440, 900], [1920, 1080]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 500, hasTouch: w < 900 });
  const p = await ctx.newPage(); await p.route(/cloudinary|shapo/, r => r.abort());
  await p.goto(process.argv[2] || 'http://localhost:4173/', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => [...document.querySelectorAll('main > section')].filter(s => s.offsetParent && !s.matches('.scene')).map(s => `${s.id}:${s.offsetHeight}`).join(' '));
  console.log(`${w}x${h}`, r, 'contato+rodapé', await p.evaluate(() => document.getElementById('contato').offsetHeight + document.querySelector('.site-footer').offsetHeight));
  await ctx.close();
}
await b.close();
