import { expect, it } from 'vitest';
import { crearNombres } from '../core/nombres';
import { crearPreguntas } from '../core/preguntas';
import { crearTextos, pasosDe } from '../core/textos';
import type { Contenido } from '../core/tipos';
import generado from '../generado/contenido.json';

const curso = generado as Contenido;
const preguntas = crearPreguntas(curso);
const nombre = crearNombres(curso, preguntas.normas);

it('todo lo que se puede tener delante al apuntar una nota tiene nombre', () => {
  const delante = [
    ...Object.values(preguntas).flat().map((p) => p.elemento),
    ...crearTextos(curso).flatMap((x) => pasosDe(x)).map((p) => p.id),
  ];
  expect(delante.length).toBeGreaterThan(500);
  expect(delante.filter((id) => !nombre(id))).toEqual([]);
});

it('una palabra se llama por su forma de siempre, y una página por su título', () => {
  for (const p of curso.palabras) expect(nombre(p.id)).toBe(p.pt);
  for (const g of curso.gramatica) expect(nombre(g.id)).toBe(g.titulo);
  expect(nombre('no-existe')).toBeUndefined();
});
