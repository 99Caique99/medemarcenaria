// Parágrafos de destaque (Legado e Projetos): palavras de 20% a 100% com a rolagem.
// O efeito só é montado quando o parágrafo se aproxima da tela, para que nenhum texto
// fique esmaecido sem necessidade (contraste no carregamento).
export function initWordReveal(gsap, SplitText) {
  document.querySelectorAll('[data-words]').forEach((p) => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      SplitText.create(p, {
        type: 'words', aria: 'none',
        onSplit(self) {
          return gsap.fromTo(self.words, { opacity: 0.2 }, {
            opacity: 1, ease: 'none', stagger: 0.05,
            scrollTrigger: { trigger: p, start: 'top 85%', end: 'bottom 45%', scrub: true },
          });
        },
      });
    }, { rootMargin: '0px 0px 5% 0px' });
    io.observe(p);
  });
}
