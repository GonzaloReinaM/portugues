import { expect } from '@playwright/test';
import { LLENO } from '../src/core/datos-de-prueba';
import { exportar } from '../src/core/exportar';
import { importar } from '../src/core/importar';
import { PASOS } from '../src/storage/pasos';
import { acertarLaPrimera, anotar, bajarCopia, elegirCopia, sustituir, test } from './comun';
import { servir } from './servidor';

/** Versiones publicadas que se guardan compiladas, con la versión de la base que traían. */
const PUBLICADAS = [
  { version: '0.2.1', base: 1 },
  { version: '0.3.0', base: 4 },
];

test('hay una versión publicada con la base anterior a la de ahora', () => {
  expect(Math.max(...PUBLICADAS.map((p) => p.base))).toBeGreaterThanOrEqual(PASOS.length - 1);
});

for (const { version, base } of PUBLICADAS) {
  test(`de la ${version} a la de ahora no se pierde nada`, async ({ page, context }) => {
    const servidor = await servir(`e2e/versiones/${version}`);
    try {
      await page.goto(servidor.url);
      if (base >= 4) {
        await elegirCopia(page, exportar(LLENO, version, '2027-01-05T10:00:00.000Z'));
        await sustituir(page);
      }
      await acertarLaPrimera(page, 'noite');
      await anotar(page, 'de antes de actualizar');
      const antes = importar(await bajarCopia(page));
      await expect(page.getByText(`Versión ${version}`)).toBeVisible();
      expect(antes.respuestas.length).toBe(base >= 4 ? LLENO.respuestas.length + 1 : 1);
      await page.evaluate(() => navigator.serviceWorker.ready);

      servidor.publicar('dist');
      await page.reload();
      await page.getByRole('button', { name: 'Hay una versión nueva' }).click();
      await expect(page.getByRole('button', { name: 'Hay una versión nueva' })).toHaveCount(0);
      const despues = importar(await bajarCopia(page));
      await expect(page.getByText(`Versión ${version}+`)).toHaveCount(0);
      await expect(page.getByText(/^Versión /)).toBeVisible();
      // A mano, porque las dos copias pasan por la misma conversión y un fallo ahí no se vería al compararlas.
      expect(despues.respuestas.find((r) => r.escrito === 'noite')).toMatchObject({ elemento: 'w0214', es: 'noche', buena: 'noite', resultado: 'bien' });
      expect(despues.notas.map((n) => n.texto)).toContain('de antes de actualizar');
      // Las copias de antes de la base 4 no llevaban el perfil. Tiene que ser el de las respuestas.
      const ajustes = base >= 4 ? antes.ajustes : [{ id: 'perfil', valor: antes.respuestas[0]?.perfil }];
      expect({ ...despues, fecha: '' }).toEqual({ ...antes, ajustes, fecha: '' });

      await context.setOffline(true);
      await page.reload();
      await expect(page.getByRole('heading', { name: 'Estado' })).toBeVisible();
    } finally {
      await servidor.cerrar();
    }
  });
}
