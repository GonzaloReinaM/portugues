import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { describe, expect, it, vi } from 'vitest';
import { LLENO } from '../core/datos-de-prueba';
import { sinDatos } from '../core/formato';
import { laAbierta } from '../core/orden';
import { idMarca, type Estado, type Tanda } from '../core/tipos';
import { abrirAlmacen, type Cambio } from './db';

const estado = (id: string, estrellas: Estado['estrellas']): Estado => ({ id, estrellas, aMano: false, aciertoEnFrase: false });
const tanda: Tanda = {
  id: 't1', ejercicio: 'escribir', cola: ['w0427', 'w0214'], posicion: 1, aciertos: {}, falladas: ['w0427'], inicio: '2027-01-01',
};
const nota = { id: 'n1', dispositivo: 'd1', perfil: 'p1', fecha: '2026-12-28', version: '1', pantalla: 'libro', texto: 'antes' };
const respuestaVieja = {
  id: 'r0', dispositivo: 'd1', perfil: 'p1', fecha: '2026-12-28', version: '1', ejercicio: 'escribir',
  palabra: 'w0001', es: 'noche', escrito: 'noite', buena: 'noite', resultado: 'bien',
};

/** Crea una base como la que dejaba cada versión publicada. Se escribe a mano: no puede salir del código de ahora. */
async function baseVieja(nombre: string, version: 1 | 2 | 3) {
  return openDB(nombre, version, {
    upgrade(db) {
      db.createObjectStore('respuestas', { keyPath: 'id' });
      db.createObjectStore('notas', { keyPath: 'id' });
      db.createObjectStore('ajustes');
      if (version >= 2) db.createObjectStore('estados', { keyPath: 'id' });
      if (version >= 3) db.createObjectStore('tandas', { keyPath: 'id' });
    },
  });
}

describe('guardar', () => {
  it('lo guardado sigue al cerrar y volver a abrir, con el mismo dispositivo', async () => {
    const uno = await abrirAlmacen('prueba');
    const origen = uno.origen('1');
    await uno.guardarNota({ ...origen, pantalla: 'libro', texto: 'esto está mal' });
    await uno.cerrar();
    const dos = await abrirAlmacen('prueba');
    expect((await dos.todo()).notas.map((n) => n.texto)).toEqual(['esto está mal']);
    expect(dos.origen('1').dispositivo).toBe(origen.dispositivo);
    await dos.cerrar();
  });

  it('si el móvil cierra la base con la app abierta, se abre otra vez y se sigue guardando', async () => {
    const a = await abrirAlmacen('cerrada');
    await a.guardar({ estados: [estado('w1', 1)] });
    await a.cerrar();
    await Promise.all([a.guardar({ estados: [estado('w2', 1)] }), a.guardarAjuste('textos', 'x')]);
    expect((await a.estados()).map((e) => e.id)).toEqual(['w1', 'w2']);
    await a.cerrar();
  });

  it('avisa si otra ventana no deja abrirla, y sigue en cuanto se cierra', async () => {
    const vieja = await baseVieja('bloqueada', 1);
    const aviso = vi.fn(() => { vieja.close(); });
    const a = await abrirAlmacen('bloqueada', aviso);
    expect(aviso).toHaveBeenCalledOnce();
    await a.cerrar();
  });

  it('una respuesta entra con su marca, sus estrellas y su tanda', async () => {
    const a = await abrirAlmacen('junto');
    const { respuestas: [respuesta], marcas, estados, valen: [vale] } = LLENO;
    if (!respuesta || !vale) throw new Error('faltan datos de prueba');
    await a.guardar({ respuesta, marcas, estados, vale, tanda });
    await a.cerrar();
    const b = await abrirAlmacen('junto');
    expect(await b.todo()).toMatchObject({ respuestas: [respuesta], marcas, estados, valen: [vale], tandas: [tanda] });
    await b.cerrar();
  });

  // Cada pieza se rompe por separado: con cualquiera que falle no debe quedar nada.
  const sinId = undefined as unknown as string;
  const rotas: [string, (c: Required<Omit<Cambio, 'quitar'>>) => Cambio][] = [
    ['la respuesta', (c) => ({ ...c, respuesta: { ...c.respuesta, id: sinId } })],
    ['las estrellas', (c) => ({ ...c, estados: [{ ...estado('w1', 1), id: sinId }] })],
    ['la marca', (c) => ({ ...c, marcas: c.marcas.map((m) => ({ ...m, id: sinId })) })],
    ['la tanda', (c) => ({ ...c, tanda: { ...c.tanda, id: sinId } })],
    ['el «también vale»', (c) => ({ ...c, vale: { ...c.vale, id: sinId } })],
  ];
  it.each(rotas)('si falla %s, no queda nada a medias', async (que, romper) => {
    const a = await abrirAlmacen(`rota ${que}`);
    await a.guardar({ estados: [estado('w0427', 2)] });
    const antes = await a.todo();
    const { respuestas: [respuesta], marcas, estados, valen: [vale] } = LLENO;
    if (!respuesta || !vale) throw new Error('faltan datos de prueba');
    await expect(a.guardar(romper({ respuesta, marcas, estados, vale, tanda }))).rejects.toThrow();
    expect(await a.todo()).toEqual(antes);
    await a.cerrar();
  });

  it('cambiar el motivo no duplica la marca, y se puede deshacer entero', async () => {
    const a = await abrirAlmacen('deshacer');
    const marca = { id: idMarca('r1', 'w1'), fecha: '2027-01-01', respuesta: 'r1', elemento: 'w1' };
    await a.guardar({ marcas: [{ ...marca, motivo: 'otra' }], estados: [estado('w1', 1)] });
    await a.guardar({ marcas: [{ ...marca, motivo: 'no-la-sabia' }], estados: [estado('w1', 0)] });
    expect((await a.todo()).marcas).toEqual([{ ...marca, motivo: 'no-la-sabia' }]);
    expect((await a.estado('w1'))?.estrellas).toBe(0);
    const vale = { id: 'r1', fecha: '2027-01-01', elemento: 'w1', escrito: 'x' };
    await a.guardar({ quitar: { marcas: [marca.id], estados: ['w1'] }, vale });
    await a.guardar({ quitar: { vale: 'r1' } });
    expect(await a.todo()).toMatchObject({ marcas: [], estados: [], valen: [] });
    await a.cerrar();
  });

  it('encuentra lo escrito para una palabra, por orden', async () => {
    const a = await abrirAlmacen('por palabra');
    const r = LLENO.respuestas[0];
    if (!r) throw new Error('faltan datos de prueba');
    await a.guardar({ respuesta: { ...r, id: 'b', fecha: '2027-02-02', escrito: 'segunda' } });
    await a.guardar({ respuesta: { ...r, id: 'c', elemento: 'w04270' } });
    await a.guardar({ respuesta: { ...r, id: 'z', fecha: '2027-01-01', escrito: 'primera' } });
    expect((await a.respuestasDe('w0427')).map((x) => x.escrito)).toEqual(['primera', 'segunda']);
    await a.cerrar();
  });

  it('recuerda por dónde iba la tanda y deja de ofrecerla al terminar', async () => {
    const a = await abrirAlmacen('tandas');
    await a.guardar({ tanda });
    await a.cerrar();
    const b = await abrirAlmacen('tandas');
    expect(laAbierta(await b.tandas())).toEqual(tanda);
    await b.guardar({ tanda: { ...tanda, fin: '2027-01-02' } });
    expect(laAbierta(await b.tandas())).toBeUndefined();
    await b.cerrar();
  });

  it('al empezar otra se cierran todas las que estaban a medias', async () => {
    const a = await abrirAlmacen('abrir tanda');
    await a.guardar({ tanda });
    await a.guardar({ tanda: { ...tanda, id: 'otra' } });
    const nueva = { ...tanda, id: 'nueva', inicio: '2027-02-02' };
    await a.abrirTanda(nueva);
    expect(laAbierta(await a.tandas())).toEqual(nueva);
    expect((await a.todo()).tandas.map((x) => [x.id, x.fin]).toSorted()).toEqual([['nueva', undefined], ['otra', '2027-02-02'], [tanda.id, '2027-02-02']].toSorted());
    await a.cerrar();
  });
});

describe('recuperar una copia', () => {
  it('sustituye lo que había y trae todas las piezas llenas', async () => {
    const a = await abrirAlmacen('copia');
    await a.guardarNota({ ...a.origen('1'), pantalla: 'libro', texto: 'vieja' });
    await a.guardar({ estados: [estado('w9', 3)] });
    await a.reemplazar(LLENO);
    expect(await a.todo()).toEqual(LLENO);
    await a.cerrar();
  });

  it('en otro móvil sigue siendo la misma persona, con su propio dispositivo', async () => {
    const a = await abrirAlmacen('otro movil');
    const { dispositivo } = a.origen('1');
    await a.anotarCopia('2027-01-01');
    await a.reemplazar({ ...LLENO, ajustes: [...LLENO.ajustes, { id: 'dispositivo', valor: 'ajeno' }] });
    expect(a.origen('1')).toMatchObject({ perfil: 'p1', dispositivo });
    expect(await a.ultimaCopia()).toBe('2027-01-01');
    await a.cerrar();
    const b = await abrirAlmacen('otro movil');
    expect(b.origen('1')).toMatchObject({ perfil: 'p1', dispositivo });
    await b.cerrar();
  });

  it('si falla a mitad, se queda lo que había', async () => {
    const a = await abrirAlmacen('mitad');
    await a.guardarNota({ ...a.origen('1'), pantalla: 'libro', texto: 'intacta' });
    const rota = { ...a.origen('1'), pantalla: 'libro', texto: 'sin id', id: undefined as unknown as string };
    await expect(a.reemplazar({ ...sinDatos(), notas: [rota] })).rejects.toThrow();
    expect((await a.todo()).notas.map((n) => n.texto)).toEqual(['intacta']);
    await a.cerrar();
  });
});

describe('actualizar desde una versión anterior', () => {
  it.each([1, 2, 3] as const)('de la base %i a la nueva no se pierde nada', async (version) => {
    const nombre = `desde ${String(version)}`;
    const vieja = await baseVieja(nombre, version);
    await vieja.put('notas', nota);
    await vieja.put('respuestas', respuestaVieja);
    await vieja.put('ajustes', 'd1', 'dispositivo');
    // w0001 y w0010 cambian de número, y w0005 se queda.
    if (version >= 2) for (const id of ['w0001', 'w0005', 'w0010']) await vieja.put('estados', { ...estado(id, 3), ultimoAcierto: '2026-12-27' });
    if (version >= 3) await vieja.put('tandas', { id: 't', ejercicio: 'escribir', cola: ['w0001', 'w0007'], posicion: 1, falladas: ['w0007'], inicio: '2026-12-28' });
    vieja.close();

    const nueva = await abrirAlmacen(nombre);
    const datos = await nueva.todo();
    expect(datos.notas).toEqual([nota]);
    const { palabra, ...resto } = respuestaVieja;
    expect(palabra).toBe('w0001');
    expect(datos.respuestas).toEqual([{ ...resto, elemento: 'w0214' }]);
    expect(await nueva.respuestasDe('w0214')).toHaveLength(1);
    expect(nueva.origen('2').dispositivo).toBe('d1');
    expect(datos.estados.map((e) => [e.id, e.estrellas, e.vistaEl])).toEqual(
      version >= 2 ? [['w0005', 3, '2026-12-27'], ['w0011', 3, '2026-12-27'], ['w0214', 3, '2026-12-27']] : [],
    );
    expect(laAbierta(await nueva.tandas())?.cola).toEqual(version >= 3 ? ['w0214', 'w0910'] : undefined);
    await nueva.cerrar();
  });

  it('si la conversión falla, la base se queda como estaba', async () => {
    const vieja = await baseVieja('conversion rota', 3);
    await vieja.put('notas', nota);
    await vieja.put('respuestas', respuestaVieja);
    vieja.close();
    const { PASOS } = await import('./pasos');
    PASOS.push(() => Promise.reject(new Error('paso roto')));
    await expect(abrirAlmacen('conversion rota')).rejects.toThrow();
    PASOS.pop();
    const otra = await openDB('conversion rota');
    expect(otra.version).toBe(3);
    expect(await otra.getAll('respuestas')).toEqual([respuestaVieja]);
    otra.close();
  });
});

it('el modo elegido se guarda, sigue al volver a abrir y viaja en la copia', async () => {
  const a = await abrirAlmacen('modo');
  expect(await a.ajuste('tema')).toBeUndefined();
  await a.guardarAjuste('tema', 'oscuro');
  expect((await a.todo()).ajustes).toContainEqual({ id: 'tema', valor: 'oscuro' });
  await a.cerrar();
  const b = await abrirAlmacen('modo');
  expect(await b.ajuste('tema')).toBe('oscuro');
  await b.cerrar();
});
