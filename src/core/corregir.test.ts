import { describe, expect, it } from 'vitest';
import { corregir, corregirPalabra } from './corregir';
import type { Palabra } from './tipos';

describe('corregir', () => {
  it('quita espacios y mayúsculas antes de comparar', () => {
    expect(corregir('Coração ', 'coração')).toBe('bien');
  });
  it('las tildes no son fallo, pero se avisan', () => {
    expect(corregir('tambem', 'também')).toBe('tildes');
  });
  it('ç y ñ son letras, así que sin ellas es fallo', () => {
    expect(corregir('coracão', 'coração')).toBe('mal');
    expect(corregir('licao', 'lição')).toBe('mal');
    expect(corregir('espanol', 'español')).toBe('mal');
    expect(corregir('coraçao', 'coração')).toBe('tildes');
  });
  it('otra palabra es fallo', () => {
    expect(corregir('vaso', 'copo')).toBe('mal');
  });
});

describe('corregir una palabra con sus formas', () => {
  const palabra = (pt: string, tipo: string, formas: string[]) => ({ id: pt, pt, tipo, formas }) as Palabra;
  const direito = palabra('direito', 'adjetivo', ['direito', 'direita', 'direitos']);
  const ser = palabra('ser', 'verbo', ['ser', 'sou', 'é']);
  const sogro = palabra('sogro', 'sustantivo', ['sogro', 'sogra', 'sogros']);
  const familia = palabra('família', 'sustantivo', ['família', 'famílias']);
  const todas = [direito, ser, sogro, familia, palabra('sogra', 'sustantivo', [])];

  it('el femenino y el plural valen, y se dice cuál se ha escrito', () => {
    expect(corregirPalabra('Direita', direito, todas)).toEqual({ resultado: 'bien', forma: 'direita' });
    expect(corregirPalabra('familias', familia, todas)).toEqual({ resultado: 'tildes', forma: 'famílias' });
  });
  it('la que se pedía no lleva otra forma', () => {
    expect(corregirPalabra('direito', direito, todas)).toEqual({ resultado: 'bien' });
    expect(corregirPalabra('familia', familia, todas)).toEqual({ resultado: 'tildes' });
  });
  it('otra forma de un verbo es fallo', () => {
    expect(corregirPalabra('sou', ser, todas)).toEqual({ resultado: 'mal' });
  });
  it('si la forma es otra palabra del curso, es fallo', () => {
    expect(corregirPalabra('sogra', sogro, todas)).toEqual({ resultado: 'mal' });
    expect(corregirPalabra('sogros', sogro, todas)).toEqual({ resultado: 'bien', forma: 'sogros' });
  });
});
