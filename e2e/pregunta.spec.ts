import { appendFile, cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { importar } from '../src/core/importar';
import type { Contenido } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };
import { anotar, bajarCopia, darPorVistas, practicar, test } from './comun';
import { servir } from './servidor';

const campo = (page: Page) => page.getByRole('textbox', { name: 'Escribe en portugués' });
const boton = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const guardado = async (page: Page) => importar(await bajarCopia(page));
const respuestas = async (page: Page) => (await guardado(page)).respuestas;

/** Con lo que tarda un dedo entre uno y otro: ya ha guardado y ha cambiado el botón. */
async function dosToques(page: Page, x: number, y: number): Promise<void> {
  await page.mouse.click(x, y);
  await page.waitForTimeout(150);
  await page.mouse.click(x, y);
}

async function abrir(page: Page): Promise<void> {
  await page.goto('./');
  await darPorVistas(page);
  await practicar(page);
  await expect(boton(page, 'Comprobar')).toBeEnabled();
}

test('con el teclado abierto se ve todo, también con la traducción y la pista más largas', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 400 });
  await abrir(page);
  const { palabras } = generado as Contenido;
  const larga = (textos: string[]) => textos.reduce((a, b) => (b.length > a.length ? b : a));
  const [es, pista] = [larga(palabras.map((p) => p.es.join(' / '))), larga(palabras.map((p) => p.pista))];
  await page.locator('h1').evaluate((h, textos) => {
    h.textContent = textos[0] ?? '';
    if (h.nextElementSibling) h.nextElementSibling.textContent = textos[1] ?? '';
  }, [es, pista]);
  await expect(page.getByText(pista)).toBeVisible();
  const abajo = 400;
  for (const pieza of [page.locator('h1'), page.getByText(pista), campo(page), boton(page, 'ç'), boton(page, 'No la sé'), boton(page, 'Comprobar')]) {
    const caja = await pieza.boundingBox();
    expect(caja?.y).toBeGreaterThanOrEqual(0);
    expect((caja?.y ?? 0) + (caja?.height ?? 0)).toBeLessThanOrEqual(abajo);
  }
});

test('las teclas escriben donde está el cursor y el campo sigue activo', async ({ page }) => {
  await abrir(page);
  await campo(page).fill('no');
  await campo(page).evaluate((e: HTMLInputElement) => { e.setSelectionRange(1, 1); });
  await boton(page, 'ã').tap();
  await expect(campo(page)).toHaveValue('não');
  await expect(campo(page)).toBeFocused();
  // Lo siguiente entra detrás de la letra puesta.
  await boton(page, 'ç').tap();
  await expect(campo(page)).toHaveValue('nãço');
  // Con algo seleccionado, lo sustituye.
  await campo(page).evaluate((e: HTMLInputElement) => { e.setSelectionRange(0, 4); });
  await boton(page, 'õ').click();
  await expect(campo(page)).toHaveValue('õ');
  await expect(campo(page)).toBeFocused();
});

test('dos toques en Comprobar guardan una respuesta y no se saltan la corrección', async ({ page }) => {
  await abrir(page);
  await campo(page).fill('oi');
  const caja = await boton(page, 'Comprobar').boundingBox();
  if (!caja) throw new Error('sin botón');
  const [x, y] = [caja.x + caja.width / 2, caja.y + caja.height / 2];
  await dosToques(page, x, y);
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await expect(boton(page, 'Siguiente')).toBeEnabled();
  await expect(page.getByRole('heading', { name: 'hola' })).toBeVisible();
  // Dos toques en Siguiente tampoco contestan la pregunta que viene.
  const otra = await boton(page, 'Siguiente').boundingBox();
  if (!otra) throw new Error('sin botón');
  await dosToques(page, otra.x + otra.width - 20, otra.y + otra.height / 2);
  await expect(page.getByText('Quedan 9')).toBeVisible();
  await expect(boton(page, 'Comprobar')).toBeEnabled();
  expect(await respuestas(page)).toHaveLength(1);
});

test('dos toques en No la sé, o dos veces Intro, tampoco se saltan la corrección', async ({ page }) => {
  await abrir(page);
  const caja = await boton(page, 'No la sé').boundingBox();
  if (!caja) throw new Error('sin botón');
  await dosToques(page, caja.x + caja.width / 2, caja.y + caja.height - 6);
  await expect(boton(page, 'Siguiente')).toBeEnabled();
  await expect(page.getByText('Quedan 10')).toBeVisible();
  await boton(page, 'Siguiente').click();
  await expect(boton(page, 'Comprobar')).toBeEnabled();
  const segunda = await page.locator('h1').textContent();
  await campo(page).press('Enter');
  await page.waitForTimeout(150);
  await page.keyboard.press('Enter');
  await expect(boton(page, 'Siguiente')).toBeEnabled();
  await expect(page.locator('h1')).toHaveText(segunda ?? '');
});

test('Comprobar es más ancho que No la sé', async ({ page }) => {
  await abrir(page);
  const ancho = async (nombre: string) => (await boton(page, nombre).boundingBox())?.width ?? 0;
  expect(await ancho('Comprobar')).toBeGreaterThan(await ancho('No la sé'));
});

test('dos toques antes de que acabe de guardar cuentan como uno', async ({ page }) => {
  await abrir(page);
  await campo(page).fill('oi');
  await boton(page, 'Comprobar').evaluate((b: HTMLButtonElement) => { b.click(); b.click(); });
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  expect(await respuestas(page)).toHaveLength(1);
});

test('Intro comprueba y después pasa a la siguiente', async ({ page }) => {
  await abrir(page);
  await expect(page.getByText('Quedan 10')).toBeVisible();
  await campo(page).fill('oi');
  await campo(page).press('Enter');
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await expect(boton(page, 'Siguiente')).toBeEnabled();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Quedan 9')).toBeVisible();
  await expect(campo(page)).toHaveValue('');
  expect(await respuestas(page)).toHaveLength(1);
});

test('si no se puede guardar lo dice, no pasa y lo escrito sigue', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => {
    const put = Object.getOwnPropertyDescriptor(IDBObjectStore.prototype, 'put') ?? {};
    IDBObjectStore.prototype.put = () => { throw new Error('sin sitio'); };
    Object.assign(window, { arreglar: () => { Object.defineProperty(IDBObjectStore.prototype, 'put', put); } });
  });
  await campo(page).fill('oi');
  await boton(page, 'Comprobar').click();
  await expect(page.getByText('No se ha podido guardar. sin sitio')).toBeVisible();
  await expect(campo(page)).toHaveValue('oi');
  await expect(campo(page)).toBeEditable();
  await expect(page.getByText('Bien', { exact: true })).toHaveCount(0);
  await boton(page, 'No la sé').click();
  await expect(boton(page, 'Comprobar')).toBeEnabled();
  await expect(campo(page)).toHaveValue('oi');
  await page.evaluate(() => { (window as unknown as { arreglar(): void }).arreglar(); });
  await boton(page, 'Comprobar').click();
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await expect(page.getByText('No se ha podido guardar')).toHaveCount(0);
  const { respuestas: unas, marcas, tandas } = await guardado(page);
  expect([unas.length, marcas.length, tandas.map((x) => x.posicion)]).toEqual([1, 0, [1]]);
});

test('si falla solo guardar las estrellas, no queda nada ni se ve la corrección', async ({ page }) => {
  await abrir(page);
  const antes = (await guardado(page)).estados;
  await practicar(page);
  await page.evaluate(() => {
    const put = Object.getOwnPropertyDescriptor(IDBObjectStore.prototype, 'put')?.value as (...x: unknown[]) => IDBRequest<IDBValidKey>;
    IDBObjectStore.prototype.put = function poner(this: IDBObjectStore, ...x: unknown[]) {
      if (this.name === 'estados') throw new Error('sin sitio');
      return put.apply(this, x);
    };
  });
  await campo(page).fill('xyz');
  await boton(page, 'Comprobar').click();
  await expect(page.getByText('No se ha podido guardar. sin sitio')).toBeVisible();
  await expect(page.getByText('No es esa')).toHaveCount(0);
  const { respuestas: unas, estados, marcas, tandas } = await guardado(page);
  expect({ unas, estados, marcas, tandas }).toMatchObject({ unas: [], estados: antes, marcas: [], tandas: tandas.map(() => ({ posicion: 0 })) });
});

test('cerrar nada más ver la corrección deja una respuesta y un cambio, y la copia lo lleva', async ({ page, context }) => {
  await abrir(page);
  await campo(page).fill('oi');
  await boton(page, 'Comprobar').click();
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await boton(page, 'Siguiente').click();
  await campo(page).fill('xyz');
  await boton(page, 'Comprobar').click();
  await page.getByText('No es esa').waitFor();
  await page.close();

  const otra = await context.newPage();
  await otra.goto('./');
  const { respuestas: unas, estados, marcas, tandas } = await guardado(otra);
  expect(unas.map((r) => r.escrito)).toEqual(['oi', 'xyz']);
  // Estaban todas en 0: solo cambian las dos contestadas, y solo sube la acertada.
  expect(estados.filter((e) => e.vistaEl).map((e) => [e.id, e.estrellas]).toSorted())
    .toEqual(unas.map((r, i) => [r.elemento, i ? 0 : 1]).toSorted());
  const [primera, fallada] = unas;
  expect(marcas.map((m) => m.respuesta)).toEqual([fallada?.id]);
  expect(tandas).toMatchObject([{ id: primera?.tanda, posicion: 2, falladas: [fallada?.elemento] }]);
});

test('No la sé cuenta como fallo, sin lo escrito, y enseña la buena', async ({ page }) => {
  await abrir(page);
  await campo(page).fill('ol');
  await boton(page, 'No la sé').click();
  await expect(page.getByText('Era esta')).toBeVisible();
  await expect(boton(page, 'oi')).toBeVisible();
  await expect(boton(page, 'No la sé')).toBeHidden();
  expect(await respuestas(page)).toMatchObject([{ escrito: '', resultado: 'mal', buena: 'oi' }]);
});

test('Salir vuelve al principio y la nota sigue a mano', async ({ page }) => {
  await abrir(page);
  await expect(boton(page, 'Apuntar una nota')).toHaveCount(1);
  await boton(page, 'Salir').click();
  await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible();
  await expect(boton(page, 'Apuntar una nota')).toBeVisible();
});

test('actualizar en una pestaña no toca lo escrito en la otra', async ({ page, context }) => {
  const otraVersion = await mkdtemp(join(tmpdir(), 'version-'));
  await cp('dist', otraVersion, { recursive: true });
  await appendFile(join(otraVersion, 'sw.js'), '\n// otra versión');
  const servidor = await servir('dist');
  const nueva = (p: Page) => p.getByRole('button', { name: 'Hay una versión nueva' });
  const marcar = (p: Page) => p.evaluate(() => { document.body.dataset['sinRecargar'] = 'si'; });
  const marcada = (p: Page) => p.locator('body[data-sin-recargar]');
  try {
    await page.goto(servidor.url);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await darPorVistas(page);
    await practicar(page);
    await campo(page).fill('a medias');
    await marcar(page);

    servidor.publicar(otraVersion);
    const otra = await context.newPage();
    await otra.goto(servidor.url);
    await expect(nueva(otra)).toBeVisible();
    await marcar(otra);
    await nueva(otra).click();
    await expect(marcada(otra)).toHaveCount(0);
    await expect(otra.getByRole('heading', { name: 'Inicio' })).toBeVisible();
    await expect(nueva(otra)).toHaveCount(0);

    await expect(marcada(page)).toHaveCount(1);
    await expect(campo(page)).toHaveValue('a medias');
    // A mitad de un ejercicio no se avisa: taparía el botón. Sale al dejarlo, y al tocarlo se actualiza.
    await expect(nueva(page)).toBeHidden();
    await boton(page, 'Salir').click();
    await nueva(page).click();
    await expect(marcada(page)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible();
    await expect(nueva(page)).toHaveCount(0);
  } finally {
    await servidor.cerrar();
    await rm(otraVersion, { recursive: true });
  }
});

test('la nota lleva la palabra que había delante, y fuera del ejercicio ninguna', async ({ page }) => {
  await abrir(page);
  await anotar(page, 'en la pregunta');
  await boton(page, 'Salir').click();
  await boton(page, 'Libro').click();
  await anotar(page, 'en el libro');
  const oi = (generado as Contenido).palabras.find((p) => p.pt === 'oi')?.id;
  const { notas } = await guardado(page);
  expect(notas.map((n) => [n.texto, n.pantalla, n.elemento])).toEqual([
    ['en la pregunta', 'ejercicios', oi], ['en el libro', 'libro', undefined],
  ]);
});
