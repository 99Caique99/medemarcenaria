// O fundo da página (--page-bg) escurece quando uma seção escura chega ao meio
// da tela e volta ao claro quando ela sai: a troca é interpolada, não um corte.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EASE_OUT, DUR } from './ease.js';

export function initBgShift() {
  const root = document.documentElement;
  const css = getComputedStyle(root);
  const light = css.getPropertyValue('--c-bg').trim();
  const dark = css.getPropertyValue('--c-bg-dark').trim();
  const darks = [...document.querySelectorAll('[data-theme="dark"]')];
  let current = null;

  const update = () => {
    const isDark = triggers.some((t) => t.isActive);
    if (isDark === current) return;
    current = isDark;
    gsap.to(root, { '--page-bg': isDark ? dark : light, duration: DUR.text, ease: EASE_OUT, overwrite: true });
  };
  const triggers = darks.map((el) => ScrollTrigger.create({ trigger: el, start: 'top 50%', end: 'bottom 50%', onToggle: update }));
  update();
  return () => gsap.set(root, { clearProps: '--page-bg' });
}
