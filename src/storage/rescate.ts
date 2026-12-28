// Lee la base tal cual está, sin convertirla, para cuando la app no puede abrirla.
import { openDB } from 'idb';
import type { Crudos } from '../core/rescate';
import { LOCALES } from './locales';

export async function leerEnCrudo(nombre = 'portugues'): Promise<Crudos> {
  // Sin número de versión se abre la que haya. Si no hay ninguna, se deshace para no dejar una vacía.
  const db = await openDB(nombre, undefined, {
    upgrade(_base, _anterior, _nueva, tx) {
      tx.done.catch(() => undefined); // El fallo ya llega por openDB.
      tx.abort();
    },
  });
  const crudos: Crudos = { base: db.version, almacenes: {}, ilegibles: [] };
  for (const almacen of db.objectStoreNames) {
    // Uno a uno: si un almacén está dañado, los demás se salvan.
    try {
      const { store } = db.transaction(almacen);
      const [claves, valores] = await Promise.all([store.getAllKeys(), store.getAll() as Promise<unknown[]>]);
      crudos.almacenes[almacen] = almacen === 'ajustes'
        ? claves.map((id, i) => ({ id, valor: valores[i] })).filter(({ id }) => !LOCALES.some((l) => l === id))
        : valores;
    } catch (e) {
      crudos.ilegibles.push(`${almacen}: ${String(e)}`);
    }
  }
  db.close();
  return crudos;
}
