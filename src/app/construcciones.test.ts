import { describe, expect, it } from 'vitest';
import { bloquesQueTocan, crearBloques, esBloque } from '../core/bloques';
import { crearConstrucciones, type Nota } from '../core/construcciones';
import { crearDiccionario } from '../core/diccionario';
import { crearEnteras } from '../core/frases';
import { crearTextos } from '../core/textos';
import type { Contenido } from '../core/tipos';
import generado from '../generado/contenido.json';

const curso = generado as Contenido;
const entera = crearEnteras(curso);
const notasDe = crearConstrucciones(curso);
/** Las que llevan una palabra de fuera del curso no se escriben, pero se explican igual. */
const suelta = (pt: string, es: string) => {
  const partes = pt.split(/(\p{L}+)/u).filter(Boolean);
  const bloques = crearBloques(curso.palabras)(partes);
  return { trozos: partes.map((texto, i) => ({ texto, ...(bloques[i] && { bloque: bloques[i] }) })), palabras: [], es };
};
const porque = (pt: string, es = ''): Nota[] => notasDe(entera(pt, es) ?? suelta(pt, es));
const trozos = (pt: string, es?: string): string[] => porque(pt, es).filter((n) => !n.pieza).map((n) => n.trozo);
const frases = [...curso.usos, ...curso.ejemplos, ...curso.textos.flatMap((x) => x.frases)];
const todas = frases.map((f) => ({ ...f, notas: porque(f.pt, f.es) }));

describe('por qué va así una frase', () => {
  it('a namorada dele: dice por qué no es sua', () => {
    const [nota] = porque('Ela é a namorada dele.', 'Es la novia de él.').filter((n) => n.trozo === 'a namorada dele');
    expect(nota).toMatchObject({ desde: 2, hasta: 4, estructura: 'g04' });
    expect(nota?.porque).toMatch(/sua.*tu/);
  });

  it.each([
    ['Eu gosto da sua casa.', 'Me gusta tu casa.', ['gosto da', 'da sua casa', 'sua casa']],
    ['Me dá um café?', '¿Me das un café?', ['Me dá']],
    ['Eu vou te contar.', 'Te lo voy a contar.', ['vou te contar']],
    ['A gente está comendo.', 'Estamos comiendo.', ['A gente está', 'está comendo']],
    ['Eu estou em casa.', 'Estoy en casa.', ['em casa']],
  ])('%s', (pt, es, van) => { expect(trozos(pt, es)).toEqual(van); });

  it('lo que depende de la traducción mira la de su oración', () => {
    const tem = (es: string): boolean => porque('Tem pão. Ela tem um gato.', es).some((n) => n.porque.includes('tem es hay'));
    expect(tem('Hay pan. Tiene un gato.')).toBe(true);
    expect(tem('Tiene pan. Tiene un gato.')).toBe(false);
    expect(porque('Ninguém tem quarto. Tem música.', 'Nadie tiene cuarto. Hay música.').filter((n) => n.porque.includes('tem es hay')).map((n) => n.desde)).toEqual([3]);
  });

  it('no toma por infinitivo ni por gerundio lo que no lo es', () => {
    expect(trozos('O dia está lindo.', 'El día está bonito.')).toEqual([]);
    expect(trozos('Café sem açúcar.', 'Café sin azúcar.')).toEqual([]);
    expect(trozos('Eu vou para o mar.', 'Voy al mar.')).toEqual(['vou para o']);
  });

  it('cada regla explica alguna frase del curso', () => {
    const usadas = new Set(todas.flatMap((f) => f.notas.map((n) => n.id)));
    expect(curso.construcciones.filter((x) => !usadas.has(x.id)).map((x) => x.patron)).toEqual([]);
  });

  it('casi todas las frases tienen algo explicado, y ninguna nota se sale de la suya', () => {
    expect(todas.filter((f) => f.notas.length).length / todas.length).toBeGreaterThan(0.9);
    for (const { pt, notas } of todas) {
      const palabras = pt.match(/\p{L}+/gu) ?? [];
      for (const { desde, hasta, trozo } of notas) expect(palabras.slice(desde, hasta + 1)).toEqual(trozo.match(/\p{L}+/gu));
    }
  });
});

describe('bloques', () => {
  const nuevos = curso.palabras.filter((p) => p.tipo === 'bloque');

  it('cada uno sale entero en su frase, y cuenta por qué va junto con otra más', () => {
    expect(nuevos.length).toBeGreaterThan(100);
    const usos = crearDiccionario(curso).usosDe;
    for (const p of nuevos) {
      for (const pt of [curso.ejemplos.find((e) => e.palabra === p.id)?.pt, usos(p.pt)[0]?.pt]) {
        expect(porque(pt ?? '').some((n) => n.bloque?.id === p.id && n.porque), `${p.pt}: ${pt ?? ''}`).toBe(true);
      }
    }
  });

  it('se ve como una sola pieza en cualquier persona, y lo de su regla no se repite', () => {
    expect(porque('Eu tenho que ir agora.', 'Tengo que irme.').filter((n) => !n.pieza).map((n) => [n.trozo, n.bloque?.pt])).toEqual([['tenho que', 'ter que']]);
    const [bloque] = new Set(entera('De vez em quando eu durmo.')?.trozos.slice(0, 7).map((x) => x.bloque));
    expect(bloque?.palabra.pt).toBe('de vez em quando');
  });

  it('gana el más largo, y dos seguidos no se juntan', () => {
    expect(porque('Eu tomo café da manhã.').filter((n) => n.bloque).map((n) => n.trozo)).toEqual(['tomo café da manhã']);
    const van = entera('Às vezes às vezes.')?.trozos.map((x) => x.bloque);
    expect(van?.[0]).toBe(van?.[2]);
    expect(van?.[0]).not.toBe(van?.[4]);
  });

  it('marcarlos no cambia qué palabras lleva la frase', () => {
    for (const { frases: suyas } of crearTextos(curso)) for (const f of suyas) expect(f.entera.palabras.some((p) => p.tipo === 'bloque')).toBe(false);
  });

  it('se practican de cinco en cinco, y los ya vistos dejan paso', () => {
    const cinco = bloquesQueTocan(curso.palabras, { estados: [], marcas: [] }, '2027-01-10T12:00:00.000Z');
    expect(cinco).toHaveLength(5);
    expect(cinco.every((id) => curso.palabras.some((p) => p.id === id && esBloque(p)))).toBe(true);
    const estados = cinco.map((id) => ({ id, estrellas: 3 as const, aMano: false, aciertoEnFrase: false, ultimoAcierto: '2027-01-10T11:00:00.000Z' }));
    expect(bloquesQueTocan(curso.palabras, { estados, marcas: [] }, '2027-01-10T12:00:00.000Z').filter((id) => cinco.includes(id))).toEqual([]);
  });
});
