import { expect } from '@playwright/test';
import { test } from './comun';

/** El navegador de pruebas no tiene voces, así que se ponen de mentira. */
for (const { caso, voces, falla, dice } of [
  { caso: 'suena', voces: [['Luciana', 'pt_BR']], falla: false, dice: 'Sonando. Voz Luciana, idioma pt_BR. Dice que funciona sin conexión' },
  { caso: 'falla', voces: [['Luciana', 'pt_BR']], falla: true, dice: 'No ha sonado. network' },
  { caso: 'solo hay español', voces: [['Mónica', 'es-ES']], falla: false, dice: 'El móvil no tiene ninguna voz de portugués' },
]) {
  test(`el altavoz de prueba dice qué pasa cuando ${caso}`, async ({ page }) => {
    await page.addInitScript(({ lista, conFallo }) => {
      const dichas: string[] = [];
      Object.assign(window, { dichas, SpeechSynthesisUtterance: class { constructor(readonly text: string) {} } });
      Object.defineProperty(window, 'speechSynthesis', { value: {
        getVoices: () => lista.map(([name, lang]) => ({ name, lang, localService: true })),
        cancel: () => undefined,
        speak: (f: { text: string; onstart: () => void; onerror: (e: { error: string }) => void }) => {
          dichas.push(f.text);
          if (conFallo) f.onerror({ error: 'network' });
          else f.onstart();
        },
      } });
    }, { lista: voces, conFallo: falla });
    await page.goto('./');
    await page.getByRole('button', { name: 'Ajustes' }).click();
    await page.getByRole('button', { name: 'Probar el altavoz' }).click();
    await expect(page.getByText(dice)).toBeVisible();
    const dichas = await page.evaluate(() => (window as unknown as { dichas: string[] }).dichas);
    expect(dichas).toEqual(caso === 'solo hay español' ? [] : ['Bom dia, tudo bem?']);
    if (process.env['CAPTURA'] && caso === 'suena') await page.screenshot({ path: process.env['CAPTURA'] });
  });
}
