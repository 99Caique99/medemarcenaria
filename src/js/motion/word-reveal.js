// data-reveal="words": as palavras acendem (opacidade 0.2 → 1) com o scroll.
// Só nos parágrafos "Legado" e "Projetos".
// Fora da faixa (abaixo da tela) o texto fica com opacidade total: o estado
// apagado só existe enquanto o parágrafo está passando pela tela, então nada
// fica com contraste baixo para quem chega por âncora, busca ou leitor de tela.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

const DIM = 0.2;

export function initWordReveal() {
  const splits = [...document.querySelectorAll('[data-reveal="words"]')].map((el) =>
    SplitText.create(el, {
      type: 'words',
      tag: 'span',
      aria: 'none',
      onSplit(self) {
        const words = self.words;
        const tl = gsap.timeline({ paused: true }).fromTo(words, { opacity: DIM }, { opacity: 1, stagger: 0.1, ease: 'none', immediateRender: false });
        let active = false;
        ScrollTrigger.create({
          trigger: el,
          start: 'top bottom',
          end: 'bottom 55%',
          onUpdate({ progress }) {
            if (progress === 0) {
              if (active) gsap.set(words, { opacity: 1 });
              active = false;
              return;
            }
            if (!active) { gsap.set(words, { opacity: DIM }); active = true; }
            tl.progress(progress);
          },
        });
      },
    }));
  return () => splits.forEach((s) => s.revert());
}
