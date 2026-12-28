import { expect } from '@playwright/test';
import { boton, campo, conProgreso, pocoContraste, test } from './comun';
import type { Contenido } from '../src/core/tipos';
import generado from '../src/generado/contenido.json' with { type: 'json' };

const curso = generado as Contenido;
const deUno = curso.palabras.filter((p) => p.punto === 1 && p.parecido !== 'distinta').slice(0, 3);
/** Con las mismas estrellas y de otro punto. No tiene que salir. */
const deOtro = curso.palabras.filter((p) => p.punto !== 1).slice(0, 1);

test('elijo ejercicio, punto y estrellas, dice cuántas hay y solo salen esas', async ({ page }) => {
  await conProgreso(page, [...deUno, ...deOtro].map((p) => ({ id: p.id, estrellas: 2, aMano: true, aciertoEnFrase: false, vistaEl: '2027-01-01T10:00:00.000Z' })));
  await boton(page, 'Elegir qué practicar').click();
  await boton(page, 'Escribir').click();
  await boton(page, 'Punto 1').click();
  // Con las verdes no hay ninguna, y lo dice.
  await boton(page, 'Me la sé').click();
  await expect(boton(page, 'No hay ninguna')).toBeDisabled();
  await boton(page, 'Me la sé').click();
  await boton(page, 'Casi').click();
  expect(await pocoContraste(page)).toEqual([]);
  await boton(page, 'Empezar, hay 3').click();
  await expect(campo(page)).toBeVisible();
  await expect(page.getByText('Quedan 3')).toBeVisible();
  await boton(page, 'Salir').click();
  // Se acuerda de lo último.
  await boton(page, 'Elegir qué practicar').click();
  await expect(boton(page, 'Empezar, hay 3')).toBeVisible();
  await expect(boton(page, 'Punto 1')).toHaveAttribute('aria-pressed', 'true');
});

test('en las frases se elige con hueco o enteras, y un punto se practica desde el Libro', async ({ page }) => {
  await page.goto('./');
  await boton(page, 'Libro').click();
  await boton(page, 'Puntos').click();
  await boton(page, 'Practicar el punto 1').click();
  await expect(boton(page, 'Punto 1')).toHaveAttribute('aria-pressed', 'true');
  await expect(boton(page, 'Enteras')).toHaveCount(0);
  await boton(page, 'Frases').click();
  await boton(page, 'Enteras').click();
  await page.getByRole('button', { name: /^Empezar, hay/ }).click();
  await expect(page.getByRole('textbox', { name: 'Escribe en portugués' })).toBeVisible();
  await expect(page.locator('h1')).not.toContainText('_');
});

test('en las frases, una palabra distinta del español y sin ver se enseña antes de preguntarla', async ({ page }) => {
  await page.goto('./');
  await boton(page, 'Elegir qué practicar').click();
  await boton(page, 'Frases').click();
  await boton(page, 'Con hueco').click();
  await page.getByRole('button', { name: /^Empezar, hay/ }).click();
  // *Oi* es la primera del curso.
  await expect(page.locator('section h1')).toHaveText('oi');
  await expect(page.getByText('Palabra nueva')).toBeVisible();
  await expect(campo(page)).toHaveCount(0);
  await expect(page.locator('section table')).toHaveCount(0);
  await boton(page, 'Seguir').click();
  await expect(page.locator('section h1')).not.toHaveText('oi');
});
