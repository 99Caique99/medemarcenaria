// Header: estado "rolado" depois de 80px (sentinela, sem listener de scroll),
// indicador da seção ativa e visibilidade do botão flutuante do WhatsApp.
// O esconder/mostrar pela direção da rolagem fica em motion/scroll.js (ScrollTrigger).
export function initHeader() {
  const header = document.getElementById('navbar');
  if (!header) return;

  const sentinel = document.createElement('div');
  sentinel.setAttribute('aria-hidden', 'true');
  sentinel.style.cssText = 'position:absolute;top:80px;left:0;width:1px;height:1px;pointer-events:none';
  document.body.prepend(sentinel);
  new IntersectionObserver(([e]) => header.classList.toggle('is-scrolled', !e.isIntersecting)).observe(sentinel);

  // Seção ativa: "Início" no hero, "Conheça-nos" do Sobre em diante.
  const links = [...header.querySelectorAll('.nav-link[data-section]')];
  const sections = links.map((a) => document.getElementById(a.dataset.section)).filter(Boolean);
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        for (const a of links) {
          if (a.dataset.section === e.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        }
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  sections.forEach((s) => io.observe(s));

  // Botão flutuante aparece depois do hero (no hero já há o CTA principal).
  const float = document.querySelector('.whatsapp-float');
  const hero = document.getElementById('inicio');
  if (float && hero) {
    new IntersectionObserver(([e]) => float.classList.toggle('is-visible', !e.isIntersecting), { rootMargin: '0px 0px -40% 0px' }).observe(hero);
  }
}
