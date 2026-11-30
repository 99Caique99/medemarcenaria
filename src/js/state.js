// Estado compartilhado entre módulos (sem globais em window).
export const state = {
  /** @type {import('lenis').default | null} */
  lenis: null,
};

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Rolagem para um alvo, descontando o header fixo. Usa o Lenis quando ativo.
export function scrollToTarget(target) {
  const offset = -parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop || '0');
  if (state.lenis) {
    state.lenis.scrollTo(target, { offset: typeof target === 'number' ? 0 : offset, duration: 1.4 });
    return;
  }
  const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + scrollY + offset;
  scrollTo({ top, behavior: reducedMotion() ? 'auto' : 'smooth' });
}
