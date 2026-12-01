// Vídeo de Projetos: só carrega perto da seção, toca só quando visível, com pausa.
export function initVideo() {
  const wrap = document.querySelector('[data-video]');
  const video = wrap?.querySelector('video');
  if (!video) return () => {};
  const toggle = wrap.querySelector('[data-video-toggle]');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let userPaused = reduced;
  let visible = false;
  let loaded = false;

  const load = () => {
    if (loaded) return;
    loaded = true;
    video.querySelectorAll('source[data-src]').forEach((s) => { s.src = s.dataset.src; });
    video.preload = 'metadata';
    video.load();
    toggle.hidden = false;
    syncButton();
  };
  const syncButton = () => {
    const paused = userPaused || video.paused;
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', paused ? 'Reproduzir vídeo' : 'Pausar vídeo');
  };
  const play = () => { if (!userPaused && visible && !document.hidden) video.play().catch(() => {}); };

  new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: '100% 0px' }).observe(wrap);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) play(); else video.pause();
  }, { threshold: 0.25 }).observe(wrap);
  document.addEventListener('visibilitychange', () => (document.hidden ? video.pause() : play()));
  video.addEventListener('play', syncButton);
  video.addEventListener('pause', syncButton);
  toggle.addEventListener('click', () => {
    userPaused = !userPaused;
    if (userPaused) video.pause(); else { visible = true; play(); }
    syncButton();
  });
  return () => video.pause();
}
