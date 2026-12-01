// Depoimentos reais (widget Shapo), baixado só quando a seção se aproxima.
export function initTestimonials() {
  const slot = document.querySelector('[data-shapo]');
  if (!slot) return () => {};
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const s = document.createElement('script');
    s.src = 'https://cdn.shapo.io/js/embed.js';
    s.defer = true;
    document.body.appendChild(s);
  }, { rootMargin: '150% 0px' });
  io.observe(slot);
  return () => io.disconnect();
}
