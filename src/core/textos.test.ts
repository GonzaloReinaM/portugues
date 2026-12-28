import { describe, expect, it } from 'vitest';
import { empezarTanda } from './contestar';
import { aMedias, LEER, listar, marcadasEn, pasosDe, reabrir, type Frase, type Texto } from './textos';
import type { Marca, Respuesta, Tanda } from './tipos';

const F = '2027-01-05T10:00:00.000Z';
const frase = (id: string, quien: Frase['quien'] = ''): Frase => ({ id, quien, pt: id, es: id, entera: { trozos: [], palabras: [] } });
const ver = (pasos: ReturnType<typeof pasosDe>) => pasos.map((p) => [p.id, p.leidas.map((f) => f.id).join(), p.escribe?.id]);

describe('por dónde se va', () => {
  it('un texto va frase a frase, para escribirla o para leerla', () => {
    const texto = { tipo: 'texto' as const, frases: [frase('1'), frase('2')] };
    expect(ver(pasosDe(texto))).toEqual([['1', '', '1'], ['2', '', '2']]);
    expect(ver(pasosDe(texto, LEER))).toEqual([['1', '1', undefined], ['2', '2', undefined]]);
  });
  it('en un chat se lee lo que dicen y se contesta, y lo último que digan también se lee', () => {
    const frases = [frase('1', 'otro'), frase('2', 'otro'), frase('3', 'yo'), frase('4', 'yo'), frase('5', 'otro')];
    expect(ver(pasosDe({ tipo: 'chat', frases }))).toEqual([['3', '1,2', '3'], ['4', '', '4'], ['5', '5', undefined]]);
    expect(ver(pasosDe({ tipo: 'chat', frases: frases.slice(0, 4) }))).toHaveLength(2);
  });
});

describe('seguir y lista', () => {
  const tanda = (posicion: number, mas: Partial<Tanda> = {}): Tanda => ({ ...empezarTanda('t', 'textos', ['1', '2'], F), material: 'x', posicion, ...mas });
  it('sigue la última que se dejó en ese texto y en esa dirección, aunque la cerrara otra tanda', () => {
    const cerrada = tanda(1, { fin: F });
    expect(aMedias([cerrada], 'x')).toBe(cerrada);
    expect(aMedias([cerrada], 'y')).toBeUndefined();
    expect(aMedias([cerrada], 'x', LEER)).toBeUndefined();
    expect(aMedias([cerrada, tanda(2, { inicio: '2027-01-06T10:00:00.000Z' })], 'x')).toBeUndefined();
    expect(aMedias([tanda(0)], 'x')).toBeUndefined();
    expect(reabrir(cerrada, '2027-02-01')).toEqual({ ...tanda(1), inicio: '2027-02-01' });
  });
  it('los que llevan más flojas van primero, y dice cuáles están hechos', () => {
    const texto = (id: string, ...palabras: string[]) => ({ id, palabras: palabras.map((p) => ({ id: p })) }) as unknown as Texto;
    const estado = (id: string, estrellas: 0 | 2 | 3) => ({ id, estrellas, aMano: true, aciertoEnFrase: false });
    const lista = listar([texto('x', 'a', 'b', 'e'), texto('y', 'c', 'd')], [tanda(2), tanda(1, { material: 'y', fin: F })], [estado('a', 3), estado('b', 2), estado('c', 0), estado('d', 2)], F);
    expect(lista.map(({ texto: { id }, nuevas, flojas, hecho }) => [id, nuevas, flojas, hecho])).toEqual([['y', 0, 2, false], ['x', 1, 1, true]]);
  });
  it('lo marcado es solo lo de esa tanda', () => {
    const respuestas = [{ id: 'r1', tanda: 't' }, { id: 'r2', tanda: 'otra' }] as Respuesta[];
    const marcas = [{ respuesta: 'r1', elemento: 'a' }, { respuesta: 'r2', elemento: 'b' }] as Marca[];
    expect([...marcadasEn('t', respuestas, marcas)]).toEqual(['a']);
  });
});
