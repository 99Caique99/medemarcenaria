// PNG 16-bit do Blender → AVIF (principal) + WebP (fallback). Falha se estourar o orçamento.
// Uso: node scripts/tools/encode-frames.mjs [--src build/render]
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const args = process.argv.slice(2);
const SRC = args.includes('--src') ? args[args.indexOf('--src') + 1] : 'build/render';
const OUT = 'assets/scene';
const BUDGET = { desktop: 3.5 * 1024 * 1024, mobile: 2 * 1024 * 1024 };
const SIZE = { desktop: [1600, 900], mobile: [720, 1280] };
const KB = (b) => `${(b / 1024).toFixed(0)} KB`;

async function list(dir) {
  try {
    return (await fs.readdir(dir)).filter((f) => /^\d{4}\.png$/.test(f)).sort();
  } catch { return []; }
}

// Celular: metade dos quadros, 540 × 960, WebP (decodifica bem mais rápido que AVIF em CPU de
// celular). Todos ficam decodificados na memória (≈ 114 MB), então rolar não decodifica nada.
async function encodeMobile() {
  const dir = path.join(SRC, 'mobile');
  const files = await list(dir);
  if (!files.length) { console.log(`[frames] mobile: nenhum PNG em ${dir}`); return 0; }
  const pick = files.filter((_, i) => i % 2 === 0);
  if (pick[pick.length - 1] !== files[files.length - 1]) pick[pick.length - 1] = files[files.length - 1];
  const out = path.join(OUT, 'mobile');
  await fs.rm(out, { recursive: true, force: true });
  await fs.mkdir(out, { recursive: true });
  let total = 0;
  for (const [i, f] of pick.entries()) {
    const buf = await sharp(path.join(dir, f)).resize(540, 960, { fit: 'cover' }).toColorspace('srgb')
      .webp({ quality: 72, effort: 5 }).toBuffer();
    await fs.writeFile(path.join(out, `${String(i + 1).padStart(4, '0')}.webp`), buf);
    total += buf.length;
  }
  console.log(`[frames] mobile: ${pick.length} quadros WebP 540x960 = ${KB(total)} (limite ${KB(BUDGET.mobile)})`);
  if (total > BUDGET.mobile) throw new Error('mobile: acima do orçamento');
  return pick.length;
}

async function encodeSeq(target) {
  if (target === 'mobile') return encodeMobile();
  const dir = path.join(SRC, target);
  const files = await list(dir);
  if (!files.length) { console.log(`[frames] ${target}: nenhum PNG em ${dir}`); return 0; }
  // a sequência precisa ser contínua (0001..N)
  files.forEach((f, i) => { if (f !== `${String(i + 1).padStart(4, '0')}.png`) throw new Error(`${target}: falta o quadro ${i + 1}`); });
  const out = path.join(OUT, target);
  await fs.rm(out, { recursive: true, force: true });
  await fs.mkdir(out, { recursive: true });
  const [w, h] = SIZE[target];
  for (let q = 66; q >= 28; q -= 4) {
    let total = 0;
    for (const f of files) {
      const base = sharp(path.join(dir, f)).resize(w, h, { fit: 'cover' }).toColorspace('srgb');
      const avif = await base.clone().avif({ quality: q, effort: 4, chromaSubsampling: '4:2:0' }).toBuffer();
      await fs.writeFile(path.join(out, f.replace('.png', '.avif')), avif);
      total += avif.length;
    }
    console.log(`[frames] ${target}: ${files.length} quadros, AVIF q${q} = ${KB(total)} (${KB(total / files.length)}/quadro, limite ${KB(BUDGET[target])})`);
    if (total <= BUDGET[target]) {
      for (const f of files) {
        await sharp(path.join(dir, f)).resize(w, h, { fit: 'cover' }).toColorspace('srgb')
          .webp({ quality: Math.max(40, q + 10), effort: 5 }).toFile(path.join(out, f.replace('.png', '.webp')));
      }
      return files.length;
    }
  }
  throw new Error(`${target}: sequência acima do orçamento mesmo com AVIF q28. Reduza o número de quadros.`);
}

async function encodeStills() {
  const dir = path.join(SRC, 'still');
  const out = path.join(OUT, 'still');
  await fs.mkdir(out, { recursive: true });
  const jobs = [['desktop', [1920, 1280]], ['mobile', [1080, 720]]];
  for (const [name, widths] of jobs) {
    const src = path.join(dir, `${name}.png`);
    try { await fs.access(src); } catch { console.log(`[frames] still ${name}: ausente`); continue; }
    for (const wd of widths) {
      const img = sharp(src).resize({ width: wd }).toColorspace('srgb');
      await img.clone().avif({ quality: 52, effort: 6 }).toFile(path.join(out, `${name}-${wd}.avif`));
      await img.clone().webp({ quality: 72 }).toFile(path.join(out, `${name}-${wd}.webp`));
    }
    console.log(`[frames] still ${name}: ok`);
  }
}

const counts = { desktop: await encodeSeq('desktop'), mobile: await encodeSeq('mobile'), v: Date.now().toString(36) };
await encodeStills();
await fs.writeFile('scripts/scenes/wardrobe/frames.json', JSON.stringify(counts) + '\n');
console.log('[frames] frames.json', counts);
