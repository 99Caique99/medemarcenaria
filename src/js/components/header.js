// Header: transparente sobre o hero, sólido com filete depois de 80px
// (sentinela + IntersectionObserver), some ao rolar para baixo e volta ao
// rolar para cima. Também mostra o WhatsApp flutuante depois do hero.
export function initHeader() {
  const header = document.getElementById('navbar');
  if (!header) return () => {};

  const sentinel = document.createElement('div');
  sentinel.setAttribute('aria-hidden', 'true');
  sentinel.style.cssText = 'position:absolute;top:80px;left:0;width:1px;height:1px;pointer-events:none';
  document.body.prepend(sentinel);
  const solidIO = new IntersectionObserver(([e]) => header.classList.toggle('is-solid', !e.isIntersecting));
  solidIO.observe(sentinel);

  // Direção da rolagem: um listener passivo, uma leitura por quadro.
  let lastY = scrollY;
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY;
      if (Math.abs(y - lastY) > 6) {
        header.classList.toggle('is-hidden', y > lastY && y > window.innerHeight * 0.5);
        lastY = y;
      }
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  // Foco no header (teclado) sempre o traz de volta.
  const onFocus = () => header.classList.remove('is-hidden');
  header.addEventListener('focusin', onFocus);

  const float = document.querySelector('.whatsapp-float');
  const hero = document.getElementById('inicio');
  let floatIO;
  if (float && hero) {
    floatIO = new IntersectionObserver(([e]) => float.classList.toggle('is-visible', !e.isIntersecting), { rootMargin: '0px 0px -40% 0px' });
    floatIO.observe(hero);
  }

  return () => {
    solidIO.disconnect();
    floatIO?.disconnect();
    removeEventListener('scroll', onScroll);
    header.removeEventListener('focusin', onFocus);
    sentinel.remove();
  };
}
