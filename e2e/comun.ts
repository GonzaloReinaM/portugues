// Lo que usan todos los recorridos. Cualquier error de la página hace fallar la prueba.
import { readFileSync } from 'node:fs';
import { expect, test as base, type Page } from '@playwright/test';
import type { Contenido } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };

export const test = base.extend<{ sinErrores: undefined }>({
  sinErrores: [async ({ context }, use) => {
    const errores: string[] = [];
    context.on('weberror', (e) => { errores.push(e.error().message); });
    context.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    await use(undefined);
    expect(errores).toEqual([]);
  }, { auto: true }],
});

/** Da por vistas todas las palabras, para llegar a la pregunta sin que se enseñen antes. Con la app ya abierta. */
export async function darPorVistas(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { name: 'Estado' })).toBeVisible();
  await page.evaluate(async (ids) => {
    const base = await new Promise<IDBDatabase>((bien, mal) => {
      const pedida = indexedDB.open('portugues');
      pedida.onsuccess = () => { bien(pedida.result); };
      pedida.onerror = () => { mal(new Error('no se abre la base')); };
    });
    const tx = base.transaction('estados', 'readwrite');
    for (const id of ids) tx.objectStore('estados').put({ id, estrellas: 0, aMano: false, aciertoEnFrase: false });
    await new Promise((bien) => { tx.oncomplete = bien; });
    base.close();
  }, (generado as Contenido).palabras.map((p) => p.id));
}

/** Pasa las palabras nuevas que se enseñan hasta llegar a una pregunta. Las versiones de antes de la 0.6.6 no las enseñaban. */
export async function hastaLaPregunta(page: Page): Promise<void> {
  const seguir = page.getByRole('button', { name: 'Seguir', exact: true });
  const campo = page.getByRole('textbox', { name: 'Escribe en portugués' });
  await expect(seguir.or(campo)).toBeVisible();
  while (await seguir.isVisible()) {
    const antes = await page.locator('h1').textContent();
    await seguir.click();
    await expect(page.locator('h1')).not.toHaveText(antes ?? '');
  }
}

/** La primera palabra es *oi*. Las versiones publicadas de antes empezaban por *noite*. */
export async function acertarLaPrimera(page: Page, palabra = 'oi'): Promise<void> {
  await page.getByRole('button', { name: 'Ejercicios' }).click();
  await hastaLaPregunta(page);
  await page.getByRole('textbox', { name: 'Escribe en portugués' }).fill(palabra);
  // Hasta la 0.6.4 el botón se llamaba de otra manera.
  await page.getByRole('button', { name: /^(Comprobar|Ver traducción)$/ }).click();
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
}

/** Las versiones de antes de la 0.6.4 llevaban la caja de nota a la vista. */
export async function anotar(page: Page, texto: string): Promise<void> {
  const icono = page.getByRole('button', { name: 'Apuntar una nota' });
  if (await icono.count()) await icono.click();
  await page.getByPlaceholder('Nota para Claude').fill(texto);
  await page.getByRole('button', { name: 'Guardar nota' }).click();
  await expect(page.getByText('Nota guardada')).toBeVisible();
}

/** Va a Ajustes si no está ya. Volver a tocar la pestaña pinta de nuevo la pantalla. */
async function irAAjustes(page: Page): Promise<void> {
  const pestana = page.getByRole('button', { name: 'Ajustes' });
  if (await pestana.getAttribute('aria-current') !== 'page') await pestana.click();
}

/** Descarga la copia desde Ajustes y devuelve su texto. */
export async function bajarCopia(page: Page): Promise<string> {
  await irAAjustes(page);
  return bajarCon(page, 'Descargar mis respuestas');
}

/** Pulsa un botón que descarga un fichero y devuelve su texto. */
export async function bajarCon(page: Page, nombre: string): Promise<string> {
  const bajada = page.waitForEvent('download');
  await page.getByRole('button', { name: nombre }).click();
  return readFileSync(await (await bajada).path(), 'utf8');
}

/** Elige una copia en Ajustes, sin confirmar todavía. */
export async function elegirCopia(page: Page, texto: string): Promise<void> {
  await irAAjustes(page);
  await page.locator('input[type=file]').setInputFiles({ name: 'copia.txt', mimeType: 'text/plain', buffer: Buffer.from(texto) });
}

export async function sustituir(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Sustituir' }).click();
  await expect(page.getByText('Copia recuperada')).toBeVisible();
}
