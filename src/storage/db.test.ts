import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { describe, expect, it } from 'vitest';
import { abrirAlmacen } from './db';

describe('almacén', () => {
  it('lo guardado sigue al cerrar y volver a abrir, con el mismo dispositivo', async () => {
    const uno = await abrirAlmacen('prueba');
    const origen = uno.origen('1');
    await uno.guardarNota({ ...origen, pantalla: 'libro', texto: 'esto está mal' });
    uno.cerrar();
    const dos = await abrirAlmacen('prueba');
    expect((await dos.todo()).notas.map((n) => n.texto)).toEqual(['esto está mal']);
    expect(dos.origen('1').dispositivo).toBe(origen.dispositivo);
    dos.cerrar();
  });

  it('recuperar una copia sustituye lo que había', async () => {
    const a = await abrirAlmacen('copia');
    await a.guardarNota({ ...a.origen('1'), pantalla: 'libro', texto: 'vieja' });
    await a.reemplazar({ estados: [], tandas: [], respuestas: [], notas: [{ ...a.origen('1'), pantalla: 'libro', texto: 'de la copia' }] });
    expect((await a.todo()).notas.map((n) => n.texto)).toEqual(['de la copia']);
    a.cerrar();
  });

  it('si la copia falla a mitad, se queda lo que había', async () => {
    const a = await abrirAlmacen('mitad');
    await a.guardarNota({ ...a.origen('1'), pantalla: 'libro', texto: 'intacta' });
    const rota = { ...a.origen('1'), pantalla: 'libro', texto: 'sin id', id: undefined as unknown as string };
    await expect(a.reemplazar({ estados: [], tandas: [], respuestas: [], notas: [rota] })).rejects.toThrow();
    expect((await a.todo()).notas.map((n) => n.texto)).toEqual(['intacta']);
    a.cerrar();
  });

  it('guarda las estrellas y las cambia sin duplicar', async () => {
    const a = await abrirAlmacen('estrellas');
    expect(await a.estado('w0001')).toBeUndefined();
    await a.guardarEstado({ id: 'w0001', estrellas: 1, aMano: false, aciertoEnFrase: false });
    await a.guardarEstado({ id: 'w0001', estrellas: 2, aMano: true, aciertoEnFrase: false });
    a.cerrar();
    const b = await abrirAlmacen('estrellas');
    expect(await b.estados()).toEqual([{ id: 'w0001', estrellas: 2, aMano: true, aciertoEnFrase: false }]);
    b.cerrar();
  });

  it('pasar de la base publicada (versión 1) a la nueva no pierde nada', async () => {
    // La forma de la versión 1 se escribe aquí a mano: es la que hay en el móvil.
    const vieja = await openDB('antigua', 1, {
      upgrade(db) {
        db.createObjectStore('respuestas', { keyPath: 'id' });
        db.createObjectStore('notas', { keyPath: 'id' });
        db.createObjectStore('ajustes');
      },
    });
    const nota = { id: 'n1', dispositivo: 'd1', perfil: 'p1', fecha: '2026-12-28', version: '1', pantalla: 'libro', texto: 'antes' };
    await vieja.put('notas', nota);
    await vieja.put('ajustes', 'd1', 'dispositivo');
    vieja.close();

    const nueva = await abrirAlmacen('antigua');
    expect((await nueva.todo()).notas).toEqual([nota]);
    expect(nueva.origen('2').dispositivo).toBe('d1');
    expect(await nueva.estados()).toEqual([]);
    nueva.cerrar();
  });

  it('recuerda por dónde iba la tanda y deja de ofrecerla al terminar', async () => {
    const tanda = { id: 't1', ejercicio: 'escribir' as const, cola: ['w1', 'w2'], posicion: 1, falladas: ['w1'], inicio: '2027-01-01' };
    const a = await abrirAlmacen('tandas');
    await a.guardarTanda(tanda);
    a.cerrar();
    const b = await abrirAlmacen('tandas');
    expect(await b.tandaAbierta()).toEqual(tanda);
    await b.guardarTanda({ ...tanda, fin: '2027-01-02' });
    expect(await b.tandaAbierta()).toBeUndefined();
    b.cerrar();
  });

  it('pasar de la versión 2 a la nueva conserva las estrellas', async () => {
    const vieja = await openDB('dos', 2, {
      upgrade(db) {
        db.createObjectStore('respuestas', { keyPath: 'id' });
        db.createObjectStore('notas', { keyPath: 'id' });
        db.createObjectStore('ajustes');
        db.createObjectStore('estados', { keyPath: 'id' });
      },
    });
    const estado = { id: 'w0001', estrellas: 3, aMano: true, aciertoEnFrase: false };
    await vieja.put('estados', estado);
    vieja.close();

    const nueva = await abrirAlmacen('dos');
    expect(await nueva.estados()).toEqual([estado]);
    expect(await nueva.tandaAbierta()).toBeUndefined();
    nueva.cerrar();
  });
});
