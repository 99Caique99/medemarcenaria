// Hero: entrada coreografada depois do preloader e, no desktop, a "porta"
// da foto que se abre até a tela inteira com a rolagem (pin + scrub).
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';

const q = (sel, root = document) => root.querySelector(sel);

// A entrada só roda depois do preloader (1ª visita). Nas visitas seguintes o
// hero já aparece pronto, sem esconder e revelar de novo o que está na tela.
function entrance(titles, { imageReveal }) {
  const hero = q('.hero-inner:not(.hero-copy)');
  const splits = titles.map((t, i) =>
    SplitText.create(t, { type: 'lines', mask: 'lines', linesClass: 'split-line', aria: i === 0 ? 'auto' : 'none' }),
  );
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.fromTo(q('[data-rule]', hero), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.inOut' }, 0)
    .from(q('.hero-label', hero), { opacity: 0, x: -12, duration: 1 }, 0.3)
    .from(splits.map((s) => s.lines), { yPercent: 110, duration: 1.2, stagger: 0.08 }, 0.15)
    .from(q('.hero-lead', hero), { opacity: 0, y: 24, duration: 1 }, 0.6)
    .from(hero.querySelectorAll('.hero-actions > *'), { opacity: 0, y: 24, duration: 1, stagger: 0.1 }, 0.7);
  imageReveal?.(tl);
  return { tl, splits };
}

export function heroDesktop(intro) {
  const hero = q('.hero');
  const win = q('[data-hero-window]', hero);
  const inner = q('.hero-inner', hero);
  if (!hero || !win || !inner) return;

  // Cópia decorativa do conteúdo, dentro da porta: só o título fica visível (claro).
  const copy = inner.cloneNode(true);
  copy.classList.add('hero-copy');
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  win.append(copy);

  const titleReal = q('.hero-title', inner);
  const titleCopy = q('.hero-title', copy);

  // Retângulo da porta em px, calculado a partir das variáveis do CSS
  const rect = () => {
    const cs = getComputedStyle(win);
    const probe = (v) => {
      const d = document.createElement('div');
      d.style.cssText = `position:absolute;visibility:hidden;width:${v}`;
      win.append(d);
      const w = d.getBoundingClientRect().width;
      d.remove();
      return w;
    };
    return { t: probe(cs.getPropertyValue('--wt')), r: probe(cs.getPropertyValue('--wr')), b: probe(cs.getPropertyValue('--wb')), l: probe(cs.getPropertyValue('--wl')) };
  };
  const box = { t: 0, r: 0, b: 0, l: 0 };
  const media = q('.hero-media', win);
  // A foto (cover na tela inteira) é reduzida e centralizada na porta, para a
  // porta mostrar a composição do armário e não um recorte da lateral.
  const fit = (k) => {
    const W = hero.offsetWidth, H = hero.offsetHeight;
    const w = W - k.l - k.r, h = H - k.t - k.b;
    const s = Math.max(w / media.offsetWidth, h / media.offsetHeight);
    gsap.set(media, { scale: s, x: k.l + w / 2 - W / 2, y: k.t + h / 2 - H / 2 });
  };
  const apply = (fitBox = box) => {
    win.style.clipPath = `inset(${box.t}px ${box.r}px ${box.b}px ${box.l}px)`;
    if (fitBox) fit(fitBox);
  };

  const r0 = rect();
  Object.assign(box, r0);
  apply();
  let splits = [];
  if (intro) {
    ({ splits } = entrance([titleReal, titleCopy], {
      imageReveal: (tl) => {
        box.t = hero.offsetHeight - r0.b;
        apply(r0);
        tl.to(box, { t: r0.t, duration: 1.6, ease: 'expo.inOut', onUpdate: () => apply(null) }, 0.1)
          .from(q('.hero-media img', hero), { scale: 1.25, duration: 2, ease: 'expo.out' }, 0.1);
      },
    }));
  }

  // Abrir a porta com a rolagem
  const scroll = gsap.timeline({
    scrollTrigger: {
      trigger: hero,
      start: 'top top',
      end: '+=100%',
      pin: true,
      scrub: 1,
      invalidateOnRefresh: true,
    },
  });
  scroll
    .fromTo(box, { t: () => rect().t, r: () => rect().r, b: () => rect().b, l: () => rect().l }, { t: 0, r: 0, b: 0, l: 0, ease: 'power2.inOut', onUpdate: () => apply(), immediateRender: false })
    .to([titleReal, titleCopy], { yPercent: -18, opacity: 0, ease: 'power1.in' }, 0)
    .to(inner.querySelectorAll('.hero-top, .hero-bottom'), { opacity: 0, y: -24, ease: 'power1.in' }, 0)
    .fromTo(q('.hero-media img', hero), { scale: 1.08 }, { scale: 1, ease: 'none', immediateRender: false }, 0);

  return () => {
    splits.forEach((s) => s.revert());
    copy.remove();
    win.style.clipPath = '';
    gsap.set(media, { clearProps: 'transform' });
  };
}

export function heroMobile(intro) {
  const hero = q('.hero');
  if (!hero) return;
  const win = q('[data-hero-window]', hero);
  const g = parseFloat(getComputedStyle(q('.hero-inner', hero)).paddingLeft) || 20; // = --gutter em px
  let splits = [];
  if (intro) {
    ({ splits } = entrance([q('.hero-title', hero)], {
      imageReveal: (tl) => {
        tl.fromTo(win, { clipPath: `inset(100% ${g}px 0px ${g}px)` }, { clipPath: `inset(0% ${g}px 0px ${g}px)`, duration: 1.4, ease: 'expo.inOut' }, 0.4)
          .from(q('.hero-media img', hero), { scale: 1.25, duration: 1.8 }, 0.4);
      },
    }));
  }
  // Expansão simplificada (sem pin): a porta se abre até as bordas da tela
  gsap.fromTo(win, { clipPath: `inset(0% ${g}px 0px ${g}px)` }, {
    clipPath: 'inset(0% 0px 0px 0px)', ease: 'none', immediateRender: false,
    scrollTrigger: { trigger: win, start: 'top 70%', end: 'top 15%', scrub: true },
  });
  return () => splits.forEach((s) => s.revert());
}

export function heroReduced() {
  gsap.from('.hero-inner', { opacity: 0, duration: 0.2, ease: 'none' });
}
