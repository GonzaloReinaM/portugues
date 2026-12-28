import { expect, type Page } from '@playwright/test';
import { LLENO } from '../src/core/datos-de-prueba';
import { exportar } from '../src/core/exportar';
import { acertarLaPrimera, elegirCopia, pocoContraste, sustituir, test } from './comun';

const FONDO = { claro: 'rgb(255, 255, 255)', oscuro: 'rgb(18, 19, 22)' };
const fondo = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);

async function elegir(page: Page, modo: string): Promise<void> {
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByRole('button', { name: modo, exact: true }).click();
  await expect(page.getByRole('button', { name: modo, exact: true })).toHaveAttribute('aria-pressed', 'true');
}

for (const modo of ['Claro', 'Oscuro']) {
  test(`en ${modo.toLowerCase()} se lee todo`, async ({ page }) => {
    await page.goto('./');
    await elegir(page, modo);
    expect(await pocoContraste(page)).toEqual([]);
    await acertarLaPrimera(page);
    expect(await pocoContraste(page)).toEqual([]);
    await page.getByRole('button', { name: 'Salir' }).click();
    for (const pantalla of ['Inicio', 'Libro']) {
      await page.getByRole('button', { name: pantalla, exact: true }).click();
      expect(await pocoContraste(page)).toEqual([]);
    }
    await page.getByRole('searchbox').fill('noite');
    await page.getByRole('button', { name: /noite/ }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await pocoContraste(page)).toEqual([]);
  });
}

test('oscuro sigue al volver a abrir', async ({ page }) => {
  await page.goto('./');
  await elegir(page, 'Oscuro');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible();
  expect(await fondo(page)).toBe(FONDO.oscuro);
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', FONDO.oscuro);
});

test.describe('sin que la app arranque', () => {
  test.use({ serviceWorkers: 'block' });
  test('ya sale oscuro, sin fogonazo', async ({ page, browser }) => {
    await page.goto('./');
    await elegir(page, 'Oscuro');
    const guardado = await page.context().storageState();
    // En otro contexto, para que parar la app no cuente como error de la página.
    const contexto = await browser.newContext({ storageState: guardado, serviceWorkers: 'block' });
    const otra = await contexto.newPage();
    await otra.route('**/assets/*.js', (r) => r.abort());
    await otra.goto(page.url());
    expect(await fondo(otra)).toBe(FONDO.oscuro);
    await contexto.close();
  });
});

test('como el móvil cambia con él, y elegir uno manda', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('./');
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', FONDO.oscuro);
  expect(await fondo(page)).toBe(FONDO.oscuro);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect.poll(() => fondo(page)).toBe(FONDO.claro);
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', FONDO.claro);
  await elegir(page, 'Claro');
  await page.emulateMedia({ colorScheme: 'dark' });
  expect(await fondo(page)).toBe(FONDO.claro);
  await elegir(page, 'Como el móvil');
  expect(await fondo(page)).toBe(FONDO.oscuro);
});

test('al recuperar una copia se pone el modo que traía', async ({ page }) => {
  await page.goto('./');
  await elegir(page, 'Claro');
  await elegirCopia(page, exportar(LLENO, '0.0.0', '2027-01-05T10:00:00.000Z'));
  await sustituir(page);
  await expect(page.getByRole('button', { name: 'Oscuro' })).toHaveAttribute('aria-pressed', 'true');
  expect(await fondo(page)).toBe(FONDO.oscuro);
});

test('la letra es la misma sin red', async ({ page, context }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  // La primera carga aún puede estar pidiendo la letra. Cortar ahí la red sería otro caso.
  await page.evaluate(async () => { await document.fonts.ready; });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible();
  const letra = await page.evaluate(async () => {
    await document.fonts.ready;
    return { estados: [...document.fonts].map((f) => `${f.family} ${f.status}`), cuerpo: getComputedStyle(document.body).fontFamily };
  });
  expect(letra.estados).toEqual(['Figtree loaded']);
  expect(letra.cuerpo).toMatch(/^Figtree/);
});
