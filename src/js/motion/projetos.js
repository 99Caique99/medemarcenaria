// Projetos (desktop): o vídeo vertical cresce como uma porta de armário
// abrindo, enquanto as metades do título se afastam; texto e CTA entram no fim.
import { gsap } from 'gsap';

const START_SCALE = 0.42;

export function projetosDesktop() {
  const stage = document.querySelector('[data-projetos]');
  if (!stage) return;
  const frame = stage.querySelector('.projetos-frame');
  const left = stage.querySelector('.projetos-half--l');
  const right = stage.querySelector('.projetos-half--r');
  const copy = stage.querySelector('.projetos-copy');
  const shift = () => (frame.offsetWidth * (1 - START_SCALE)) / 2;

  gsap.timeline({
    scrollTrigger: {
      trigger: stage,
      start: 'top top',
      end: '+=130%',
      pin: true,
      scrub: 1,
      invalidateOnRefresh: true,
    },
  })
    .fromTo(frame, { scale: START_SCALE }, { scale: 1, ease: 'power2.inOut' }, 0)
    .fromTo(left, { x: () => shift() }, { x: 0, ease: 'power2.inOut' }, 0)
    .fromTo(right, { x: () => -shift() }, { x: 0, ease: 'power2.inOut' }, 0)
    .fromTo(copy, { opacity: 0, y: 32 }, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.35 }, 0.7);
}
