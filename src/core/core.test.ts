import { describe, expect, it } from 'vitest';
import { corregir } from './corregir';
import { exportar } from './exportar';
import { crearDiccionario } from './diccionario';
import { importar } from './importar';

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
    const lineas = exportar({ respuestas: [], notas: [], estados: [], tandas: [] }, '1', '2027-01-01').trim().split('\n');
    expect(JSON.parse(lineas[0] ?? '')).toMatchObject({ tipo: 'meta', formato: 2 });
    expect(JSON.parse(lineas.at(-1) ?? '')).toEqual({ tipo: 'fin', respuestas: 0, notas: 0, estados: 0, tandas: 0 });
  });
});

describe('copia', () => {
  const origen = { id: '1', dispositivo: 'd', perfil: 'p', fecha: 'f', version: 'v' };
  const datos = {
    respuestas: [],
    notas: [{ ...origen, pantalla: 'libro', texto: 'hola' }],
    estados: [{ id: 'w', estrellas: 2 as const, aMano: true, aciertoEnFrase: false }],
    tandas: [{ id: 't', ejercicio: 'escribir' as const, cola: ['w'], posicion: 0, falladas: [], inicio: 'f' }],
  };
  const texto = exportar(datos, 'v', 'f');

  it('lo que se exporta se vuelve a leer igual', () => {
    expect(importar(texto)).toEqual({ ...datos, fecha: 'f' });
  });
  it('las copias de antes, sin estrellas, siguen valiendo', () => {
    const vieja = [
      { tipo: 'meta', formato: 1, version: '0.2.1', fecha: 'f' },
      { tipo: 'nota', ...datos.notas[0] },
      { tipo: 'fin', respuestas: 0, notas: 1 },
    ].map((l) => JSON.stringify(l)).join('\n');
    expect(importar(vieja)).toMatchObject({ notas: datos.notas, estados: [], tandas: [] });
  });
  it('rechaza unas estrellas imposibles', () => {
    expect(() => importar(texto.replace('"estrellas":2', '"estrellas":7'))).toThrow('formato');
  });
  it('rechaza un fichero cortado', () => {
    expect(() => importar(texto.split('\n').slice(0, 2).join('\n'))).toThrow('incompleta');
  });
  it('rechaza un fichero que no es una copia', () => {
    expect(() => importar('hola')).toThrow('formato');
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
