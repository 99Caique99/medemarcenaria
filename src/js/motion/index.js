// Sistema de motion. Um único gsap.matchMedia separa desktop, mobile e
// reduced-motion; cada módulo devolve sua limpeza ao contexto.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { initSmooth } from './smooth.js';
import { initChrome } from './chrome.js';
import { initReveals, revealsReduced } from './reveal.js';
import { initParallax } from './parallax.js';
import { initCounters } from './counter.js';
import { initBackground } from './background.js';
import { heroDesktop, heroMobile, heroReduced } from './hero.js';
import { projetosDesktop } from './projetos.js';

gsap.registerPlugin(ScrollTrigger, SplitText);
gsap.defaults({ ease: 'expo.out' });

export async function initMotion({ ready }) {
  initSmooth();
  initChrome();

  const [, intro] = await Promise.all([document.fonts?.ready, ready]);

  let introPending = intro; // a entrada roda uma vez, mesmo se o breakpoint mudar
  const mm = gsap.matchMedia();
  mm.add(
    {
      desktop: '(min-width: 64rem) and (prefers-reduced-motion: no-preference)',
      mobile: '(max-width: 63.999rem) and (prefers-reduced-motion: no-preference)',
      reduce: '(prefers-reduced-motion: reduce)',
    },
    (ctx) => {
      const { desktop, mobile, reduce } = ctx.conditions;
      if (reduce) {
        heroReduced();
        revealsReduced();
        return;
      }
      let cleanup;
      const play = introPending;
      introPending = false;
      if (desktop) { cleanup = heroDesktop(play); projetosDesktop(); }
      if (mobile) cleanup = heroMobile(play);
      initReveals({ touch: mobile });
      initParallax();
      initCounters();
      initBackground();
      return cleanup;
    },
  );

  // Este módulo carrega depois do load e das fontes: recalcula as posições já.
  ScrollTrigger.refresh();
}
