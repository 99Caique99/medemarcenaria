// Pós-build: o CSS inteiro (≈4 KB gzip) cabe no orçamento de CSS crítico (≤ 10 KB),
// então vai inline no HTML e elimina uma requisição bloqueante.
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';

const html = await fs.readFile('dist/index.html', 'utf8');
const m = html.match(/<link rel="stylesheet"[^>]*href="\.?\/?(assets\/[^"]+\.css)"[^>]*>/);
if (m) {
  const css = await fs.readFile(path.join('dist', m[1]), 'utf8');
  const gz = zlib.gzipSync(css).length;
  if (gz <= 10 * 1024) {
    await fs.writeFile('dist/index.html', html.replace(m[0], `<style>${css}</style>`));
    console.log(`[postbuild] CSS inline (${(gz / 1024).toFixed(1)} KB gzip)`);
  } else {
    console.log(`[postbuild] CSS ${(gz / 1024).toFixed(1)} KB gzip: fica externo`);
  }
}
