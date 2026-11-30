// Lenis sincronizado com o ScrollTrigger num único ticker (o do GSAP).
// No toque a rolagem continua nativa (syncTouch: false). Desligado em reduced-motion.
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { state, reducedMotion, scrollToTarget } from '../state.js';

export function initSmooth() {
  if (!reducedMotion()) {
    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9, syncTouch: false, autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    state.lenis = lenis;
    document.documentElement.classList.add('lenis');
  }

  // Âncoras internas: rolagem suave com compensação do header + foco no destino.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    const id = a?.getAttribute('href');
    if (!id || id === '#' || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    scrollToTarget(target);
    history.pushState(null, '', id);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  document.querySelector('.back-to-top')?.addEventListener('click', () => {
    scrollToTarget(0);
    document.querySelector('.brand')?.focus({ preventScroll: true });
  });
}
