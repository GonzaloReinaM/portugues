import { describe, expect, it } from 'vitest';
import { NIVELES, nivelDe, type Nivel } from '../core/elegir';
import { crearPreguntas, cuantasHay, deFrases, filtrar, tocan, type Filtro } from '../core/preguntas';
import type { Contenido, Estado } from '../core/tipos';
import generado from '../generado/contenido.json';

const preguntas = crearPreguntas(generado as Contenido);
const AHORA = '2027-01-10T10:00:00.000Z';
const MODOS = ['escribir', 'memorizar', 'frases', 'gramatica'] as const;
const FORMAS = [undefined, 'hueco', 'entera'] as const;
/** Una de cada nivel, repetido por todo el curso. */
const elementos = [...new Set(MODOS.flatMap((m) => preguntas[m].map((p) => p.elemento)))];
const estados = elementos.flatMap((id, i): Estado[] => {
  const n = NIVELES[i % NIVELES.length] ?? 'nueva';
  return n === 'nueva' ? [] : [{ id, estrellas: n, aMano: true, aciertoEnFrase: false, vistaEl: AHORA }];
});
const progreso = { estados, marcas: [] };
const de = new Map(estados.map((e) => [e.id, e]));
const puntos = [...new Set(preguntas.escribir.map((p) => p.punto))];

describe('elegir qué practicar', () => {
  const casos = MODOS.flatMap((modo) => (modo === 'frases' ? FORMAS : [undefined]).flatMap((forma) =>
    [[], ...puntos.map((p) => [p])].flatMap((p) => [[], ...NIVELES.map((n): Nivel[] => [n])].map((niveles) => ({ modo, filtro: { puntos: p, niveles, forma } satisfies Filtro })))));

  it('si dice que hay, sale una tanda, y solo con lo pedido', () => {
    let conAlgo = 0;
    for (const { modo, filtro } of casos) {
      const caso = JSON.stringify({ modo, ...filtro });
      const hay = cuantasHay(preguntas[modo], filtro, progreso, AHORA);
      const van = filtrar(preguntas[modo], filtro, new Set(de.keys()));
      const ids = tocan(modo, 'seguir', van, progreso, AHORA, filtro);
      expect(ids.length > 0, caso).toBe(hay > 0);
      if (hay) conAlgo += 1;
      for (const id of ids) {
        const suyas = van.filter((p) => p.elemento === id);
        const nivel = nivelDe(de.get(id), AHORA);
        if (filtro.niveles.length) expect(filtro.niveles, caso).toContain(nivel);
        if (filtro.puntos.length) expect(filtro.puntos, caso).toContain(suyas[0]?.punto);
        // Cada una tiene de verdad algo que preguntar.
        const cuales = modo === 'frases' && !filtro.forma ? deFrases(suyas, nivel === 'nueva' ? 0 : nivel, new Set(de.keys())) : suyas;
        expect(cuales.length, `${caso} ${id}`).toBeGreaterThan(0);
        if (filtro.forma) expect(cuales.every((p) => (filtro.forma === 'hueco' ? p.hueco : p.entera)), caso).toBe(true);
      }
    }
    expect(conAlgo).toBeGreaterThan(20);
  });
  it('dos puntos juntos son la suma de los dos', () => {
    const [a = 0, b = 0] = puntos;
    const n = (...p: number[]): number => cuantasHay(preguntas.escribir, { puntos: p, niveles: [] }, progreso, AHORA);
    expect(n(a, b)).toBe(n(a) + n(b));
    expect(n()).toBeGreaterThan(n(a));
  });
  it('una frase entera no lleva una palabra distinta del español sin ver', () => {
    const enteras = filtrar(preguntas.frases, { puntos: [], niveles: [], forma: 'entera' }, new Set());
    expect(enteras.length).toBeGreaterThan(0);
    expect(enteras.flatMap((p) => p.entera?.palabras ?? []).filter((x) => x.parecido === 'distinta')).toEqual([]);
  });
});
