// Orçamento de peso (§12). Falha o build se algum limite for ultrapassado.
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';

const KB = 1024;
const gz = (buf) => zlib.gzipSync(buf, { level: 9 }).length;
const read = (p) => fs.readFile(path.join('dist', p));
const fmt = (b) => `${(b / KB).toFixed(1)} KB`;
const fails = [];
const rows = [];
const check = (name, value, limit) => {
  rows.push([name, fmt(value), fmt(limit), value <= limit ? 'ok' : 'ESTOUROU']);
  if (value > limit) fails.push(name);
};

const html = (await read('index.html')).toString();
const htmlGz = gz(html);
check('HTML (gzip)', htmlGz, 25 * KB);

const cssLinks = [...html.matchAll(/href="\.?\/?(assets\/[^"]+\.css)"/g)].map((m) => m[1]);
let cssGz = 0;
for (const c of cssLinks) cssGz += gz(await read(c));
const inline = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('');
const inlineGz = inline ? gz(inline) : 0;
check('CSS total (gzip)', cssGz + inlineGz, 30 * KB);
check('CSS crítico inline (gzip)', inlineGz, 10 * KB);

// JS inicial: entrada + tudo que ela importa (estático e o motion, que carrega logo após o primeiro paint).
// Fica de fora: a cena (só perto da seção) e o debug.
const assets = await fs.readdir('dist/assets');
let jsGz = 0;
for (const f of assets.filter((a) => a.endsWith('.js') && !/^(debug|wardrobe)-/.test(a))) jsGz += gz(await read(`assets/${f}`));
check('JS inicial (gzip)', jsGz, 70 * KB);
const scene = assets.find((a) => /^wardrobe-/.test(a));
if (scene) check('JS do player da cena (gzip)', gz(await read(`assets/${scene}`)), 6 * KB);

const fonts = (await fs.readdir('dist/fonts')).filter((f) => f.endsWith('.woff2'));
let fontBytes = 0;
for (const f of fonts) fontBytes += (await read(`fonts/${f}`)).length;
check('Fontes', fontBytes, 90 * KB);
if (fonts.length > 3) fails.push('mais de 3 arquivos de fonte');

const heroBytes = (await read('img/hero-1080.avif')).length; // maior variante servida a celulares 3x / desktop 58vw
check('Imagem do hero (AVIF 1080)', heroBytes, 120 * KB);
for (const f of ['sobre1-800.avif', 'sobre3-800.avif', 'sobre1-1400.avif', 'sobre3-1170.avif']) {
  check(`Imagem ${f}`, (await read(`img/${f}`)).length, 120 * KB);
}

// Carregamento inicial (desktop, pior caso razoável): HTML + JS inicial + fontes + hero + logo.
const logo = (await read('img/logo-140.avif')).length;
const initial = htmlGz + cssGz + jsGz + fontBytes + heroBytes + logo;
check('Carregamento inicial', initial, 450 * KB);

// Sequências da cena (sob demanda)
for (const [seq, limit] of [['desktop', 3.5 * KB * KB], ['mobile', 2 * KB * KB]]) {
  let total = 0;
  try {
    for (const f of await fs.readdir(`dist/scene/${seq}`)) if (f.endsWith(seq === 'mobile' ? '.webp' : '.avif')) total += (await read(`scene/${seq}/${f}`)).length;
  } catch { /* sem quadros ainda */ }
  check(`Sequência ${seq}`, total, limit);
}

console.table(rows.map(([a, b, c, d]) => ({ item: a, atual: b, limite: c, status: d })));
if (fails.length) { console.error(`[budget] estourou: ${fails.join(', ')}`); process.exit(1); }
console.log('[budget] tudo dentro do orçamento');
