import { describe, expect, it } from 'vitest';
import { ordenar, siguientes } from './orden';
import type { Estado, Palabra } from './tipos';

const palabra = (id: string, parecido: string) => ({ id, parecido }) as Palabra;
/** «A*» es distinta del español. En `vistas` van las que ya tienen estrellas. */
const sale = (tanda: string, vistas: string[] = []) =>
  ordenar(tanda.split(' ').map((x) => palabra(x.replace('*', ''), x.endsWith('*') ? 'distinta' : 'igual')), new Set(vistas))
    .map(({ palabra: p, ver }) => (ver ? `ver ${p.id}` : p.id)).join(', ');

describe('ver la palabra antes de preguntarla', () => {
  it.each([
    ['A* B C D', 'ver A, B, C, A, D'],
    ['A*', 'ver A, A'],
    ['A* B* C D', 'ver A, ver B, C, A, B, D'],
    ['A* B', 'ver A, B, A'],
    ['A* B* C* D', 'ver A, ver B, ver C, A, B, C, D'],
    ['A B C*', 'A, B, ver C, C'],
    ['A* B*', 'ver A, ver B, A, B'],
  ])('%s', (tanda, esperado) => { expect(sale(tanda)).toBe(esperado); });

  it('una que ya se ha visto se pregunta directamente', () => {
    expect(sale('A* B', ['A'])).toBe('A, B');
  });
  it.each(['igual', 'casi igual', 'con norma'])('«%s» se pregunta directamente', (parecido) => {
    expect(ordenar([palabra('A', parecido)], new Set())).toEqual([{ palabra: palabra('A', parecido), ver: false }]);
  });
  it('sin palabras no sale nada', () => { expect(ordenar([], new Set())).toEqual([]); });

  it('cada palabra se pregunta una vez, y nunca antes de enseñarla', () => {
    const tanda = Array.from({ length: 60 }, (_, i) => palabra(String(i), i * i % 7 < 3 ? 'distinta' : 'igual'));
    const pasos = ordenar(tanda, new Set(['1', '7']));
    const preguntas = pasos.filter((p) => !p.ver).map((p) => p.palabra.id);
    expect(preguntas.toSorted()).toEqual(tanda.map((p) => p.id).toSorted());
    for (const [i, paso] of pasos.entries()) {
      if (paso.ver) expect(pasos.findIndex((p) => !p.ver && p.palabra === paso.palabra)).toBeGreaterThan(i);
    }
  });
});

describe('las 10 de una tanda', () => {
  const curso = (n: number) => Array.from({ length: n }, (_, i) => palabra(`p${String(i + 1)}`, 'igual'));
  const vista = (id: string, dia: number): Estado =>
    ({ id, estrellas: 0, aMano: false, aciertoEnFrase: false, vistaEl: `2027-01-0${String(dia)}T10:00:00.000Z` });
  const ids = (n: number, estados: Estado[] = []) => siguientes(curso(n), estados).map((p) => p.id).join(' ');

  it('van por orden', () => { expect(ids(30)).toBe('p1 p2 p3 p4 p5 p6 p7 p8 p9 p10'); });
  it('con 4 palabras hace una tanda de 4', () => { expect(ids(4)).toBe('p1 p2 p3 p4'); });
  it('sigue por las que no han salido, y luego por las que hace más que no salen', () => {
    expect(ids(12, [vista('p1', 2), vista('p2', 2)])).toBe('p3 p4 p5 p6 p7 p8 p9 p10 p11 p12');
    expect(ids(11, [vista('p1', 3), vista('p2', 2), vista('p3', 1)])).toBe('p4 p5 p6 p7 p8 p9 p10 p11 p3 p2');
  });
});
