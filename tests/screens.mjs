// Screenshots das seções paradas (Fase 2) em 390, 768, 1440 e 1920 px.
// Uso: CHROME_PATH=... node tests/screens.mjs [url] [saida] [--motion]
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const url = process.argv[2] || 'http://localhost:4173/';
const out = process.argv[3] || 'build/screens';
const motion = process.argv.includes('--motion');
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
for (const [w, h] of [[390, 844], [768, 1024], [1440, 900], [1920, 1080]]) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h }, deviceScaleFactor: 1,
    reducedMotion: motion ? 'no-preference' : 'reduce', hasTouch: w < 900, isMobile: w < 500,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route(/shapo|cloudinary/, (r) => r.abort());
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const handles = await page.$$('main > section, footer');
  for (const [i, el] of handles.entries()) {
    const name = await el.evaluate((e) => e.id || e.className.split(' ')[0]);
    if (!(await el.isVisible())) continue;
    await el.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    await el.screenshot({ path: `${out}/${w}-${String(i).padStart(2, '0')}-${name}.png` }).catch(() => {});
  }
  console.log(`${w}px: overflow-x=${overflow}px, erros=${errors.length ? errors.join(' | ') : 0}`);
  await ctx.close();
}
await browser.close();
