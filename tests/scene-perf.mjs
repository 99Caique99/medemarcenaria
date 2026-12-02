// Mede fluidez da cena no celular com CPU 4x mais lenta: quadros longos durante a rolagem.
// Uso: CHROME_PATH=... node tests/scene-perf.mjs [url]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://localhost:4173/';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.route(/shapo|cloudinary/, (r) => r.abort());
await page.goto(url, { waitUntil: 'load' });
await page.waitForTimeout(3000);
const box = await page.$eval('[data-scene]', (s) => ({ top: s.offsetTop, h: s.offsetHeight }));
await page.evaluate((y) => scrollTo(0, y), box.top - 900);
await page.waitForTimeout(4000);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.RATE || 4) });
const r = await page.evaluate(async ({ top, h }) => {
  const gaps = []; let last = performance.now();
  const end = top + h - innerHeight;
  await new Promise((res) => {
    const t0 = performance.now();
    const step = (t) => {
      gaps.push(t - last); last = t;
      const p = Math.min(1, (t - t0) / 5000);
      scrollTo(0, top + p * (end - top));
      if (p < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
  gaps.sort((a, b) => a - b);
  const sum = gaps.reduce((a, b) => a + b, 0);
  return { fps: Math.round(gaps.length / (sum / 1000)), p95: Math.round(gaps[Math.floor(gaps.length * 0.95)]), max: Math.round(gaps[gaps.length - 1]), long: gaps.filter((g) => g > 50).length };
}, box);
const decoded = await page.evaluate(() => document.querySelector('[data-scene]') && performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0);
console.log(JSON.stringify(r), 'heapMB', decoded);
await browser.close();
