import { describe, expect, it } from 'vitest';
import { MEMORIZAR } from './ajustes';
import { avanzar, esPractica } from './avanzar';
import { cambiosDe, empezarTanda } from './contestar';
import type { Respuesta, Tanda } from './tipos';

const F = '2027-01-05T10:00:00.000Z';
const IDS = ['a', 'b', 'c', 'd', 'e', 'f'];
const rondas = (): Tanda => empezarTanda('t', 'memorizar', IDS, F, 'rondas');

/** Contesta hasta que cambie la fase o se acabe. Devuelve lo que ha salido. */
function seguir(tanda: Tanda, falla: (id: string, vez: number) => boolean): { tanda: Tanda; salidas: string[] } {
  let t = tanda;
  const salidas: string[] = [];
  while (t.fase === tanda.fase && !t.fin) {
    const id = t.cola[t.posicion] ?? '';
    salidas.push(id);
    t = avanzar(t, id, falla(id, salidas.filter((x) => x === id).length), F);
    if (salidas.length > 300) throw new Error('no acaba');
  }
  return { tanda: t, salidas };
}

describe('memorizar', () => {
  it('cada palabra se acierta cinco veces antes de la pasada final, y la final las lleva todas una vez', () => {
    const { tanda, salidas } = seguir(rondas(), () => false);
    for (const id of IDS) expect(salidas.filter((x) => x === id)).toHaveLength(MEMORIZAR.sabida);
    expect(tanda.fase).toBe('final');
    expect(tanda.cola.slice(tanda.posicion).toSorted()).toEqual(IDS);
    expect(tanda.fin).toBeUndefined();
  });

  it('vuelve con otras en medio, y nunca dos veces seguidas mientras queden otras', () => {
    const { salidas } = seguir(rondas(), (id, vez) => id === 'c' && vez < 3);
    const primeras = salidas.slice(0, 20);
    expect(primeras.some((id, i) => id === primeras[i + 1])).toBe(false);
  });

  it('un fallo quita un acierto, pero no devuelve al test', () => {
    const con = (n: number): Tanda => ({ ...rondas(), aciertos: { a: n } });
    expect(avanzar(con(4), 'a', true, F).aciertos['a']).toBe(3);
    expect(avanzar(con(MEMORIZAR.test), 'a', true, F).aciertos['a']).toBe(MEMORIZAR.test);
    expect(avanzar(con(1), 'a', true, F).aciertos['a']).toBe(0);
    expect(avanzar(con(0), 'a', true, F).aciertos['a']).toBe(0);
  });

  it('la pasada final sale siempre en el mismo orden, para que cambiar una respuesta no la mueva', () => {
    expect(seguir(rondas(), () => false).tanda.cola).toEqual(seguir(rondas(), () => false).tanda.cola);
  });

  it('las falladas en la final se apuntan, y al acabar se cierra', () => {
    const { tanda } = seguir(seguir(rondas(), () => false).tanda, (id) => id === 'b');
    expect(tanda.fin).toBe(F);
    expect(tanda.falladas).toEqual(['b']);
  });

  it('solo la pasada final cambia las estrellas', () => {
    const r: Respuesta = {
      id: 'r', dispositivo: 'd', perfil: 'p', fecha: F, version: '1', ejercicio: 'memorizar', elemento: 'a', es: 'x', escrito: 'y', buena: 'y', resultado: 'bien',
    };
    expect(cambiosDe(r, undefined, undefined, rondas()).estados).toEqual([]);
    expect(cambiosDe({ ...r, resultado: 'mal' }, 'no-la-sabia', undefined, rondas()).estados).toEqual([]);
    const { tanda } = seguir(rondas(), () => false);
    expect(cambiosDe(r, undefined, undefined, tanda).estados).toMatchObject([{ id: 'a', estrellas: 1, aciertoEnFrase: false }]);
    expect(esPractica({ ...tanda, fase: 'repaso' }, 'a')).toBe(true);
  });
});

describe('practicar normas', () => {
  const tanda = empezarTanda('t', 'normas', ['n01-puerta', 'n01-suelo'], F);
  const r: Respuesta = {
    id: 'r', dispositivo: 'd', perfil: 'p', fecha: F, version: '1', ejercicio: 'normas', elemento: 'w1', frase: 'n01-puerta', es: 'x', escrito: 'y', buena: 'z', resultado: 'mal',
  };
  it('una palabra del curso fallada pasa a la lista general', () => {
    const { estados, marcas } = cambiosDe(r, 'mal-escrita', undefined, tanda);
    expect(estados).toMatchObject([{ id: 'w1', estrellas: 0 }]);
    expect(marcas).toHaveLength(1);
  });
  it('acertada no cambia nada', () => {
    const previo = { id: 'w1', estrellas: 2, aMano: false, aciertoEnFrase: false } as const;
    expect(cambiosDe({ ...r, resultado: 'bien' }, undefined, previo, tanda).estados).toEqual([]);
  });
  it('una que no es del curso no tiene estrellas, ni fallada', () => {
    const { frase, ...suelta } = r;
    expect(frase).toBeDefined();
    expect(cambiosDe({ ...suelta, elemento: 'n01-suelo' }, undefined, undefined, tanda).estados).toEqual([]);
  });
  it('si al final valía, la que no se había visto sigue sin ver', () => {
    const { estados, quitar } = cambiosDe(r, 'mal-escrita', undefined, tanda, { vale: true });
    expect(estados).toEqual([]);
    expect(quitar?.estados).toEqual(['w1']);
  });
});

it('un hueco cuenta como acierto dentro de una frase y lleva a verde a los siete días', () => {
  const tanda = empezarTanda('t', 'frases', ['w1-f1'], F);
  const r: Respuesta = {
    id: 'r', dispositivo: 'd', perfil: 'p', fecha: F, version: '1', ejercicio: 'frases', elemento: 'w1', frase: 'w1-f1', es: 'x', escrito: 'y', buena: 'y', resultado: 'bien',
  };
  const previo = { id: 'w1', estrellas: 2, aMano: false, aciertoEnFrase: false, primerAcierto: '2026-12-29T10:00:00.000Z' } as const;
  expect(cambiosDe(r, undefined, previo, tanda).estados).toMatchObject([{ id: 'w1', estrellas: 3, aciertoEnFrase: true }]);
  // Lo que se da por bueno en un hueco es de esa frase, no de la palabra.
  expect(cambiosDe(r, undefined, previo, tanda, { vale: true }).vale).toMatchObject({ elemento: 'w1-f1' });
});
