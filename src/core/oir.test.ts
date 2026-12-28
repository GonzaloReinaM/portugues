import { expect, it } from 'vitest';
import { cuatroDichas, paraEscuchar, porTema, siguientes, type Dicha } from './oir';
import type { Contenido, Expresion } from './tipos';

const e = (id: string, tema: string): Expresion => ({ id, tema, pt: `pt ${id}`, es: `es ${id}` }) as Expresion;
const muchas: Dicha[] = Array.from({ length: 15 }, (_, i) => ({ id: `d${i}`, pt: `pt ${i}`, es: `es ${i}` }));

it('Ayuda va la primera, las de cada día las últimas, y una situación nueva entre medias', () => {
  expect(porTema([e('1', ''), e('2', 'Playa'), e('3', 'Hotel'), e('4', 'Ayuda'), e('5', 'Hotel')]).map(({ tema, suyas }) => [tema, suyas.length]))
    .toEqual([['Ayuda', 1], ['Hotel', 2], ['Playa', 1], ['', 1]]);
});

it('para escuchar van las hechas y las cortas de palabras vistas, sin diálogos', () => {
  const frase = (id: string, palabra: string, pt: string) => ({ id, palabra, pt, es: 'x', hablada: '' });
  const c = { expresiones: [e('1', '')], ejemplos: [frase('a', 'w1', 'Oi'), frase('b', 'w2', 'Olá'), frase('c', 'w1', 'x'.repeat(46)), frase('d', 'w1', '— Oi. — Olá.')] } as unknown as Contenido;
  expect(paraEscuchar(c, new Set(['w1'])).map((x) => x.id)).toEqual(['1', 'a']);
});

it('salen diez, primero las que no han salido', () => {
  const van = siguientes(muchas, new Set(muchas.slice(0, 8).map((d) => d.id)));
  expect(van).toHaveLength(10);
  expect(new Set(van.slice(0, 7).map((d) => d.id))).toEqual(new Set(muchas.slice(8).map((d) => d.id)));
});

it('se elige entre cuatro distintas, y una es la buena', () => {
  const [buena] = muchas as [Dicha];
  const iguales = [...muchas.slice(0, 5), { id: 'z', pt: 'otra', es: buena.es }];
  for (let i = 0; i < 30; i += 1) {
    const van = cuatroDichas(buena, iguales);
    expect(van).toContain(buena);
    expect(new Set(van.map((d) => d.es)).size).toBe(4);
  }
});
