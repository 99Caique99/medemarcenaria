// Troca claro ↔ escuro interpolada com a rolagem. Cada seção mantém o próprio fundo
// (contraste correto em qualquer posição); quando a próxima seção tem o tom oposto,
// o fundo da seção que sai migra para esse tom enquanto a próxima sobe, apagando a costura.
export function initBgShift(gsap) {
  const css = getComputedStyle(document.documentElement);
  const color = { light: css.getPropertyValue('--c-bg').trim(), dark: css.getPropertyValue('--c-bg-dark').trim() };
  const sections = [...document.querySelectorAll('main > section[data-tone], .site-footer[data-tone]')];
  const tweens = [];
  sections.forEach((sec, i) => {
    const next = sections[i + 1];
    if (!next || next.dataset.tone === sec.dataset.tone) return;
    tweens.push(gsap.fromTo(sec, { backgroundColor: color[sec.dataset.tone] }, {
      backgroundColor: color[next.dataset.tone], ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 35%', scrub: true },
    }));
  });
  return () => tweens.forEach((t) => t.revert());
}
