import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { setLenis } from './scroll-state.js';
import { playIntro } from './intro.js';
import { initRevealLines } from './reveal-lines.js';
import { initRevealImages } from './reveal-image.js';
import { initParallax } from './parallax.js';
import { initWordReveal } from './word-reveal.js';
import { initBgShift } from './bg-shift.js';
import { initAnchors } from './anchors.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

export async function initMotion() {
  const touch = window.matchMedia('(pointer: coarse)').matches;
  // Lenis só no desktop; em touch o scroll nativo é mais confiável.
  let lenis = null;
  if (!touch) {
    lenis = new Lenis({ lerp: 0.09, syncTouch: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    setLenis(lenis);
  }
  initAnchors(lenis);

  const intro = playIntro(gsap, SplitText);
  await document.fonts?.ready;
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    initRevealLines(gsap, SplitText);
    initRevealImages(gsap);
    initParallax(gsap);
    initWordReveal(gsap, SplitText);
    initBgShift(gsap);
  });

  const { initScene } = await import('../scenes/wardrobe/index.js');
  initScene({ motion: true, gsap, ScrollTrigger });

  await intro;
  ScrollTrigger.refresh();
}
