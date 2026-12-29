import { expect } from '@playwright/test';
import { crearTextos } from '../src/core/textos';
import type { Contenido } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };
import { boton, pocoContraste, test } from './comun';

const texto = crearTextos(generado as Contenido).find((x) => x.tipo === 'texto' && x.nivel === 3 && x.frases.some((f) => / começou /.test(f.pt)));

test('al tocar un verbo en un texto se ve qué tiempo es, y en su ficha el presente va primero', async ({ page }) => {
  await page.goto('./');
  await boton(page, 'Textos').click();
  await boton(page, 'Difícil').click();
  await page.getByRole('combobox', { name: 'Tema' }).selectOption(texto?.tema ?? '');
  await page.locator('.fila').filter({ hasText: texto?.titulo ?? '' }).locator('.abre').click();
  await page.locator('.leyendo').getByRole('button', { name: 'começou', exact: true }).first().click();
  const panel = page.getByRole('dialog');
  await expect(panel).toContainText('começou: Pasado, hablé y he hablado, você, ele');
  await boton(page, 'Ver su ficha').click();
  await expect(panel.locator('.caja .fuerte').first()).toHaveText('Presente');
  await expect(panel).toContainText('começo');
  await panel.locator('summary').filter({ hasText: 'Los demás tiempos' }).click();
  await expect(panel).toContainText('começasse');
  await expect(panel).toContainText('começando');
  expect(await pocoContraste(page)).toEqual([]);
});
