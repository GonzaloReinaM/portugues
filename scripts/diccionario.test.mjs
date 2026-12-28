import { expect, it } from 'vitest';
import { diccionarioParaLaApp } from './diccionario.mjs';

const fila = (pt, es, formas = '') => ({ pt, es, formas, fuente: 'freedict' });

it('separa las listas y quita las del curso', () => {
  expect(diccionarioParaLaApp([fila('casa', 'casa'), fila('faca', 'cuchillo|navaja', 'facas')], [{ lema: 'cuchillo', formas: 'cuchillos' }], [{ pt: 'casa' }])).toEqual({
    entradas: [{ pt: 'faca', es: ['cuchillo', 'navaja'], formas: ['facas'] }], formas: { cuchillo: ['cuchillos'] },
  });
});
it('para si una sale dos veces o no tiene traducción', () => {
  expect(() => diccionarioParaLaApp([fila('faca', 'a'), fila('faca', 'b')], [], [])).toThrow('sale dos veces');
  expect(() => diccionarioParaLaApp([fila('faca', '')], [], [])).toThrow('no tiene traducción');
});
