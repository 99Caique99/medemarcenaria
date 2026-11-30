// O fundo do <body> é interpolado entre as seções (data-bg), em vez de cortes secos.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initBackground() {
  const css = getComputedStyle(document.documentElement);
  const colors = {
    bg: css.getPropertyValue('--c-bg').trim(),
    alt: css.getPropertyValue('--c-bg-alt').trim(),
    dark: css.getPropertyValue('--c-dark').trim(),
  };
  const to = (key) => gsap.to(document.body, { backgroundColor: colors[key], duration: 0.9, ease: 'power2.out', overwrite: true });

  document.querySelectorAll('[data-bg]').forEach((section) => {
    ScrollTrigger.create({
      trigger: section,
      start: 'top 55%',
      end: 'bottom 55%',
      onEnter: () => to(section.dataset.bg),
      onEnterBack: () => to(section.dataset.bg),
    });
  });
}
