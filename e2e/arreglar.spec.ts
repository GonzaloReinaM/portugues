import { expect, type Page } from '@playwright/test';
import type { Datos } from '../src/core/tipos';
import { pocoContraste, test } from './comun';

const boton = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const campo = (page: Page) => page.getByRole('textbox');
const motivo = (page: Page) => page.getByRole('combobox', { name: 'Motivo' });
const estrellas = (page: Page) => page.locator('button.puntos');

/** *coração* estaba en 2 y se contesta. */
async function contestar(page: Page, escribe: string, pide = 'coração'): Promise<void> {
  await page.goto('about:blank');
  await page.goto(`http://localhost:4174/portugues/e2e/piezas/pregunta.html?${encodeURIComponent(pide)}#estrellas=2`);
  await campo(page).fill(escribe);
  await boton(page, 'Comprobar').tap();
  await expect(boton(page, 'Siguiente')).toBeEnabled();
}

async function reescribir(page: Page, escribe: string): Promise<void> {
  await campo(page).fill(escribe);
  await expect(boton(page, 'Comprobar')).toBeEnabled();
  await boton(page, 'Comprobar').tap();
  await expect(boton(page, 'Siguiente')).toBeEnabled();
}

/** Lo guardado de verdad en la base. */
const guardado = (page: Page): Promise<Pick<Datos, 'respuestas' | 'estados' | 'marcas' | 'valen' | 'tandas'>> => page.evaluate(async () => {
  const pedir = <T>(p: IDBRequest<T>) => new Promise<T>((bien, mal) => {
    p.onsuccess = () => { bien(p.result); };
    p.onerror = () => { mal(new Error('no se lee')); };
  });
  const base = await pedir(indexedDB.open('portugues'));
  const tx = base.transaction(['respuestas', 'estados', 'marcas', 'valen', 'tandas']);
  const todo = Object.fromEntries(await Promise.all([...tx.objectStoreNames].map(async (n) => [n, await pedir(tx.objectStore(n).getAll())] as const)));
  base.close();
  return todo as never;
});
const resumen = async (page: Page) => {
  const { respuestas, estados, marcas, valen } = await guardado(page);
  return { cuantas: respuestas.length, resultado: respuestas[0]?.resultado, estrellas: estados[0]?.estrellas, motivo: marcas[0]?.motivo, valen: valen.length };
};

test('cada motivo cambia las estrellas desde lo que había antes, y es siempre la misma respuesta', async ({ page }) => {
  await contestar(page, 'corazao');
  await expect(motivo(page)).toHaveValue('mal-escrita');
  await expect(estrellas(page)).toHaveAccessibleName(/^Casi/);
  for (const [elige, dice, n] of [
    ['No la sabía', /^Ni idea/, 0], ['Me la sé, no me salió', /^Me suena/, 1], ['Puse otra palabra', /^Me suena/, 1], ['Mal escrita', /^Casi/, 2],
  ] as const) {
    await motivo(page).selectOption({ label: elige });
    await expect(motivo(page).locator('option:checked')).toHaveText(elige);
    await expect(estrellas(page)).toHaveAccessibleName(dice);
    expect(await resumen(page)).toMatchObject({ cuantas: 1, estrellas: n });
  }
  // A mano suben de una en una. Un motivo nuevo vuelve a proponer las suyas.
  await estrellas(page).tap();
  await expect(estrellas(page)).toHaveAccessibleName(/^Me la sé/);
  expect((await guardado(page)).estados).toMatchObject([{ estrellas: 3, aMano: true }]);
  await motivo(page).selectOption({ label: 'No la sabía' });
  await expect(estrellas(page)).toHaveAccessibleName(/^Ni idea/);
  expect((await guardado(page)).estados).toMatchObject([{ estrellas: 0, aMano: false }]);
});

test('sin motivo propuesto se elige, y en blanco no sale «también vale»', async ({ page }) => {
  await contestar(page, 'xyz');
  await expect(motivo(page).locator('option:checked')).toHaveText('Elige el motivo');
  await expect(boton(page, 'También vale')).toBeVisible();
  await expect(boton(page, 'Se me fue el dedo')).toHaveCount(0);
  await contestar(page, '');
  await expect(motivo(page)).toHaveValue('no-la-sabia');
  await expect(boton(page, 'También vale')).toHaveCount(0);
});

test('también vale es un acierto, se deshace y, si no, se recuerda', async ({ page }) => {
  await contestar(page, 'xyz');
  const corregida = await guardado(page);
  await boton(page, 'También vale').tap();
  await expect(page.getByText('También vale xyz')).toBeVisible();
  await expect(boton(page, 'Siguiente')).toBeFocused();
  expect(await resumen(page)).toEqual({ cuantas: 1, resultado: 'bien', estrellas: 2, motivo: undefined, valen: 1 });

  await boton(page, 'Deshacer').tap();
  await expect(page.getByText('No es esa')).toBeVisible();
  expect(await guardado(page)).toEqual(corregida);

  await boton(page, 'También vale').tap();
  await expect(boton(page, 'Deshacer')).toBeVisible();
  await contestar(page, 'xyz');
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await expect(page.getByText('También vale xyz')).toBeVisible();
  // Ya valía: no hay nada que deshacer.
  await expect(boton(page, 'Deshacer')).toHaveCount(0);
});

test('se me fue el dedo deja reescribirla una vez, y se guardan las dos', async ({ page }) => {
  await contestar(page, 'corazao');
  await boton(page, 'Se me fue el dedo').tap();
  await expect(campo(page)).toBeFocused();
  await expect(campo(page)).toHaveValue('');
  // La buena no se queda delante mientras se reescribe.
  await expect(boton(page, 'coração')).toHaveCount(0);
  // En blanco vuelve a la corrección sin gastar la vez.
  await expect(boton(page, 'Comprobar')).toBeEnabled();
  await boton(page, 'Comprobar').tap();
  await expect(boton(page, 'Siguiente')).toBeEnabled();
  await boton(page, 'Se me fue el dedo').tap();
  await campo(page).fill('coração');
  await expect(boton(page, 'Comprobar')).toBeEnabled();
  await boton(page, 'Comprobar').tap();
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  expect((await guardado(page)).respuestas).toMatchObject([{ escrito: 'corazao', reescrito: 'coração', resultado: 'bien' }]);
  expect(await resumen(page)).toMatchObject({ cuantas: 1, motivo: 'dedo' });
});

test('mal reescrita se queda como estaba y no deja otra vez', async ({ page }) => {
  await contestar(page, 'corazao');
  const antes = await guardado(page);
  await boton(page, 'Se me fue el dedo').tap();
  await campo(page).fill('corasao');
  await expect(boton(page, 'Comprobar')).toBeEnabled();
  await boton(page, 'Comprobar').tap();
  await expect(page.getByText('Mal escrita').first()).toBeVisible();
  await expect(page.getByText('corazao', { exact: true })).toBeVisible();
  await expect(boton(page, 'Se me fue el dedo')).toHaveCount(0);
  expect(await guardado(page)).toEqual({ ...antes, respuestas: antes.respuestas.map((r) => ({ ...r, reescrito: 'corasao' })) });
});

test('si el cambio no se guarda, lo dice y todo sigue como estaba', async ({ page }) => {
  await contestar(page, 'corazao');
  const antes = await guardado(page);
  await page.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new Error('sin sitio'); }; });
  await motivo(page).selectOption({ label: 'No la sabía' });
  await expect(page.getByText('No se ha podido guardar. sin sitio')).toBeVisible();
  await expect(motivo(page)).toHaveValue('mal-escrita');
  await expect(estrellas(page)).toHaveAccessibleName(/^Casi/);
  expect(await guardado(page)).toEqual(antes);
});

test('en un acierto cambiar las estrellas no cierra el teclado, y tras Siguiente ya no hay nada que cambiar', async ({ page }) => {
  await contestar(page, 'noite', 'noite,copo');
  await expect(motivo(page)).toHaveCount(0);
  await estrellas(page).tap();
  await expect(estrellas(page)).toHaveAccessibleName(/^Me la sé/);
  await expect(campo(page)).toBeFocused();
  await boton(page, 'Siguiente').tap();
  await expect(boton(page, 'Comprobar')).toBeVisible();
  await expect(estrellas(page)).toHaveCount(0);
});

test('todo cabe con Siguiente a la vista, se lee y se toca bien', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 730 });
  await contestar(page, 'corazao');
  expect(await pocoContraste(page)).toEqual([]);
  const abajo = await boton(page, 'Se me fue el dedo').boundingBox();
  const siguiente = await boton(page, 'Siguiente').boundingBox();
  if (!abajo || !siguiente) throw new Error('falta algo');
  expect(abajo.y + abajo.height).toBeLessThanOrEqual(siguiente.y);
  const bajos = await page.locator('form button:not(.palabra):not(.pedida), select').evaluateAll((l) => l.filter((e) => e.checkVisibility() && e.getBoundingClientRect().height < 48).length);
  expect(bajos).toBe(0);
});

test('tras reescribirla mal, «también vale» dice cuál es y recuerda esa', async ({ page }) => {
  await contestar(page, 'copp', 'copo');
  await boton(page, 'Se me fue el dedo').tap();
  await reescribir(page, 'vaso');
  await boton(page, 'También vale vaso').tap();
  await expect(boton(page, 'Deshacer')).toBeVisible();
  await expect(page.getByText('También vale vaso')).toBeVisible();
  expect((await guardado(page)).valen.map((v) => v.escrito)).toEqual(['vaso']);
  await contestar(page, 'copp', 'copo');
  await expect(page.locator('.etiqueta')).toHaveText('Mal escrita');
  // Lo que ya se dio por bueno vale también al reescribir.
  await boton(page, 'Se me fue el dedo').tap();
  await reescribir(page, 'vaso');
  await expect(page.locator('.etiqueta')).toHaveText('Bien');

  // Al deshacer sigue guardado lo reescrito, y no deja reescribir otra vez.
  await boton(page, 'Deshacer').tap();
  await expect(page.locator('.etiqueta')).toHaveText('Mal escrita');
  await expect(boton(page, 'Se me fue el dedo')).toHaveCount(0);
  expect((await guardado(page)).respuestas.map((r) => r.reescrito)).toEqual(['vaso', 'vaso']);
});

test('mientras guarda un cambio no admite otro', async ({ page }) => {
  await contestar(page, 'xyz');
  await page.evaluate(() => {
    const tocar = (texto: string) => { [...document.querySelectorAll('button')].find((b) => b.textContent === texto)?.click(); };
    document.querySelector<HTMLElement>('button.puntos')?.click();
    tocar('También vale');
  });
  await expect(estrellas(page)).toHaveAccessibleName(/^Casi/);
  await expect(boton(page, 'Siguiente')).toBeEnabled();
  expect(await resumen(page)).toMatchObject({ resultado: 'mal', estrellas: 2, valen: 0 });
});

test('las estrellas que pongo en su ficha se ven en la corrección y no se pierden', async ({ page }) => {
  await contestar(page, 'corazao');
  const estrellas = (p: Page) => p.locator('.ejercicio button.puntos');
  await expect(estrellas(page)).toHaveAccessibleName(/^Casi/);
  await page.locator('.pedida').click();
  const panel = page.getByRole('dialog');
  const suyas = panel.getByRole('button', { name: /Tocar para cambiar/ });
  await suyas.click();
  await expect(suyas).toHaveAccessibleName(/^Me la sé/);
  await panel.getByRole('button', { name: 'Cerrar' }).click();
  await expect(estrellas(page)).toHaveAccessibleName(/^Me la sé/);
  // Se sigue desde ahí: del verde se vuelve a empezar.
  await estrellas(page).tap();
  await expect(estrellas(page)).toHaveAccessibleName(/^Ni idea/);
  await page.locator('.pedida').click();
  await suyas.click();
  await expect(suyas).toHaveAccessibleName(/^Me suena/);
  await panel.getByRole('button', { name: 'Cerrar' }).click();
  await expect(estrellas(page)).toHaveAccessibleName(/^Me suena/);
  // Reescribirla bien no las cambia.
  await boton(page, 'Se me fue el dedo').click();
  await campo(page).fill('coração');
  await boton(page, 'Comprobar').click();
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await expect(estrellas(page)).toHaveAccessibleName(/^Me suena/);
  expect((await guardado(page)).estados).toMatchObject([{ estrellas: 1, aMano: true }]);
});
