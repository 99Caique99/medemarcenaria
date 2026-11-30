// Revelações por atributo:
//   data-reveal="lines"   título dividido em linhas com máscara, cada linha sobe
//   data-reveal="fade"    opacidade + 24px
//   data-reveal="image"   cortina de baixo para cima + imagem interna 1.25 → 1
//   data-reveal="curtain" cortina horizontal + imagem interna 1.25 → 1
//   data-reveal="row"     linha dos diferenciais (no toque, ganha .is-active em viewport)
//   data-rule             régua/cota que se desenha
// Revelações rodam uma vez só (once: true).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

const START = 'top 85%';
const $$ = (sel) => [...document.querySelectorAll(sel)];

export function initReveals({ touch }) {
  $$('[data-reveal="lines"]').forEach((el) => {
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'split-line',
      autoSplit: true,
      onSplit(self) {
        el.classList.add('is-split');
        return gsap.from(self.lines, {
          yPercent: 110,
          duration: 1.1,
          stagger: 0.08,
          scrollTrigger: { trigger: el, start: START, once: true },
        });
      },
    });
  });

  $$('[data-reveal="fade"]').forEach((el) => {
    gsap.fromTo(el, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, delay: 0.15, scrollTrigger: { trigger: el, start: START, once: true } });
  });

  $$('[data-reveal="image"], [data-reveal="curtain"]').forEach((el) => {
    const from = el.dataset.reveal === 'image' ? 'inset(100% 0% 0% 0%)' : 'inset(0% 100% 0% 0%)';
    const img = el.querySelector('img');
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 80%', once: true } });
    tl.fromTo(el, { clipPath: from }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' })
      .fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.8, clearProps: 'scale,transform' }, 0);
  });

  $$('[data-reveal="row"]').forEach((el, i) => {
    gsap.fromTo(el, { opacity: 0, y: 32 }, { opacity: 1, y: 0, duration: 1, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    if (touch) {
      ScrollTrigger.create({ trigger: el, start: 'top 60%', end: 'bottom 40%', toggleClass: 'is-active' });
    }
  });

  $$('[data-rule]').filter((el) => !el.closest('.hero')).forEach((el) => {
    const vertical = el.classList.contains('ruler--v');
    gsap.fromTo(el, vertical ? { scaleY: 0 } : { scaleX: 0 }, {
      scaleX: 1, scaleY: 1, duration: 1.6, ease: 'expo.inOut',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
  });
}

// Reduced motion: nada se desloca; só fades curtos (≤ 200ms).
export function revealsReduced() {
  $$('[data-reveal="lines"]').forEach((el) => el.classList.add('is-split'));
  const els = $$('[data-reveal]');
  gsap.set(els, { clipPath: 'none' });
  gsap.set('[data-rule]', { scaleX: 1, scaleY: 1 });
  els.forEach((el) => gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', once: true } }));
}
