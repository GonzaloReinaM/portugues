import { describe, expect, it } from 'vitest';
import { corregir } from './corregir';
import { exportar } from './exportar';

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

describe('exportar', () => {
  it('lleva cabecera y recuento final', () => {
    const lineas = exportar({ respuestas: [], notas: [] }, '1', '2027-01-01').trim().split('\n');
    expect(JSON.parse(lineas[0] ?? '')).toMatchObject({ tipo: 'meta', formato: 1 });
    expect(JSON.parse(lineas.at(-1) ?? '')).toEqual({ tipo: 'fin', respuestas: 0, notas: 0 });
  });
});
