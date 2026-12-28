import { expect } from '@playwright/test';
import { LLENO } from '../src/core/datos-de-prueba';
import { exportar } from '../src/core/exportar';
import { acertarLaPrimera, elegirCopia, pocoContraste, sustituir, test } from './comun';

test('se lee todo', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();
  expect(await pocoContraste(page)).toEqual([]);
  await acertarLaPrimera(page);
  expect(await pocoContraste(page)).toEqual([]);
  await page.getByRole('button', { name: 'Salir' }).click();
  for (const pantalla of ['Inicio', 'Libro']) {
    await page.getByRole('button', { name: pantalla, exact: true }).click();
    await expect(page.getByRole('button', { name: pantalla, exact: true })).toHaveAttribute('aria-current', 'page');
    expect(await pocoContraste(page)).toEqual([]);
  }
  await page.getByRole('searchbox').fill('noite');
  await page.getByRole('button', { name: /noite/ }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await pocoContraste(page)).toEqual([]);
});

test('con el móvil en oscuro sigue en claro, también si se había elegido oscuro', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('./');
  await page.evaluate(() => { localStorage.setItem('tema', 'oscuro'); });
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await elegirCopia(page, exportar(LLENO, '0.0.0', '2027-01-05T10:00:00.000Z'));
  await sustituir(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible();
  const { fondo, esquema } = await page.evaluate(() => {
    const e = getComputedStyle(document.documentElement);
    return { fondo: e.backgroundColor, esquema: e.colorScheme };
  });
  expect(fondo).toBe('rgb(241, 244, 250)');
  expect(esquema).toMatch(/only/);
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', '#f1f4fa');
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
