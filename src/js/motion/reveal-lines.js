// data-reveal="lines": título em linhas com máscara; cada linha sobe (yPercent 100 → 0).
// data-reveal="fade":  opacidade + 24px.  data-reveal="list": itens em sequência leve.
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { EASE_OUT, DUR, inView } from './ease.js';

const trigger = (el) => ({ trigger: el, start: 'top 85%', once: true });

export function initRevealLines() {
  const splits = [];
  document.querySelectorAll('[data-reveal="lines"]').forEach((el) => {
    if (inView(el)) return;
    splits.push(SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, { yPercent: 100, duration: DUR.text, stagger: 0.1, ease: EASE_OUT, scrollTrigger: trigger(el) }),
    }));
  });

  document.querySelectorAll('[data-reveal="fade"]').forEach((el) => {
    if (inView(el)) return;
    gsap.from(el, { opacity: 0, y: 24, duration: DUR.text, delay: 0.15, ease: EASE_OUT, scrollTrigger: trigger(el) });
  });

  document.querySelectorAll('[data-reveal="list"]').forEach((el) => {
    if (inView(el)) return;
    gsap.from(el.children, { opacity: 0, y: 24, duration: DUR.text, stagger: 0.08, ease: EASE_OUT, scrollTrigger: trigger(el) });
  });

  return () => splits.forEach((s) => s.revert());
}
