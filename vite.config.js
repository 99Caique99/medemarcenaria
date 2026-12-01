import { defineConfig } from 'vite';

// assets/ é servida na raiz (img/, fonts/, scene/), mantendo os mesmos caminhos do site original.
export default defineConfig({
  publicDir: 'assets',
  build: {
    outDir: 'dist',
    target: 'es2020',
    cssMinify: true,
    modulePreload: { polyfill: false },
    assetsInlineLimit: 0,
  },
});
