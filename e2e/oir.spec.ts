import { expect, type Page } from '@playwright/test';
import type { Contenido } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };
import { abrirSinRed, boton, conVoz, pocoContraste, test } from './comun';

const curso = generado as Contenido;
const dichas = (page: Page): Promise<string[]> => page.evaluate(() => (window as unknown as { dichas: string[] }).dichas);
const comoVa = async (page: Page): Promise<number> => Number((await page.locator('.cabecera').textContent())?.match(/\d+/)?.[0]);

test('escuchar: suena sola, elijo qué dice, la fallada vuelve y no cambia ninguna estrella', async ({ page }) => {
  await conVoz(page);
  await abrirSinRed(page);
  await boton(page, 'Escuchar').click();
  await expect(page.getByRole('heading', { name: '¿Qué dice?' })).toBeVisible();
  expect(await comoVa(page)).toBe(10);
  for (const bien of [false, true, true]) {
    const antes = await comoVa(page);
    const suena = (await dichas(page)).at(-1);
    const buena = curso.expresiones.find((e) => e.pt === suena);
    if (!buena) throw new Error(`no es una expresión: ${suena ?? ''}`);
    await expect(page.getByText(buena.pt, { exact: true })).toBeHidden();
    const opciones = page.locator('.opciones button');
    await expect(opciones).toHaveCount(4);
    await (bien ? opciones.filter({ hasText: new RegExp(`^${buena.es.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }) : opciones.filter({ hasNotText: buena.es }).first()).click();
    await expect(page.locator('.caja').getByText(buena.pt, { exact: true })).toBeVisible();
    expect(await pocoContraste(page)).toEqual([]);
    await boton(page, 'Siguiente').click();
    await expect(page.locator('.cabecera')).toContainText(String(bien ? antes - 1 : antes));
  }
  await boton(page, 'Salir').click();
  // Nada queda como visto.
  await expect(boton(page, 'Empezar')).toBeVisible();
});

test('expresiones: Ayuda la primera, y se practican eligiendo cómo se dice, hasta acabarlas', async ({ page }) => {
  await abrirSinRed(page);
  await boton(page, 'Expresiones').first().click();
  await expect(page.locator('summary').first()).toHaveText('Ayuda');
  await page.locator('summary').first().click();
  await page.locator('details[open]').getByRole('button', { name: 'Practicar', exact: true }).click();
  const suyas = curso.expresiones.filter((e) => e.tema === 'Ayuda');
  for (let n = suyas.length; n > 0; n -= 1) {
    const es = await page.locator('h1').textContent();
    const buena = suyas.find((e) => e.es === es);
    await page.locator('.opciones').getByRole('button', { name: buena?.pt ?? '', exact: true }).click();
    await boton(page, 'Siguiente').click();
  }
  await expect(page.getByText('Esto no cambia tus estrellas.')).toBeVisible();
  await boton(page, 'Volver al inicio').click();
  await expect(boton(page, 'Empezar')).toBeVisible();
});

test('un texto se oye entero, frase a frase, y se calla al tocar otra vez', async ({ page }) => {
  await conVoz(page);
  await abrirSinRed(page);
  await page.locator('.tarjeta').first().click();
  await boton(page, 'Escuchar todo').click();
  const suena = await dichas(page);
  expect(suena.length).toBeGreaterThan(4);
  const entero = curso.textos.map((x) => x.frases.map((f) => f.pt).join(' '));
  expect(entero).toContain(suena.join(' '));
  await boton(page, 'Escuchar todo').click();
  expect(await dichas(page)).toHaveLength(suena.length);
});
