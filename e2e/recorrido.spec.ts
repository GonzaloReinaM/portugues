import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('contesto sin conexión, se conserva y lo descargo', async ({ page, context }) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();

  await expect(page.getByRole('heading', { name: 'Estado' })).toBeVisible();
  await page.getByRole('button', { name: 'Ejercicios' }).click();
  await page.getByRole('textbox', { name: 'Escribe en portugués' }).fill('noite');
  await page.getByRole('button', { name: 'Ver traducción' }).click();
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await page.getByPlaceholder('Nota para Claude').fill('prueba de nota');
  await page.getByRole('button', { name: 'Guardar nota' }).click();
  await expect(page.getByText('Nota guardada')).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Estado' }).click();
  await expect(page.getByText('Respuestas guardadas: 1')).toBeVisible();

  await page.getByRole('button', { name: 'Ajustes' }).click();
  const bajada = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar mis respuestas' }).click();
  const texto = readFileSync(await (await bajada).path(), 'utf8');
  expect(texto).toContain('"escrito":"noite"');
  expect(texto).toContain('prueba de nota');
  expect(errores).toEqual([]);
});
