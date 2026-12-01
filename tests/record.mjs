// Grava um vídeo rolando o site inteiro (computador e celular).
// Uso: CHROME_PATH=... node tests/record.mjs [url] [saida]
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://localhost:4173/';
const out = process.argv[3] || 'build/video';
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });

for (const [name, vp, mobile] of [['computador', { width: 1440, height: 810 }, false], ['celular', { width: 390, height: 844 }, true]]) {
  const ctx = await browser.newContext({
    viewport: vp, hasTouch: mobile, isMobile: mobile,
    recordVideo: { dir: `${out}/${name}`, size: vp },
  });
  const page = await ctx.newPage();
  await page.route(/cloudinary/, (r) => r.abort());
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(3200); // abertura
  await page.mouse.move(200, 200);
  // pré-carrega a cena
  const box = await page.$eval('[data-scene]', (s) => ({ top: s.offsetTop, h: s.offsetHeight }));
  await page.evaluate((y) => window.scrollTo(0, y), Math.max(0, box.top - vp.height * 1.5));
  await page.waitForTimeout(500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(5000);
  // rola em velocidade constante; mais devagar na cena
  await page.evaluate(async ({ top, h }) => {
    const total = document.documentElement.scrollHeight - innerHeight;
    let y = 0;
    await new Promise((res) => {
      const step = () => {
        const inScene = y > top - innerHeight * 0.5 && y < top + h;
        y = Math.min(total, y + (inScene ? 7 : 11));
        window.scrollTo(0, y);
        if (y < total) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }, box);
  await page.waitForTimeout(2000);
  await ctx.close();
}
await browser.close();
