import { describe, expect, it } from 'vitest';
import { corregir } from './corregir';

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
