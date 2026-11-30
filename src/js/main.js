// Bootstrap. O que não depende de GSAP roda já (header, menu, vídeo,
// depoimentos); o motion é importado depois do load.
import { initHeader } from './components/header.js';
import { initMenu } from './components/menu.js';
import { initVideo } from './components/video.js';
import { initShapo } from './components/shapo.js';

// O motion (GSAP + Lenis) só é baixado depois do evento load: não disputa
// banda com a foto do hero (LCP).
const motion = new Promise((resolve) => {
  const go = () => import('./motion/index.js').then(resolve);
  if (document.readyState === 'complete') go();
  else addEventListener('load', go, { once: true });
});
motion.then(({ initMotion }) => initMotion({ ready: Promise.resolve(false) }));

initHeader();
initMenu();
initVideo();
initShapo();

// Ano do copyright sempre atual (o HTML já sai com o ano do build).
document.querySelectorAll('[data-year]').forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});

if (import.meta.env.DEV) import('./dev/grid.js');
