import { expect, it } from 'vitest';
import { elegir } from '../core/elegir';
import { acertar } from '../core/estrellas';
import type { Contenido, Estado } from '../core/tipos';
import generado from '../generado/contenido.json';

it('con tres tandas al día y todo acertado, en 30 días salen todas las palabras del curso', () => {
  const { palabras } = generado as Contenido;
  const estados = new Map<string, Estado>();
  for (let d = 1; d <= 30; d += 1) {
    for (const hora of [9, 13, 18]) {
      const ahora = new Date(2027, 0, d, hora).toISOString();
      for (const { id } of elegir('seguir', palabras, { estados: [...estados.values()], marcas: [] }, ahora)) {
        estados.set(id, acertar(id, estados.get(id), ahora, 'escribir'));
      }
    }
  }
  expect(estados.size).toBe(palabras.length);
});
