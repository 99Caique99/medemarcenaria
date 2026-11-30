// Momento 2 · Janela do hero: o hero é sticky (CSS) e o Sobre sobe por cima.
// Durante essa subida a foto desce devagar (yPercent 0 → 15, zoom leve) e o
// bloco de texto sobe mais rápido e some.
import { gsap } from 'gsap';

export function initHeroScroll() {
  const hero = document.getElementById('inicio');
  const media = hero?.querySelector('[data-hero-media]');
  const content = hero?.querySelector('[data-hero-content]');
  if (!hero || !media || !content) return;

  const st = { trigger: hero, start: 'top top', end: '+=100%', scrub: true };
  gsap.fromTo(media, { yPercent: 0, scale: 1 }, { yPercent: 15, scale: 1.06, ease: 'none', scrollTrigger: st });
  gsap.to(content, { y: () => -innerHeight * 0.25, opacity: 0, ease: 'none', scrollTrigger: { ...st, end: '+=60%' } });
}
