import { expect, type Page } from '@playwright/test';
import { crearPreguntas } from '../src/core/preguntas';
import type { Contenido } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };
import { boton, campo, conProgreso, pocoContraste, responder, test } from './comun';

const curso = generado as Contenido;
const preguntas = crearPreguntas(curso);

const entera = (pt: string) => {
  const p = preguntas.frases.find((x) => x.entera && x.palabra.pt === pt);
  if (!p?.entera) throw new Error(`falta ${pt}`);
  return { ...p, entera: p.entera };
};
const idDe = (pt: string): string => curso.palabras.find((p) => p.pt === pt)?.id ?? '';
/** Las estrellas guardadas, sin salir del ejercicio. */
const estrellasEn = async (page: Page) => new Map(await page.evaluate(async () => {
  const base = await new Promise<IDBDatabase>((bien) => {
    const pedida = indexedDB.open('portugues');
    pedida.onsuccess = () => { bien(pedida.result); };
  });
  const todos = await new Promise<{ id: string; estrellas: number }[]>((bien) => {
    const pedidos = base.transaction('estados').objectStore('estados').getAll() as IDBRequest<{ id: string; estrellas: number }[]>;
    pedidos.onsuccess = () => { bien(pedidos.result); };
  });
  base.close();
  return todos.map((e): [string, number] => [e.id, e.estrellas]);
}));

/** «Ele fala com o meu pai», con todas sus palabras en una estrella. */
async function abrirLaFrase(page: Page): Promise<void> {
  const p = entera('Ele fala com o meu pai');
  await conProgreso(page, p.entera.palabras.map((w) => ({ id: w.id, estrellas: 1, aMano: false, aciertoEnFrase: false })), {
    tandas: [{ id: 't', ejercicio: 'frases', cola: [p.id], posicion: 0, aciertos: {}, falladas: [], inicio: '2027-01-01T10:00:00.000Z' }],
  });
  await boton(page, /Seguir donde ibas/).click();
}

test('lo que se deja a medio escribir sigue ahí al volver, y no pasa a la siguiente pregunta', async ({ page }) => {
  await abrirLaFrase(page);
  await campo(page).pressSequentially('ele fala');
  await boton(page, 'Salir').click();
  await page.reload();
  await boton(page, /Seguir donde ibas/).click();
  await expect(campo(page)).toHaveValue('ele fala');
  await boton(page, 'Salir').click();
  // Al escribir palabras, igual.
  await conProgreso(page, [], {
    tandas: [{ id: 'u', ejercicio: 'escribir', cola: [idDe('ele'), idDe('com')], posicion: 0, aciertos: {}, falladas: [], inicio: '2027-01-02T10:00:00.000Z' }],
  });
  await boton(page, /Seguir donde ibas/).click();
  await expect(campo(page)).toHaveValue('');
  await campo(page).pressSequentially('el');
  await boton(page, 'Salir').click();
  await boton(page, /Seguir donde ibas/).click();
  await expect(campo(page)).toHaveValue('el');
  await campo(page).pressSequentially('e');
  await boton(page, 'Comprobar').click();
  await boton(page, 'Siguiente').click();
  await expect(campo(page)).toHaveValue('');
});

test('una frase entera: suben las que están bien y baja solo la que toco', async ({ page }) => {
  await abrirLaFrase(page);
  await expect(page.locator('h1')).toHaveText('Él habla con mi padre');
  await campo(page).pressSequentially('ele fala com meu mãe');
  await expect(boton(page, 'Comprobar')).toBeEnabled();
  await page.keyboard.press('Enter');
  await expect(page.getByText('No es igual')).toBeVisible();
  // El artículo delante de un posesivo se puede quitar, así que solo se señala lo otro.
  await expect(page.locator('.falla')).toHaveText(['mãe']);
  await expect(page.locator('.entera .buena')).toHaveText(['pai']);
  expect(await pocoContraste(page)).toEqual([]);
  await expect(boton(page, 'Siguiente')).toBeInViewport();
  await page.locator('.entera').getByRole('button', { name: 'pai' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Puse otra palabra' }).click();
  await expect(page.locator('.entera .marcada')).toHaveText(['pai']);
  expect(await pocoContraste(page)).toEqual([]);
  const tras = await estrellasEn(page);
  expect([tras.get(idDe('ele')), tras.get(idDe('com')), tras.get(idDe('pai'))]).toEqual([2, 2, 0]);
  // Se puede deshacer, y entonces no pierde nada.
  await page.locator('.entera').getByRole('button', { name: 'pai' }).click();
  await boton(page, 'Esta la tuve bien').click();
  await expect(page.locator('.entera .marcada')).toHaveCount(0);
  expect((await estrellasEn(page)).get(idDe('pai'))).toBe(1);
  await boton(page, 'También vale').click();
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
  expect((await estrellasEn(page)).get(idDe('pai'))).toBe(2);
  await boton(page, 'Siguiente').click();
  await expect(page.getByRole('heading', { name: 'Hecho' })).toBeVisible();
});

test('al acabar de memorizar salen frases con esas palabras', async ({ page }) => {
  const p = entera('Ele fala com o meu pai');
  const cola = [p.elemento];
  await conProgreso(page, p.entera.palabras.map((w) => ({ id: w.id, estrellas: 0, aMano: false, aciertoEnFrase: false })), {
    tandas: [{ id: 't', ejercicio: 'memorizar', cola, posicion: 0, fase: 'final', aciertos: {}, falladas: [], inicio: '2027-01-01T10:00:00.000Z' }],
  });
  await boton(page, /Seguir donde ibas/).click();
  const palabra = curso.palabras.find((w) => w.id === p.elemento);
  await campo(page).fill(palabra?.pt ?? '');
  await boton(page, 'Comprobar').click();
  await boton(page, 'Siguiente').click();
  await boton(page, 'Ahora, en frases').click();
  await expect(page.locator('h1')).toHaveText('Él habla con mi padre');
  await campo(page).fill('Ele fala com o meu pai');
  await boton(page, 'Comprobar').click();
  await expect(page.getByText('Bien', { exact: true })).toBeVisible();
});

test('las estrellas que pongo en la ficha no se pierden al marcar otra palabra', async ({ page }) => {
  await abrirLaFrase(page);
  await responder(page, 'ele fala com o meu mãe');
  const tocar = (nombre: RegExp) => page.locator('.entera').getByRole('button', { name: nombre }).click();
  await tocar(/^Ele$/);
  const panel = page.getByRole('dialog');
  await panel.getByRole('button', { name: 'Ver su ficha' }).click();
  const estrellas = panel.getByRole('button', { name: /Tocar para cambiar/ });
  await estrellas.click();
  await expect(estrellas).toHaveAccessibleName(/Me la sé/);
  await panel.getByRole('button', { name: 'Cerrar' }).click();
  await tocar(/^pai$/);
  await boton(page, 'Puse otra palabra').click();
  await expect(page.locator('.entera .marcada')).toHaveText(['pai']);
  const tras = await estrellasEn(page);
  expect([tras.get(idDe('ele')), tras.get(idDe('pai'))]).toEqual([3, 0]);
  // Lo último que digo de una palabra es lo que vale.
  await tocar(/^Ele$/);
  await boton(page, 'Puse otra palabra').click();
  await expect(page.locator('.entera .marcada')).toHaveText(['Ele', 'pai']);
  expect((await estrellasEn(page)).get(idDe('ele'))).toBe(0);
});

test('en otro orden se entiende, enseña como lo dice el curso y no cuenta como fallada', async ({ page }) => {
  await abrirLaFrase(page);
  await responder(page, 'Com o meu pai ele fala');
  await expect(page.getByText('Se entiende. Así lo dice el curso')).toBeVisible();
  await expect(page.getByText('Com o meu pai ele fala')).toBeVisible();
  await expect(page.getByText('No es igual')).toHaveCount(0);
  expect((await estrellasEn(page)).get(idDe('pai'))).toBe(2);
});
