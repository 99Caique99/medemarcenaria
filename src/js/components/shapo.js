// Widget Shapo (depoimentos reais): o script de terceiros só é baixado
// quando a seção se aproxima da viewport.
export function initShapo() {
  const widget = document.querySelector('[id^="shapo-widget-"]');
  if (!widget) return;
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const script = document.createElement('script');
      script.id = 'shapo-embed-js';
      script.src = 'https://cdn.shapo.io/js/embed.js';
      script.defer = true;
      document.body.append(script);
    },
    { rootMargin: '800px 0px' },
  );
  io.observe(widget);
}
