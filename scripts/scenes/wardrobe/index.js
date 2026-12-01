// Cena do guarda-roupa: sequência renderizada tocada pelo scroll num canvas 2D.
// Sem motion (reduced-motion, sem JS, erro): foto parada do quadro final.
import { SEQUENCES, PORTRAIT_QUERY, PRELOAD_MARGIN, SCRUB } from './config.js';
import { createLoader } from './loader.js';
import { createPlayer } from './player.js';

export function initScene({ motion, gsap, ScrollTrigger } = {}) {
  const section = document.querySelector('[data-scene]');
  if (!section) return () => {};
  const canvas = section.querySelector('[data-scene-canvas]');
  const shade = section.querySelector('[data-scene-shade]');

  const fallback = () => {
    section.classList.add('is-fallback');
    section.classList.remove('is-playing');
    document.documentElement.classList.remove('scene-live');
    ScrollTrigger?.refresh();
  };
  if (!motion || !gsap || !window.createImageBitmap || !SEQUENCES.desktop.count) {
    fallback();
    return () => {};
  }

  const mq = window.matchMedia(PORTRAIT_QUERY);
  const player = createPlayer(canvas);
  let loader = null;
  let progress = 0;
  let near = false;
  let active = false;
  let raf = 0;

  const render = () => {
    raf = 0;
    if (!loader || !active) return;
    if (player.draw(loader, progress) && !section.classList.contains('is-playing')) section.classList.add('is-playing');
    debug?.update(progress, loader);
  };
  const request = () => { if (!raf) raf = requestAnimationFrame(render); };

  const useSequence = () => {
    loader?.destroy();
    const seq = mq.matches && SEQUENCES.mobile.count ? SEQUENCES.mobile : SEQUENCES.desktop;
    loader = createLoader(seq, (i, err) => {
      if (i < 0) { fallback(); return; }
      request();
    });
    if (near) loader.start();
    player.resize();
    request();
  };
  mq.addEventListener('change', () => { useSequence(); ScrollTrigger.refresh(); });
  useSequence();

  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (near) loader.start();
  }, { rootMargin: PRELOAD_MARGIN }).observe(section);
  new IntersectionObserver(([e]) => { active = e.isIntersecting; if (active) request(); }).observe(section);

  window.addEventListener('resize', () => { player.resize(); request(); }, { passive: true });

  ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    scrub: SCRUB,
    onUpdate(self) { progress = self.progress; request(); },
  });
  // O pin solta: a imagem escurece levemente enquanto a próxima seção sobe.
  gsap.fromTo(shade, { opacity: 0 }, {
    opacity: 0.55, ease: 'none',
    scrollTrigger: { trigger: section, start: 'bottom 120%', end: 'bottom top', scrub: true },
  });
  // O hero escurece enquanto a cena entra.
  const heroShade = document.querySelector('.hero-shade');
  if (heroShade) {
    gsap.fromTo(heroShade, { opacity: 0 }, {
      opacity: 0.85, ease: 'none',
      scrollTrigger: { trigger: section, start: 'top bottom', end: 'top top', scrub: true },
    });
  }

  let debug = null;
  if (new URLSearchParams(location.search).has('debug')) {
    import('./debug.js').then((m) => { debug = m.createDebug(section, () => loader); });
  }
  return () => loader?.destroy();
}
