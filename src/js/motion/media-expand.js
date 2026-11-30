// Momento 3 · O vídeo começa menor e cresce até ocupar a tela (pin + scrub ~120vh).
// Desktop: o quadro vertical cresce até a altura toda da tela. Celular: sem pin,
// a moldura abre de um recorte até a largura toda enquanto entra na tela.
import { gsap } from 'gsap';

export function mediaExpandDesktop() {
  const block = document.querySelector('[data-media-expand]');
  const frame = block?.querySelector('.media-expand-frame');
  if (!frame) return;
  block.classList.add('is-pinned');
  gsap.fromTo(frame, { scale: 0.55 }, {
    scale: 1,
    ease: 'none',
    scrollTrigger: { trigger: block, start: 'center center', end: '+=120%', pin: true, scrub: true, anticipatePin: 1 },
  });
  return () => block.classList.remove('is-pinned');
}

export function mediaExpandMobile() {
  const frame = document.querySelector('[data-media-expand] .media-expand-frame');
  if (!frame) return;
  gsap.fromTo(frame, { clipPath: 'inset(8% 10% 8% 10%)' }, {
    clipPath: 'inset(0% 0% 0% 0%)',
    ease: 'none',
    scrollTrigger: { trigger: frame, start: 'top bottom', end: 'center center', scrub: true },
  });
}
