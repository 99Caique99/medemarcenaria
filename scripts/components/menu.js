// Menu mobile: mesma navegação, em overlay. Foco preso, Esc fecha, fundo travado.
import { pauseScroll, resumeScroll } from '../motion/scroll-state.js';

export function initMenu() {
  const toggle = document.querySelector('[data-menu-toggle]');
  const nav = document.querySelector('[data-menu]');
  if (!toggle || !nav) return () => {};
  const root = document.documentElement;
  const mq = window.matchMedia('(max-width: 899px)');
  const focusables = () => [toggle, ...nav.querySelectorAll('a')];

  const setInert = () => {
    const mobileClosed = mq.matches && !root.classList.contains('menu-open');
    nav.toggleAttribute('inert', mobileClosed);
  };

  const close = (focusToggle = true) => {
    root.classList.remove('menu-open');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    resumeScroll();
    setInert();
    if (focusToggle) toggle.focus();
  };
  const open = () => {
    root.classList.add('menu-open');
    toggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    pauseScroll();
    setInert();
    nav.querySelector('a')?.focus();
    window.dispatchEvent(new CustomEvent('mede:menu-open'));
  };

  toggle.addEventListener('click', () => (root.classList.contains('menu-open') ? close() : open()));
  nav.addEventListener('click', (e) => { if (e.target.closest('a') && root.classList.contains('menu-open')) close(false); });
  document.addEventListener('keydown', (e) => {
    if (!root.classList.contains('menu-open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const els = focusables();
      const first = els[0];
      const last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  mq.addEventListener('change', () => { if (!mq.matches) close(false); setInert(); });
  setInert();
  return () => close(false);
}
