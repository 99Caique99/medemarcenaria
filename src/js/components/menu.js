// Menu mobile: a mesma <nav> do desktop vira overlay em tela cheia.
// aria-expanded, foco preso (botão + links), Esc fecha, rolagem travada
// (Lenis parado ou overflow), foco devolvido ao botão.
import { state } from '../state.js';

export function initMenu() {
  const btn = document.getElementById('menu-btn');
  const nav = document.getElementById('site-nav');
  const header = document.getElementById('navbar');
  if (!btn || !nav || !header) return () => {};

  const mobile = matchMedia('(width < 64rem)');
  const links = [...nav.querySelectorAll('a')];
  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';

  // No celular a nav fechada sai da ordem de foco e da árvore de acessibilidade.
  const syncInert = () => { nav.inert = mobile.matches && !isOpen(); };

  function setOpen(open, { restoreFocus = true } = {}) {
    btn.setAttribute('aria-expanded', String(open));
    header.classList.toggle('is-menu-open', open);
    syncInert();
    if (state.lenis) open ? state.lenis.stop() : state.lenis.start();
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open) links[0]?.focus({ preventScroll: true });
    else if (restoreFocus) btn.focus({ preventScroll: true });
  }

  const onClick = () => setOpen(!isOpen());
  const onNavClick = (e) => { if (isOpen() && e.target.closest('a')) setOpen(false, { restoreFocus: false }); };
  const onKey = (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') return setOpen(false);
    if (e.key !== 'Tab') return;
    const ring = [btn, ...links];
    const i = ring.indexOf(document.activeElement);
    e.preventDefault();
    ring[e.shiftKey ? (i <= 0 ? ring.length - 1 : i - 1) : (i + 1) % ring.length].focus();
  };
  const onMedia = () => (isOpen() && !mobile.matches ? setOpen(false, { restoreFocus: false }) : syncInert());

  btn.addEventListener('click', onClick);
  nav.addEventListener('click', onNavClick);
  document.addEventListener('keydown', onKey);
  mobile.addEventListener('change', onMedia);
  syncInert();

  return () => {
    btn.removeEventListener('click', onClick);
    nav.removeEventListener('click', onNavClick);
    document.removeEventListener('keydown', onKey);
    mobile.removeEventListener('change', onMedia);
  };
}
