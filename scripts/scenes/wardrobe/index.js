// Cena do guarda-roupa: sequência renderizada tocada pelo scroll num canvas 2D.
// Sem motion (reduced-motion, sem JS, erro): foto parada do quadro final.
import { SEQUENCES, PORTRAIT_QUERY, PRELOAD_MARGIN, SCRUB, PHONE_QUERY } from './config.js';
import { createLoader } from './loader.js';
import { createPlayer } from './player.js';

const COARSE = window.matchMedia('(pointer: coarse)').matches;

export function initScene({ motion, gsap, ScrollTrigger } = {}) {
  const section = document.querySelector('[data-scene]');
  if (!section || window.matchMedia(PHONE_QUERY).matches) return () => {};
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

  // Nada da cena no carregamento inicial: só depois do load e da primeira interação
  // (ou de 2,5 s ociosos), e só com a seção a até 2 viewports.
  let armed = false;
  const arm = () => {
    if (armed) return;
    armed = true;
    ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach((ev) => removeEventListener(ev, arm));
    new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      if (near) loader.start();
    }, { rootMargin: PRELOAD_MARGIN }).observe(section);
  };
  const whenLoaded = (fn) => (document.readyState === 'complete' ? fn() : addEventListener('load', fn, { once: true }));
  whenLoaded(() => {
    ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, arm, { passive: true, once: true }));
    setTimeout(arm, 2500);
  });
  new IntersectionObserver(([e]) => { active = e.isIntersecting; if (active) request(); }).observe(section);

  window.addEventListener('resize', () => { player.resize(); request(); }, { passive: true });

  ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    scrub: SCRUB,
    // celular: a montagem só avança; montado, fica montado ao rolar para cima (pedido do Caíque).
    // computador: monta e desmonta com a rolagem.
    onUpdate(self) { progress = COARSE ? Math.max(progress, self.progress) : self.progress; request(); },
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
