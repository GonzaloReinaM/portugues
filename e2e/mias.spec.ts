import { expect } from '@playwright/test';
import { crearTextos } from '../src/core/textos';
import type { Contenido } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };
import { bajarCopia, boton, pocoContraste, responder, test } from './comun';

const curso = generado as Contenido;
const textos = crearTextos(curso);

test('guardo una palabra que no es del curso, la practico, y la quito desde el Libro', async ({ page }) => {
  const texto = textos.find((x) => x.tipo === 'texto' && x.nivel === 3 && x.tema === 'Viajes');
  const [glosada = '', dice = ''] = Object.entries(texto?.glosas ?? {}).find(([pt]) => texto?.frases.some((f) => f.entera.trozos.some((x) => x.glosa && x.texto === pt))) ?? [];
  await page.goto('./');
  await boton(page, 'Textos').click();
  await boton(page, 'Difícil').click();
  await page.getByRole('combobox', { name: 'Tema' }).selectOption('Viajes');
  await page.locator('.fila .abre').click();
  await page.locator('.leyendo').getByRole('button', { name: glosada, exact: true }).first().click();
  const panel = page.getByRole('dialog');
  await expect(panel).toContainText(dice);
  await boton(page, 'Guardar para practicarla').click();
  await expect(panel.locator('.puntos')).toHaveAttribute('data-estrellas', '0');
  await page.keyboard.press('Escape');
  await boton(page, 'Salir').click();
  // Está con las mías, y no cuenta en los contadores del curso.
  await expect(page.locator('.contador').filter({ hasText: 'Sin ver' })).toContainText(String(curso.palabras.length));
  await boton(page, 'Libro').click();
  await page.locator('summary').filter({ hasText: 'Mías, 1' }).click();
  await page.locator('details .abre').click();
  expect(await pocoContraste(page)).toEqual([]);
  await boton(page, 'Practicar').click();
  // Sin estrellas, primero se elige entre cuatro.
  await boton(page, dice).click();
  await boton(page, 'Siguiente').click();
  await responder(page, glosada);
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await expect(page.locator('.pregunta .puntos')).toHaveAttribute('data-estrellas', '1');
  await boton(page, 'Salir').click();
  await boton(page, 'Libro').click();
  await page.locator('summary').filter({ hasText: 'Mías, 1' }).click();
  await page.locator('details .abre').click();
  await boton(page, 'Quitar de las mías').click();
  await expect(boton(page, 'Guardar para practicarla')).toBeVisible();
  await panel.getByRole('button', { name: 'Cerrar' }).click();
  expect((await bajarCopia(page)).includes('"estrellas"')).toBe(false);
});

test('en un párrafo con una palabra mal, solo esa sale señalada en lo mío', async ({ page }) => {
  const texto = textos.find((x) => x.tipo === 'texto' && (x.frases[0]?.pt.length ?? 0) > 80);
  const buena = texto?.frases[0]?.pt ?? '';
  const mala = buena.replace(/\p{L}{5,}/u, 'xxxxx');
  await page.goto('./');
  await boton(page, 'Textos').click();
  await page.locator('.fila').filter({ hasText: texto?.titulo ?? '' }).getByRole('button', { name: 'Traducir' }).click();
  await responder(page, mala);
  await expect(page.locator('.pregunta .falla')).toHaveText(['xxxxx']);
  await expect(page.locator('.pregunta p.gris').first()).toHaveText(mala);
});
