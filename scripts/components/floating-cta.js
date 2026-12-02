// Celular: depois do hero, aparece o mesmo "Orçamento" no canto.
// Some quando o Contato está visível.
export function initFloatingCta() {
  const btn = document.querySelector('[data-floating-cta]');
  // sem a cena (celular), o botão aparece depois do hero
  const sceneEl = document.querySelector('[data-scene]');
  const scene = sceneEl && sceneEl.offsetParent !== null ? sceneEl : document.getElementById('inicio');
  const contact = document.getElementById('contato');
  if (!btn || !scene || !contact) return () => {};
  let afterScene = false;
  let contactVisible = false;
  const sync = () => btn.classList.toggle('is-visible', afterScene && !contactVisible);
  const onScroll = () => {
    afterScene = scene.getBoundingClientRect().bottom < window.innerHeight * 0.5;
    sync();
  };
  new IntersectionObserver(([e]) => { contactVisible = e.isIntersecting; sync(); }, { threshold: 0.05 }).observe(contact);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  return () => window.removeEventListener('scroll', onScroll);
}
