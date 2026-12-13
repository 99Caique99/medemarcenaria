import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// assets/ é servida na raiz (img/, fonts/, scene/), mantendo os mesmos caminhos do site original.
export default defineConfig({
  publicDir: 'assets',
  build: {
    outDir: 'dist',
    target: 'es2020',
    cssMinify: true,
    modulePreload: { polyfill: false },
    assetsInlineLimit: 0,
    rollupOptions: {
      input: { main: resolve(import.meta.dirname, 'index.html'), privacidade: resolve(import.meta.dirname, 'privacidade.html') },
    },
  },
});
