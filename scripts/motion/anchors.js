// Âncoras: rolagem suave com compensação do header, atravessando a cena sem travar.
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initAnchors(lenis) {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    const target = id === '#' ? null : document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    const header = document.querySelector('[data-header]');
    const offset = id === '#inicio' ? 0 : -(header?.offsetHeight || 0) + 1;
    if (lenis) lenis.scrollTo(target, { offset, duration: 1.4, onComplete: () => ScrollTrigger.refresh() });
    else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY + offset, behavior: 'smooth' });
    history.replaceState(null, '', id);
    if (id !== '#inicio') target.setAttribute('tabindex', '-1'), target.focus({ preventScroll: true });
  });
}
