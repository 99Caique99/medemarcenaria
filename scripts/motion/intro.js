// Abertura: cortina, logo, zoom do hero e fades são CSS (começam no primeiro paint).
// Aqui o JS só acrescenta as linhas mascaradas do H1, se chegar a tempo.
export function playIntro(gsap, SplitText) {
  const root = document.documentElement;
  if (!root.classList.contains('intro')) return Promise.resolve();
  try { sessionStorage.setItem('mede-intro', '1'); } catch (e) { /* sem storage: abre sempre */ }
  const title = document.querySelector('.hero-title');
  const elapsed = performance.now() / 1000;
  const done = () => root.classList.remove('intro');
  let lines = null;
  if (title && title.hasAttribute('data-split') && elapsed < 1.0) {
    title.classList.add('is-split');
    const split = SplitText.create(title, { type: 'lines', mask: 'lines', aria: 'auto' });
    lines = gsap.from(split.lines, { yPercent: 105, duration: 0.9, ease: 'expo.out', stagger: 0.08, delay: Math.max(0, 0.8 - elapsed) });
  }
  // Pulada com um toque (intro-skip.js): termina o título na hora e libera o resto.
  const skipped = new Promise((resolve) => window.addEventListener('mede:intro-skip', () => { lines?.progress(1); resolve(); }, { once: true }));
  const timer = new Promise((resolve) => setTimeout(resolve, Math.max(0, 2600 - elapsed * 1000)))
    .then(() => new Promise((resolve) => setTimeout(() => { done(); resolve(); }, 200)));
  return Promise.race([skipped, timer]);
}
