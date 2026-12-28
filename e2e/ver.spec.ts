import { expect } from '@playwright/test';
import { LLENO } from '../src/core/datos-de-prueba';
import { exportar } from '../src/core/exportar';
import { importar } from '../src/core/importar';
import type { Estado } from '../src/core/tipos';
import { bajarCopia, elegirCopia, practicar, sustituir, test } from './comun';

test('una palabra nueva se enseña con su frase, y la pregunta viene después', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 760 });
  await page.goto('./');
  await practicar(page);
  const seguir = page.getByRole('button', { name: 'Seguir' });
  await expect(page.getByText('Palabra nueva')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'oi' })).toBeVisible();
  await expect(page.getByText('hola', { exact: true })).toBeVisible();
  await expect(page.locator('.caja')).toHaveCount(1);
  await expect(page.getByText('Quedan 10')).toBeVisible();

  // Con un doble toque no se salta la que viene. Con Intro también se sigue.
  await seguir.click();
  await page.waitForTimeout(150);
  await seguir.click({ force: true });
  await expect(page.getByRole('heading', { name: 'obrigado' })).toBeVisible();
  await expect(seguir).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'eu' })).toBeVisible();
  await seguir.click();
  await expect(page.getByRole('heading', { name: 'hola' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Escribe en portugués' })).toBeFocused();
  await expect(page.getByText('Quedan 10')).toBeVisible();

  const { respuestas, estados } = importar(await bajarCopia(page));
  expect({ respuestas, estados }).toEqual({ respuestas: [], estados: [] });
});

test('la que ya tiene estrellas se pregunta directamente', async ({ page }) => {
  const oi: Estado = { id: 'w0191', estrellas: 0, aMano: false, aciertoEnFrase: false };
  await page.goto('./');
  await elegirCopia(page, exportar({ ...LLENO, tandas: [], marcas: [], estados: [oi] }, '0.0.0', '2027-01-05T10:00:00.000Z'));
  await sustituir(page);
  await practicar(page);
  // Antes se enseñan las nuevas que vienen enseguida, pero *oi* no.
  await expect(page.getByRole('heading', { name: 'obrigado' })).toBeVisible();
  while (await page.getByText('Palabra nueva').isVisible()) {
    await expect(page.getByRole('heading', { name: 'oi', exact: true })).toHaveCount(0);
    const antes = await page.locator('h1').textContent();
    await page.getByRole('button', { name: 'Seguir' }).click();
    await expect(page.locator('h1')).not.toHaveText(antes ?? '');
  }
  await expect(page.getByRole('heading', { name: 'hola' })).toBeVisible();
});
