// Content lock: extrai do HTML original (versão de 10/fev publicada antes de qualquer redesign,
// salva em docs/content-lock/original.html) textos visíveis, href, src, poster, alt, aria-label,
// metas e ordem dos headings → content-lock.json. Com --check <html>, compara e falha se divergir.
//
//   node scripts/tools/content-lock.mjs --extract
//   node scripts/tools/content-lock.mjs --check dist/index.html
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  // No Netlify não há navegador: a verificação roda localmente / na nuvem antes do push.
  console.warn('[content-lock] playwright indisponível: verificação pulada neste ambiente');
  process.exit(0);
}
const ORIGINAL = 'docs/content-lock/original.html';
const LOCK = 'content-lock.json';

// Exceções permitidas pelo §2.1 (atributos técnicos) e pelo §12 (acessibilidade).
const ALLOWED = {
  textsAdded: ['Pular para o conteúdo', 'Política de privacidade'],
  ariaAdded: ['Pausar vídeo', 'Reproduzir vídeo'],
  // o botão flutuante original só tinha ícone; agora mostra o texto "Orçamento" (label visível)
  ariaRemoved: ['Falar no WhatsApp'],
  // nova seção da cena (aria-hidden, sem texto) e logo da abertura
  // link do rodapé para a política de privacidade (pedido do Lucas, 11/12/2026)
  hrefAdded: ['#conteudo', '/privacidade'],
  srcAdded: [/^scene\/still\//, /^img\/logo-280\.webp$/],
};

async function extract(html) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.route('**/*', (r) => r.abort());
  await page.setContent(html, { waitUntil: 'domcontentloaded' });
  const data = await page.evaluate(() => {
    const norm = (s) => s.replace(/\s+/g, ' ').trim();
    const uniq = (a) => [...new Set(a.filter(Boolean))].sort();
    // texto por bloco "folha": elementos de bloco que só contêm inline (span, em, strong, br…).
    // Assim, quebrar um título em spans ou trocar <span> por <p> não conta como mudança de texto.
    const INLINE = new Set(['SPAN', 'EM', 'STRONG', 'B', 'I', 'BR', 'SVG', 'USE', 'PATH', 'PICTURE', 'SOURCE', 'IMG', 'svg', 'use', 'path']);
    const isLeaf = (el) => [...el.querySelectorAll('*')].every((d) => INLINE.has(d.tagName));
    const blocks = [];
    const visit = (el) => {
      if (['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT'].includes(el.tagName) || INLINE.has(el.tagName) && el.tagName.toLowerCase() === 'svg') return;
      if (isLeaf(el)) { const t = norm(el.textContent); if (t) blocks.push(t); return; }
      for (const c of el.children) {
        if (INLINE.has(c.tagName)) { if (!['SVG', 'svg'].includes(c.tagName)) { const t = norm(c.textContent); if (t) blocks.push(t); } }
        else visit(c);
      }
    };
    visit(document.body);
    const attr = (sel, a) => [...document.querySelectorAll(sel)].map((el) => el.getAttribute(a));
    const srcOf = (v) => (v || '').split(',').map((s) => s.trim().split(' ')[0]).filter(Boolean);
    return {
      lang: document.documentElement.lang,
      title: document.title,
      meta: Object.fromEntries([...document.querySelectorAll('meta[name], meta[property]')]
        .map((m) => [m.getAttribute('name') || m.getAttribute('property'), m.getAttribute('content')])),
      canonical: document.querySelector('link[rel=canonical]')?.href || null,
      jsonld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent.trim()),
      blocks: [...new Set(blocks)].sort(),
      headings: [...document.querySelectorAll('h1,h2,h3')].map((h) => `${h.tagName}: ${norm(h.textContent)}`),
      href: uniq(attr('a[href]', 'href')),
      src: uniq([...attr('img[src]', 'src'), ...attr('source[srcset]', 'srcset').flatMap(srcOf), ...attr('img[srcset]', 'srcset').flatMap(srcOf)]),
      poster: uniq(attr('video[poster]', 'poster')),
      video: uniq([...attr('video source', 'data-src'), ...attr('video source', 'src')]),
      alt: uniq(attr('img[alt]', 'alt')),
      aria: uniq(attr('[aria-label]', 'aria-label')),
    };
  });
  await browser.close();
  return data;
}

function diffSets(name, a, b, allowAdded = [], allowRemoved = []) {
  const ok = (v, list) => list.some((x) => (x instanceof RegExp ? x.test(v) : x === v));
  const missing = a.filter((v) => !b.includes(v) && !ok(v, allowRemoved));
  const added = b.filter((v) => !a.includes(v) && !ok(v, allowAdded));
  return [...missing.map((v) => `${name}: faltando ${JSON.stringify(v)}`), ...added.map((v) => `${name}: novo ${JSON.stringify(v)}`)];
}

const mode = process.argv[2];
if (mode === '--extract') {
  const lock = await extract(await fs.readFile(ORIGINAL, 'utf8'));
  await fs.writeFile(LOCK, JSON.stringify(lock, null, 2) + '\n');
  console.log(`[content-lock] ${LOCK} gerado: ${lock.blocks.length} blocos de texto, ${lock.headings.length} headings, ${lock.href.length} links`);
} else if (mode === '--check') {
  const lock = JSON.parse(await fs.readFile(LOCK, 'utf8'));
  const now = await extract(await fs.readFile(process.argv[3], 'utf8'));
  const errs = [];
  for (const k of ['lang', 'title', 'canonical']) if (lock[k] !== now[k]) errs.push(`${k}: ${lock[k]} ≠ ${now[k]}`);
  for (const [k, v] of Object.entries(lock.meta)) if (now.meta[k] !== v) errs.push(`meta ${k}: ${JSON.stringify(v)} ≠ ${JSON.stringify(now.meta[k])}`);
  for (const k of Object.keys(now.meta)) if (!(k in lock.meta)) errs.push(`meta nova: ${k}`);
  if (JSON.stringify(lock.jsonld) !== JSON.stringify(now.jsonld)) errs.push('JSON-LD diferente');
  if (JSON.stringify(lock.headings) !== JSON.stringify(now.headings)) errs.push(`headings:\n  antes ${JSON.stringify(lock.headings)}\n  agora ${JSON.stringify(now.headings)}`);
  errs.push(...diffSets('texto', lock.blocks, now.blocks, ALLOWED.textsAdded));
  errs.push(...diffSets('href', lock.href, now.href, ALLOWED.hrefAdded));
  errs.push(...diffSets('src', lock.src, now.src, ALLOWED.srcAdded));
  errs.push(...diffSets('poster', lock.poster, now.poster));
  errs.push(...diffSets('vídeo', lock.video, now.video));
  errs.push(...diffSets('alt', lock.alt, now.alt.filter((a) => a !== '')));
  errs.push(...diffSets('aria-label', lock.aria, now.aria, ALLOWED.ariaAdded, ALLOWED.ariaRemoved));
  if (errs.length) {
    console.error(`[content-lock] ${errs.length} divergência(s):\n- ${errs.join('\n- ')}`);
    process.exit(1);
  }
  console.log('[content-lock] zero divergências (exceções documentadas em docs/DESIGN.md)');
} else {
  console.log('uso: --extract | --check <arquivo.html>');
}
