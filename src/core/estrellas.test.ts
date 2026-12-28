import { describe, expect, it } from 'vitest';
import { acertar, alDia, fallar, leer, ponerAMano, propuesta } from './estrellas';
import type { Estado } from './tipos';

const el = (d: number) => new Date(2027, 0, d, 12).toISOString();
const verde = () => {
  let e = acertar('w', undefined, el(1));
  e = acertar('w', e, el(2), true);
  return acertar('w', e, el(8));
};

describe('subir', () => {
  it('de gris pasa a 1 con el primer acierto', () => {
    expect(acertar('w', undefined, el(1)).estrellas).toBe(1);
  });
  it('sube como mucho una al día', () => {
    const uno = acertar('w', undefined, el(1));
    expect(acertar('w', uno, el(1)).estrellas).toBe(1);
    expect(acertar('w', uno, el(2)).estrellas).toBe(2);
  });
  it('para el verde hacen falta 7 días y un acierto dentro de una frase', () => {
    let sinFrase = acertar('w', undefined, el(1));
    for (const d of [2, 3, 10, 20]) sinFrase = acertar('w', sinFrase, el(d));
    expect(sinFrase.estrellas).toBe(2);
    let pronto = acertar('w', undefined, el(1), true);
    for (const d of [2, 3, 7]) pronto = acertar('w', pronto, el(d), true);
    expect(pronto.estrellas).toBe(2);
    expect(verde().estrellas).toBe(3);
  });
});

describe('a mano', () => {
  it('pone lo que se diga y un verde a mano no se enfría', () => {
    const e = ponerAMano('w', undefined, 3);
    expect(alDia(e, el(300)).estrellas).toBe(3);
  });
});

describe('enfriado', () => {
  it('un verde ganado baja a 2 a los 21 días, y recuperado aguanta 60', () => {
    expect(alDia(verde(), el(28)).estrellas).toBe(3);
    const frio = alDia(verde(), el(29));
    expect(frio.estrellas).toBe(2);
    const vuelta = acertar('w', frio, el(30));
    expect(vuelta.estrellas).toBe(3);
    expect(alDia(vuelta, el(89)).estrellas).toBe(3);
    expect(alDia(vuelta, el(90)).estrellas).toBe(2);
  });
});

describe('fallar', () => {
  const dos: Estado = { id: 'w', estrellas: 2, aMano: false, aciertoEnFrase: false };
  it('propone según el motivo', () => {
    expect(propuesta('no-la-sabia', dos)).toBe(0);
    expect(propuesta('no-me-salio', dos)).toBe(1);
    expect(propuesta('otra', dos)).toBe(1);
    expect(propuesta('mal-escrita', dos)).toBe(2);
    expect(propuesta('gramatica', dos)).toBe(1);
  });
  it('una gris que se falla queda en rojo', () => {
    expect(propuesta('otra', undefined)).toBe(0);
    expect(propuesta('mal-escrita', undefined)).toBe(0);
    expect(fallar('w', undefined, el(1), 0).estrellas).toBe(0);
  });
});

describe('leer', () => {
  it('pasa la gris a 1 y no toca las demás', () => {
    expect(leer('w', undefined).estrellas).toBe(1);
    expect(leer('w', { id: 'w', estrellas: 0, aMano: false, aciertoEnFrase: false }).estrellas).toBe(0);
  });
});
