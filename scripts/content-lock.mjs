// Congelamento de conteúdo (content lock).
//
//   node scripts/content-lock.mjs [dist/index.html]           grava content-lock.json
//   node scripts/content-lock.mjs --check [dist/index.html]   compara com content-lock.json
//
// Lê o HTML de build com JavaScript desligado (o que o navegador, o Google e
// um leitor de tela recebem antes de qualquer animação) e extrai: textos
// visíveis, headings em ordem, href/src/srcset/poster/alt/aria-label e as
// <meta>/<link> do <head>. Ficam de fora: os acréscimos decorativos
// (marcados com data-deco + aria-hidden: numeração, régua, cotas, preloader,
// marca do rodapé) e o conteúdo do widget Shapo (de terceiros).
// No --check, imagens são comparadas pela ORIGEM (nome-base, sem largura e
// formato dos derivados) e só os acréscimos de ALLOWED são aceitos.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

// Acréscimos exigidos pelo próprio briefing (§10 acessibilidade, §6.5 vídeo,
// §6.10 voltar ao topo). Nada além disso pode aparecer.
const ALLOWED = {
  text: ['Pular para o conteúdo'],
  ariaLabels: ['Principal', 'Reproduzir vídeo', 'Voltar ao topo'],
  links: ['#conteudo'],
};
// Remoções exigidas pelo briefing v2 (§2: navegação única; o menu móvel
// reaproveita os mesmos links): o trio do menu aparecia duas vezes.
const REMOVED_ONCE = ['Início', 'Conheça-nos', 'Orçamento'];

const args = process.argv.slice(2);
const check = args.includes('--check');
const file = args.find((a) => !a.startsWith('--')) ?? 'dist/index.html';
const lockPath = new URL('../content-lock.json', import.meta.url);

const html = await readFile(file, 'utf8');
// CHROME_PATH=/opt/pw-browsers/chromium na nuvem; localmente usa o Chromium do Playwright.
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ javaScriptEnabled: false });
await page.setContent(html, { waitUntil: 'domcontentloaded' });

const lock = await page.evaluate(() => {
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const skip = (el) => el.closest('[data-deco], [id^="shapo-widget"] > *, script, style, noscript, template, svg');

  // Texto visível em ordem do documento, um item por nó de texto.
  // O fallback dentro de <video> não é renderizado por navegadores com suporte a
  // vídeo: é conferido à parte (videoFallback), não na sequência de texto visível.
  const inVideo = (el) => el.closest('video');
  const text = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = norm(n.textContent);
    if (t && !skip(n.parentElement) && !inVideo(n.parentElement)) text.push(t);
  }

  const headings = [...document.querySelectorAll('h1, h2, h3')]
    .filter((h) => !skip(h))
    .map((h) => `${h.tagName.toLowerCase()}: ${norm(h.getAttribute('aria-label') ?? h.textContent)}`);

  const attr = (sel, name) => [...document.querySelectorAll(sel)].filter((e) => !skip(e)).map((e) => e.getAttribute(name));
  // Para srcset/derivados só interessa a ORIGEM (nome-base do arquivo, sem largura/formato).
  const base = (u) => u.replace(/^.*\//, '').replace(/-\d+\.(avif|webp|jpe?g|png)$/, '');
  const media = [
    ...[...document.querySelectorAll('img')].filter((i) => !skip(i)).map((i) => `img ${base(i.getAttribute('src'))} | alt: ${i.getAttribute('alt')}`),
    ...[...document.querySelectorAll('video')].map((v) => `video poster ${base(v.getAttribute('poster') ?? '')}`),
    ...[...document.querySelectorAll('video source')].map((s) => `video source ${s.getAttribute('src') ?? s.getAttribute('data-src')}`),
  ];

  const head = [...document.head.querySelectorAll('meta, link, title')].map((e) =>
    e.tagName === 'TITLE' ? `title: ${e.textContent}` :
    `${e.tagName.toLowerCase()} ${[...e.attributes].map((a) => `${a.name}="${a.value}"`).join(' ')}`)
    .filter((s) => !/stylesheet|modulepreload|rel="preload"|dns-prefetch|preconnect/.test(s));

  return {
    videoFallback: [...document.querySelectorAll('video')].map((v) => norm(v.textContent)),
    lang: document.documentElement.lang,
    head,
    headings,
    text,
    links: attr('a[href]', 'href'),
    ariaLabels: attr('[aria-label]', 'aria-label').filter(Boolean),
    media,
    ids: [...document.querySelectorAll('[id]')].map((e) => e.id).filter((id) => ['inicio', 'sobre', 'contato'].includes(id)),
  };
});
await browser.close();

if (!check) {
  await writeFile(lockPath, JSON.stringify(lock, null, 2) + '\n');
  console.log(`content-lock.json gravado: ${lock.text.length} blocos de texto, ${lock.headings.length} headings, ${lock.links.length} links, ${lock.media.length} mídias, ${lock.head.length} tags de <head>.`);
  process.exit(0);
}

// --check: compara conjuntos/sequências e lista divergências.
const before = JSON.parse(await readFile(lockPath, 'utf8'));
let errors = 0;
const fail = (label, lines) => { errors += lines.length; console.log(`✘ ${label}`); lines.forEach((l) => console.log('   ' + l)); };
const ok = (label) => console.log(`✔ ${label}`);

// O texto é comparado como sequência de palavras: quebrar um título em <span>
// muda os nós, mas não pode mudar as palavras nem a ordem.
const words = (arr) => arr.join(' ').replace(/ ([.,!?])/g, '$1').split(' ');
const beforeText = [...before.text];
const dup = beforeText.findIndex((_, i) => REMOVED_ONCE.every((t, j) => beforeText[i + j] === t) && REMOVED_ONCE.every((t, j) => beforeText[i + 3 + j] === t));
if (dup >= 0) { beforeText.splice(dup, REMOVED_ONCE.length); console.log(`ℹ remoção permitida (navegação duplicada): ${REMOVED_ONCE.join(' · ')}`); }
const VIDEO_FALLBACK = 'Seu navegador não suporta vídeos.';
if (!before.videoFallback) {
  // lock antigo: o fallback estava na sequência; tira para comparar e confere à parte.
  const i = beforeText.indexOf(VIDEO_FALLBACK);
  if (i >= 0) beforeText.splice(i, 1);
}
JSON.stringify(lock.videoFallback) === JSON.stringify(before.videoFallback ?? [VIDEO_FALLBACK])
  ? ok('Texto alternativo do vídeo') : fail('Texto alternativo do vídeo', [`depois: ${JSON.stringify(lock.videoFallback)}`]);
const a = words(beforeText), b = words(lock.text.filter((t) => !ALLOWED.text.includes(t)));
const addedText = lock.text.filter((t) => ALLOWED.text.includes(t));
if (addedText.length) console.log(`ℹ acréscimos permitidos (texto): ${addedText.join(' · ')}`);
if (a.join(' ') === b.join(' ')) ok(`Texto visível idêntico (${a.length} palavras)`);
else {
  let i = 0; while (a[i] === b[i]) i++;
  fail('Texto visível diverge', [`a partir da palavra ${i}:`, `antes:  …${a.slice(Math.max(0, i - 5), i + 12).join(' ')}`, `depois: …${b.slice(Math.max(0, i - 5), i + 12).join(' ')}`]);
}

const seq = (k, label) => JSON.stringify(before[k]) === JSON.stringify(lock[k]) ? ok(label) : fail(label, [`antes:  ${JSON.stringify(before[k])}`, `depois: ${JSON.stringify(lock[k])}`]);
seq('headings', 'Headings h1–h3 na mesma ordem e texto');
seq('lang', 'lang do documento');

const set = (k, label) => {
  const miss = [...new Set(before[k])].filter((x) => !lock[k].includes(x)).map((x) => `falta: ${x}`);
  const allowed = [...new Set(lock[k])].filter((x) => !before[k].includes(x) && ALLOWED[k]?.includes(x));
  if (allowed.length) console.log(`ℹ acréscimos permitidos (${k}): ${allowed.join(' · ')}`);
  const extra = [...new Set(lock[k])].filter((x) => !before[k].includes(x) && !ALLOWED[k]?.includes(x)).map((x) => `novo:  ${x}`);
  miss.length || extra.length ? fail(label, [...miss, ...extra]) : ok(label);
};
set('head', 'Metadados do <head>');
set('links', 'href (todos os links)');
set('ariaLabels', 'aria-label');
set('media', 'Imagens (origem + alt) e vídeo');
set('ids', 'Âncoras #inicio, #sobre, #contato');

console.log(errors ? `\n${errors} divergência(s).` : '\nZero divergências.');
process.exit(errors ? 1 : 0);
