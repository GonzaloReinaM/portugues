import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('busco, toco una palabra, hago copia y la recupero', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  await page.goto('./');

  await page.getByRole('button', { name: 'Libro' }).click();
  await page.getByRole('searchbox').fill('corazon');
  await page.getByRole('button', { name: /coração/ }).click();
  const ficha = page.getByRole('dialog');
  await expect(ficha.getByText('Norma -ón → -ão')).toBeVisible();
  await expect(ficha.getByText('Meu coração bate forte.')).toBeVisible();
  await ficha.getByRole('button', { name: 'Você' }).click();
  await expect(ficha.getByRole('heading', { name: 'você' })).toBeVisible();
  await ficha.getByRole('button', { name: 'Cerrar' }).click();

  await page.getByPlaceholder('Nota para Claude').fill('antes de la copia');
  await page.getByRole('button', { name: 'Guardar nota' }).click();
  await expect(page.getByText('Nota guardada')).toBeVisible();
  await page.getByRole('button', { name: 'Ajustes' }).click();
  const bajada = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar mis respuestas' }).click();
  const ruta = await (await bajada).path();
  await expect(page.getByText(/Última copia/)).toBeVisible();

  await page.locator('input[type=file]').setInputFiles({ name: 'copia.txt', mimeType: 'text/plain', buffer: readFileSync(ruta) });
  await expect(page.getByText('La copia tiene 0 respuestas y 1 notas.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Sustituir' }).click();
  await expect(page.getByText('Copia recuperada')).toBeVisible();
  expect(errores).toEqual([]);
});
