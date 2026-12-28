// Si una pantalla no se puede abrir, la de antes sigue valiendo.
import { expect } from '@playwright/test';
import { practicar, test } from './comun';

test('si no se puede guardar al empezar una tanda, Inicio sigue vivo y se puede volver a intentar', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Inicio' })).toBeAttached();
  await page.evaluate(() => {
    const put = Object.getOwnPropertyDescriptor(IDBObjectStore.prototype, 'put') ?? {};
    IDBObjectStore.prototype.put = () => { throw new Error('lleno'); };
    Object.assign(globalThis, { arreglar: () => { Object.defineProperty(IDBObjectStore.prototype, 'put', put); } });
  });
  await practicar(page);
  await expect(page.getByText('No se ha podido guardar')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ajustes', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Recuperar una copia' }).click();
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();
  await page.goBack();
  await page.evaluate(() => { (globalThis as unknown as { arreglar: () => void }).arreglar(); });
  await practicar(page);
  await expect(page.getByRole('button', { name: 'Salir', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Salir', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Seguir donde ibas' }).or(page.getByRole('button', { name: /^(Empezar|Seguir practicando)$/ })).first()).toBeVisible();
});
