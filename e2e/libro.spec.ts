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
  await expect(page.getByText('tiene 0 respuestas, 1 notas y 0 palabras con estrellas.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Sustituir' }).click();
  await expect(page.getByText('Copia recuperada')).toBeVisible();
  // Un segundo toque borraría lo nuevo, así que el botón desaparece.
  await expect(page.getByRole('button', { name: 'Sustituir' })).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('una copia recuperada en un navegador limpio deja todo igual', async ({ page, browser }) => {
  async function bajar(p: typeof page): Promise<string> {
    await p.getByRole('button', { name: 'Ajustes' }).click();
    const bajada = p.waitForEvent('download');
    await p.getByRole('button', { name: 'Descargar mis respuestas' }).click();
    return readFileSync(await (await bajada).path(), 'utf8');
  }
  const registros = (texto: string) => texto.trim().split('\n').slice(1);

  await page.goto('./');
  await page.getByPlaceholder('Nota para Claude').fill('viaja en la copia');
  await page.getByRole('button', { name: 'Guardar nota' }).click();
  await expect(page.getByText('Nota guardada')).toBeVisible();
  const copia = await bajar(page);

  const limpio = await (await browser.newContext()).newPage();
  await limpio.goto(page.url());
  await limpio.getByRole('button', { name: 'Ajustes' }).click();
  await limpio.locator('input[type=file]').setInputFiles({ name: 'copia.txt', mimeType: 'text/plain', buffer: Buffer.from(copia) });
  await expect(limpio.getByText('En el móvil hay 0 respuestas, 0 notas', { exact: false })).toBeVisible();
  await limpio.getByRole('button', { name: 'Sustituir' }).click();
  await expect(limpio.getByText('Copia recuperada')).toBeVisible();
  expect(registros(await bajar(limpio))).toEqual(registros(copia));
});
