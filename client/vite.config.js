import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Makes the app installable on a phone ("Add to Home Screen").
    VitePWA({
      registerType: 'autoUpdate', // new versions install themselves on next visit
      includeAssets: [
        // cached for offline use
        'Logos/favicon.ico',
        'Logos/studybuddy-icon.svg',
        'Logos/apple-touch-icon.png',
        'Logos/app/*.svg',
        'notification-badge.png',
        'fonts/*.woff2',
      ],
      manifest: {
        name: 'Study Buddy',
        short_name: 'Study Buddy',
        description: 'Track your study time, stay focused, and keep improving.',
        theme_color: '#ffffff',
        background_color: '#f2f5f8',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'Logos/app/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'Logos/studybuddy-icon-512.png', sizes: '512x512', type: 'image/png' },
          // Full square, no round corners: Android cuts its own shape (circle, rounded square…) out of it.
          { src: 'Logos/app/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The service worker must NEVER answer /api calls with the cached app page.
        navigateFallbackDenylist: [/^\/api/],
        // Adds our own code to the generated service worker: showing push notifications
        // (public/push-sw.js). Note: the service worker only exists in a BUILD (npm run build +
        // npm run preview, or the deployed site), not in `npm run dev`.
        importScripts: ['push-sw.js'],
      },
    }),
  ],
  server: {
    port: 5173,
    // Dev proxy: the browser calls http://localhost:5173/api/... and Vite forwards it to the
    // Express server. To the browser it's all ONE site, so cookies just work.
    proxy: {
      // API_PROXY_TARGET (optional, a terminal variable — not VITE_*) lets tests point at another server.
      '/api': process.env.API_PROXY_TARGET || 'http://localhost:5000',
    },
  },
});
