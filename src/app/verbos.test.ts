import { describe, expect, it } from 'vitest';
import { queForma } from '../core/conjugar';
import { crearDiccionario } from '../core/diccionario';
import type { Contenido } from '../core/tipos';
import generado from '../generado/contenido.json';

const curso = generado as Contenido;
const diccionario = crearDiccionario(curso);
const PRIMEROS = ['presente', 'pasado', 'imperfecto'];

describe('todos los tiempos de todos los verbos', () => {
  it('el presente va primero, detrás los dos pasados, y luego los demás', () => {
    const verbos = curso.palabras.filter((p) => curso.conjugaciones.some((c) => c.palabra === p.id)).map(diccionario.abrir);
    expect(verbos.length).toBeGreaterThanOrEqual(200);
    expect(verbos.filter((v) => v.tiempos.map((x) => x.tiempo).join() !== PRIMEROS.join() || v.masTiempos.length !== 7).map((v) => v.pt)).toEqual([]);
  });

  it('ninguna palabra que es un verbo se queda sin tiempos', () => {
    expect(curso.palabras.filter((p) => p.tipo.startsWith('verbo') && !diccionario.abrir(p).masTiempos.length).map((p) => p.pt)).toEqual([]);
  });

  it.each([
    ['começou', 'começar', [{ tiempo: 'pasado', personas: ['voce'] }]],
    ['deixe', 'deixar', [{ tiempo: 'subjuntivo', personas: ['eu', 'voce'] }]],
    ['quiser', 'querer', [{ tiempo: 'subjuntivo-futuro', personas: ['eu', 'voce'] }]],
    ['falando', 'falar', [{ tiempo: 'gerundio', personas: [] }]],
  ])('«%s» es de %s, y se dice cuál es', (forma, verbo, cuales) => {
    const f = diccionario.ficha(forma);
    expect(f?.pt).toBe(verbo);
    expect(f?.tiempos[0]?.tiempo).toBe('presente');
    expect(queForma(forma, [...f?.tiempos ?? [], ...f?.masTiempos ?? []])).toEqual(cuales);
  });
});
