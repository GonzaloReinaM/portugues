import { expect, type Page } from '@playwright/test';
import { importar } from '../src/core/importar';
import { anotar, bajarCopia, test } from './comun';

const LAMINA = 'http://localhost:4174/portugues/e2e/piezas/index.html';

/** Lo que se puede tocar y mide menos de 48. Las palabras de dentro de una frase van aparte: no caben. */
const pequenas = (page: Page) => page.evaluate(() =>
  [...document.querySelectorAll('button:not(.palabra), input:not([type=file])')].filter((e) => e.checkVisibility())
    .map((e) => ({ que: e.ariaLabel ?? e.textContent, caja: e.getBoundingClientRect() }))
    // El navegador da 47,99997 donde hay 48.
    .map(({ que, caja }) => ({ que, caja: { width: Math.round(caja.width * 100) / 100, height: Math.round(caja.height * 100) / 100 } }))
    .filter(({ caja }) => caja.width < 48 || caja.height < 48).map(({ que, caja }) => `${que}: ${String(caja.width)} x ${String(caja.height)}`));
// innerWidth no vale: en un móvil crece con lo que se sale.
const seSale = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

test('las piezas miden 48 o más y una traducción larga no se sale', async ({ page }) => {
  // Tan estrecho que la traducción larga tiene que partirse.
  await page.setViewportSize({ width: 260, height: 640 });
  await page.goto(LAMINA);
  expect(await pequenas(page)).toEqual([]);
  expect(await seSale(page)).toBe(false);
});

test('avisan al tocarlas y apagadas no hacen nada', async ({ page }) => {
  await page.goto(LAMINA);
  const van = page.getByRole('status');
  for (const [i, nombre] of ['Principal', 'Secundario', 'Nota', 'Casi. Tocar para cambiar', 'casa casa'].entries()) {
    await page.getByRole('button', { name: nombre, exact: true }).click();
    await expect(van).toHaveText(String(i + 1));
  }
  for (const nombre of ['Principal apagado', 'Secundario apagado', 'Cerrar apagado']) {
    await page.getByRole('button', { name: nombre }).click({ force: true });
  }
  await expect(van).toHaveText('5');
});

test('las estrellas se distinguen sin color y lo dicen', async ({ page }) => {
  await page.goto(LAMINA);
  const formas = await page.locator('button.puntos:enabled').evaluateAll((l) => l.map((e) => ({
    dice: e.ariaLabel?.split('.')[0],
    forma: `${String(e.querySelectorAll('.llena').length)} ${getComputedStyle(e.querySelector('i') ?? e).borderTopStyle}`,
  })));
  expect(formas).toEqual([
    { dice: 'Sin ver', forma: '0 dotted' }, { dice: 'Ni idea', forma: '0 solid' },
    { dice: 'Me suena', forma: '1 solid' }, { dice: 'Casi', forma: '2 solid' }, { dice: 'Me la sé', forma: '3 solid' },
  ]);
  await expect(page.getByRole('img', { name: 'Casi' })).toBeVisible();
});

test('el panel se cierra con la equis y tocando fuera, dentro no', async ({ page }) => {
  await page.goto(LAMINA);
  const panel = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Abrir panel', exact: true }).click();
  await panel.getByText('Una caja').click();
  await expect(panel).toBeVisible();
  await panel.getByRole('button', { name: 'Cerrar' }).click();
  await expect(panel).toBeHidden();
  await page.getByRole('button', { name: 'Abrir panel vacío' }).click();
  await expect(panel).toBeVisible();
  await page.mouse.click(100, 20);
  await expect(panel).toBeHidden();
});

test('el panel tarda menos de 200 ms, y nada si el móvil pide menos movimiento', async ({ page }) => {
  await page.goto(LAMINA);
  await page.getByRole('button', { name: 'Abrir panel', exact: true }).click();
  const tarda = () => page.getByRole('dialog').evaluate((e) => [getComputedStyle(e).animationName, parseFloat(getComputedStyle(e).animationDuration)]);
  const [nombre, segundos] = await tarda();
  expect(nombre).toBe('sube');
  expect(segundos).toBeLessThan(0.2);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect((await tarda())[0]).toBe('none');
});

test('en la app todo lo que se toca mide 48 o más', async ({ page }) => {
  await page.goto('./');
  for (const pantalla of ['Inicio', 'Ajustes', 'Libro']) {
    await page.getByRole('button', { name: pantalla, exact: true }).click();
    await expect(page.getByRole('button', { name: pantalla, exact: true })).toHaveAttribute('aria-current', 'page');
    expect(await pequenas(page), pantalla).toEqual([]);
    expect(await seSale(page), pantalla).toBe(false);
  }
  await page.getByRole('searchbox').fill('noite');
  await page.getByRole('button', { name: /noite/ }).first().click();
  expect(await pequenas(page), 'ficha').toEqual([]);
});

test('la nota lleva su pantalla, y sin guardar no se pierde lo escrito', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Libro' }).click();
  const icono = page.getByRole('button', { name: 'Apuntar una nota' });
  await icono.click();
  await page.getByPlaceholder('Nota para Claude').fill('a medias');
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click();
  await icono.click();
  await expect(page.getByPlaceholder('Nota para Claude')).toHaveValue('a medias');
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click();
  await anotar(page, 'desde el libro');
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(importar(await bajarCopia(page)).notas).toMatchObject([{ pantalla: 'libro', texto: 'desde el libro' }]);
});
