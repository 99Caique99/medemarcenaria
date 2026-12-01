// ?debug: slider de progresso, salto entre atos, quadro, quadros carregados e FPS.
import { ACTS } from './timeline.js';

export function createDebug(section, getLoader) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;background:#000c;color:#fff;font:12px/1.4 system-ui;padding:8px;width:280px';
  box.innerHTML = '<input type="range" min="0" max="1000" value="0" style="width:100%"><div data-acts></div><div data-info></div>';
  document.body.appendChild(box);
  const range = box.querySelector('input');
  const info = box.querySelector('[data-info]');
  const acts = box.querySelector('[data-acts]');
  const jump = (p) => {
    const top = section.offsetTop + p * (section.offsetHeight - innerHeight);
    window.scrollTo({ top, behavior: 'instant' });
  };
  ACTS.forEach(([name, p]) => {
    const b = document.createElement('button');
    b.textContent = name;
    b.style.cssText = 'margin:2px;padding:2px 4px;background:#333;color:#fff';
    b.onclick = () => jump(p + 0.001);
    acts.appendChild(b);
  });
  range.oninput = () => jump(range.value / 1000);
  let frames = 0;
  let fps = 0;
  let t0 = performance.now();
  (function tick(t) { frames++; if (t - t0 > 1000) { fps = frames; frames = 0; t0 = t; } requestAnimationFrame(tick); })(t0);
  return {
    update(p, loader = getLoader()) {
      const n = loader.frames.length;
      const loaded = loader.frames.filter(Boolean).length;
      range.value = Math.round(p * 1000);
      info.textContent = `p ${p.toFixed(3)} · quadro ${Math.round(p * (n - 1)) + 1}/${n} · carregados ${loaded} · ${fps} fps`;
    },
  };
}
