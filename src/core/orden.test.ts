import { describe, expect, it } from 'vitest';
import { empezarTanda } from './contestar';
import { ordenar, pasoDe, pocasNuevas, retomar, type EnTanda } from './orden';

const palabra = (id: string, parecido: string): EnTanda => ({ id, elemento: id, ensenar: parecido === 'distinta' });
/** Las pantallas de una tanda entera, una tras otra. */
function recorrer(palabras: EnTanda[], vistas: Set<string>): { palabra: EnTanda; ver: boolean }[] {
  let tanda = empezarTanda('t', 'escribir', ordenar(palabras, vistas).map((p) => p.id), '');
  const pasos = [];
  for (let paso = pasoDe(tanda, palabras, vistas); paso; paso = pasoDe(tanda, palabras, vistas)) {
    pasos.push(paso);
    if (paso.ver) vistas.add(paso.palabra.id);
    else tanda = { ...tanda, posicion: tanda.posicion + 1 };
  }
  return pasos;
}
/** «A*» es distinta del español. En `vistas` van las que ya tienen estrellas. */
const sale = (tanda: string, vistas: string[] = []) =>
  recorrer(tanda.split(' ').map((x) => palabra(x.replace('*', ''), x.endsWith('*') ? 'distinta' : 'igual')), new Set(vistas))
    .map(({ palabra: p, ver }) => (ver ? `ver ${p.id}` : p.id)).join(', ');

describe('ver la palabra antes de preguntarla', () => {
  it.each([
    ['A* B C D', 'ver A, B, C, A, D'],
    ['A*', 'ver A, A'],
    ['A* B* C D', 'ver A, ver B, C, A, B, D'],
    ['A* B', 'ver A, B, A'],
    ['A* B* C* D', 'ver A, ver B, ver C, A, B, C, D'],
    ['A B C*', 'ver C, A, B, C'],
    ['A* B*', 'ver A, ver B, A, B'],
  ])('%s', (tanda, esperado) => { expect(sale(tanda)).toBe(esperado); });

  it('una que ya se ha visto se pregunta directamente', () => {
    expect(sale('A* B', ['A'])).toBe('A, B');
  });
  it.each(['igual', 'casi igual', 'con norma'])('«%s» se pregunta directamente', (parecido) => {
    expect(recorrer([palabra('A', parecido)], new Set())).toEqual([{ palabra: palabra('A', parecido), ver: false }]);
  });
  it('con dos preguntas de lo mismo se enseña una vez, y antes de las dos', () => {
    const dos = ['A1', 'B', 'A2', 'C'].map((id) => ({ id, elemento: id.charAt(0), ensenar: id.startsWith('A') }));
    let tanda = empezarTanda('t', 'gramatica', ordenar(dos, new Set()).map((p) => p.id), '');
    const vistas = new Set<string>();
    const sale: string[] = [];
    for (let paso = pasoDe(tanda, dos, vistas); paso; paso = pasoDe(tanda, dos, vistas)) {
      sale.push(paso.ver ? 'ver' : paso.palabra.id);
      if (paso.ver) vistas.add(paso.palabra.elemento);
      else tanda = { ...tanda, posicion: tanda.posicion + 1 };
    }
    expect(sale.filter((x) => x === 'ver')).toHaveLength(1);
    expect(sale[0]).toBe('ver');
    expect(sale.slice(1).toSorted()).toEqual(['A1', 'A2', 'B', 'C']);
  });
  it('de lo nuevo solo caben unas pocas, y el sitio de las demás lo llenan más preguntas de esas', () => {
    const todas = ['a', 'b', 'c', 'd', 'e'].flatMap((e) => [1, 2, 3].map((n) => ({ id: e + String(n), elemento: e, ensenar: true })));
    const primeras = todas.filter((p) => p.id.endsWith('1'));
    const van = (...vistas: string[]) => pocasNuevas(primeras, todas, new Set(vistas), 2).map((p) => p.id).join(' ');
    expect(van()).toBe('a1 b1 a2 b2 a3');
    expect(van('c')).toBe('a1 b1 c1 a2 b2');
    expect(van('a', 'b', 'c')).toBe('a1 b1 c1 d1 e1');
  });
  it('sin palabras no sale nada', () => { expect(recorrer([], new Set())).toEqual([]); });

  it('cada palabra se pregunta una vez, y nunca antes de enseñarla', () => {
    const tanda = Array.from({ length: 60 }, (_, i) => palabra(String(i), i * i % 7 < 3 ? 'distinta' : 'igual'));
    const pasos = recorrer(tanda, new Set(['1', '7']));
    const preguntas = pasos.filter((p) => !p.ver).map((p) => p.palabra.id);
    expect(preguntas.toSorted()).toEqual(tanda.map((p) => p.id).toSorted());
    for (const [i, paso] of pasos.entries()) {
      if (paso.ver) expect(pasos.findIndex((p) => !p.ver && p.palabra === paso.palabra)).toBeGreaterThan(i);
    }
  });
});

describe('retomar una tanda', () => {
  const palabras = 'A B C D'.split(' ').map((id) => palabra(id, 'igual'));
  const aMedias = { ...empezarTanda('t', 'escribir', ['A', 'X', 'C', 'Y', 'D'], ''), posicion: 2 };
  it('sigue por la misma y salta las que ya no están', () => {
    const tanda = retomar(aMedias, palabras);
    expect(tanda).toMatchObject({ cola: ['A', 'X', 'C', 'D'], posicion: 2 });
    expect(pasoDe(tanda, palabras, new Set())?.palabra.id).toBe('C');
  });
  it('si no queda ninguna no toca nada', () => {
    expect(pasoDe(retomar({ ...aMedias, posicion: 5 }, palabras), palabras, new Set())).toBeUndefined();
  });
});
