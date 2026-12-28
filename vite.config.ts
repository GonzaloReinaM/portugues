import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import paquete from './package.json' with { type: 'json' };

// Cambia sola en cada publicación: número de package.json y commit.
const VERSION = `${paquete.version}+${execSync('git rev-parse --short HEAD').toString().trim()}`;

export default defineConfig(({ command }) => ({
  base: '/portugues/',
  define: { __VERSION__: JSON.stringify(VERSION) },
  // La CSP estricta solo vale para lo publicado; en desarrollo Vite inyecta código.
  plugins: [
    {
      name: 'csp-solo-publicado',
      transformIndexHtml: (html) =>
        command === 'serve' ? html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n/, '') : html,
    },
    VitePWA({
      registerType: 'prompt',
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,json,webmanifest,woff2}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
      manifest: {
        name: 'Português',
        short_name: 'Português',
        lang: 'es',
        display: 'standalone',
        orientation: 'portrait',
        // El color del icono, en los dos modos: el manifiesto no sabe cuál se ha elegido y en blanco daría un fogonazo.
        background_color: '#1746d1',
        theme_color: '#1746d1',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
}));
