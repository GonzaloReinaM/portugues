import { describe, expect, it } from 'vitest';
import { corregir } from './corregir';
import { crearDiccionario } from './diccionario';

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

describe('diccionario', () => {
  const d = crearDiccionario({
    palabras: [{ id: 'w', es: 'corazón', pt: 'coração', punto: 1, norma: '' }],
    normas: [], ejemplos: [], gramatica: [],
    verbos: [{ id: 'v', es: 'ser', pt: 'ser', eu: 'sou', voce: 'é', nos: 'somos', voces: 'são', punto: 1 }],
  });
  it('busca en los dos idiomas sin tildes', () => {
    expect(d.buscar('corac')[0]?.pt).toBe('coração');
    expect(d.buscar('corazon')[0]?.pt).toBe('coração');
  });
  it('encuentra un verbo por una forma conjugada', () => {
    expect(d.ficha('São')?.pt).toBe('ser');
  });
});
