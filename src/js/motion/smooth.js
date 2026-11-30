// Lenis (lerp 0.09, rolagem nativa no toque) no mesmo ticker do GSAP.
// Âncoras internas rolam suave, descontando o header, e levam o foco ao destino.
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { state, scrollToTarget } from '../state.js';

export function initSmooth() {
  const lenis = new Lenis({ lerp: 0.09, syncTouch: false, autoRaf: false });
  const raf = (time) => lenis.raf(time * 1000);
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);
  state.lenis = lenis;
  document.documentElement.classList.add('lenis');
  return () => {
    gsap.ticker.remove(raf);
    lenis.destroy();
    state.lenis = null;
    document.documentElement.classList.remove('lenis');
  };
}

export function initAnchors() {
  const onClick = (e) => {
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
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}
