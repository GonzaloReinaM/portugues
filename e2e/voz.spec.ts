import { expect } from '@playwright/test';
import { conVoz, test } from './comun';

for (const { caso, voces, falla, dice } of [
  { caso: 'suena', voces: [['Luciana', 'pt_BR']], falla: false, dice: '' },
  { caso: 'falla', voces: [['Luciana', 'pt_BR']], falla: true, dice: 'No ha sonado. network' },
  { caso: 'solo hay español', voces: [['Mónica', 'es-ES']], falla: false, dice: 'El móvil no tiene ninguna voz de portugués' },
]) {
  test(`el altavoz de la ficha dice la palabra, y si no puede lo cuenta: ${caso}`, async ({ page }) => {
    await conVoz(page, voces, falla);
    await page.goto('./');
    await page.getByRole('button', { name: 'Libro' }).click();
    await page.getByRole('searchbox').fill('noite');
    await page.getByRole('button', { name: /^noite/ }).first().click();
    const ficha = page.getByRole('dialog');
    await ficha.getByRole('button', { name: 'Escuchar noite' }).click();
    await expect(ficha.getByRole('status')).toHaveText(dice);
    const dichas = await page.evaluate(() => (window as unknown as { dichas: string[] }).dichas);
    expect(dichas).toEqual(caso === 'solo hay español' ? [] : ['noite']);
  });
}
