// Menu mobile em tela cheia: aria-expanded, foco preso no menu, Esc fecha,
// rolagem travada (Lenis stop() ou overflow), foco devolvido ao botão.
import { state } from '../state.js';

export function initMenu() {
  const btn = document.getElementById('menu-btn');
  const menu = document.getElementById('mobile-menu');
  const header = document.getElementById('navbar');
  if (!btn || !menu) return;

  const links = [...menu.querySelectorAll('a')];
  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';

  function setOpen(open, { restoreFocus = true } = {}) {
    btn.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    header?.classList.toggle('is-menu-open', open);
    if (state.lenis) open ? state.lenis.stop() : state.lenis.start();
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open) links[0]?.focus({ preventScroll: true });
    else if (restoreFocus) btn.focus({ preventScroll: true });
  }

  btn.addEventListener('click', () => setOpen(!isOpen()));
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false, { restoreFocus: false });
  });

  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') return setOpen(false);
    if (e.key !== 'Tab') return;
    // Ciclo de foco: botão do menu + links do menu
    const ring = [btn, ...links];
    const i = ring.indexOf(document.activeElement);
    const next = e.shiftKey ? (i <= 0 ? ring.length - 1 : i - 1) : (i === ring.length - 1 ? 0 : i + 1);
    e.preventDefault();
    ring[next].focus();
  });

  matchMedia('(min-width: 48rem)').addEventListener('change', (e) => {
    if (e.matches && isOpen()) setOpen(false, { restoreFocus: false });
  });
}
