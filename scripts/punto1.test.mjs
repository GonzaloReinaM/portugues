import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { crearDiccionario } from '../src/core/diccionario';
import { leerCsv } from './csv.mjs';
import { paraLaApp } from './para-la-app.mjs';
import { COLUMNAS } from './validar.mjs';

const app = paraLaApp({
  ...Object.fromEntries(Object.keys(COLUMNAS).map((n) => [n, leerCsv(readFileSync(`content/${n}.csv`, 'utf8'))])),
  gramatica: JSON.parse(readFileSync('content/gramatica.json', 'utf8')),
});
const diccionario = crearDiccionario(app);
// Los bloques van aparte, con sus pruebas en src/app/construcciones.test.ts.
const palabras = app.palabras.filter((p) => p.tipo !== 'bloque');
const punto1 = palabras.filter((p) => p.punto === 1);

describe('el punto 1 publicado', () => {
  it('tiene sus 371 palabras, cada una con su frase', () => {
    expect(punto1).toHaveLength(371);
    const trozos = (s) => ` ${s.toLowerCase().replace(/[^\p{L}\p{M}-]+/gu, ' ').trim()} `;
    const sale = (p) => {
      const { ejemplos, tiempos } = diccionario.abrir(p);
      const formas = [p.pt, ...p.formas, ...tiempos.flatMap((v) => [v.eu, v.voce, v.voces, v.nos])].map(trozos);
      return ejemplos.length > 0 && ejemplos.every((e) => formas.some((f) => trozos(e.pt).includes(f)));
    };
    expect(punto1.filter((p) => !sale(p)).map((p) => p.pt)).toEqual([]);
  });

  it('empieza por las 30 elegidas a mano', () => {
    expect(punto1.slice(0, 30).map((p) => p.pt)).toEqual([
      'oi', 'obrigado', 'eu', 'ser', 'bom dia', 'não', 'você', 'sim', 'por favor', 'conta',
      'estar', 'tudo bem', 'e', 'casa', 'de', 'comer', 'que', 'mãe', 'muito', 'tchau',
      'ter', 'desculpa', 'um', 'família', 'com', 'boa noite', 'ir', 'amigo', 'aqui', 'de nada',
    ]);
  });

  it('va delante de las palabras de prueba de otros puntos, que siguen', () => {
    expect(palabras.slice(0, punto1.length).every((p) => p.punto === 1)).toBe(true);
    expect(palabras.slice(punto1.length).map((p) => p.pt)).toEqual(expect.arrayContaining(['coração', 'ônibus', 'amanhã', 'copo', 'trabalho']));
    expect(new Set(app.palabras.map((p) => p.orden)).size).toBe(app.palabras.length);
  });

  it('en las 100 primeras no repite traducción dentro de la misma decena', () => {
    const repetidas = Array.from({ length: 10 }, (_, i) => punto1.slice(i * 10, i * 10 + 10).flatMap((p) => p.es))
      .flatMap((es, i) => es.filter((e, j) => es.indexOf(e) !== j).map((e) => `decena ${i + 1}: ${e}`));
    expect(repetidas).toEqual([]);
  });

  it('abre lo que se busca y lo que se toca', () => {
    expect(diccionario.buscar('obrigada').map((p) => p.pt)).toContain('obrigado');
    expect(diccionario.ficha('conta')?.es).toContain('cuenta');
  });
});
