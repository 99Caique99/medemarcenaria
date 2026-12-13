// Ponto de entrada. Cada módulo tem init()/destroy() e é ativado por data-*.
// Se GSAP ou Lenis falharem, o site continua navegável (CSS já mostra tudo).
import { initHeader } from './components/header.js';
import { initMenu } from './components/menu.js';
import { initVideo } from './components/video.js';
import { initTestimonials } from './components/testimonials.js';
import { initFloatingCta } from './components/floating-cta.js';
import { initWhatsAppLinks } from './lib/origem.js';
import { initIntroSkip } from './motion/intro-skip.js';

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

initWhatsAppLinks();
initIntroSkip();
initHeader();
initMenu();
initVideo();
initTestimonials();
initFloatingCta();

async function sceneOnly() {
  const { initScene } = await import('./scenes/wardrobe/index.js');
  try {
    const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add('scene-js');
    initScene({ motion: true, gsap, ScrollTrigger });
  } catch (err) {
    initScene({ motion: false });
  }
}

function afterFirstPaint(fn) {
  requestAnimationFrame(() => requestAnimationFrame(fn));
}

afterFirstPaint(async () => {
  if (reduced) {
    // "Reduzir movimento" ligado (no Windows: Efeitos de animação desligado): sem abertura e sem
    // efeitos decorativos, mas a cena do guarda-roupa continua tocando, porque só se move quando a
    // própria pessoa rola a página.
    root.classList.remove('intro', 'motion');
    await sceneOnly();
    return;
  }
  try {
    const { initMotion } = await import('./motion/index.js');
    await initMotion();
  } catch (err) {
    // Sem motion: tudo continua visível e a cena vira foto parada.
    root.classList.remove('intro', 'motion');
    console.warn('[mede] motion indisponível', err);
    await sceneOnly();
  }
});
