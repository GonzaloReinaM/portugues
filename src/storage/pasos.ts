// Pasos de conversión de la base. Cada cambio de forma es un paso nuevo al final.
// Los publicados no se tocan, y una versión que añade uno no se revierte.
import type { IDBPDatabase, IDBPTransaction } from 'idb';
import { convertir, type Registro } from '../core/conversion';

type Base = IDBPDatabase;
type Operacion = IDBPTransaction<unknown, string[], 'versionchange'>;

/** Dentro de un paso solo se espera a la propia base. Esperar otra cosa cierra la operación. */
export const PASOS: ((db: Base, tx: Operacion) => void | Promise<void>)[] = [
  (db) => {
    db.createObjectStore('respuestas', { keyPath: 'id' });
    db.createObjectStore('notas', { keyPath: 'id' });
    db.createObjectStore('ajustes');
  },
  (db) => {
    db.createObjectStore('estados', { keyPath: 'id' });
  },
  (db) => {
    db.createObjectStore('tandas', { keyPath: 'id' });
  },
  async (db, tx) => {
    db.createObjectStore('marcas', { keyPath: 'id' });
    db.createObjectStore('valen', { keyPath: 'id' });
    tx.objectStore('respuestas').createIndex('porElemento', ['elemento', 'fecha']);
    for (const pieza of ['respuestas', 'estados', 'tandas'] as const) {
      const almacen = tx.objectStore(pieza);
      const viejos = (await almacen.getAll()) as Registro[];
      // Se vacía antes porque a algunos les cambia el id.
      await almacen.clear();
      for (const viejo of viejos) await almacen.put(convertir(pieza, viejo));
    }
  },
];
