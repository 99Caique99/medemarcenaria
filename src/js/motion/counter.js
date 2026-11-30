// data-counter: o número conta de 0 até o valor final só visualmente.
// O número real fica no DOM o tempo todo (o leitor de tela e o "copiar"
// sempre leem o original); a contagem é uma camada aria-hidden por cima.
import { gsap } from 'gsap';

export function initCounters() {
  document.querySelectorAll('[data-counter]').forEach((el) => {
    const end = parseInt(el.textContent, 10);
    if (!Number.isFinite(end)) return;
    const layer = document.createElement('span');
    layer.className = 'counter-anim';
    layer.setAttribute('aria-hidden', 'true');
    layer.textContent = '0';
    el.append(layer);
    el.classList.add('is-counting');
    const n = { v: 0 };
    gsap.to(n, {
      v: end,
      duration: end > 9 ? 1.6 : 0.9,
      ease: 'power2.out',
      onUpdate: () => (layer.textContent = String(Math.round(n.v))),
      onComplete: () => { el.classList.remove('is-counting'); layer.remove(); },
      scrollTrigger: { trigger: el, start: 'top 85%', once: true },
    });
  });
}
