import { expect } from '@playwright/test';
import { acertarLaPrimera, anotar, bajarCopia, test } from './comun';

test('contesto sin conexión, se conserva y lo descargo', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();

  await expect(page.getByRole('heading', { name: 'Estado' })).toBeVisible();
  await acertarLaPrimera(page);
  await anotar(page, 'prueba de nota');

  await page.reload();
  await page.getByRole('button', { name: 'Estado' }).click();
  await expect(page.getByText('Respuestas guardadas: 1')).toBeVisible();

  const texto = await bajarCopia(page);
  expect(texto).toContain('"escrito":"noite"');
  expect(texto).toContain('prueba de nota');
});
