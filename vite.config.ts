import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
const base = process.env.DEPLOY_BASE || '/';
export default defineConfig({
  base,
  plugins: [
    VitePWA({
      registerType: 'prompt',
      manifest: {
        name: 'MARCYAN — Além da última estrela',
        short_name: 'MARCYAN',
        description: 'Uma campanha espacial com três naves evolutivas.',
        lang: 'pt-BR',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        theme_color: '#070b17',
        background_color: '#070b17',
        icons: [
          { src: `${base}icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
          { src: `${base}icons/icon-512.png`, sizes: '512x512', type: 'image/png' },
          {
            src: `${base}icons/maskable-512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,webmanifest,woff2}'],
        maximumFileSizeToCacheInBytes: 4000000,
        dontCacheBustURLsMatching: /-[a-zA-Z0-9_-]{8}\.(?:js|css)$/,
        cleanupOutdatedCaches: true,
        navigateFallback: `${base}index.html`,
      },
    }),
  ],
  build: { rollupOptions: { output: { manualChunks: { phaser: ['phaser'] } } } },
});
