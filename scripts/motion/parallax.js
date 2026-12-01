// Parallax interno leve (≤ 8%) nas imagens grandes. Só desktop.
export function initParallax(gsap) {
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (pointer: fine)', () => {
    document.querySelectorAll('.split-media img, .hero-media img').forEach((img) => {
      gsap.set(img, { scale: 1.08, transformOrigin: '50% 50%' });
      gsap.fromTo(img, { yPercent: -3.5 }, {
        yPercent: 3.5, ease: 'none',
        scrollTrigger: { trigger: img.closest('.media'), start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
  });
}
