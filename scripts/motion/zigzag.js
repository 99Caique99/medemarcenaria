// Celular: entradas em zigue-zague. Cada bloco entra pelo lado oposto ao anterior
// (esquerda, direita, esquerda...), uma vez, quando chega na tela. Pedido do Caíque (13/12).
// Anima só o bloco de fora (x + opacidade), então convive com as cortinas das imagens e as
// linhas dos títulos, que animam elementos de dentro.
const BLOCKS = [
  'main .split-media', 'main .split-copy',
  '.projects-head', '.projects-video', '.projects-cta',
  '.feature',
  '.testimonials-head',
  '.contact > .label', '.contact-title', '.contact > .body', '.contact-actions',
].join(',');

export function initZigzag(gsap) {
  const mm = gsap.matchMedia();
  mm.add('(max-width: 767px)', () => {
    const items = [...document.querySelectorAll(BLOCKS)].filter((el) => el.offsetParent);
    items.forEach((el, i) => {
      gsap.from(el, {
        x: (i % 2 ? 1 : -1) * Math.min(80, window.innerWidth * 0.18),
        autoAlpha: 0, duration: 1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 98%', once: true },
      });
    });
  });
  return () => mm.revert();
}
