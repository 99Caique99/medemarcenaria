// Ponto de entrada. Cada módulo tem init()/destroy() e é ativado por data-*.
// Se GSAP ou Lenis falharem, o site continua navegável (CSS já mostra tudo).
import { initHeader } from './components/header.js';
import { initMenu } from './components/menu.js';
import { initVideo } from './components/video.js';
import { initTestimonials } from './components/testimonials.js';
import { initFloatingCta } from './components/floating-cta.js';

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

initHeader();
initMenu();
initVideo();
initTestimonials();
initFloatingCta();

function afterFirstPaint(fn) {
  requestAnimationFrame(() => requestAnimationFrame(fn));
}

afterFirstPaint(async () => {
  if (reduced) {
    root.classList.remove('intro', 'motion');
    const { initScene } = await import('./scenes/wardrobe/index.js');
    initScene({ motion: false });
    return;
  }
  try {
    const { initMotion } = await import('./motion/index.js');
    await initMotion();
  } catch (err) {
    // Sem motion: tudo continua visível e a cena vira foto parada.
    root.classList.remove('intro', 'motion');
    console.warn('[mede] motion indisponível', err);
    const { initScene } = await import('./scenes/wardrobe/index.js');
    initScene({ motion: false });
  }
});
