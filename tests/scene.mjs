// Teste da cena: carrega sob demanda, desenha no canvas, mede FPS rolando e volta (reversível).
// Uso: CHROME_PATH=... node tests/scene.mjs [url] [saida]
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://localhost:4173/';
const out = process.argv[3] || 'build/scene';
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });

for (const [name, vp] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: name === 'mobile', isMobile: name === 'mobile' });
  const page = await ctx.newPage();
  const errors = [];
  const sceneReqs = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => { if (r.url().includes('/scene/')) sceneReqs.push(r.url()); });
  await page.route(/shapo|cloudinary/, (r) => r.abort());
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(2200);
  const before = sceneReqs.length;
  const box = await page.$eval('[data-scene]', (s) => ({ top: s.offsetTop, h: s.offsetHeight }));
  const stops = [0, 0.05, 0.16, 0.3, 0.5, 0.65, 0.8, 0.95, 1];
  // aproxima e espera o carregamento
  await page.evaluate((y) => window.scrollTo(0, y), box.top - 900);
  await page.waitForTimeout(3500);
  const fpsDown = await page.evaluate(async ({ top, h }) => {
    let frames = 0;
    const t0 = performance.now();
    await new Promise((res) => {
      const end = top + h - innerHeight;
      const step = () => {
        frames++;
        const y = window.scrollY + 24;
        window.scrollTo(0, y);
        if (y < end) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
    return Math.round(frames / ((performance.now() - t0) / 1000));
  }, box);
  for (const p of stops) {
    await page.evaluate(({ top, h, p }) => window.scrollTo(0, top + p * (h - innerHeight)), { ...box, p });
    await page.waitForTimeout(1400);
    await page.screenshot({ path: `${out}/${name}-${String(Math.round(p * 100)).padStart(3, '0')}.png` });
  }
  // volta (desmonta)
  await page.evaluate(({ top, h }) => window.scrollTo(0, top + 0.4 * (h - innerHeight)), box);
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${out}/${name}-reverse-040.png` });
  const state = await page.$eval('[data-scene]', (s) => s.className);
  const kb = await page.evaluate(() => Math.round(performance.getEntriesByType('resource')
    .filter((r) => r.name.includes('/scene/')).reduce((a, r) => a + (r.transferSize || r.encodedBodySize || 0), 0) / 1024));
  console.log(`${name}: reqs antes da cena=${before}, depois=${sceneReqs.length}, ${kb} KB, classe="${state}", fps rolando=${fpsDown}, erros=${errors.length ? errors.join(' | ') : 0}`);
  await ctx.close();
}
await browser.close();
