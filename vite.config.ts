import { resolve } from 'node:path';
import { type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

// One page per game plus the menu. base './' keeps every link relative, so the same build
// works on GitHub Pages (/beat/), on itch.io, and inside a phone app wrapper later.
// The PWA plugin writes "./manifest.webmanifest" into every page; game pages live one folder down.
const fixManifestPath = (): Plugin => ({
  name: 'beat-fix-manifest-path',
  enforce: 'post',
  transformIndexHtml: {
    order: 'post',
    handler(html, ctx) {
      const depth = ctx.path.replace(/^\//, '').split('/').length - 1;
      return depth ? html.replace('href="./manifest.webmanifest"', `href="${'../'.repeat(depth)}manifest.webmanifest"`) : html;
    },
  },
});

export default defineConfig({
  base: './',
  // knight/ holds the Godot knight game, a separate project in this repo. Keep it out of the web build.
  server: { watch: { ignored: ['**/knight/**'] } },
  test: { include: ['tests/**/*.test.ts'] },
  build: {
    target: 'es2020',
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        'sinus-surfer': resolve(import.meta.dirname, 'sinus-surfer/index.html'),
        'strip-shredder': resolve(import.meta.dirname, 'strip-shredder/index.html'),
        'spark-runner': resolve(import.meta.dirname, 'spark-runner/index.html'),
        'murmur-hero': resolve(import.meta.dirname, 'murmur-hero/index.html'),
        'vasc-taxi': resolve(import.meta.dirname, 'vasc-taxi/index.html'),
      },
    },
  },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // src/shared/pwa.ts registers the service worker from the app root
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'BEAT',
        short_name: 'BEAT',
        description: 'Heart games for USMLE Step 1 and Step 2 CK.',
        theme_color: '#f8f2e7',
        background_color: '#f8f2e7',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{html,js,css,svg,png,woff2}'] },
    }),
    fixManifestPath(),
  ],
});
