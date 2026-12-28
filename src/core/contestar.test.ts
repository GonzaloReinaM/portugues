import { describe, expect, it } from 'vitest';
import { cambiosDe, empezarTanda, type Arreglo } from './contestar';
import type { Estado, MotivoDeFallo, Respuesta, Tanda } from './tipos';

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
  it.each<[string, Estado | undefined, Respuesta['resultado'], MotivoDeFallo | undefined, Estado['estrellas']]>([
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
    expect(cambiosDe(respuesta('mal'), 'otra', undefined, tanda()).tanda).toEqual(tanda({ cola: ['w1', 'w2', 'w3', 'w1'], posicion: 1, falladas: ['w1'] }));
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

describe('lo que se cambia antes de pasar a la siguiente', () => {
  /** Estaba en 2 y se ha escrito mal. */
  const tras = (arreglo?: Arreglo, previo: Estado | undefined = con(2)) =>
    cambiosDe(respuesta('mal'), 'mal-escrita', previo, tanda(), arreglo);

  it.each<[string, Arreglo, Estado['estrellas'], boolean]>([
    ['no la sabía', { motivo: 'no-la-sabia' }, 0, false],
    ['me la sé, no me salió', { motivo: 'no-me-salio' }, 1, false],
    ['puse otra palabra', { motivo: 'otra' }, 1, false],
    ['mal escrita', { motivo: 'mal-escrita' }, 2, false],
    ['pone 3 a mano', { estrellas: 3 }, 3, true],
  ])('%s', (_que, arreglo, queda, aMano) => {
    const { respuesta: r, estados: [e], marcas, tanda: t } = tras(arreglo);
    expect(e).toMatchObject({ estrellas: queda, aMano });
    expect(marcas).toMatchObject([{ id: 'r1/w1', propuesto: 'mal-escrita', antes: con(2), despues: e }]);
    expect(marcas[0]?.motivo).toBe(arreglo.motivo);
    // Es la misma respuesta, y la tanda no avanza otra vez.
    expect([r.id, r.resultado, t.posicion, t.falladas]).toEqual(['r1', 'mal', 1, ['w1']]);
  });

  it('también vale cuenta como un acierto y se recuerda', () => {
    const cambio = tras({ vale: true });
    expect(cambio.estados).toEqual(cambiosDe(respuesta('bien'), undefined, con(2), tanda()).estados);
    expect(cambio).toMatchObject({
      respuesta: { id: 'r1', resultado: 'bien', escrito: 'y' }, marcas: [], tanda: { posicion: 1, falladas: [] },
      vale: { id: 'r1', fecha: el(HOY), elemento: 'w1', escrito: 'y' }, quitar: { marcas: ['r1/w1'] },
    });
  });

  it('deshacer deja lo mismo que había tras corregir, y ya no se recuerda', () => {
    const { quitar, vale, ...queda } = tras({});
    expect(queda).toEqual(tras());
    expect(vale).toBeUndefined();
    expect(quitar).toEqual({ vale: 'r1' });
  });

  it('se me fue el dedo, bien reescrita, es un acierto que conserva lo primero', () => {
    const cambio = tras({ reescrito: { texto: 'z', resultado: 'bien' } });
    expect(cambio.respuesta).toMatchObject({ escrito: 'y', reescrito: 'z', resultado: 'bien' });
    expect(cambio.estados).toEqual(cambiosDe(respuesta('bien'), undefined, con(2), tanda()).estados);
    expect(cambio.marcas).toMatchObject([{ propuesto: 'mal-escrita', motivo: 'dedo' }]);
    expect(cambio.tanda.falladas).toEqual([]);
  });

  it('se me fue el dedo, mal reescrita, deja todo como estaba', () => {
    const { respuesta: r, estados, marcas, tanda: t } = tras({ reescrito: { texto: 'w', resultado: 'mal' } });
    expect(r).toEqual({ ...tras().respuesta, reescrito: 'w' });
    expect({ estados, marcas, t }).toEqual({ estados: tras().estados, marcas: tras().marcas, t: tras().tanda });
  });

  it('en un acierto también se cambian a mano', () => {
    const bien = (arreglo: Arreglo) => cambiosDe(respuesta('bien'), undefined, con(1), tanda(), arreglo).estados[0];
    expect(bien({ estrellas: 3 })).toMatchObject({ estrellas: 3, aMano: true, ultimoAcierto: el(HOY) });
    // Volver a las que tocaban no es ponerlas a mano.
    expect(bien({ estrellas: 2 })).toMatchObject({ estrellas: 2, aMano: false });
  });

  it('en una repetida solo cambian a mano, y se puede volver atrás', () => {
    const dos = tanda({ cola: ['w1', 'w1'], posicion: 1 });
    const con1 = (arreglo: Arreglo) => cambiosDe(respuesta('mal'), 'otra', con(1), dos, arreglo).estados;
    expect(con1({ motivo: 'no-la-sabia' })).toEqual([con(1)]);
    expect(con1({ estrellas: 3 })).toMatchObject([{ estrellas: 3, aMano: true }]);
  });

  it('también vale tras reescribirla mal recuerda lo último, y no deja marca de fallo', () => {
    const cambio = tras({ vale: true, reescrito: { texto: 'w', resultado: 'mal' } });
    expect(cambio.vale?.escrito).toBe('w');
    expect(cambio.respuesta).toMatchObject({ escrito: 'y', reescrito: 'w', resultado: 'bien' });
    expect(cambio).toMatchObject({ marcas: [], quitar: { marcas: ['r1/w1'] } });
  });
});

describe('repasar es solo práctica', () => {
  const repaso = empezarTanda('t2', 'escribir', ['w1', 'w2'], el(HOY), 'repaso');
  const mala = con(2, { malEscrita: [el(HOY - 1), el(HOY)], ultimoFallo: el(HOY) });
  it.each<[string, Respuesta['resultado']]>([['acertar', 'bien'], ['fallar', 'mal']])('%s guarda la respuesta y no toca las estrellas', (_que, resultado) => {
    const cambio = cambiosDe(respuesta(resultado), resultado === 'mal' ? 'otra' : undefined, mala, repaso);
    expect(cambio).toMatchObject({ respuesta: { tanda: 't2', resultado }, estados: [], tanda: { fase: 'repaso', posicion: 1 } });
    expect(cambio.tanda.falladas).toEqual(resultado === 'mal' ? ['w1'] : []);
  });
  it('a mano sí se cambian', () => {
    expect(cambiosDe(respuesta('mal'), 'otra', mala, repaso, { estrellas: 0 }).estados).toMatchObject([{ estrellas: 0, aMano: true }]);
  });
});

describe('la fallada vuelve', () => {
  const cola = 'abcdefgh'.split('');
  const tras = (tanda: Tanda, resultado: Respuesta['resultado'], arreglo?: Arreglo) =>
    cambiosDe({ ...respuesta(resultado), elemento: tanda.cola[tanda.posicion] ?? '' }, undefined, undefined, tanda, arreglo).tanda;
  const en = (posicion: number) => ({ ...empezarTanda('t', 'escribir', cola, el(HOY)), posicion });

  it('cinco ejercicios después, y al final si quedan menos', () => {
    expect(tras(en(0), 'mal').cola.join('')).toBe('abcdeafgh');
    expect(tras(en(5), 'mal').cola.join('')).toBe('abcdefghf');
  });
  it('acertada no vuelve, y la última tampoco', () => {
    expect(tras(en(0), 'bien').cola).toEqual(cola);
    expect(tras(en(7), 'mal')).toMatchObject({ cola, fin: el(HOY), falladas: ['h'] });
  });
  it('dos veces como mucho', () => {
    // Larga, para que ninguna de las tres sea la última, que no vuelve nunca.
    let tanda = { ...en(0), cola: Array.from('abcdefghijklmnopqrst') };
    let falladas = 0;
    while (!tanda.fin) {
      const esA = tanda.cola[tanda.posicion] === 'a';
      falladas += Number(esA);
      tanda = tras(tanda, esA ? 'mal' : 'bien');
    }
    expect(falladas).toBe(3);
  });
  it('si se da por buena después, ya no vuelve', () => {
    expect(tras(en(0), 'mal', { vale: true }).cola).toEqual(cola);
  });
});
