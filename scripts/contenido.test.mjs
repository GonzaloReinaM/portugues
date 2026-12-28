import { describe, expect, it } from 'vitest';
import { leerCsv } from './csv.mjs';
import { validar } from './validar.mjs';

describe('contenido', () => {
  it('lee comas dentro de comillas', () => {
    expect(leerCsv('a,b\n"uno, dos",tres\n')).toEqual([{ a: 'uno, dos', b: 'tres' }]);
  });
  it('avisa si desaparece un id publicado', () => {
    expect(validar({}, ['w0001'])[0]).toContain('w0001');
  });
  it('avisa si un ejemplo apunta a una palabra que no existe', () => {
    const ejemplos = [{ id: 'e1', palabra: 'w9', pt: 'a', es: 'b', estado: 'activa' }];
    expect(validar({ ejemplos }, [])).toEqual(['e1: la palabra w9 no existe']);
  });
});
