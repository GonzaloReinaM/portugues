import { expect, test as sinVigilar } from '@playwright/test';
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
  // Que no quede nada bajando al cerrarlo.
  await page.waitForLoadState('networkidle');
  await servidor.cerrar();
  await boton(page, 'Ajustes').click();
  await boton(page, 'Buscar actualización').click();
  await expect(page.getByText('No se ha podido buscar. Mira si tienes internet')).toBeVisible();
});

test('sin red, buscar actualización lo dice', async ({ page }) => {
  await abrirSinRed(page);
  await boton(page, 'Ajustes').click();
  await expect(page.getByText('Lista para usarla sin conexión')).toBeVisible();
  await boton(page, 'Buscar actualización').click();
  await expect(page.getByText('No se ha podido buscar. Mira si tienes internet')).toBeVisible();
  await expect(boton(page, 'Buscar actualización')).toBeEnabled();
});

test('compartir manda el fichero entero a otra app, y cerrar el menú sin elegir no es un fallo', async ({ page }) => {
  await page.addInitScript(() => {
    const mandados: string[] = [];
    Object.assign(window, { mandados });
    let veces = 0;
    Object.assign(navigator, {
      canShare: () => true,
      share: async ({ files }: { files: File[] }) => {
        veces += 1;
        if (veces === 1) throw new DOMException('', 'AbortError');
        for (const f of files) mandados.push(`${f.name} ${await f.text()}`);
      },
    });
  });
  await page.goto('./');
  await boton(page, 'Ajustes').click();
  await boton(page, 'Compartir mis respuestas').click();
  await expect(page.getByText('Sin copia todavía')).toBeVisible();
  await expect(page.locator('.aviso').last()).toBeEmpty();
  await boton(page, 'Compartir mis respuestas').click();
  const mandados = (): Promise<string[]> => page.evaluate(() => (window as unknown as { mandados: string[] }).mandados);
  await expect.poll(async () => (await mandados()).length).toBe(1);
  const [mandado = ''] = await mandados();
  expect(mandado).toMatch(/^portugues-\d{12}\.txt /);
  expect(mandado.split('\n').length).toBeGreaterThan(1);
  // No se sabe si la otra app lo ha guardado.
  await expect(page.getByText('Sin copia todavía')).toBeVisible();
});

test('un aviso de error se va al cambiar de pantalla', async ({ page }) => {
  await page.goto('./');
  await boton(page, 'Libro').click();
  await page.evaluate(() => {
    const antes = Object.getOwnPropertyDescriptor(IDBObjectStore.prototype, 'put') ?? {};
    Object.defineProperty(IDBObjectStore.prototype, 'put', { ...antes, value: () => {
      Object.defineProperty(IDBObjectStore.prototype, 'put', antes);
      throw new Error('de prueba');
    } });
  });
  await page.getByRole('button', { name: /Tocar para cambiar/ }).first().click();
  const error = page.getByText('No se ha podido guardar', { exact: false });
  await expect(error).toBeVisible();
  await boton(page, 'Inicio').click();
  await expect(error).toBeHidden();
});

// Aquí el navegador sí apunta un error, el de la descarga que se corta.
sinVigilar.describe('sin diccionario', () => {
  sinVigilar.use({ serviceWorkers: 'block' });
  sinVigilar('dice qué hacer', async ({ page }) => {
    let cortes = 0;
    await page.route(/diccionario-/, (ruta) => { cortes += 1; return ruta.abort(); }, { times: 1 });
    await page.goto('./');
    await boton(page, 'Libro').click();
    await page.getByRole('searchbox').fill('cuchillo');
    const error = page.getByText('No se ha podido cargar el diccionario. Cierra la app y vuelve a abrirla');
    await expect(error).toBeVisible();
    expect(cortes).toBe(1);
  });
});
