// Bootstrap. O que não depende de GSAP roda já (header, menu, vídeo,
// depoimentos); o motion é importado depois do load.
import { initHeader } from './components/header.js';
import { initMenu } from './components/menu.js';
import { initVideo } from './components/video.js';
import { initShapo } from './components/shapo.js';

// O motion (GSAP + Lenis) só é baixado depois do load e, na 1ª visita, depois
// da abertura (1,6s): não disputa banda nem CPU com a foto do hero (LCP).
const motion = new Promise((resolve) => {
  const wait = document.documentElement.classList.contains('is-intro') ? 1600 : 0;
  const idle = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 800 }) : setTimeout(fn, 1));
  const go = () => setTimeout(() => idle(() => import('./motion/index.js').then(resolve)), wait);
  if (document.readyState === 'complete') go();
  else addEventListener('load', go, { once: true });
});
motion.then(({ initMotion }) => initMotion());

initHeader();
initMenu();
initVideo();
initShapo();

// Ano do copyright sempre atual (o HTML já sai com o ano do build).
document.querySelectorAll('[data-year]').forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});

