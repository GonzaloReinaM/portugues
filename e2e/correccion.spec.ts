import { expect, type Page } from '@playwright/test';
import type { Contenido } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };
import { pocoContraste, test } from './comun';

const { palabras, ejemplos, normas } = generado as Contenido;
const boton = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const campo = (page: Page) => page.getByRole('textbox');
const marcas = (page: Page, clase: string) => page.locator(clase).allTextContents().then((l) => l.join(''));

async function abrir(page: Page, ...pide: string[]): Promise<void> {
  await page.goto(`http://localhost:4174/portugues/e2e/piezas/pregunta.html?${encodeURIComponent(pide.join(','))}`);
}
async function contestar(page: Page, escribe: string): Promise<void> {
  await campo(page).fill(escribe);
  await boton(page, 'Comprobar').tap();
  await expect(boton(page, 'Siguiente')).toBeEnabled();
}

test('mal escrita: la letra marcada, la buena, la norma y una frase', async ({ page }) => {
  await abrir(page, 'coração');
  await contestar(page, 'corazao');
  await expect(page.locator('.etiqueta')).toHaveText('Mal escrita');
  await expect(page.getByText('corazao', { exact: true })).toBeVisible();
  expect(await marcas(page, '.falla')).toBe('z');
  expect(await marcas(page, '.buena')).toBe('ç');
  // Sin color también se distingue.
  for (const clase of ['.falla', '.buena']) await expect(page.locator(clase)).toHaveCSS('text-decoration-line', 'underline');
  await expect(page.getByText('-ón → -ão')).toBeVisible();
  await expect(page.locator('.caja')).toHaveCount(2);
  // Tocar la buena abre su ficha.
  await boton(page, 'coração').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('otra palabra: dice cuál es y qué significa, y lo que no hay no deja hueco', async ({ page }) => {
  await abrir(page, 'copo');
  await contestar(page, 'corpo');
  await expect(page.getByText('Es otra palabra')).toBeVisible();
  await expect(page.getByText('corpo significa cuerpo')).toBeVisible();
  await expect(boton(page, 'copo').first()).toBeVisible();
  const vacias = await page.locator('form p, form div').evaluateAll((l) => l.filter((e) => e.checkVisibility() && !e.textContent.trim()).length);
  expect(vacias).toBe(0);
});

test('solo una tilde es acierto, con la tilde marcada', async ({ page }) => {
  await abrir(page, 'família');
  await contestar(page, 'familia');
  await expect(page.getByText('Bien, mira la tilde')).toBeVisible();
  expect(await marcas(page, '.falla')).toBe('i');
  expect(await marcas(page, '.buena')).toBe('í');
  await expect(page.locator('.caja')).toHaveCount(0);
});

test('otra que también vale es acierto y salen las dos', async ({ page }) => {
  await abrir(page, 'oi');
  await contestar(page, 'olá');
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await expect(boton(page, 'oi')).toBeVisible();
  await expect(page.getByText('También vale olá')).toBeVisible();
});

test('en un acierto el teclado sigue y en un fallo se cierra', async ({ page }) => {
  await abrir(page, 'noite', 'copo');
  await contestar(page, 'noite');
  await expect(campo(page)).toBeFocused();
  await boton(page, 'Siguiente').tap();
  await expect(page.getByRole('heading', { name: 'vaso' })).toBeVisible();
  await expect(campo(page)).toBeFocused();
  await expect(campo(page)).toHaveValue('');
  await contestar(page, 'xyz');
  await expect(campo(page)).toHaveCount(0);
});

test('Siguiente se ve sin bajar, también con la frase y la norma más largas', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 730 });
  const primera = (id: string) => ejemplos.find((e) => e.palabra === id);
  // Lo que ocupa una palabra: su frase, sus normas y la propia palabra.
  const ocupa = (p: (typeof palabras)[number]) => {
    const frase = primera(p.id);
    return p.pt.length + (frase ? frase.pt.length + frase.es.length : 0)
      + normas.filter((n) => p.norma.includes(n.regla)).reduce((suma, n) => suma + n.explicacion.length + 40, 0);
  };
  const largas = palabras.toSorted((a, b) => ocupa(b) - ocupa(a)).slice(0, 2);
  const fraseLarga = palabras.toSorted((a, b) => (primera(b.id)?.pt.length ?? 0) - (primera(a.id)?.pt.length ?? 0)).slice(0, 1);
  for (const { pt } of [...largas, ...fraseLarga]) {
    await abrir(page, pt);
    await contestar(page, 'corpo');
    const [siguiente, ultima, barra] = await Promise.all([boton(page, 'Siguiente'), page.locator('.arreglos'), page.locator('nav')].map((l) => l.boundingBox()));
    if (!siguiente || !ultima || !barra) throw new Error('falta algo');
    expect(siguiente.y + siguiente.height, pt).toBeLessThanOrEqual(barra.y);
    expect(ultima.y + ultima.height, pt).toBeLessThanOrEqual(siguiente.y);
  }
});

test('con el teclado abierto, en un acierto se ven la buena y Siguiente', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 400 });
  await abrir(page, 'família');
  await contestar(page, 'familias');
  const barra = await page.locator('nav').boundingBox();
  const siguiente = await boton(page, 'Siguiente').boundingBox();
  const tambien = await page.getByText('También vale famílias').boundingBox();
  if (!barra || !siguiente || !tambien) throw new Error('falta algo');
  expect(siguiente.y + siguiente.height).toBeLessThanOrEqual(barra.y);
  expect(tambien.y + tambien.height).toBeLessThanOrEqual(siguiente.y);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`la corrección se lee en ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await abrir(page, 'coração', 'família');
    await contestar(page, 'x');
    expect(await pocoContraste(page)).toEqual([]);
    await boton(page, 'Siguiente').tap();
    await contestar(page, 'familiaa');
    expect(await pocoContraste(page)).toEqual([]);
  });
}
