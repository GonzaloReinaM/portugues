import { expect } from '@playwright/test';
import { abrirSinRed, anotar, bajarCopia, elegirCopia, pocoContraste, sustituir, test } from './comun';

test('busco, toco una palabra, hago copia y la recupero', async ({ page }) => {
  await page.goto('./');

  await page.getByRole('button', { name: 'Libro' }).click();
  await page.getByRole('searchbox').fill('corazon');
  await page.getByRole('button', { name: /coração/ }).click();
  const ficha = page.getByRole('dialog');
  await expect(ficha.getByText('-ón → -ão')).toBeVisible();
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

test('sin red busco una que no está en el curso, y sale marcada como sin revisar', async ({ page }) => {
  await abrirSinRed(page);
  await page.getByRole('button', { name: 'Libro' }).click();
  await page.getByRole('searchbox').fill('cuchara');
  await expect(page.getByRole('heading', { name: 'Diccionario' })).toBeVisible();
  await expect(page.getByText('No están en el curso y nadie las ha revisado')).toBeVisible();
  await expect(page.getByRole('listitem').first()).toContainText('colher');
  // También lo que se escribe tiene que verse.
  expect(await pocoContraste(page)).toEqual([]);
  // Las del curso van antes, también con una forma en español.
  await page.getByRole('searchbox').fill('tengo');
  await expect(page.getByRole('listitem').first()).toContainText('ter');
  // Varias palabras seguidas se buscan también en las frases del curso.
  await page.getByRole('searchbox').fill('tengo hambre');
  await expect(page.getByRole('heading', { name: 'En frases del curso' })).toBeVisible();
  await expect(page.getByText('Tengo hambre, ¿vamos a comer?')).toBeVisible();
  await page.getByRole('searchbox').fill('xyzxyz');
  await expect(page.getByText('No aparece')).toBeVisible();
  await page.getByRole('searchbox').fill('ca');
  await expect(page.getByText('Hay más. Escribe más letras.')).toBeVisible();
});
