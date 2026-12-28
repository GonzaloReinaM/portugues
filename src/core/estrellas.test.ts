import { describe, expect, it } from 'vitest';
import { dia, sumarDias } from './dias';
import { acertar, alDia, fallar, leer, ponerAMano, propuesta, subeSola, type Donde, type Estrellas } from './estrellas';
import type { Estado } from './tipos';

/** Día `d` de enero de 2027 a la hora `h` del móvil. Admite días de más, que caen en los meses siguientes. */
const el = (d: number, h = 12) => new Date(2027, 0, d, h).toISOString();
const con = (estrellas: Estrellas, mas: Partial<Estado> = {}): Estado =>
  ({ id: 'w', estrellas, aMano: false, aciertoEnFrase: false, ...mas });
const HOY = 100;
const verdeDe = (d: number) =>
  acertar('w', con(2, { primerAcierto: el(d - 7), aciertoEnFrase: true }), el(d), 'escribir');

describe('el día', () => {
  it('cambia a las 4:00', () => {
    expect(dia(el(HOY, 23))).toBe(dia(el(HOY + 1, 3)));
    expect(dia(el(HOY + 1, 4))).toBe(dia(el(HOY)) + 1);
  });
  it('se cuenta igual todo el año, también con cambio de hora', () => {
    for (let d = 1; d <= 365; d += 1) {
      for (const h of [0, 3, 4, 12, 23]) {
        expect(dia(sumarDias(el(d, h), 21)) - dia(el(d, h))).toBe(21);
        expect(dia(el(d + 1, h)) - dia(el(d, h))).toBe(1);
      }
    }
  });
});

describe('subir', () => {
  it('de gris pasa a 1 y apunta cuándo', () => {
    expect(acertar('w', undefined, el(1), 'escribir')).toEqual(
      con(1, { primerAcierto: el(1), ultimoAcierto: el(1), vistaEl: el(1), subioEl: el(1) }));
  });
  it('sube como mucho una al día', () => {
    const uno = acertar('w', undefined, el(HOY, 23), 'escribir');
    expect(acertar('w', uno, el(HOY + 1, 3), 'escribir').estrellas).toBe(1);
    const temprano = acertar('w', undefined, el(HOY, 3), 'escribir');
    expect(acertar('w', temprano, el(HOY, 5), 'escribir').estrellas).toBe(2);
  });
  it('la fallada hoy no sube hoy, y mañana sí', () => {
    const cero = fallar('w', con(2), el(HOY), 'no-la-sabia');
    const hoy = acertar('w', cero, el(HOY, 20), 'escribir');
    expect(hoy.estrellas).toBe(0);
    expect(acertar('w', hoy, el(HOY + 1), 'escribir').estrellas).toBe(1);
    expect(ponerAMano('w', cero, 3).estrellas).toBe(3);
  });
  it('para el verde hacen falta 7 días desde el primer acierto', () => {
    const e = con(2, { aciertoEnFrase: true });
    expect(acertar('w', { ...e, primerAcierto: el(HOY - 6) }, el(HOY), 'escribir').estrellas).toBe(2);
    expect(acertar('w', { ...e, primerAcierto: el(HOY - 7) }, el(HOY), 'escribir').estrellas).toBe(3);
  });
  it.each<[Donde, Estrellas]>([
    ['escribir', 2], ['memorizar', 2], ['conjugar', 2], ['hueco', 3], ['frase', 3], ['texto', 3], ['chat', 3],
  ])('para el verde hace falta un acierto dentro de una frase: %s deja %i', (donde, estrellas) => {
    expect(acertar('w', con(2, { primerAcierto: el(1) }), el(HOY), donde).estrellas).toBe(estrellas);
  });
  it('el acierto dentro de una frase puede ser de otro día', () => {
    const antes = acertar('w', con(2, { primerAcierto: el(HOY - 7) }), el(HOY - 3), 'hueco');
    expect(antes.estrellas).toBe(2);
    expect(acertar('w', antes, el(HOY), 'escribir').estrellas).toBe(3);
  });
  it('la gramática solo sube sola con huecos y conjugando', () => {
    const sitios: Donde[] = ['escribir', 'memorizar', 'conjugar', 'hueco', 'frase', 'texto', 'chat'];
    expect(sitios.filter((d) => subeSola('estructura', d))).toEqual(['conjugar', 'hueco']);
    expect(sitios.filter((d) => subeSola('palabra', d))).toEqual(sitios);
  });
});

describe('a mano', () => {
  it('pone lo que se diga, y un verde a mano no se enfría ni al acertarlo', () => {
    const e = ponerAMano('w', verdeDe(HOY), 3);
    expect(alDia(e, el(HOY + 400)).estrellas).toBe(3);
    const acertada = acertar('w', e, el(HOY + 1), 'frase');
    expect(alDia(acertada, el(HOY + 400))).toMatchObject({ estrellas: 3, aMano: true });
    expect(ponerAMano('w', undefined, 0)).toMatchObject({ estrellas: 0, aMano: true });
  });
  it('sigue siendo a mano si se escribe mal y se dejan las mismas', () => {
    const e = fallar('w', ponerAMano('w', undefined, 3), el(HOY), 'mal-escrita');
    expect(e).toMatchObject({ estrellas: 3, aMano: true });
    expect(alDia(e, el(HOY + 400)).estrellas).toBe(3);
  });
  it('elegir otras al corregir es ponerlas a mano', () => {
    const e = fallar('w', verdeDe(HOY - 1), el(HOY), 'otra', 3);
    expect(e).toMatchObject({ estrellas: 3, aMano: true });
    expect(alDia(e, el(HOY + 400)).estrellas).toBe(3);
    expect(fallar('w', con(2), el(HOY), 'otra', 1)).toMatchObject({ estrellas: 1, aMano: false });
  });
});

describe('la marca de puesta a mano', () => {
  it('se pierde al subir sola, y ese verde sí se enfría', () => {
    const e = acertar('w', con(2, { aMano: true, primerAcierto: el(1), aciertoEnFrase: true }), el(HOY), 'escribir');
    expect(e).toMatchObject({ estrellas: 3, aMano: false });
    expect(alDia(e, el(HOY + 21)).estrellas).toBe(2);
  });
  it('se pierde al bajar', () => {
    expect(fallar('w', ponerAMano('w', undefined, 3), el(HOY), 'otra')).toMatchObject({ estrellas: 2, aMano: false });
  });
  it('manda sobre una fecha de enfriado que haya quedado', () => {
    expect(alDia(con(3, { aMano: true, enfriaEl: el(1) }), el(HOY)).estrellas).toBe(3);
  });
  it('solo un verde ganado lleva fecha de enfriado', () => {
    expect(acertar('w', con(3, { aMano: true }), el(HOY), 'escribir').enfriaEl).toBeUndefined();
    expect(fallar('w', verdeDe(HOY), el(HOY + 1), 'otra', 3).enfriaEl).toBeUndefined();
    expect(fallar('w', verdeDe(HOY), el(HOY + 1), 'otra').enfriaEl).toBeUndefined();
  });
});

describe('enfriado', () => {
  it('un verde ganado baja a 2 a los 21 días, y recuperado aguanta 60', () => {
    const verde = verdeDe(HOY);
    expect(verde.estrellas).toBe(3);
    expect(alDia(verde, el(HOY + 21, 3)).estrellas).toBe(3);
    const frio = alDia(verde, el(HOY + 21, 4));
    expect(frio.estrellas).toBe(2);
    const vuelta = acertar('w', frio, el(HOY + 30), 'escribir');
    expect(vuelta.estrellas).toBe(3);
    expect(alDia(vuelta, el(HOY + 89)).estrellas).toBe(3);
    expect(alDia(vuelta, el(HOY + 90)).estrellas).toBe(2);
  });
  it('acertarla vuelve a contar los días', () => {
    const e = acertar('w', verdeDe(HOY), el(HOY + 20), 'escribir');
    expect(alDia(e, el(HOY + 40)).estrellas).toBe(3);
    expect(alDia(e, el(HOY + 41)).estrellas).toBe(2);
  });
  it('acertar una caducada la recupera ese mismo día', () => {
    expect(acertar('w', verdeDe(HOY - 22), el(HOY), 'escribir')).toMatchObject({ estrellas: 3, seEnfrio: true });
  });
  it('una caducada que se falla cuenta como 2', () => {
    const caducada = verdeDe(HOY - 22);
    expect(fallar('w', caducada, el(HOY), 'mal-escrita').estrellas).toBe(2);
    expect(fallar('w', caducada, el(HOY), 'otra').estrellas).toBe(1);
  });
  it('una verde ganada mal escrita sigue verde y se enfría en su fecha', () => {
    const e = fallar('w', verdeDe(HOY), el(HOY + 5), 'mal-escrita');
    expect(e.estrellas).toBe(3);
    expect(alDia(e, el(HOY + 20)).estrellas).toBe(3);
    expect(alDia(e, el(HOY + 21)).estrellas).toBe(2);
  });
});

describe('fallar', () => {
  it.each([
    ['no-la-sabia', 0, 0], ['no-me-salio', 1, 1], ['otra', 0, 1], ['mal-escrita', 0, 2], ['gramatica', 0, 1],
  ] as const)('%s deja una gris en %i y una de 2 en %i', (motivo, gris, dos) => {
    expect(propuesta(motivo, undefined, el(HOY))).toBe(gris);
    expect(fallar('w', undefined, el(HOY), motivo).estrellas).toBe(gris);
    expect(propuesta(motivo, con(2), el(HOY))).toBe(dos);
    expect(fallar('w', con(2), el(HOY), motivo).estrellas).toBe(dos);
  });
  it('sin motivo baja una, y una verde caducada cuenta como 2', () => {
    const queda = (previo: Estado | undefined) => fallar('w', previo, el(HOY), undefined).estrellas;
    expect([undefined, con(0), con(1), con(2), con(3), verdeDe(HOY - 22)].map(queda)).toEqual([0, 0, 0, 1, 2, 1]);
  });
  it('no baja de 0', () => {
    expect(fallar('w', con(0), el(HOY), 'otra').estrellas).toBe(0);
  });
  it('apunta cuándo se falló y cuándo salió', () => {
    expect(fallar('w', con(2), el(HOY), 'otra')).toMatchObject({ ultimoFallo: el(HOY), vistaEl: el(HOY) });
  });
});

describe('mal escrita', () => {
  const mal = (e: Estado, d: number, h = 12) => fallar('w', e, el(d, h), 'mal-escrita');
  it('en tres días distintos baja una y la cuenta vuelve a empezar', () => {
    const tres = mal(mal(mal(con(2), HOY), HOY + 1), HOY + 5);
    expect(tres).toMatchObject({ estrellas: 1, malEscrita: [] });
    const cinco = mal(mal(tres, HOY + 6), HOY + 7);
    expect(cinco.estrellas).toBe(1);
    expect(mal(cinco, HOY + 8).estrellas).toBe(0);
  });
  it('el día en que baja no cuenta para la cuenta siguiente', () => {
    const otraVez = mal(mal(mal(mal(con(2), HOY), HOY + 1), HOY + 2), HOY + 2, 18);
    expect(otraVez.estrellas).toBe(1);
    const dos = mal(mal(otraVez, HOY + 3), HOY + 4);
    expect(dos.estrellas).toBe(1);
    expect(mal(dos, HOY + 5).estrellas).toBe(0);
  });
  it('si otro día falla antes por otro motivo, ese día sí cuenta al escribirla mal', () => {
    const baja = mal(mal(mal(con(2), HOY), HOY + 1), HOY + 2);
    const otra = fallar('w', baja, el(HOY + 3), 'no-me-salio');
    expect(mal(otra, HOY + 3, 18).malEscrita).toEqual([el(HOY + 3, 18)]);
  });
  it('varias veces el mismo día cuentan como una', () => {
    const e = mal(mal(mal(con(2), HOY, 10), HOY, 23), HOY + 1, 3);
    expect(e).toMatchObject({ estrellas: 2, malEscrita: [el(HOY, 10)] });
  });
  it('un acierto en medio pone la cuenta a cero', () => {
    const e = acertar('w', mal(mal(con(2), HOY - 2), HOY - 1), el(HOY), 'escribir');
    expect(mal(e, HOY + 1)).toMatchObject({ estrellas: 2, malEscrita: [el(HOY + 1)] });
  });
});

describe('leer', () => {
  it('pasa la gris a 1, no toca las demás y apunta cuándo salió', () => {
    expect(leer('w', undefined, el(HOY))).toEqual(con(1, { vistaEl: el(HOY) }));
    for (const n of [0, 1, 2, 3] as const) expect(leer('w', con(n), el(HOY))).toEqual(con(n, { vistaEl: el(HOY) }));
  });
});
