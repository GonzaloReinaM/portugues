import { expect, type Page } from '@playwright/test';
import { importar } from '../src/core/importar';
import { traduccion } from '../src/core/texto';
import type { Contenido } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };
import { bajarCopia, hastaLaPregunta, pocoContraste, test } from './comun';

const { palabras } = generado as Contenido;
const boton = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
const campo = (page: Page) => page.getByRole('textbox', { name: 'Escribe en portugués' });
const falladas = (page: Page) => page.locator('.fila .fuerte').allTextContents();

async function contestar(page: Page, escribe: string): Promise<void> {
  await campo(page).fill(escribe);
  await expect(boton(page, 'Comprobar')).toBeEnabled();
  await campo(page).press('Enter');
  await expect(boton(page, 'Siguiente')).toBeEnabled();
}

/** Contesta hasta el final. Las que se digan, mal. Devuelve lo preguntado, en su orden. */
async function contestarTodo(page: Page, mal: number[]): Promise<string[]> {
  const salen: string[] = [];
  const fin = page.getByRole('heading', { name: 'Hecho' });
  do {
    await hastaLaPregunta(page);
    const es = await page.locator('h1').textContent();
    const p = palabras.find((x) => traduccion(x) === es && !salen.includes(x.pt));
    if (!p) throw new Error(`no se sabe qué pide «${String(es)}»`);
    await contestar(page, mal.includes(salen.length) ? 'xyz' : p.pt);
    salen.push(p.pt);
    await boton(page, 'Siguiente').click();
    await expect(fin.or(boton(page, 'Comprobar')).or(boton(page, 'Seguir'))).toBeVisible();
  } while (!(await fin.isVisible()));
  return salen;
}

test('una tanda entera sin red, con fallos, repasarlos y lo que queda en la copia', async ({ page, context }) => {
  test.slow();
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await boton(page, 'Ejercicios').click();

  const salen = await contestarTodo(page, [1, 4, 8]);
  expect(salen).toHaveLength(10);
  const mal = salen.filter((_, i) => [1, 4, 8].includes(i));
  expect((await falladas(page)).toSorted()).toEqual(mal.toSorted());
  await expect(page.getByText('%')).toHaveCount(0);

  // Repasar pregunta solo esas, y acertarlas no sube estrellas hoy.
  await boton(page, 'Repasar estas').click();
  expect((await contestarTodo(page, [])).toSorted()).toEqual(mal.toSorted());
  expect(await falladas(page)).toEqual([]);
  await expect(boton(page, 'Repasar estas')).toHaveCount(0);
  await expect(boton(page, 'Volver al inicio')).toBeEnabled();
  await boton(page, 'Volver al inicio').click();
  await expect(page.getByRole('heading', { name: 'Estado' })).toBeVisible();

  const { respuestas, estados, tandas } = importar(await bajarCopia(page));
  expect(respuestas).toHaveLength(13);
  const estrellas = new Map(estados.map((e) => [e.id, e.estrellas]));
  expect(salen.map((pt) => estrellas.get(palabras.find((p) => p.pt === pt)?.id ?? ''))).toEqual(salen.map((pt) => (mal.includes(pt) ? 0 : 1)));
  expect(tandas.map((x) => [x.cola.length, x.falladas.length, x.fin !== undefined, x.fase]).toSorted()).toEqual([[10, 3, true, undefined], [3, 0, true, 'repaso']]);

  // Otra tanda no repite lo que acaba de salir.
  await boton(page, 'Ejercicios').click();
  await hastaLaPregunta(page);
  await expect(page.getByText('Quedan 10')).toBeVisible();
  expect(salen.map((pt) => traduccion(palabras.find((p) => p.pt === pt) ?? { es: [] }))).not.toContain(await page.locator('h1').textContent());
});

const LAMINA = 'http://localhost:4174/portugues/e2e/piezas/pregunta.html?';

test('lo dado por bueno no sale, y las estrellas de la lista se cambian y se guardan', async ({ page }) => {
  await page.goto(`${LAMINA}${encodeURIComponent('coração,copo,noite')}`);
  for (const vale of [false, true, false]) {
    await contestar(page, 'xyz');
    if (vale) {
      await boton(page, 'También vale').click();
      await expect(boton(page, 'Deshacer')).toBeVisible();
    }
    await boton(page, 'Siguiente').click();
  }
  await expect(page.getByRole('heading', { name: 'Hecho' })).toBeVisible();
  await expect(page.locator('.fila')).toHaveCount(2);

  const primera = page.locator('.fila').first();
  await expect(primera.locator('.puntos')).toHaveAccessibleName(/^Ni idea/);
  for (const dice of [/^Me suena/, /^Casi/]) {
    await primera.locator('.puntos').click();
    await expect(primera.locator('.puntos')).toHaveAccessibleName(dice);
  }
  // Dos toques seguidos, antes de que acabe de guardar, suben solo una.
  await primera.locator('.puntos').evaluate((b: HTMLElement) => { b.click(); b.click(); });
  await expect(primera.locator('.puntos')).toHaveAccessibleName(/^Me la sé/);
  const estados = await page.evaluate(async () => {
    const base = await new Promise<IDBDatabase>((bien) => { const p = indexedDB.open('portugues'); p.onsuccess = () => { bien(p.result); }; });
    const pedido = base.transaction('estados').objectStore('estados').getAll();
    await new Promise((bien) => { pedido.onsuccess = bien; });
    return pedido.result as { estrellas: number; aMano: boolean }[];
  });
  expect(estados.filter((e) => e.aMano)).toMatchObject([{ estrellas: 3 }]);
  await page.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new Error('sin sitio'); }; });
  await primera.locator('.puntos').click();
  await expect(page.getByText('sin sitio')).toBeVisible();
  await expect(primera.locator('.puntos')).toHaveAccessibleName(/^Me la sé/);
});

test('con todo fallado los botones se ven sin bajar', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 730 });
  await page.goto(`${LAMINA}${encodeURIComponent(palabras.slice(0, 10).map((p) => p.pt).join(','))}#fin=1`);
  await expect(page.locator('.fila')).toHaveCount(10);
  const barra = await page.locator('nav').boundingBox();
  for (const nombre of ['Repasar estas', 'Otra tanda', 'Volver al inicio']) {
    const caja = await boton(page, nombre).boundingBox();
    if (!barra || !caja) throw new Error('falta algo');
    expect(caja.y + caja.height).toBeLessThanOrEqual(barra.y);
    expect(caja.height).toBeGreaterThanOrEqual(48);
  }
  // La última fila no se queda tapada al bajar.
  await page.evaluate(() => { scrollTo(0, document.body.scrollHeight); });
  const ultima = await page.locator('.fila').last().boundingBox();
  const primero = await boton(page, 'Repasar estas').boundingBox();
  if (!ultima || !primero) throw new Error('falta algo');
  expect(ultima.y + ultima.height).toBeLessThanOrEqual(primero.y);
  await expect(boton(page, 'Volver al inicio')).toBeEnabled();
  expect(await pocoContraste(page)).toEqual([]);
});
