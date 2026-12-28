import { expect } from '@playwright/test';
import { acertarLaPrimera, anotar, bajarCopia, darPorVistas, test } from './comun';

test('contesto sin conexión, se conserva y lo descargo', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();

  await expect(page.getByRole('heading', { name: 'Estado' })).toBeVisible();
  await darPorVistas(page);
  await acertarLaPrimera(page);
  await anotar(page, 'prueba de nota');

  await page.reload();
  await page.getByRole('button', { name: 'Estado' }).click();
  await expect(page.getByText('Respuestas guardadas: 1')).toBeVisible();

  const texto = await bajarCopia(page);
  expect(texto).toContain('"escrito":"oi"');
  expect(texto).toContain('prueba de nota');
});

test('el femenino vale y enseña las dos formas', async ({ page }) => {
  await page.goto('./');
  await darPorVistas(page);
  await acertarLaPrimera(page);
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('textbox', { name: 'Escribe en portugués' }).fill('obrigada');
  await page.getByRole('button', { name: 'Comprobar' }).click();
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'obrigado', exact: true })).toBeVisible();
  await expect(page.getByText('También vale obrigada')).toBeVisible();
});
