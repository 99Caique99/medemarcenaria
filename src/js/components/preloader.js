// Preloader (≤ 1,8 s, só na 1ª visita da sessão). O progresso reflete o
// carregamento real da foto do hero e das fontes, com teto de tempo.
// A foto do hero começa a baixar imediatamente (preload no <head>), por baixo.
const MIN = 900;
const MAX = 1800;

// extra: promessas que também contam no progresso (ex.: o módulo de motion).
// Resolve com true quando o preloader foi exibido (a entrada do hero roda).
export function initPreloader(extra = []) {
  const root = document.documentElement;
  const el = document.querySelector('.preloader');
  if (!root.classList.contains('is-loading') || !el) {
    el?.remove();
    return Promise.resolve(false);
  }
  try { sessionStorage.setItem('mede-visited', '1'); } catch {}

  const count = el.querySelector('.preloader-count');
  const fill = el.querySelector('.preloader-fill');
  const hero = document.querySelector('.hero-img');
  const tasks = [
    document.fonts?.ready ?? Promise.resolve(),
    hero ? (hero.complete ? hero.decode() : new Promise((r) => hero.addEventListener('load', r, { once: true })).then(() => hero.decode())) : Promise.resolve(),
    ...extra,
  ].map((p) => p.catch(() => {}));

  let loaded = 0;
  tasks.forEach((p) => p.then(() => loaded++));
  const start = performance.now();

  return new Promise((resolve) => {
    let shown = 0;
    const tick = (now) => {
      const t = now - start;
      // Alvo: fração real carregada, mas nunca à frente do tempo mínimo nem atrás do teto
      const real = loaded / tasks.length;
      const target = Math.max(Math.min(real, t / MIN), t / MAX);
      shown += (Math.min(target, 1) - shown) * 0.12;
      if (target >= 1 && shown > 0.995) shown = 1;
      count.textContent = String(Math.round(shown * 100)).padStart(3, '0');
      fill.style.setProperty('--p', shown.toFixed(4));
      if (shown < 1) return requestAnimationFrame(tick);
      leave();
    };
    const leave = () => {
      el.classList.add('is-leaving');
      root.classList.remove('is-loading');
      resolve(true);
      const anim = el.animate(
        [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }],
        { duration: 900, easing: 'cubic-bezier(0.76, 0, 0.24, 1)', fill: 'forwards' },
      );
      anim.onfinish = () => el.remove();
    };
    requestAnimationFrame(tick);
  });
}
