// Motion v2 ("Galeria"). Carregado depois do load (não disputa banda com o LCP).
// Um gsap.matchMedia separa desktop / celular / reduced-motion; cada contexto
// desfaz o que criou quando o breakpoint muda. A abertura é CSS (components/intro.css).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { initSmooth, initAnchors } from './smooth.js';
import { initRevealLines } from './reveal-lines.js';
import { initRevealImage, initParallax } from './reveal-image.js';
import { initWordReveal } from './word-reveal.js';
import { initBgShift } from './bg-shift.js';
import { initHeroScroll } from './hero-scroll.js';
import { mediaExpandDesktop, mediaExpandMobile } from './media-expand.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

export async function initMotion() {
  initAnchors();
  await document.fonts?.ready;

  const mm = gsap.matchMedia();
  mm.add(
    {
      desktop: '(min-width: 48rem) and (prefers-reduced-motion: no-preference)',
      mobile: '(max-width: 47.999rem) and (prefers-reduced-motion: no-preference)',
    },
    ({ conditions }) => {
      const cleanups = [
        initSmooth(),
        initRevealLines(),
        initWordReveal(),
        initBgShift(),
        conditions.desktop ? mediaExpandDesktop() : mediaExpandMobile(),
      ];
      initRevealImage();
      initParallax();
      initHeroScroll();
      return () => cleanups.forEach((fn) => fn?.());
    },
  );

  ScrollTrigger.refresh();
}
