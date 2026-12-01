// Header: transparente sobre o hero, sólido com hairline após 80px,
// esconde ao descer e volta ao subir, inverte as cores sobre seções escuras.
let raf = 0;
let lastY = 0;

export function initHeader() {
  const header = document.querySelector('[data-header]');
  if (!header) return () => {};
  const darkSections = [...document.querySelectorAll('[data-tone="dark"]')];

  const update = () => {
    raf = 0;
    const y = window.scrollY;
    header.classList.toggle('is-solid', y > 80);
    const goingDown = y > lastY + 4;
    const goingUp = y < lastY - 4;
    if (goingDown && y > 240 && !document.documentElement.classList.contains('menu-open')) header.classList.add('is-hidden');
    if (goingUp || y < 240) header.classList.remove('is-hidden');
    if (goingDown || goingUp) lastY = y;
    const probe = header.offsetHeight / 2;
    const overDark = darkSections.some((s) => {
      const r = s.getBoundingClientRect();
      return r.top <= probe && r.bottom >= probe;
    });
    header.classList.toggle('is-inverse', overDark);
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener('scroll', onScroll, { passive: true });
  update();
  return () => window.removeEventListener('scroll', onScroll);
}
