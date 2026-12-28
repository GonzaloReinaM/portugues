import { describe, expect, it } from 'vitest';
import { empezarTanda } from './contestar';
import { cambiosDeFrase, type ArregloDeFrase, type DeLaFrase } from './contestar-frase';
import type { Respuesta } from './tipos';

const F = '2027-01-05T10:00:00.000Z';
const tanda = empezarTanda('t', 'frases', ['f1-entera', 'f2-entera'], F);
const r: Respuesta = {
  id: 'r', dispositivo: 'd', perfil: 'p', fecha: F, version: '1', ejercicio: 'frases', elemento: 'a', frase: 'f1-entera', es: 'x', escrito: 'y', buena: 'z', resultado: 'mal',
};
const previo = { id: 'b', estrellas: 2, aMano: false, aciertoEnFrase: false } as const;
const PALABRAS: DeLaFrase[] = [
  { id: 'a', acertada: true, previo: undefined }, { id: 'b', acertada: false, previo }, { id: 'c', acertada: false, previo: undefined },
];
const con = (arreglo: ArregloDeFrase, otra = tanda) => cambiosDeFrase(r, PALABRAS, otra, arreglo);

describe('contestar una frase entera', () => {
  it('suben las que están bien, y las que faltan no pierden nada', () => {
    const { estados, marcas, quitar } = con({ marcadas: {} });
    expect(estados).toEqual([expect.objectContaining({ id: 'a', estrellas: 1, aciertoEnFrase: true }), previo]);
    expect(marcas).toEqual([]);
    expect(quitar?.estados).toEqual(['c']);
  });
  it('bajan solo las marcadas, según el motivo, aunque estuvieran escritas', () => {
    const { estados, marcas } = con({ marcadas: { a: 'otra', b: 'otra', c: 'no-me-salio' } });
    expect(estados).toMatchObject([{ id: 'a', estrellas: 0 }, { id: 'b', estrellas: 1 }, { id: 'c', estrellas: 1, ultimoFallo: F }]);
    expect(marcas).toMatchObject([{ elemento: 'a', motivo: 'otra' }, { elemento: 'b', antes: previo }, { elemento: 'c' }]);
  });
  it('quitar una marca la deja como estaba antes de responder', () => {
    expect(con({ marcadas: {} }).quitar).toMatchObject({ marcas: ['r/a', 'r/b', 'r/c'], vale: 'r' });
    expect(con({ marcadas: { b: 'otra' } }).quitar?.marcas).toEqual(['r/a', 'r/c']);
  });
  it('las estrellas puestas a mano mandan sobre las que salgan, y siguen al cambiar otra', () => {
    const { estados } = con({ marcadas: { b: 'otra' }, puestas: { a: 3, c: 2 } });
    expect(estados).toMatchObject([{ id: 'a', estrellas: 3, aMano: true }, { id: 'b', estrellas: 1 }, { id: 'c', estrellas: 2, aMano: true }]);
  });
  it('también vale cuenta como acierto de todas y se recuerda para esa frase', () => {
    const { estados, respuesta, vale, tanda: t, quitar } = con({ marcadas: {}, vale: true });
    expect(respuesta.resultado).toBe('bien');
    expect(estados.map((e) => e.id)).toEqual(['a', 'b', 'c']);
    expect(vale).toMatchObject({ elemento: 'f1-entera', escrito: 'y' });
    expect(t.falladas).toEqual([]);
    expect(quitar?.vale).toBeUndefined();
  });
  it('fallada se apunta y no vuelve en la misma tanda', () => {
    const { tanda: t } = con({ marcadas: {} });
    expect(t).toMatchObject({ posicion: 1, cola: tanda.cola, falladas: ['f1-entera'] });
  });
  it('al repasar no toca las estrellas, ni marcando', () => {
    const { estados, marcas } = con({ marcadas: { b: 'otra' } }, { ...tanda, fase: 'repaso' });
    expect(estados).toEqual([]);
    expect(marcas).toHaveLength(1);
    expect(marcas[0]).not.toHaveProperty('despues');
  });
  it('lo leído sin tocar no cambia de estrellas, y lo gris sigue gris. Lo tocado sigue como estaba', () => {
    const leidas: DeLaFrase[] = [
      { id: 'a', acertada: false, leida: 'sin tocar', previo: undefined }, { id: 'b', acertada: false, leida: 'sin tocar', previo },
      { id: 'c', acertada: false, leida: 'tocada', previo: undefined }, { id: 'd', acertada: false, leida: 'tocada', previo: undefined },
    ];
    const { estados, quitar } = cambiosDeFrase(r, leidas, tanda, { marcadas: { d: 'no-la-sabia' }, vale: true });
    expect(estados).toMatchObject([{ id: 'b', estrellas: 2 }, { id: 'd', estrellas: 0 }]);
    // Leer no es acertar.
    expect(estados.every((e) => !e.ultimoAcierto)).toBe(true);
    expect(quitar?.estados).toEqual(['a', 'c']);
  });
  it.each(['textos', 'chats', 'frases'] as const)('acertar escribiendo en %s cuenta para el verde', (ejercicio) => {
    const { estados } = cambiosDeFrase({ ...r, ejercicio }, [{ id: 'a', acertada: true, previo: undefined }], tanda, { marcadas: {} });
    expect(estados).toMatchObject([{ id: 'a', estrellas: 1, aciertoEnFrase: true }]);
  });
});
