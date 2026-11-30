// data-parallax="0.12": a imagem interna se desloca dentro da moldura
// (overflow hidden). Velocidade máxima 0.2. Único efeito que não é once.
import { gsap } from 'gsap';

export function initParallax() {
  document.querySelectorAll('[data-parallax]').forEach((el) => {
    const speed = Math.min(parseFloat(el.dataset.parallax) || 0.1, 0.2);
    gsap.fromTo(el, { yPercent: -speed * 50 }, {
      yPercent: speed * 50,
      ease: 'none',
      scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
}
