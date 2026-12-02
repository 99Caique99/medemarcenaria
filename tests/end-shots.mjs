// Capturas do fim da página (contato + rodapé) com animação ligada. Uso: node tests/end-shots.mjs [url] [saida]
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const url = process.argv[2] || 'http://localhost:4173/'; const out = process.argv[3] || 'build/end';
const fs = await import('node:fs/promises'); await fs.mkdir(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
for (const [w, h] of [[1366, 768], [1440, 900], [1920, 1080]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage(); await p.route(/cloudinary/, r => r.abort());
  await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(2500); await p.mouse.move(300, 300);
  for (let k = 0; k < 400; k++) { await p.mouse.wheel(0, 400); await p.waitForTimeout(16); }
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/${w}x${h}.png` });
  console.log(w, h, await p.evaluate(() => ({ y: scrollY, max: document.documentElement.scrollHeight - innerHeight, footer: document.querySelector('.site-footer').getBoundingClientRect().bottom })));
  await ctx.close();
}
await b.close();
