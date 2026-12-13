// Um toque (ou clique, ou tecla) durante a abertura pula direto para o topo.
// Fica fora do módulo de motion para funcionar mesmo antes do GSAP carregar.
export function initIntroSkip() {
  const root = document.documentElement;
  if (!root.classList.contains('intro')) return;
  const curtain = document.querySelector('.intro-curtain');
  const skip = () => {
    if (!root.classList.contains('intro')) return off();
    root.classList.remove('intro');
    window.dispatchEvent(new Event('mede:intro-skip'));
    off();
  };
  const onKey = (e) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) skip(); };
  const off = () => {
    curtain?.removeEventListener('pointerdown', skip);
    window.removeEventListener('keydown', onKey);
  };
  curtain?.addEventListener('pointerdown', skip);
  window.addEventListener('keydown', onKey);
  setTimeout(off, 3000);
}
