import { expect } from '@playwright/test';
import { LLENO } from '../src/core/datos-de-prueba';
import { exportar } from '../src/core/exportar';
import { importar } from '../src/core/importar';
import { bajarCopia, bajarCon, elegirCopia, sustituir, test } from './comun';

test('si no puede abrir los datos, los descarga y se recuperan en otro sitio', async ({ page, browser }) => {
  await page.goto('./');
  await elegirCopia(page, exportar(LLENO, '0.0.0', '2027-01-05T10:00:00.000Z'));
  await sustituir(page);
  // Una base de una versión más nueva que la app.
  await page.evaluate(() => new Promise<void>((listo, fallo) => {
    const p = indexedDB.open('portugues', 99);
    p.onsuccess = () => { p.result.close(); listo(); };
    p.onerror = () => { fallo(new Error(p.error?.message)); };
  }));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'No se han podido abrir tus datos' })).toBeVisible();
  await expect(page.getByText('No se ha podido guardar')).toHaveCount(0);
  if (process.env['CAPTURA']) await page.screenshot({ path: process.env['CAPTURA'] });
  const copia = await bajarCon(page, 'Descargar mis datos');
  await expect(page.getByText('Fichero preparado')).toBeVisible();

  const contexto = await browser.newContext();
  const limpio = await contexto.newPage();
  await limpio.goto(page.url());
  await elegirCopia(limpio, copia);
  await sustituir(limpio);
  expect(importar(await bajarCopia(limpio))).toMatchObject({ ...LLENO });
  await contexto.close();
});

test('sin datos que leer, la emergencia lo dice', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new Error('base rota'); };
  });
  await page.goto('./');
  await expect(page.getByText('base rota')).toBeVisible();
  await page.getByRole('button', { name: 'Descargar mis datos' }).click();
  await expect(page.getByText('No se han podido leer. base rota')).toBeVisible();
});
