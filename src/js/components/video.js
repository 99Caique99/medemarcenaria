// Vídeo: a fonte só é definida quando a seção está a ~1 viewport; toca só
// quando visível; botão de pausa acessível (WCAG 2.2.2). Com reduced-motion
// não há autoplay: fica o poster e o botão de reproduzir.
import { reducedMotion } from '../state.js';

export function initVideo() {
  const video = document.querySelector('.projetos-video');
  const btn = document.querySelector('.video-toggle');
  if (!video) return;

  let userPaused = reducedMotion();
  let visible = false;

  const load = () => {
    if (video.dataset.loaded) return;
    video.querySelectorAll('source[data-src]').forEach((s) => (s.src = s.dataset.src));
    video.dataset.loaded = '1';
    video.load();
  };

  const sync = () => {
    const playing = !video.paused;
    btn.dataset.state = playing ? 'playing' : 'paused';
    btn.setAttribute('aria-label', playing ? 'Pausar vídeo' : 'Reproduzir vídeo');
  };
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);

  if (btn) {
    btn.hidden = false;
    btn.addEventListener('click', () => {
      load();
      if (video.paused) { userPaused = false; video.play().catch(() => {}); }
      else { userPaused = true; video.pause(); }
    });
  }
  // O próprio quadro também alterna (o cursor mostra "play/pause")
  video.addEventListener('click', () => btn?.click());

  new IntersectionObserver(([e]) => e.isIntersecting && load(), { rootMargin: '100% 0px' }).observe(video);
  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (visible && !userPaused) video.play().catch(() => {});
      else if (!visible && !video.paused) video.pause();
    },
    { threshold: 0.25 },
  ).observe(video);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause();
    else if (visible && !userPaused) video.play().catch(() => {});
  });
}
