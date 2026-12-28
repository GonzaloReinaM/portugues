import { expect } from '@playwright/test';
import { test } from './comun';

/** El navegador de pruebas no tiene voces, así que se ponen de mentira. */
for (const { caso, voces, falla, dice } of [
  { caso: 'suena', voces: [['Luciana', 'pt_BR']], falla: false, dice: '' },
  { caso: 'falla', voces: [['Luciana', 'pt_BR']], falla: true, dice: 'No ha sonado. network' },
  { caso: 'solo hay español', voces: [['Mónica', 'es-ES']], falla: false, dice: 'El móvil no tiene ninguna voz de portugués' },
]) {
  test(`el altavoz de la ficha dice la palabra, y si no puede lo cuenta: ${caso}`, async ({ page }) => {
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
