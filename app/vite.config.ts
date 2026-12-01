import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// The app is served from https://stasipapageorgiou.github.io/polaroidfairy/
const BASE = '/polaroidfairy/';
const NAVY = '#151826';

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Registered in main.tsx, which reloads the page as soon as a new version is ready.
      injectRegister: false,
      // Icons, apple-touch-icon, and splash screens come from pwa-assets.config.ts.
      pwaAssets: { config: true, overrideManifestIcons: true, injectThemeColor: false },
      manifest: {
        id: BASE,
        name: 'The Polaroid Fairy',
        short_name: 'Polaroid Fairy',
        description: 'Scan, label, and hang your Polaroids.',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        theme_color: NAVY,
        background_color: NAVY,
        lang: 'en',
      },
      workbox: {
        // The whole app shell works offline, fonts included.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['**/apple-splash-*', '**/*.woff'],
        navigateFallback: `${BASE}index.html`,
        navigateFallbackDenylist: [/\/[^/?]+\.[^/]+$/],
        cleanupOutdatedCaches: true,
        // A new version takes over open pages right away; main.tsx then reloads onto it.
        clientsClaim: true,
        skipWaiting: true,
      },
      devOptions: { enabled: false },
    }),
  ],
});
