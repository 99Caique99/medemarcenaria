// data-reveal="image": cortina inset(0 0 100% 0) → inset(0) e imagem interna 1.15 → 1 (1,4s).
// [data-parallax]: depois, a imagem desliza no máximo 8% dentro da moldura.
import { gsap } from 'gsap';
import { EASE_OUT, EASE_IN_OUT, DUR, inView } from './ease.js';

export function initRevealImage() {
  document.querySelectorAll('[data-reveal="image"]').forEach((frame) => {
    if (inView(frame)) return;
    const img = frame.querySelector('img');
    gsap.timeline({ scrollTrigger: { trigger: frame, start: 'top 85%', once: true } })
      .fromTo(frame, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: DUR.image, ease: EASE_IN_OUT })
      .fromTo(img, { scale: 1.15 }, { scale: 1, duration: DUR.image, ease: EASE_OUT }, 0);
  });
}

export function initParallax() {
  document.querySelectorAll('[data-parallax]').forEach((inner) => {
    gsap.fromTo(inner, { yPercent: -4, scale: 1.09 }, {
      yPercent: 4,
      scale: 1.09,
      ease: 'none',
      scrollTrigger: { trigger: inner.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
}
