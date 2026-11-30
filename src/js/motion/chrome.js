// Header que esconde ao descer e volta ao subir (tolerância de 10px) e a
// barra de progresso de leitura. Um único ScrollTrigger, sem listener de scroll.
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initChrome() {
  const header = document.getElementById('navbar');
  const bar = document.querySelector('.progress span');
  let last = 0;

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate(self) {
      const y = self.scroll();
      bar?.style.setProperty('--progress', self.progress.toFixed(4));
      if (!header || header.classList.contains('is-menu-open')) return;
      if (y < 80) header.classList.remove('is-hidden');
      else if (Math.abs(y - last) > 10) header.classList.toggle('is-hidden', y > last);
      else return;
      last = y;
    },
  });
}
