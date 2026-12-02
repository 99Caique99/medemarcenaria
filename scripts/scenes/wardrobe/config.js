// Sequências renderizadas no Blender (scripts/blender/build_wardrobe.py).
// frames.json é gerado por scripts/tools/encode-frames.mjs.
import frames from './frames.json';

export const SEQUENCES = {
  desktop: { path: '/scene/desktop/', count: frames.desktop || 0, v: frames.v, width: 1600, height: 900 },
  mobile: { path: '/scene/mobile/', count: frames.mobile || 0, v: frames.v, width: 720, height: 1280 },
};
export const PORTRAIT_QUERY = '(orientation: portrait) and (max-width: 900px)';
export const PRELOAD_MARGIN = '200% 0px';
// no toque o scroll nativo já tem inércia: suavização curta para a cena responder ao dedo
export const SCRUB = window.matchMedia('(pointer: coarse)').matches ? 0.25 : 0.8;
