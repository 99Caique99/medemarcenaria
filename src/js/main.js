// Bootstrap. O que não depende de GSAP roda já (preloader, header, menu,
// vídeo, depoimentos); o motion e o cursor são importados depois.
import { initPreloader } from './components/preloader.js';
import { initHeader } from './components/header.js';
import { initMenu } from './components/menu.js';
import { initVideo } from './components/video.js';
import { initShapo } from './components/shapo.js';

// O motion (GSAP + Lenis) só é baixado depois do evento load: não disputa
// banda com a foto do hero (LCP). O preloader espera por ele (com teto).
const motion = new Promise((resolve) => {
  const go = () => import('./motion/index.js').then(resolve);
  if (document.readyState === 'complete') go();
  else addEventListener('load', go, { once: true });
});
const ready = initPreloader([motion]);
motion.then(({ initMotion }) => initMotion({ ready }));

initHeader();
initMenu();
initVideo();
initShapo();

// Ano do copyright sempre atual (o HTML já sai com o ano do build).
document.querySelectorAll('[data-year]').forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});

requestAnimationFrame(() => {
  if (matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
    import('./components/pointer.js').then(({ initPointer }) => initPointer());
  }
});

if (import.meta.env.DEV) import('./dev/grid.js');
