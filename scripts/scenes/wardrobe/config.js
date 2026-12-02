// Sequências renderizadas no Blender (scripts/blender/build_wardrobe.py).
// frames.json é gerado por scripts/tools/encode-frames.mjs.
import frames from './frames.json';

export const SEQUENCES = {
  desktop: { path: '/scene/desktop/', count: frames.desktop || 0, v: frames.v, width: 1600, height: 900 },
  mobile: { path: '/scene/mobile/', count: frames.mobile || 0, v: frames.v, width: 540, height: 960, ext: 'webp', keepAll: true },
};
export const PORTRAIT_QUERY = '(orientation: portrait) and (max-width: 900px)';
// celular: começa a baixar mais cedo (rede móvel), para os quadros já estarem prontos ao chegar
export const PRELOAD_MARGIN = window.matchMedia('(pointer: coarse)').matches ? '600% 0px' : '200% 0px';
// no toque o scroll nativo já tem inércia: suavização curta para a cena responder ao dedo
export const SCRUB = window.matchMedia('(pointer: coarse)').matches ? 0.25 : 1.6;
// mesma regra do CSS (styles/sections/scene.css): no celular a cena não existe
export const PHONE_QUERY = '(max-width: 950px) and (pointer: coarse)';
