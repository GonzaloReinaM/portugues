import { expect } from '@playwright/test';
import { LLENO } from '../src/core/datos-de-prueba';
import { exportar } from '../src/core/exportar';
import { PIEZAS, TIPOS } from '../src/core/formato';
import { acertarLaPrimera, anotar, bajarCopia, elegirCopia, sustituir, test } from './comun';

/** Los registros de la copia por pieza, sin la primera línea, que lleva la fecha. */
function porPieza(texto: string): Record<string, unknown[]> {
  const lineas = texto.trim().split('\n').slice(1, -1).map((l) => JSON.parse(l) as Record<string, unknown>);
  return Object.fromEntries(PIEZAS.map((p) => [p, lineas.filter((l) => l['tipo'] === TIPOS[p])]));
}

test('todo lo guardado sobrevive a descargar y recuperar en un navegador limpio', async ({ page, browser }) => {
  await page.goto('./');
  await elegirCopia(page, exportar(LLENO, '0.0.0', '2027-01-05T10:00:00.000Z'));
  await sustituir(page);

  await acertarLaPrimera(page, 'oi', /^Solo nuevas$/);
  await anotar(page, 'viaja en la copia');
  const copia = await bajarCopia(page);

  // La copia lleva lo que había, campo a campo, más lo que se acaba de hacer.
  const guardado = porPieza(copia);
  for (const p of PIEZAS) expect(guardado[p], p).toEqual(expect.arrayContaining(LLENO[p].map((r) => ({ tipo: TIPOS[p], ...r }))));
  expect(guardado['respuestas']).toHaveLength(LLENO.respuestas.length + 1);
  expect(guardado['notas']).toHaveLength(LLENO.notas.length + 1);

  const contexto = await browser.newContext();
  const limpio = await contexto.newPage();
  await limpio.goto(page.url());
  await elegirCopia(limpio, copia);
  await expect(limpio.getByText('En el móvil hay 0 respuestas, 0 notas', { exact: false })).toBeVisible();
  await sustituir(limpio);
  expect(porPieza(await bajarCopia(limpio))).toEqual(guardado);
  await contexto.close();
});
