// Imagens: cortina (clip-path) com escala interna 1.15 → 1, uma vez.
export function initRevealImages(gsap) {
  const items = [...document.querySelectorAll('[data-reveal-image]')];
  items.forEach((inner) => {
    const box = inner.parentElement;
    const tl = gsap.timeline({ scrollTrigger: { trigger: box, start: 'top 85%', once: true } });
    tl.fromTo(box, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' })
      .fromTo(inner, { scale: 1.15 }, { scale: 1, duration: 1.4, ease: 'power3.out' }, 0.1)
      .set(box, { clearProps: 'clipPath' });
  });
}
