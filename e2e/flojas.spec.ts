import { expect, type Locator, type Page } from '@playwright/test';
import { crearEnteras } from '../src/core/frases';
import type { Contenido, Estado } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };
import { abrirSinRed, bajarCopia, boton, campo, conProgreso, responder, test } from './comun';

const curso = generado as Contenido;
const de = (pt: string): string => curso.palabras.find((p) => p.pt === pt)?.id ?? '';
const estado = (id: string, estrellas: Estado['estrellas']): Estado => ({ id, estrellas, aMano: true, aciertoEnFrase: false, vistaEl: '2027-01-01T10:00:00.000Z' });
const guardado = (copia: string, id: string): Estado | undefined => copia.split('\n').filter((l) => l.includes('"estrellas"')).map((l) => JSON.parse(l) as Estado).find((e) => e.id === id);

async function acabarBien(page: Page): Promise<void> {
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await boton(page, 'Siguiente').click();
  await expect(page.getByRole('heading', { name: 'Hecho' })).toBeVisible();
}

async function fichaDeFesta(page: Page): Promise<Locator> {
  await boton(page, 'Libro').click();
  await page.getByRole('searchbox').fill('fiesta');
  await page.locator('button.abre').first().click();
  return page.getByRole('dialog');
}

test('una de cero sale en test y después escrita, y si salgo sigo donde iba', async ({ page }) => {
  await conProgreso(page, [estado(de('festa'), 0)]);
  await boton(page, 'Repasar flojas').click();
  await expect(page.getByRole('heading', { name: 'festa' })).toBeVisible();
  await boton(page, 'Salir').click();
  await page.getByRole('button', { name: /Seguir donde ibas/ }).click();
  await expect(page.getByText('Quedan 2')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'festa' })).toBeVisible();
  await boton(page, 'fiesta').click();
  await boton(page, 'Siguiente').click();
  await expect(page.getByRole('heading', { name: 'fiesta' })).toBeVisible();
  await boton(page, 'Salir').click();
  await page.getByRole('button', { name: /Seguir donde ibas/ }).click();
  await expect(page.getByText('Queda 1')).toBeVisible();
  await responder(page, 'festa');
  await acabarBien(page);
  // El test no contó: ha subido una sola, al escribirla.
  const copia = await bajarCopia(page);
  expect(guardado(copia, de('festa'))?.estrellas).toBe(1);
  // Cada respuesta queda en su ejercicio.
  const respuestas = copia.split('\n').filter((l) => l.includes('"escrito"')).map((l) => (JSON.parse(l) as { ejercicio: string }).ejercicio);
  expect(respuestas.toSorted()).toEqual(['escribir', 'memorizar']);
});

test('fallada en el test, al terminar se repasa escribiendo', async ({ page }) => {
  await conProgreso(page, [estado(de('festa'), 0)]);
  await boton(page, 'Repasar flojas').click();
  await page.locator('.opciones button').filter({ hasNotText: /^fiesta$/ }).first().click();
  await boton(page, 'Siguiente').click();
  await responder(page, 'festa');
  await boton(page, 'Siguiente').click();
  // El test fallado vuelve.
  await boton(page, 'fiesta').click();
  await boton(page, 'Siguiente').click();
  await expect(page.getByRole('heading', { name: 'Hecho' })).toBeVisible();
  await expect(page.locator('.fila')).toHaveCount(1);
  await boton(page, 'Repasar estas').click();
  await expect(campo(page)).toBeVisible();
  await expect(page.getByText('Queda 1')).toBeVisible();
});

test('marco una en amarillo en el Libro y la repaso en el momento, sin red', async ({ page }) => {
  await abrirSinRed(page);
  const ficha = await fichaDeFesta(page);
  const estrellas = ficha.getByRole('button', { name: /Tocar para cambiar/ });
  await estrellas.click();
  await expect(estrellas).toHaveAccessibleName(/Ni idea/);
  await estrellas.click();
  await expect(estrellas).toHaveAccessibleName(/Me suena/);
  await boton(page, 'Cerrar').click();
  await boton(page, 'Inicio').click();
  await boton(page, 'Repasar flojas').click();
  await expect(page.getByText('Queda 1')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'fiesta' })).toBeVisible();
  await expect(campo(page)).toBeVisible();
});

test('una página de gramática se practica desde ella', async ({ page }) => {
  await page.goto('./');
  await boton(page, 'Libro').click();
  await boton(page, 'Gramática').click();
  const [pagina] = curso.gramatica.toReversed();
  await page.getByText(pagina?.titulo ?? '', { exact: true }).click();
  await boton(page, 'Practicar').click();
  // Sin ver, primero se enseña.
  await expect(page.locator('.ejercicio').getByRole('heading', { name: pagina?.titulo ?? '' })).toBeVisible();
});

test('con dos sale una frase entera que la lleva, y suben sus palabras', async ({ page }) => {
  await conProgreso(page, curso.palabras.map((p) => estado(p.id, p.id === de('festa') ? 2 : 3)));
  await boton(page, 'Repasar flojas').click();
  await expect(campo(page)).toBeVisible();
  const es = await page.locator('section h1').textContent();
  const [frase] = [...curso.ejemplos, ...curso.textos.flatMap((x) => x.frases)].filter((f) => f.es === es);
  expect(crearEnteras(curso)(frase?.pt ?? '')?.palabras.map((p) => p.id)).toContain(de('festa'));
  await responder(page, frase?.pt ?? '');
  await acabarBien(page);
  expect(guardado(await bajarCopia(page), de('festa'))?.aciertoEnFrase).toBe(true);
});

test('una verde se practica desde su ficha, y en medio del ejercicio la ficha no lo ofrece', async ({ page }) => {
  await conProgreso(page, curso.palabras.map((p) => estado(p.id, 3)));
  const ficha = await fichaDeFesta(page);
  await ficha.getByRole('button', { name: 'Practicar' }).click();
  await expect(ficha).toBeHidden();
  await expect(page.getByText('Queda 1')).toBeVisible();
  await expect(campo(page)).toBeVisible();
  const es = await page.locator('section h1').textContent();
  expect([...curso.ejemplos, ...curso.textos.flatMap((x) => x.frases)].map((f) => f.es)).toContain(es);
  await responder(page, 'casa');
  await page.locator('.ejercicio button.palabra').filter({ hasText: /^festa$/i }).first().click();
  await ficha.getByRole('button', { name: 'Ver su ficha' }).click();
  await expect(ficha.getByText('· punto')).toBeVisible();
  await expect(ficha.getByRole('button', { name: 'Practicar' })).toHaveCount(0);
});
