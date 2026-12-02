// Canvas 2D: desenha o quadro no modo cover, com crossfade entre quadros vizinhos.
// Só redesenha quando o quadro (ou a mistura) muda.
const COARSE = window.matchMedia('(pointer: coarse)').matches;

export function createPlayer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let w = 0;
  let h = 0;
  let last = '';

  function resize() {
    // celular: no máximo 1,5x (o quadro tem 720 px de largura; mais que isso só custa GPU)
    const dpr = Math.min(window.devicePixelRatio || 1, COARSE ? 1.5 : 2);
    const r = (canvas.offsetWidth ? canvas : canvas.parentElement).getBoundingClientRect();
    w = Math.max(1, Math.round(r.width * dpr));
    h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; last = ''; }
    ctx.imageSmoothingQuality = COARSE ? 'medium' : 'high';
  }

  function cover(bmp, alpha) {
    const s = Math.max(w / bmp.width, h / bmp.height);
    const dw = bmp.width * s;
    const dh = bmp.height * s;
    ctx.globalAlpha = alpha;
    ctx.drawImage(bmp, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  function draw(loader, progress) {
    const n = loader.frames.length;
    if (!n) return false;
    const f = Math.max(0, Math.min(1, progress)) * (n - 1);
    // celular: quadro mais próximo, sem crossfade (uma só pintura por quadro; o dobro de fluidez
    // com CPU lenta). Computador: crossfade entre vizinhos.
    let a = COARSE ? Math.round(f) : Math.floor(f);
    let b = Math.min(n - 1, a + 1);
    let mix = COARSE ? 0 : f - a;
    loader.setFocus?.(Math.round(f));
    const ia = loader.nearest(a);
    if (ia < 0) return false;
    const ib = loader.frames[b] ? b : ia;
    if (ia !== a) { a = ia; mix = 0; }
    const key = `${a}:${ib}:${Math.round(mix * 32)}:${w}x${h}`;
    if (key === last) return true;
    last = key;
    cover(loader.frames[a], 1);
    if (mix > 0.02 && ib !== a) cover(loader.frames[ib], mix);
    ctx.globalAlpha = 1;
    return true;
  }

  resize();
  return { draw, resize, frameAt: (n, p) => Math.round(Math.max(0, Math.min(1, p)) * (n - 1)) };
}
