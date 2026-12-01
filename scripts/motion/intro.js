// Abertura (substitui preloader): logo por máscara, cortina sobe, hero entra. ≤ 1.8s.
export function playIntro(gsap, SplitText) {
  const root = document.documentElement;
  const curtain = document.querySelector('.intro-curtain');
  const logo = curtain?.querySelector('.intro-logo');
  const heroImg = document.querySelector('[data-hero-image]');
  const title = document.querySelector('.hero-title');
  const fades = document.querySelectorAll('[data-hero-fade]');
  const first = root.classList.contains('intro');

  const split = first && title ? SplitText.create(title, { type: 'lines', mask: 'lines', aria: 'auto' }) : null;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  if (first && curtain) {
    try { sessionStorage.setItem('mede-intro', '1'); } catch (e) { /* sem storage: abre sempre */ }
    tl.to(logo, { clipPath: 'inset(0% 0 0 0)', duration: 0.6, ease: 'power3.out' })
      .to(curtain, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, 0.45)
      .set(curtain, { display: 'none' });
  }
  if (first) {
    const t0 = 0.7;
    if (heroImg) tl.fromTo(heroImg, { scale: 1.12 }, { scale: 1, duration: 1.1, ease: 'power3.out' }, t0);
    if (split) tl.from(split.lines, { yPercent: 105, duration: 0.9, stagger: 0.08 }, t0 + 0.1);
    if (fades.length) tl.from(fades, { opacity: 0, duration: 0.6, ease: 'power2.out' }, t0 + 0.45);
  }
  tl.add(() => root.classList.remove('intro'));
  return tl.then ? tl.then() : Promise.resolve();
}
