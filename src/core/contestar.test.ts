import { describe, expect, it } from 'vitest';
import { cambiosDe, empezarTanda } from './contestar';
import type { Estado, Motivo, Respuesta, Tanda } from './tipos';

const el = (d: number, h = 12) => new Date(2027, 0, d, h).toISOString();
const HOY = 100;
const con = (estrellas: Estado['estrellas'], mas: Partial<Estado> = {}): Estado =>
  ({ id: 'w1', estrellas, aMano: false, aciertoEnFrase: false, ...mas });
const respuesta = (resultado: Respuesta['resultado'], elemento = 'w1', id = 'r1'): Respuesta => ({
  id, dispositivo: 'd', perfil: 'p', fecha: el(HOY), version: '1', ejercicio: 'escribir', elemento,
  es: 'x', escrito: 'y', buena: 'z', resultado,
});
const tanda = (mas: Partial<Tanda> = {}): Tanda => ({ ...empezarTanda('t1', 'escribir', ['w1', 'w2', 'w3'], el(HOY, 11)), ...mas });

describe('estrellas que deja una respuesta', () => {
  it.each<[string, Estado | undefined, Respuesta['resultado'], Exclude<Motivo, 'dedo'> | undefined, Estado['estrellas']]>([
    ['sin ver, la buena', undefined, 'bien', undefined, 1],
    ['sin ver, sin una tilde', undefined, 'tildes', undefined, 1],
    ['sin ver, no la sé', undefined, 'mal', 'no-la-sabia', 0],
    ['de 2, no la sé', con(2), 'mal', 'no-la-sabia', 0],
    ['de 2, otra palabra', con(2), 'mal', 'otra', 1],
    ['de 2, mal escrita', con(2), 'mal', 'mal-escrita', 2],
    ['de 2, xyz', con(2), 'mal', undefined, 1],
    ['sin ver, xyz', undefined, 'mal', undefined, 0],
    ['de 1 y acertada hoy, la buena', con(1, { ultimoAcierto: el(HOY, 9), subioEl: el(HOY, 9) }), 'bien', undefined, 1],
    ['verde ganada hace 22 días, xyz', con(3, { enfriaEl: el(HOY - 1) }), 'mal', undefined, 1],
  ])('%s', (_caso, previo, resultado, motivo, queda) => {
    const { estados, marcas } = cambiosDe(respuesta(resultado), motivo, previo, tanda());
    expect(estados.map((e) => [e.id, e.estrellas])).toEqual([['w1', queda]]);
    expect(marcas).toHaveLength(resultado === 'mal' ? 1 : 0);
    if (marcas[0]) expect(marcas[0].propuesto).toBe(motivo);
  });

  it('mal escrita suma un día', () => {
    expect(cambiosDe(respuesta('mal'), 'mal-escrita', con(2), tanda()).estados[0]?.malEscrita).toEqual([el(HOY)]);
  });

  it('un fallo guarda lo de antes y lo de después, para poder deshacerlo', () => {
    const { estados, marcas } = cambiosDe(respuesta('mal'), 'otra', con(2), tanda());
    expect(marcas).toEqual([{
      id: 'r1/w1', fecha: el(HOY), respuesta: 'r1', elemento: 'w1', propuesto: 'otra', antes: con(2), despues: estados[0],
    }]);
    expect(cambiosDe(respuesta('mal'), undefined, undefined, tanda()).marcas[0]).not.toHaveProperty('antes');
  });
});

describe('por dónde va la tanda', () => {
  it('avanza una, apunta la fallada y la respuesta sabe de qué tanda es', () => {
    const bien = cambiosDe(respuesta('bien'), undefined, undefined, tanda());
    expect(bien.respuesta.tanda).toBe('t1');
    expect(bien.tanda).toEqual(tanda({ posicion: 1 }));
    expect(cambiosDe(respuesta('mal'), 'otra', undefined, tanda()).tanda).toEqual(tanda({ posicion: 1, falladas: ['w1'] }));
  });

  it('se cierra con la última', () => {
    expect(cambiosDe(respuesta('bien', 'w3'), undefined, undefined, tanda({ posicion: 1 })).tanda.fin).toBeUndefined();
    expect(cambiosDe(respuesta('bien', 'w3'), undefined, undefined, tanda({ posicion: 2 })).tanda.fin).toBe(el(HOY));
  });

  it('la segunda vez que sale una palabra se guarda y no toca las estrellas', () => {
    const dos = tanda({ cola: ['w1', 'w2', 'w1'], posicion: 2, falladas: ['w1'] });
    const bien = cambiosDe(respuesta('bien', 'w1', 'r2'), undefined, con(1), dos);
    expect(bien).toMatchObject({ respuesta: { id: 'r2' }, estados: [], marcas: [], tanda: { posicion: 3 } });
    const mal = cambiosDe(respuesta('mal', 'w1', 'r2'), 'no-la-sabia', con(1), dos);
    expect(mal.estados).toEqual([]);
    expect(mal.marcas).toEqual([{ id: 'r2/w1', fecha: el(HOY), respuesta: 'r2', elemento: 'w1', propuesto: 'no-la-sabia' }]);
    expect(mal.tanda.falladas).toEqual(['w1']);
  });
});
