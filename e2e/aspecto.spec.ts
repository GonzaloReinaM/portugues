import { expect, type Page } from '@playwright/test';
import { LLENO } from '../src/core/datos-de-prueba';
import { exportar } from '../src/core/exportar';
import { acertarLaPrimera, elegirCopia, sustituir, test } from './comun';

const FONDO = { claro: 'rgb(255, 255, 255)', oscuro: 'rgb(18, 19, 22)' };
const fondo = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);

async function elegir(page: Page, modo: string): Promise<void> {
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByRole('button', { name: modo, exact: true }).click();
  await expect(page.getByRole('button', { name: modo, exact: true })).toHaveAttribute('aria-pressed', 'true');
}

/** Textos con menos de 4,5 de contraste con su fondo. */
const pocoContraste = (page: Page) => page.evaluate(() => {
  const partes = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
  const luz = (c: string) => partes(c).slice(0, 3).map((v) => v / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((suma, v, i) => suma + v * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0);
  const detras = (e: Element | null): string => {
    if (!e) return 'rgb(255, 255, 255)';
    const color = getComputedStyle(e).backgroundColor;
    return partes(color)[3] === 0 ? detras(e.parentElement) : color;
  };
  const mirar = (texto: string, color: string, e: Element) => {
    const [a, b] = [luz(color), luz(detras(e))];
    const razon = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return razon < 4.5 ? [`${texto}: ${razon.toFixed(1)}`] : [];
  };
  const conTexto = [...document.querySelectorAll('body *')].filter((e) => e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()));
  return [
    ...conTexto.flatMap((e) => mirar(e.textContent, getComputedStyle(e).color, e)),
    ...[...document.querySelectorAll('button.icono')].flatMap((e) => mirar(e.ariaLabel ?? '', getComputedStyle(e).color, e)),
    ...[...document.querySelectorAll('input')].flatMap((e) => mirar(e.placeholder, getComputedStyle(e, '::placeholder').color, e)),
  ];
});

for (const modo of ['Claro', 'Oscuro']) {
  test(`en ${modo.toLowerCase()} se lee todo`, async ({ page }) => {
    await page.goto('./');
    await elegir(page, modo);
    expect(await pocoContraste(page)).toEqual([]);
    await acertarLaPrimera(page);
    expect(await pocoContraste(page)).toEqual([]);
    for (const pantalla of ['Estado', 'Libro']) {
      await page.getByRole('button', { name: pantalla }).click();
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
  await expect(page.getByRole('heading', { name: 'Estado' })).toBeVisible();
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
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Estado' })).toBeVisible();
  const letra = await page.evaluate(async () => {
    await document.fonts.ready;
    return { estados: [...document.fonts].map((f) => `${f.family} ${f.status}`), cuerpo: getComputedStyle(document.body).fontFamily };
  });
  expect(letra.estados).toEqual(['Figtree loaded']);
  expect(letra.cuerpo).toMatch(/^Figtree/);
});
