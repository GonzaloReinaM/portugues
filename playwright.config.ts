import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  use: { ...devices['Pixel 7'], baseURL: 'http://localhost:4173/portugues/' },
  webServer: [{ command: 'npm run build && npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/portugues/', reuseExistingServer: false },
  // La lámina de piezas. No se publica.
  { command: 'npx vite --port 4174 --strictPort', url: 'http://localhost:4174/portugues/e2e/piezas/index.html', reuseExistingServer: false }],
});
