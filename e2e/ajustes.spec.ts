import { expect } from '@playwright/test';
import { abrirSinRed, anotar, boton, conProgreso, darPorVistas, practicar, test } from './comun';
import { servirDosVersiones } from './servidor';

test('mis notas salen con la última primero y dicen dónde se apuntaron', async ({ page }) => {
  await page.goto('./');
  await boton(page, 'Ajustes').click();
  await page.getByText('Mis notas').click();
  await expect(page.getByText('No has apuntado ninguna')).toBeVisible();

  await boton(page, 'Inicio').click();
  await darPorVistas(page);
  await practicar(page);
  await anotar(page, 'esta me cuesta');
  await boton(page, 'Salir').click();
  await boton(page, 'Ajustes').click();
  await page.getByText('Mis notas').click();
  const notas = page.locator('li.nota');
  await expect(notas).toHaveText([/esta me cuesta.*· Ejercicio · oi$/]);
  // Con la lista abierta, una nueva entra sin volver a abrirla.
  await anotar(page, 'desde aquí');
  await expect(notas).toHaveText([/desde aquí.*· Ajustes$/, /esta me cuesta/]);
});

test('una nota larga no se sale de la pantalla', async ({ page }) => {
  await conProgreso(page, []);
  await boton(page, 'Ajustes').click();
  await anotar(page, 'x'.repeat(200));
  await page.getByText('Mis notas').click();
  await expect(page.locator('li.nota')).toBeVisible();
  expect(await page.locator('li.nota p').first().evaluate((p) => p.scrollWidth - p.clientWidth)).toBeLessThanOrEqual(0);
});

test('busco actualización: primero no hay, después sí, y la pongo', async ({ page }) => {
  const servidor = await servirDosVersiones();
  try {
    await page.goto(servidor.url);
    await page.evaluate(() => navigator.serviceWorker.ready);
    // Como en el móvil: abierta otra vez, ya desde lo guardado.
    await page.reload();
    await boton(page, 'Ajustes').click();
    const buscar = boton(page, 'Buscar actualización');
    await buscar.click();
    await expect(page.getByText('Tienes la última versión')).toBeVisible();

    servidor.publicarOtra();
    await buscar.click();
    const poner = boton(page, 'Hay una versión nueva. Toca para actualizar');
    await expect(poner).toBeVisible();
    await page.evaluate(() => { document.body.dataset['sinRecargar'] = 'si'; });
    await poner.click();
    await expect(page.locator('body[data-sin-recargar]')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible();
    // Ha quedado puesta: ya no espera ninguna.
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting ?? null)).toBeNull();
    await expect(poner).toHaveCount(0);
  } finally {
    await servidor.cerrar();
  }
});

test('si no contesta, buscar actualización también lo dice', async ({ page }) => {
  const servidor = await servirDosVersiones();
  await page.goto(servidor.url);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await servidor.cerrar();
  await boton(page, 'Ajustes').click();
  await boton(page, 'Buscar actualización').click();
  await expect(page.getByText('No se ha podido buscar. Mira si tienes internet')).toBeVisible();
});

test('sin red, buscar actualización lo dice', async ({ page }) => {
  await abrirSinRed(page);
  await boton(page, 'Ajustes').click();
  await boton(page, 'Buscar actualización').click();
  await expect(page.getByText('No se ha podido buscar. Mira si tienes internet')).toBeVisible();
  await expect(boton(page, 'Buscar actualización')).toBeEnabled();
});
