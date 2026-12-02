// A cena precisa tocar com "reduzir movimento" ligado e em janela estreita de computador.
// Uso: CHROME_PATH=... node tests/scene-conditions.mjs [url]
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const url = process.argv[2] || 'http://localhost:4173/';
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
for (const [name, opts] of [
  ['normal 1440', { viewport: { width: 1440, height: 900 } }],
  ['reduzir movimento 1440', { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }],
  ['janela estreita 800', { viewport: { width: 800, height: 900 } }],
  ['celular 390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }],
]) {
  const ctx = await b.newContext(opts); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); await p.route(/cloudinary|shapo/, (r) => r.abort());
  await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(3000);
  const vis = await p.$eval('[data-scene]', (s) => s.offsetParent !== null);
  let res = 'cena escondida';
  if (vis) {
    const box = await p.$eval('[data-scene]', (s) => ({ top: s.offsetTop, h: s.offsetHeight }));
    await p.evaluate((y) => scrollTo(0, y), box.top - 600); await p.waitForTimeout(3500);
    const shot = async (k) => { await p.evaluate(({ top, h, k }) => scrollTo(0, top + k * (h - innerHeight)), { ...box, k }); await p.waitForTimeout(1800); return p.$eval('[data-scene-canvas]', (c) => c.toDataURL('image/jpeg', 0.3).length); };
    const a = await shot(0.3), c = await shot(0.7);
    res = `altura=${box.h} classe="${await p.$eval('[data-scene]', (s) => s.className)}" quadros diferentes=${a !== c}`;
  }
  console.log(`${name}: ${res} erros=${errs.length}`); await ctx.close();
}
await b.close();
