// H2: linhas mascaradas, uma vez.
export function initRevealLines(gsap, SplitText) {
  const titles = [...document.querySelectorAll('main h2[data-split]')];
  const splits = titles.map((el) => SplitText.create(el, {
    type: 'lines', mask: 'lines', aria: 'auto', autoSplit: true,
    onSplit(self) {
      return gsap.from(self.lines, {
        yPercent: 105, duration: 0.9, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      });
    },
  }));
  return () => splits.forEach((s) => s.revert());
}
