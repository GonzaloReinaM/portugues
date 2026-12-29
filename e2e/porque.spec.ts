import { expect } from '@playwright/test';
import { crearTextos } from '../src/core/textos';
import type { Contenido } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };
import { abrirTexto, boton, pocoContraste, test } from './comun';

const curso = generado as Contenido;
const textos = crearTextos(curso).filter((x) => x.tipo === 'texto');

test('al leer, cada párrafo cuenta por qué va así, y un bloque se ve y se toca como una pieza', async ({ page }) => {
  const texto = textos.find((x) => x.nivel === 1 && x.frases.some((f) => f.pt.includes('de manhã')));
  const parrafo = page.locator('.parrafo').filter({ hasText: 'de manhã' });
  await abrirTexto(page, texto?.titulo);
  await parrafo.getByRole('button', { name: 'Por qué' }).click();
  await expect(parrafo.locator('.caja').filter({ hasText: 'de manhã = por la mañana' })).toContainText('En español va por la');
  expect(await pocoContraste(page)).toEqual([]);
  await parrafo.getByRole('button', { name: 'Por qué' }).click();
  await expect(parrafo.locator('.caja').first()).toBeHidden();
  await parrafo.locator('.bloque').filter({ hasText: 'de manhã' }).getByRole('button', { name: 'manhã' }).click();
  const panel = page.getByRole('dialog');
  await panel.getByRole('button', { name: 'Ver de manhã' }).click();
  await expect(panel.getByRole('heading', { level: 1 })).toHaveText('de manhã');
});

test('al traducir una frase, lo fallado sale con su porqué y lo demás plegado', async ({ page }) => {
  const texto = textos.find((x) => x.nivel === 1);
  await abrirTexto(page, texto?.titulo, 'traducir');
  await page.locator('textarea').fill('xx');
  await boton(page, 'Comprobar').click();
  const cajas = page.getByRole('status').locator('.caja');
  await expect(cajas.first()).toBeVisible();
  expect(await cajas.count()).toBeLessThanOrEqual(3);
  expect(await pocoContraste(page)).toEqual([]);
});

test('los bloques se practican desde el Libro: se enseñan y al fallar dicen por qué', async ({ page }) => {
  await page.goto('./');
  await boton(page, 'Libro').click();
  await boton(page, 'Bloques').click();
  await expect(page.locator('.fila').first()).toContainText('ter que');
  await page.locator('.fila').first().locator('.abre').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Practicar', exact: true }).click();
  await expect(page.locator('h1')).toHaveText('ter que');
});
