import { expect } from '@playwright/test';
import { crearTextos } from '../src/core/textos';
import type { Contenido } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };
import { boton, pocoContraste, responder, test } from './comun';

const curso = generado as Contenido;
const pagina = curso.gramatica.find((g) => g.id === 'g23');
const suyos = curso.huecos.filter((h) => h.elemento === 'g23');

test('practico una página: salen cinco, cada una dice por qué, y sigo con todas las demás', async ({ page }) => {
  await page.goto('./');
  await boton(page, 'Libro').click();
  await boton(page, 'Gramática').click();
  await page.locator('summary').filter({ hasText: pagina?.titulo ?? '' }).click();
  await page.locator('details[open]').getByRole('button', { name: 'Practicar', exact: true }).click();
  await boton(page, 'Seguir').click();
  for (let i = 0; i < 5; i += 1) {
    const frase = await page.locator('.enunciado').innerText();
    const h = suyos.find((x) => frase.includes(x.es));
    await responder(page, h?.respuesta ?? '');
    await expect(page.locator('.porque')).toHaveText(h?.porque ?? '');
    if (!i) expect(await pocoContraste(page)).toEqual([]);
    await boton(page, 'Siguiente').click();
  }
  await boton(page, `Seguir con los otros ${suyos.length - 5}`).click();
  await expect(page.locator('.avance')).toContainText(String(suyos.length - 5));
});

test('tocar «no» en un texto dice de qué está hecha y lleva a su página', async ({ page }) => {
  const texto = crearTextos(curso).find((x) => x.tipo === 'texto' && x.nivel === 1 && x.frases.some((f) => / no /.test(f.pt)));
  await page.goto('./');
  await boton(page, 'Textos').click();
  await page.locator('.fila').filter({ hasText: texto?.titulo ?? '' }).locator('.abre').click();
  await page.locator('.leyendo').getByRole('button', { name: 'no', exact: true }).first().click();
  const panel = page.getByRole('dialog');
  await expect(panel.locator('.caja .fuerte').first()).toHaveText('No es em + o');
  expect(await pocoContraste(page)).toEqual([]);
  await panel.getByRole('button', { name: pagina?.titulo ?? '' }).click();
  await expect(panel).toContainText('na casa da Ana');
});
