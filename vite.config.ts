import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const SAND = '#fff6de';

export default defineConfig({
  plugins: [
    react(),
    // Installable, offline web app. Registration happens in src/pwa.ts (skipped inside the Android app).
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Query Quest · Learn SQL by playing',
        short_name: 'Query Quest',
        description: 'Learn SQL by playing: a platformer where every terminal is a SQL challenge.',
        display: 'fullscreen',
        orientation: 'landscape',
        background_color: SAND,
        theme_color: SAND,
        start_url: './',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,wasm,woff2,json}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
    }),
  ],
  base: './',
  server: { port: 5173 },
});
