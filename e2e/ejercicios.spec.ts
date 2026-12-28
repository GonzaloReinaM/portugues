import { expect, type Page } from '@playwright/test';
import { crearPreguntas } from '../src/core/preguntas';
import type { Contenido } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };
import { bajarCopia, boton, campo, conProgreso, darPorVistas, pocoContraste, test } from './comun';

const curso = generado as Contenido;
const preguntas = crearPreguntas(curso);

const siguiente = (page: Page) => boton(page, 'Siguiente').click();
async function contestar(page: Page, texto: string): Promise<void> {
  await campo(page).fill(texto);
  await boton(page, 'Comprobar').click();
}
/** El hueco que hay en pantalla. */
async function elHueco(page: Page, modo: 'frases' | 'gramatica') {
  const [es, pt] = [await page.locator('.cabecera p').textContent(), await page.locator('h1').textContent()];
  const p = preguntas[modo].find((x) => x.palabra.es[0] === es && x.hueco?.join('____') === pt);
  if (!p) throw new Error(`no encuentro ${pt ?? ''}`);
  return p;
}

test('un hueco de una palabra vista: se acierta, se ve la frase entera, y otro se falla', async ({ page }) => {
  await page.goto('./');
  // Sin haber visto ninguna no hay huecos.
  await boton(page, /Frases/).click();
  await expect(page.getByRole('heading', { name: 'Primero practica alguna palabra' })).toBeVisible();
  await boton(page, 'Volver al inicio').click();
  await darPorVistas(page);
  await boton(page, /Frases/).click();
  await expect(campo(page)).toBeVisible();
  const p = await elHueco(page, 'frases');
  expect(await pocoContraste(page)).toEqual([]);
  await contestar(page, p.palabra.pt);
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await expect(page.locator('.caja .frase')).toHaveText(new RegExp(p.palabra.pt, 'i'));
  await siguiente(page);
  await expect(campo(page)).toHaveValue('');
  await contestar(page, 'xyz');
  await expect(boton(page, 'También vale')).toBeVisible();

  const copia = (await bajarCopia(page)).split('\n').filter(Boolean).map((l) => JSON.parse(l) as Record<string, unknown>);
  const respuesta = copia.find((l) => l['escrito'] === p.palabra.pt);
  expect(respuesta).toMatchObject({ ejercicio: 'frases', elemento: p.elemento, frase: p.id, resultado: 'bien' });
  expect(copia.find((l) => l['id'] === p.elemento && 'estrellas' in l)).toMatchObject({ estrellas: 1, aciertoEnFrase: true });
});

test('la gramática se enseña antes, y el hueco cambia sus estrellas y no las de la palabra', async ({ page }) => {
  await page.goto('./');
  await boton(page, /Verbos y gramática/).click();
  await expect(page.getByRole('heading', { name: 'Yo, tú, usted: pronombres y tratamientos' })).toBeVisible();
  await expect(page.locator('table')).toBeVisible();
  // El botón queda siempre a la vista, aunque la página sea larga.
  await expect(boton(page, 'Seguir')).toBeInViewport();
  while (!await campo(page).isVisible()) {
    const antes = await page.locator('h1').textContent();
    await boton(page, 'Seguir').click();
    await expect(page.locator('h1')).not.toHaveText(antes ?? '');
  }
  const p = await elHueco(page, 'gramatica');
  expect(p.elemento).toBe('g01');
  await contestar(page, p.palabra.pt);
  await expect(page.locator('.puntos[data-estrellas="1"]')).toBeVisible();
  // Tocar la buena abre su página.
  await page.locator('.pedida').click();
  await expect(page.getByRole('dialog').getByRole('table')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click();
  await boton(page, 'Salir').click();
  await expect(boton(page, `${String(curso.palabras.length)} Sin ver`)).toBeVisible();
  // En el Libro están sus estrellas.
  await boton(page, 'Libro').click();
  await boton(page, 'Gramática').click();
  await page.locator('summary').first().click();
  await expect(page.locator('details').first().locator('.puntos')).toHaveAttribute('data-estrellas', '1');
});

/** Una tanda con un solo hueco de ese tiempo de un verbo. */
async function abrirElTiempo(page: Page, elemento: string) {
  const p = preguntas.gramatica.find((x) => x.elemento === elemento);
  if (!p) throw new Error('falta');
  await conProgreso(page, [], {
    tandas: [{ id: 't', ejercicio: 'gramatica', cola: [p.id], posicion: 0, aciertos: {}, falladas: [], inicio: '2027-01-01T10:00:00.000Z' }],
  });
  await boton(page, /Seguir donde ibas/).click();
  return p;
}

test('conjugar enseña antes las formas, y cambia las estrellas de ese tiempo y no las del verbo', async ({ page }) => {
  const p = await abrirElTiempo(page, 'w0003-presente');
  await expect(page.getByText('você, ele')).toBeVisible();
  await boton(page, 'Seguir').click();
  await contestar(page, p.palabra.pt);
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  const estados = (await bajarCopia(page)).split('\n').filter((l) => l.includes('"estrellas"')).map((l) => (JSON.parse(l) as { id: string }).id);
  expect(estados).toEqual(['w0003-presente']);
});

test('un hueco del pasado enseña antes el pasado de ese verbo, y no sus otros tiempos', async ({ page }) => {
  await abrirElTiempo(page, 'w0008-pasado');
  await expect(page.getByText('Pasado, hablé y he hablado')).toBeVisible();
  await expect(page.getByText('você, ele')).toHaveCount(1);
  await expect(page.getByText('foram', { exact: true })).toBeVisible();
});

const conNormas = (page: Page, material: string, cola: string[]) => conProgreso(page, [], {
  tandas: [{ id: 't', ejercicio: 'normas', material, cola, posicion: 0, aciertos: {}, falladas: [], inicio: '2027-01-01T10:00:00.000Z' }],
});
const enEspanol = (page: Page) => page.getByRole('textbox', { name: 'Escribe en español' });

test('practico una norma: se ve y luego se oculta, y la palabra fallada pasa a mi lista', async ({ page }) => {
  await conNormas(page, 'n03', ['n03-atención', 'n03-acción', 'n03-opción', 'n03-relación', 'n03-posición', 'n03-estación']);
  await boton(page, /Seguir donde ibas/).click();
  await expect(page.locator('.cabecera')).toContainText('-ción → -ção');
  await contestar(page, 'xxção');
  await expect(page.getByText('La norma está bien, la palabra no')).toBeVisible();
  await siguiente(page);
  await contestar(page, 'xxción');
  await expect(page.getByText('Aquí se aplica la norma')).toBeVisible();
  await siguiente(page);
  await contestar(page, 'opção');
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  for (let i = 0; i < 2; i += 1) { await siguiente(page); await expect(campo(page)).toHaveValue(''); await boton(page, 'No la sé').click(); }
  await siguiente(page);
  await expect(page.locator('.cabecera')).not.toContainText('→');
  const lineas = (await bajarCopia(page)).split('\n').filter(Boolean).map((l) => JSON.parse(l) as Record<string, unknown>);
  expect(lineas.filter((l) => l['ejercicio'] === 'normas' && 'escrito' in l).slice(0, 3)).toMatchObject([
    { norma: 'bien', resultado: 'mal' }, { norma: 'mal', resultado: 'mal' }, { norma: 'bien', resultado: 'bien' },
  ]);
  const de = (pt: string) => curso.palabras.find((p) => p.pt === pt)?.id;
  const conEstrellas = lineas.filter((l) => 'estrellas' in l).map((l) => l['id']);
  expect(conEstrellas).toEqual(expect.arrayContaining([de('atenção'), de('ação')]));
  expect(conEstrellas).not.toContain(de('opção'));
});

test('una norma también se pregunta al español, sin las teclas del portugués', async ({ page }) => {
  await conNormas(page, 'n01', ['n01-puerta-es', 'n01-suelo-es']);
  await boton(page, /Seguir donde ibas/).click();
  await expect(page.locator('h1')).toHaveText('porta');
  await expect(boton(page, 'ç')).toBeHidden();
  await enEspanol(page).fill('puerta');
  await boton(page, 'Comprobar').click();
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await expect(page.locator('.puntos')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Escuchar porta' })).toBeVisible();
  await siguiente(page);
  await enEspanol(page).fill('suela');
  await boton(page, 'Comprobar').click();
  await expect(page.getByText('Mal escrita')).toBeVisible();
  await expect(page.getByRole('combobox')).toHaveCount(0);
});

test('en todo mezclado también sale una frase con su hueco', async ({ page }) => {
  const frase = curso.ejemplos.find((e) => / noite /.test(e.pt));
  if (!frase) throw new Error('no hay frase con noite');
  await conNormas(page, 'todo', [frase.id]);
  await boton(page, /Seguir donde ibas/).click();
  await expect(page.locator('h1')).toContainText('___');
  await contestar(page, 'noche');
  await expect(page.getByText('Aquí se aplica la norma')).toBeVisible();
  await expect(page.locator('.frase')).toContainText('noite');
});

test('con las normas mezcladas no se dice cuál es', async ({ page }) => {
  await page.goto('./');
  await boton(page, /Normas/).click();
  expect(await pocoContraste(page)).toEqual([]);
  await boton(page, 'Las normas mezcladas').click();
  await expect(campo(page).or(enEspanol(page))).toBeVisible();
  await expect(page.locator('.cabecera')).not.toContainText('→');
});

test('una irregular se avisa, y vale cualquiera de sus dos traducciones', async ({ page }) => {
  await conNormas(page, 'todo', ['n05-chico', 'n03-lección']);
  await boton(page, /Seguir donde ibas/).click();
  await contestar(page, 'menino');
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  await siguiente(page);
  await contestar(page, 'leção');
  await expect(page.getByText('Esta se salta la norma')).toBeVisible();
  await siguiente(page);
  await page.locator('.fila .abre').click();
  await expect(page.getByRole('dialog')).toContainText('Se la saltan');
});

test('las expresiones del punto 1 están en el Libro, con a quién se le dicen', async ({ page }) => {
  await page.goto('./');
  await boton(page, 'Libro').click();
  await boton(page, 'Puntos').click();
  await page.locator('summary', { hasText: 'Expresiones' }).first().click();
  const una = page.locator('details[open] .caja');
  await expect(una).toHaveCount(curso.expresiones.filter((e) => e.punto === 1).length);
  await expect(una.first()).toContainText('Con todos');
  expect(await pocoContraste(page)).toEqual([]);
});

/** Contesta lo que haya en Memorizar. En el test se toca la buena, o la primera mala, y si no, se escribe. */
async function memorizar(page: Page, falla = false): Promise<void> {
  const h1 = await page.locator('h1').textContent();
  const pista = await page.locator('.cabecera p').textContent();
  const enTest = await page.locator('.opciones').isVisible();
  const delPortugues = enTest && await page.locator('h1').getAttribute('lang') === 'pt-BR';
  const p = curso.palabras.find((x) => (delPortugues ? x.pt === h1 : x.es.join(' / ') === h1 && x.pista === pista));
  if (!p) throw new Error(`no encuentro ${h1 ?? ''}`);
  if (enTest) {
    const buena = delPortugues ? p.es.join(' / ') : p.pt;
    const textos = await page.locator('.opciones button').allTextContents();
    expect(textos).toContain(buena);
    await page.locator('.opciones button').nth(textos.findIndex((x) => (x === buena) !== falla)).click();
    await expect(page.locator('.acertada')).toHaveText(buena);
    await expect(page.locator('.errada')).toHaveCount(falla ? 1 : 0);
  } else await contestar(page, p.pt);
  await siguiente(page);
}
const conEstrellas = async (page: Page): Promise<number> => (await bajarCopia(page)).split('\n').filter((l) => l.includes('"estrellas":1')).length;

test('memorizar empieza con el test, en las dos direcciones, y se sigue donde iba sin tocar las estrellas', async ({ page }) => {
  await page.goto('./');
  await darPorVistas(page);
  await boton(page, /Memorizar/).click();
  await expect(page.locator('.cabecera')).toContainText('Sabidas 0 de 10');
  await expect(page.locator('.opciones button')).toHaveCount(4);
  await memorizar(page, true);
  expect(await pocoContraste(page)).toEqual([]);
  for (let i = 0; i < 4; i += 1) await memorizar(page);
  // La segunda vez que sale una acertada va del español al portugués.
  await expect(page.locator('h1')).toHaveAttribute('lang', 'es');
  const iba = await page.locator('h1').textContent();
  expect(await conEstrellas(page)).toBe(0);
  await boton(page, 'Inicio').click();
  await boton(page, /Seguir donde ibas/).click();
  await expect(page.locator('h1')).toHaveText(iba ?? '');
});

test('memorizar acaba con una pasada final, y ahí sí cambian las estrellas', async ({ page }) => {
  const cola = curso.palabras.slice(0, 3).map((p) => p.id);
  const aciertos = Object.fromEntries(cola.map((id) => [id, 4]));
  await conProgreso(page, cola.map((id) => ({ id, estrellas: 0, aMano: false, aciertoEnFrase: false })), {
    tandas: [{ id: 't', ejercicio: 'memorizar', cola, posicion: 0, fase: 'rondas', aciertos, falladas: [], inicio: '2027-01-01T10:00:00.000Z' }],
  });
  await boton(page, /Seguir donde ibas/).click();
  await expect(page.locator('.cabecera')).toContainText('Sabidas 0 de 3');
  for (let i = 0; i < 3; i += 1) await memorizar(page);
  await expect(page.locator('.cabecera')).toContainText('Quedan 3');
  for (let i = 0; i < 3; i += 1) await memorizar(page);
  await expect(page.getByRole('heading', { name: 'Hecho' })).toBeVisible();
  await boton(page, 'Volver al inicio').click();
  expect(await conEstrellas(page)).toBe(3);
});
