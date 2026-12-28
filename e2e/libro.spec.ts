import { expect } from '@playwright/test';
import { anotar, bajarCopia, elegirCopia, sustituir, test } from './comun';

test('busco, toco una palabra, hago copia y la recupero', async ({ page }) => {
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

  await anotar(page, 'antes de la copia');
  const copia = await bajarCopia(page);
  await expect(page.getByText(/Última copia/)).toBeVisible();

  await elegirCopia(page, copia);
  await expect(page.getByText('tiene 0 respuestas, 1 notas y 0 palabras con estrellas.', { exact: false })).toBeVisible();
  await sustituir(page);
  // Un segundo toque borraría lo nuevo, así que el botón desaparece.
  await expect(page.getByRole('button', { name: 'Sustituir' })).toHaveCount(0);
});
