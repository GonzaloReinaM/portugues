import { expect, type Page } from '@playwright/test';
import { exportar } from '../src/core/exportar';
import type { Contenido, Datos, Estado } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };
import { bajarCopia, boton, campo, darPorVistas, elegirCopia, hastaLaPregunta, pocoContraste, practicar, sustituir, test } from './comun';

const { palabras } = generado as Contenido;
const enInicio = (page: Page) => expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible();

/** Entra con un progreso hecho a medida. */
async function conProgreso(page: Page, estados: Estado[], mas: Partial<Datos> = {}): Promise<void> {
  const vacio: Datos = { respuestas: [], notas: [], estados: [], tandas: [], marcas: [], valen: [], ajustes: [{ id: 'perfil', valor: 'p1' }] };
  await page.goto('./');
  await elegirCopia(page, exportar({ ...vacio, ...mas, estados }, '0.0.0', '2027-01-05T10:00:00.000Z'));
  await sustituir(page);
  await boton(page, 'Inicio').click();
}
const estado = (i: number, estrellas: Estado['estrellas'], mas: Partial<Estado> = {}): Estado =>
  ({ id: palabras[i]?.id ?? '', estrellas, aMano: false, aciertoEnFrase: false, ...mas });

test('la primera vez cuenta todo sin ver y ofrece empezar', async ({ page }) => {
  await page.goto('./');
  await expect(boton(page, `${String(palabras.length)} Sin ver`)).toBeVisible();
  for (const nombre of ['0 Ni idea', '0 A medias', '0 Me la sé', 'Empezar']) await expect(boton(page, nombre)).toBeVisible();
  for (const nombre of ['Repasar flojas', 'Solo nuevas']) await expect(boton(page, nombre)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Seguir donde ibas/ })).toHaveCount(0);
  expect(await pocoContraste(page)).toEqual([]);
});

test('los contadores cuadran con el Libro, y una estrella cambiada allí se ve en Inicio', async ({ page }) => {
  await conProgreso(page, [estado(0, 0), estado(1, 1), estado(2, 2), estado(3, 3, { aMano: true })]);
  await expect(boton(page, '1 Ni idea')).toBeVisible();
  await expect(boton(page, '1 Me la sé')).toBeVisible();
  await boton(page, '2 A medias').click();
  await expect(page.locator('.fila')).toHaveCount(2);
  await page.locator('.fila .puntos[data-estrellas="2"]').click();
  await expect(page.locator('.fila .puntos[data-estrellas="3"]')).toBeVisible();
  await boton(page, 'Inicio').click();
  await expect(boton(page, '2 Me la sé')).toBeVisible();
  await expect(boton(page, '1 A medias')).toBeVisible();
});

test('salgo a mitad, cierro, y sigo donde iba', async ({ page, context }) => {
  await page.goto('./');
  await darPorVistas(page);
  await practicar(page);
  for (const escribe of ['oi', 'xyz']) {
    await campo(page).fill(escribe);
    await boton(page, 'Comprobar').click();
    await boton(page, 'Siguiente').click();
    await expect(campo(page)).toHaveValue('');
  }
  const tercera = await page.locator('h1').textContent();
  // La fallada vuelve, así que queda una más.
  await expect(page.getByText('Quedan 9')).toBeVisible();
  await page.close();

  const otra = await context.newPage();
  await otra.goto('./');
  await boton(otra, /Seguir donde ibas/).click();
  await expect(otra.getByRole('heading', { name: tercera ?? '' })).toBeVisible();
  await expect(otra.getByText('Quedan 9')).toBeVisible();
  // Empezar otra cierra la que estaba a medias.
  await boton(otra, 'Salir').click();
  await boton(otra, 'Solo nuevas').waitFor({ state: 'detached' });
  await boton(otra, 'Repasar flojas').click();
  await hastaLaPregunta(otra);
  const copia = await bajarCopia(otra);
  const tandas = copia.split('\n').filter((l) => l.includes('"cola"')).map((l) => JSON.parse(l) as { fin?: string });
  expect(tandas.filter((x) => !x.fin)).toHaveLength(1);
});

test('una palabra que ya no está en el curso se salta al seguir', async ({ page }) => {
  const [a, b] = palabras;
  if (!a || !b) throw new Error('falta algo');
  await conProgreso(page, [estado(0, 0), estado(1, 0)], {
    tandas: [{ id: 't', ejercicio: 'escribir', cola: [a.id, 'retirada', b.id], posicion: 1, aciertos: {}, falladas: [], inicio: '2027-01-01T10:00:00.000Z' }],
  });
  await expect(page.getByText('Queda 1')).toBeVisible();
  await boton(page, /Seguir donde ibas/).click();
  await expect(page.getByRole('heading', { name: 'gracias' })).toBeVisible();
});

test('en un ejercicio no hay pestañas, y Atrás vuelve siempre a Inicio', async ({ page }) => {
  await page.goto('./');
  await enInicio(page);
  await practicar(page);
  await expect(page.locator('nav')).toBeHidden();
  await page.goBack();
  await enInicio(page);

  await boton(page, 'Libro').click();
  await boton(page, 'Ajustes').click();
  await page.goBack();
  await enInicio(page);

  // Con la ficha abierta solo la cierra, y lo buscado sigue ahí.
  await boton(page, 'Libro').click();
  await page.getByRole('searchbox').fill('noite');
  // Tocar la pestaña en la que se está no borra nada.
  await boton(page, 'Libro').click();
  await expect(page.getByRole('searchbox')).toHaveValue('noite');
  await page.getByRole('button', { name: /^noite/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('searchbox')).toHaveValue('noite');
  await page.goBack();
  await enInicio(page);
});

test('si no queda nada para hoy lo dice, y deja repasar', async ({ page }) => {
  const ahora = new Date().toISOString();
  await conProgreso(page, palabras.map((_, i) => estado(i, 1, { ultimoAcierto: ahora, vistaEl: ahora })));
  await expect(boton(page, 'Solo nuevas')).toHaveCount(0);
  await practicar(page);
  await expect(page.getByRole('heading', { name: 'Lo de hoy está' })).toBeVisible();
  await boton(page, 'Repasar flojas').click();
  await expect(campo(page)).toBeVisible();
});

test('recuerda la copia a la semana, con una línea que lleva a Ajustes', async ({ page }) => {
  const [viejo, ayer] = [8, 1].map((d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString());
  await conProgreso(page, [estado(0, 1, { primerAcierto: viejo ?? '', vistaEl: ayer ?? '' })]);
  await boton(page, 'Hace días que no descargas tus respuestas').click();
  await bajarCopia(page);
  await boton(page, 'Inicio').click();
  await enInicio(page);
  await expect(boton(page, 'Hace días que no descargas tus respuestas')).toHaveCount(0);
});
