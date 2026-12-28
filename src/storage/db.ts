// Única puerta a la base de datos del móvil.
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Datos, Estado, Nota, Origen, Respuesta, Tanda } from '../core/tipos';

interface Esquema extends DBSchema {
  respuestas: { key: string; value: Respuesta };
  notas: { key: string; value: Nota };
  ajustes: { key: string; value: string };
  estados: { key: string; value: Estado };
  tandas: { key: string; value: Tanda };
}

// Cada cambio de forma es un paso nuevo al final. Los publicados no se tocan.
const PASOS: ((db: IDBPDatabase<Esquema>) => void)[] = [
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
];

export async function abrirAlmacen(nombre = 'portugues') {
  const db = await openDB<Esquema>(nombre, PASOS.length, {
    upgrade(base, anterior) {
      for (const paso of PASOS.slice(anterior)) paso(base);
    },
    blocking() {
      db.close();
    },
  });

  async function identidad(clave: 'dispositivo' | 'perfil'): Promise<string> {
    const tx = db.transaction('ajustes', 'readwrite');
    let valor = await tx.store.get(clave);
    if (!valor) {
      valor = crypto.randomUUID();
      await tx.store.put(valor, clave);
    }
    await tx.done;
    return valor;
  }
  const dispositivo = await identidad('dispositivo');
  const perfil = await identidad('perfil');

  const origen = (version: string): Origen => ({
    id: crypto.randomUUID(),
    dispositivo,
    perfil,
    version,
    fecha: new Date().toISOString(),
  });

  return {
    origen,
    async guardarRespuesta(r: Respuesta): Promise<void> {
      await db.add('respuestas', r);
    },
    async guardarNota(n: Nota): Promise<void> {
      await db.add('notas', n);
    },
    async guardarEstado(e: Estado): Promise<void> {
      await db.put('estados', e);
    },
    async estado(id: string): Promise<Estado | undefined> {
      return db.get('estados', id);
    },
    async estados(): Promise<Estado[]> {
      return db.getAll('estados');
    },
    async guardarTanda(t: Tanda): Promise<void> {
      await db.put('tandas', t);
    },
    /** La tanda sin terminar más reciente, si la hay. */
    async tandaAbierta(): Promise<Tanda | undefined> {
      const abiertas = (await db.getAll('tandas')).filter((t) => !t.fin);
      return abiertas.sort((a, b) => a.inicio.localeCompare(b.inicio)).at(-1);
    },
    /** Sustituye todo por la copia en una sola operación: o entra entera o no entra. */
    async reemplazar(datos: Datos): Promise<void> {
      const tx = db.transaction(['respuestas', 'notas', 'estados', 'tandas'], 'readwrite', { durability: 'strict' });
      const respuestas = tx.objectStore('respuestas');
      const notas = tx.objectStore('notas');
      const estados = tx.objectStore('estados');
      const tandas = tx.objectStore('tandas');
      const fin = tx.done;
      const pedidos: Promise<unknown>[] = [];
      try {
        pedidos.push(respuestas.clear(), notas.clear(), estados.clear(), tandas.clear());
        for (const r of datos.respuestas) pedidos.push(respuestas.put(r));
        for (const n of datos.notas) pedidos.push(notas.put(n));
        for (const e of datos.estados) pedidos.push(estados.put(e));
        for (const t of datos.tandas) pedidos.push(tandas.put(t));
        await Promise.all(pedidos);
      } catch (e) {
        // Sin abortar, el borrado ya pedido se confirmaría aunque falle lo demás.
        for (const p of [fin, ...pedidos]) p.catch(() => undefined);
        tx.abort();
        throw e;
      }
      await fin;
    },
    async ultimaCopia(): Promise<string | undefined> {
      return db.get('ajustes', 'ultimaCopia');
    },
    async anotarCopia(fecha: string): Promise<void> {
      await db.put('ajustes', fecha, 'ultimaCopia');
    },
    async todo() {
      const porFecha = <T extends Origen>(l: T[]) => l.sort((a, b) => a.fecha.localeCompare(b.fecha));
      return {
        respuestas: porFecha(await db.getAll('respuestas')),
        notas: porFecha(await db.getAll('notas')),
        estados: await db.getAll('estados'),
        tandas: await db.getAll('tandas'),
      };
    },
    cerrar(): void {
      db.close();
    },
  };
}

export type Almacen = Awaited<ReturnType<typeof abrirAlmacen>>;
