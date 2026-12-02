// Abertura: cortina, logo, zoom do hero e fades são CSS (começam no primeiro paint).
// Aqui o JS só acrescenta as linhas mascaradas do H1, se chegar a tempo.
export function playIntro(gsap, SplitText) {
  const root = document.documentElement;
  if (!root.classList.contains('intro')) return Promise.resolve();
  try { sessionStorage.setItem('mede-intro', '1'); } catch (e) { /* sem storage: abre sempre */ }
  const title = document.querySelector('.hero-title');
  const elapsed = performance.now() / 1000;
  const done = () => root.classList.remove('intro');
  if (title && title.hasAttribute('data-split') && elapsed < 1.0) {
    title.classList.add('is-split');
    const split = SplitText.create(title, { type: 'lines', mask: 'lines', aria: 'auto' });
    gsap.from(split.lines, { yPercent: 105, duration: 0.9, ease: 'expo.out', stagger: 0.08, delay: Math.max(0, 0.8 - elapsed) });
  }
  return new Promise((resolve) => setTimeout(() => { resolve(); }, Math.max(0, 2600 - elapsed * 1000)))
    .then(() => setTimeout(done, 200));
}
