// Cursor customizado + efeito magnético. Só é importado com ponteiro fino
// e sem reduced-motion (ver main.js). O cursor nativo continua existindo.
import { gsap } from 'gsap';

export function initPointer() {
  initCursor();
  initMagnetic();
}

function initCursor() {
  const cursor = document.createElement('div');
  cursor.className = 'cursor is-hidden';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML = '<span class="cursor-ring"><span class="cursor-label"></span></span><span class="cursor-dot"></span>';
  document.body.append(cursor);
  const dot = cursor.querySelector('.cursor-dot');
  const ring = cursor.querySelector('.cursor-ring');
  const label = cursor.querySelector('.cursor-label');

  const dotX = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3' });
  const dotY = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3' });
  const ringX = gsap.quickTo(ring, 'x', { duration: 0.5, ease: 'power3' });
  const ringY = gsap.quickTo(ring, 'y', { duration: 0.5, ease: 'power3' });

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    cursor.classList.remove('is-hidden');
    dotX(e.clientX); dotY(e.clientY); ringX(e.clientX); ringY(e.clientY);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => cursor.classList.add('is-hidden'));

  const LABELS = { view: 'ver', video: 'play/pause' };
  document.addEventListener('pointerover', (e) => {
    const t = e.target;
    let s = '';
    if (t.closest('[data-cursor="video"]') && !t.closest('button')) s = 'video';
    else if (t.closest('a, button')) s = 'link';
    else if (t.closest('.frame, .hero-window')) s = 'view';
    if (cursor.dataset.state !== s) {
      cursor.dataset.state = s;
      label.textContent = LABELS[s] ?? '';
    }
  });

  // Sem trabalho com a aba oculta
  document.addEventListener('visibilitychange', () => cursor.classList.toggle('is-hidden', document.hidden));
}

function initMagnetic() {
  const MAX = 12;
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
    const y = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      x(gsap.utils.clamp(-1, 1, dx) * MAX);
      y(gsap.utils.clamp(-1, 1, dy) * MAX * 0.6);
    });
    el.addEventListener('pointerleave', () => {
      gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.75)', overwrite: true });
    });
  });
}
