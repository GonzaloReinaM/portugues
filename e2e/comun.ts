// Lo que usan todos los recorridos. Cualquier error de la página hace fallar la prueba.
import { readFileSync } from 'node:fs';
import { expect, test as base, type Page } from '@playwright/test';
import { exportar } from '../src/core/exportar';
import type { Contenido, Datos, Estado } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };

export const test = base.extend<{ sinErrores: undefined }>({
  sinErrores: [async ({ context }, use) => {
    const errores: string[] = [];
    context.on('weberror', (e) => { errores.push(e.error().message); });
    context.on('console', (m) => { if (m.type() === 'error') errores.push(`${m.text()} ${m.location().url}`); });
    await use(undefined);
    expect(errores).toEqual([]);
  }, { auto: true }],
});

export const boton = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
export const campo = (page: Page) => page.getByRole('textbox', { name: 'Escribe en portugués' });

/** Da por vistas todas las palabras, para llegar a la pregunta sin que se enseñen antes. Con la app ya abierta. */
export async function darPorVistas(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible();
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
  await expect(seguir.or(campo(page))).toBeVisible();
  while (await seguir.isVisible()) {
    const antes = await page.locator('h1').textContent();
    await seguir.click();
    await expect(page.locator('h1')).not.toHaveText(antes ?? '');
  }
}

/** Empieza una tanda desde donde se esté. Hasta la 0.6.12 los ejercicios eran una pestaña. */
export async function practicar(page: Page, con = /^(Ejercicios|Empezar|Seguir practicando)$/): Promise<void> {
  const empezar = page.getByRole('button', { name: con });
  const inicio = page.getByRole('button', { name: 'Inicio', exact: true });
  await expect(empezar.or(inicio).first()).toBeVisible();
  if (!await empezar.isVisible()) await inicio.click();
  await empezar.click();
}

/** La primera palabra es *oi*. Las versiones publicadas de antes empezaban por *noite*. */
export async function acertarLaPrimera(page: Page, palabra = 'oi', con?: RegExp): Promise<void> {
  await practicar(page, con);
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

/** Va a Ajustes si no está ya. En un ejercicio no hay pestañas, así que antes se sale. */
async function irAAjustes(page: Page): Promise<void> {
  const salir = page.getByRole('button', { name: 'Salir', exact: true });
  if (await salir.isVisible()) await salir.click();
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

/** Entra con un progreso hecho a medida. */
export async function conProgreso(page: Page, estados: Estado[], mas: Partial<Datos> = {}): Promise<void> {
  const vacio: Datos = { respuestas: [], notas: [], estados: [], tandas: [], marcas: [], valen: [], ajustes: [{ id: 'perfil', valor: 'p1' }] };
  await page.goto('./');
  await elegirCopia(page, exportar({ ...vacio, ...mas, estados }, '0.0.0', '2027-01-05T10:00:00.000Z'));
  await sustituir(page);
  await boton(page, 'Inicio').click();
}

/** Escribe y comprueba. */
export async function responder(page: Page, escrito: string): Promise<void> {
  await campo(page).fill(escrito);
  await boton(page, 'Comprobar').click();
}

/** Abre un texto desde su lista, para leerlo o para traducirlo. */
export async function abrirTexto(page: Page, titulo = '', para: 'leer' | 'traducir' = 'leer'): Promise<void> {
  await page.goto('./');
  await boton(page, 'Textos').click();
  const fila = page.locator('.fila').filter({ hasText: titulo });
  await (para === 'leer' ? fila.locator('.abre') : fila.getByRole('button', { name: 'Traducir' })).click();
}

/** Abre la app cortada de internet, ya con todo guardado. */
export async function abrirSinRed(page: Page): Promise<void> {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.context().setOffline(true);
  await page.reload();
}

/** Textos con menos de 4,5 de contraste con su fondo. */
export const pocoContraste = (page: Page) => page.evaluate(() => {
  const partes = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
  const luz = (c: string) => partes(c).slice(0, 3).map((v) => v / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((suma, v, i) => suma + v * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0);
  const detras = (e: Element | null): string => {
    if (!e) return 'rgb(255, 255, 255)';
    const color = getComputedStyle(e).backgroundColor;
    return partes(color)[3] === 0 ? detras(e.parentElement) : color;
  };
  const mirar = (texto: string, color: string, e: Element) => {
    const [a, b] = [luz(color), luz(detras(e))];
    const razon = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return razon < 4.5 ? [`${texto}: ${razon.toFixed(1)}`] : [];
  };
  const conTexto = [...document.querySelectorAll('body *')].filter((e) => e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()));
  return [
    ...conTexto.flatMap((e) => mirar(e.textContent, getComputedStyle(e).color, e)),
    ...[...document.querySelectorAll('button.icono')].flatMap((e) => mirar(e.ariaLabel ?? '', getComputedStyle(e).color, e)),
    ...[...document.querySelectorAll('input')].flatMap((e) => mirar(e.placeholder, getComputedStyle(e, '::placeholder').color, e)),
    ...[...document.querySelectorAll('input, textarea')].flatMap((e) => mirar(`lo escrito en ${e.ariaLabel ?? ''}`, getComputedStyle(e).color, e)),
  ];
});

/** El navegador de pruebas no tiene voces, así que se ponen de mentira. Lo que diría queda en `dichas`. */
export async function conVoz(page: Page, voces = [['Luciana', 'pt_BR']], falla = false): Promise<void> {
  await page.addInitScript(({ lista, conFallo }) => {
    const dichas: string[] = [];
    Object.assign(window, { dichas, SpeechSynthesisUtterance: class { constructor(readonly text: string) {} } });
    Object.defineProperty(window, 'speechSynthesis', { value: {
      getVoices: () => lista.map(([name, lang]) => ({ name, lang, localService: true })),
      cancel: () => undefined,
      speak: (f: { text: string; onerror: (e: { error: string }) => void }) => {
        dichas.push(f.text);
        if (conFallo) f.onerror({ error: 'network' });
      },
    } });
  }, { lista: voces, conFallo: falla });
}
