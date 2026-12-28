import { describe, expect, it } from 'vitest';
import { leerCsv } from './csv.mjs';
import { validarPalabras } from './validar.mjs';

describe('contenido', () => {
  it('lee comas dentro de comillas', () => {
    expect(leerCsv('a,b\n"uno, dos",tres\n')).toEqual([{ a: 'uno, dos', b: 'tres' }]);
  });
  it('avisa si desaparece un id publicado', () => {
    expect(validarPalabras([], ['w0001'])[0]).toContain('w0001');
  });
});
