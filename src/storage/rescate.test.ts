import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { expect, it, vi } from 'vitest';
import { LLENO } from '../core/datos-de-prueba';
import { exportar } from '../core/exportar';
import { importar } from '../core/importar';
import { faltaAlgo, rescatar } from '../core/rescate';
import { abrirAlmacen, NoGuardado } from './db';
import { PASOS } from './pasos';
import { leerEnCrudo } from './rescate';

const FECHA = '2027-01-05T10:00:00.000Z';
/** Lo que se recupera del fichero que baja la pantalla de emergencia, y lo que va aparte. */
async function rescate(nombre: string) {
  const { datos, resto } = rescatar(await leerEnCrudo(nombre));
  const { fecha, ...recuperado } = importar(exportar(datos, '1', FECHA, resto));
  expect(fecha).toBe(FECHA);
  return { recuperado, resto };
}

it('de una base más nueva sale todo, y lo desconocido va aparte', async () => {
  const a = await abrirAlmacen('nueva');
  await a.reemplazar(LLENO);
  await a.cerrar();
  const futura = await openDB('nueva', PASOS.length + 1, { upgrade(db) { db.createObjectStore('inventado', { keyPath: 'id' }); } });
  await futura.put('inventado', { id: 'i1' });
  await futura.put('notas', { id: 'n9', otraForma: true });
  futura.close();
  await expect(abrirAlmacen('nueva')).rejects.toThrow();

  const { recuperado, resto } = await rescate('nueva');
  expect(recuperado).toEqual(LLENO);
  expect(resto).toEqual({
    base: PASOS.length + 1, ilegibles: [],
    almacenes: { inventado: [{ id: 'i1' }], notas: [{ id: 'n9', otraForma: true }] },
  });
  expect((await openDB('nueva')).version).toBe(PASOS.length + 1);
});

it('de una base antigua que no se pudo convertir sale ya convertido', async () => {
  const vieja = await openDB('antigua', 1, {
    upgrade(db) {
      db.createObjectStore('respuestas', { keyPath: 'id' });
      db.createObjectStore('ajustes');
    },
  });
  const comun = {
    id: 'r0', dispositivo: 'd1', perfil: 'p1', fecha: FECHA, version: '1', ejercicio: 'escribir',
    es: 'noche', escrito: 'noite', buena: 'noite', resultado: 'bien',
  };
  await vieja.put('respuestas', { ...comun, palabra: 'w0001' });
  await vieja.put('ajustes', 'd1', 'dispositivo');
  await vieja.put('ajustes', 'p1', 'perfil');
  vieja.close();
  const { recuperado, resto } = await rescate('antigua');
  expect(recuperado.respuestas).toEqual([{ ...comun, elemento: 'w0214' }]);
  expect(recuperado.ajustes).toEqual([{ id: 'perfil', valor: 'p1' }]);
  expect(resto.almacenes).toEqual({});
});

it('si no hay base lo dice, y no deja una vacía que estorbe', async () => {
  await expect(leerEnCrudo('no existe')).rejects.toThrow();
  expect((await indexedDB.databases()).map((d) => d.name)).not.toContain('no existe');
});

it('dos registros que acaban con el mismo id no estropean la copia', () => {
  const estado = { estrellas: 1, aMano: false, aciertoEnFrase: false };
  const { datos, resto } = rescatar({ base: 3, ilegibles: [], almacenes: { estados: [{ ...estado, id: 'w0001' }, { ...estado, id: 'w0214' }] } });
  expect(datos.estados.map((e) => e.id)).toEqual(['w0214']);
  expect(resto.almacenes['estados']).toEqual([{ ...estado, id: 'w0214' }]);
});

it('solo los fallos al guardar se llaman así', async () => {
  const a = await abrirAlmacen('fallos');
  const nota = { ...a.origen('1'), pantalla: 'libro', texto: 'x' };
  await a.guardarNota(nota);
  await expect(a.guardarNota(nota)).rejects.toBeInstanceOf(NoGuardado);
  await a.cerrar();
  // Y tampoco se deja abrir otra vez.
  const abrir = vi.spyOn(indexedDB, 'open').mockImplementation(() => { throw new Error('no se abre'); });
  await expect(a.guardar({ estados: [] })).rejects.toBeInstanceOf(NoGuardado);
  await expect(a.reemplazar(LLENO)).rejects.toBeInstanceOf(NoGuardado);
  await expect(a.anotarCopia('x')).rejects.toBeInstanceOf(NoGuardado);
  await expect(a.todo()).rejects.not.toBeInstanceOf(NoGuardado);
  abrir.mockRestore();
  // En cuanto se deja, se sigue guardando.
  await a.guardar({ estados: [{ id: 'w1', estrellas: 1, aMano: false, aciertoEnFrase: false }] });
  expect((await a.todo()).estados.map((e) => e.id)).toEqual(['w1']);
});

it('dice si algo no ha cabido en la copia', () => {
  const nada = { base: 4, almacenes: {}, ilegibles: [] };
  expect(faltaAlgo(nada)).toBe(false);
  expect(faltaAlgo({ ...nada, ilegibles: ['notas: roto'] })).toBe(true);
  expect(faltaAlgo({ ...nada, almacenes: { notas: [{ id: 'n9' }] } })).toBe(true);
});
