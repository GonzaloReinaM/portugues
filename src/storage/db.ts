// Única puerta a la base de datos del móvil.
import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from 'idb';
import type { Datos, Estado, Marca, Nota, Origen, Respuesta, Tanda, Vale } from '../core/tipos';
import { LOCALES } from './locales';
import { PASOS } from './pasos';

interface Esquema extends DBSchema {
  respuestas: { key: string; value: Respuesta; indexes: { porElemento: [string, string] } };
  notas: { key: string; value: Nota };
  ajustes: { key: string; value: string };
  estados: { key: string; value: Estado };
  tandas: { key: string; value: Tanda };
  marcas: { key: string; value: Marca };
  valen: { key: string; value: Vale };
}

const CON_ID = ['respuestas', 'notas', 'estados', 'tandas', 'marcas', 'valen'] as const;
const TODAS = [...CON_ID, 'ajustes'] as const;

/** No se ha podido guardar. Cualquier otro error es de otra cosa y no lo dice. */
export class NoGuardado extends Error {
  constructor(causa: unknown) {
    super(causa instanceof Error ? causa.message : String(causa), { cause: causa });
  }
}

async function guardando<T>(operacion: () => Promise<T>): Promise<T> {
  try {
    return await operacion();
  } catch (e) {
    throw new NoGuardado(e);
  }
}

/** Lo que cambia con una respuesta. Entra todo o no entra nada. */
export interface Cambio {
  respuesta?: Respuesta;
  estados?: Estado[];
  marcas?: Marca[];
  tanda?: Tanda;
  vale?: Vale;
  /** Para deshacer antes de pasar a la siguiente. */
  quitar?: { estados?: string[]; marcas?: string[]; vale?: string };
}

/** Lo que se guarda de cómo quiere ver la app. «tema» ya no se usa, pero viene en copias viejas. */
type Preferencia = 'tema' | 'ocultar-hechos' | 'textos' | 'borrador';

type Escritura = IDBPTransaction<Esquema, (typeof TODAS)[number][], 'readwrite'>;

/** `alBloquear` avisa de que otra ventana de la app no deja abrir la base. */
export async function abrirAlmacen(nombre = 'portugues', alBloquear: () => void = () => undefined) {
  const abrir = async (): Promise<IDBPDatabase<Esquema>> => {
    const db = await openDB<Esquema>(nombre, PASOS.length, {
      upgrade(base, anterior, _nueva, tx) {
        const convertirTodo = async () => {
          for (const paso of PASOS.slice(anterior)) {
            await paso(base as unknown as IDBPDatabase, tx as unknown as Parameters<typeof paso>[1]);
          }
        };
        // Si un paso falla se deshace entero y la base se queda como estaba.
        tx.done.catch(() => undefined); // El fallo ya llega por openDB.
        convertirTodo().catch(() => { tx.abort(); });
      },
      blocked: alBloquear,
      blocking() {
        db.close();
      },
    });
    return db;
  };
  let abierta = abrir();
  await abierta;

  /** La base abierta. El móvil la puede cerrar con la app en marcha: entonces se abre otra vez. */
  async function conBase(): Promise<IDBPDatabase<Esquema>> {
    const esta = abierta;
    try {
      const db = await esta;
      db.transaction('ajustes');
      return db;
    } catch {
      if (abierta === esta) abierta = abrir();
      return abierta;
    }
  }

  /** Una sola operación: o entra entera o no entra. `pedir` apunta cada petición según la hace. */
  async function escribir(pedir: (tx: Escritura, apuntar: (p: Promise<unknown>) => void) => void): Promise<void> {
    const tx = (await conBase()).transaction([...TODAS], 'readwrite', { durability: 'strict' });
    const pedidos: Promise<unknown>[] = [];
    try {
      pedir(tx, (p) => { pedidos.push(p); });
      await Promise.all(pedidos);
    } catch (e) {
      // Sin abortar, lo ya pedido se confirmaría aunque falle lo demás.
      for (const p of [tx.done, ...pedidos]) p.catch(() => undefined);
      tx.abort();
      throw e;
    }
    await tx.done;
  }

  async function identidad(clave: 'dispositivo' | 'perfil'): Promise<string> {
    const tx = (await conBase()).transaction('ajustes', 'readwrite');
    let valor = await tx.store.get(clave);
    if (!valor) {
      valor = crypto.randomUUID();
      await tx.store.put(valor, clave);
    }
    await tx.done;
    return valor;
  }
  const dispositivo = await identidad('dispositivo');
  let perfil = await identidad('perfil');

  return {
    origen: (version: string): Origen => ({
      id: crypto.randomUUID(),
      dispositivo,
      perfil,
      version,
      fecha: new Date().toISOString(),
    }),
    /** Guarda una respuesta con todo lo que cambia por ella, o lo corrige antes de pasar a la siguiente. */
    async guardar({ respuesta, estados = [], marcas = [], tanda, vale, quitar = {} }: Cambio): Promise<void> {
      await guardando(() => escribir((tx, apuntar) => {
        for (const id of quitar.estados ?? []) apuntar(tx.objectStore('estados').delete(id));
        for (const id of quitar.marcas ?? []) apuntar(tx.objectStore('marcas').delete(id));
        if (quitar.vale) apuntar(tx.objectStore('valen').delete(quitar.vale));
        if (respuesta) apuntar(tx.objectStore('respuestas').put(respuesta));
        for (const e of estados) apuntar(tx.objectStore('estados').put(e));
        for (const m of marcas) apuntar(tx.objectStore('marcas').put(m));
        if (tanda) apuntar(tx.objectStore('tandas').put(tanda));
        if (vale) apuntar(tx.objectStore('valen').put(vale));
      }));
    },
    async guardarNota(n: Nota): Promise<void> {
      await guardando(async () => (await conBase()).add('notas', n));
    },
    async estado(id: string): Promise<Estado | undefined> {
      return (await conBase()).get('estados', id);
    },
    async estados(): Promise<Estado[]> {
      return (await conBase()).getAll('estados');
    },
    /** Lo que se ha escrito para una palabra, estructura o frase, de lo más viejo a lo más nuevo. */
    async respuestasDe(elemento: string): Promise<Respuesta[]> {
      return (await conBase()).getAllFromIndex('respuestas', 'porElemento', IDBKeyRange.bound([elemento], [elemento, '\uffff']));
    },
    /** Lo que hace falta para una tanda, sin leer todas las respuestas. */
    async progreso(): Promise<Pick<Datos, 'estados' | 'marcas' | 'valen'>> {
      const tx = (await conBase()).transaction(['estados', 'marcas', 'valen']);
      const [estados, marcas, valen] = await Promise.all([
        tx.objectStore('estados').getAll(), tx.objectStore('marcas').getAll(), tx.objectStore('valen').getAll(),
      ]);
      return { estados, marcas, valen };
    },
    /** Guarda una tanda nueva y cierra las que estuvieran a medias. Lo contestado en ellas cuenta. */
    async abrirTanda(nueva: Tanda): Promise<void> {
      await guardando(async () => {
        const viejas = (await (await conBase()).getAll('tandas')).filter((t) => !t.fin && t.id !== nueva.id);
        await escribir((tx, apuntar) => {
          for (const t of [...viejas.map((v) => ({ ...v, fin: nueva.inicio })), nueva]) apuntar(tx.objectStore('tandas').put(t));
        });
      });
    },
    async tandas(): Promise<Tanda[]> {
      return (await conBase()).getAll('tandas');
    },
    /** La tanda sin terminar más reciente, si la hay. */
    async tandaAbierta(): Promise<Tanda | undefined> {
      const abiertas = (await (await conBase()).getAll('tandas')).filter((t) => !t.fin);
      return abiertas.sort((a, b) => a.inicio.localeCompare(b.inicio)).at(-1);
    },
    /** Sustituye todo por la copia. Lo propio de este móvil se queda. */
    async reemplazar(datos: Datos): Promise<void> {
      await guardando(() => escribir((tx, apuntar) => {
        for (const pieza of CON_ID) {
          const almacen = tx.objectStore(pieza);
          apuntar(almacen.clear());
          for (const r of datos[pieza]) apuntar((almacen as { put(v: unknown): Promise<unknown> }).put(r));
        }
        for (const { id, valor } of datos.ajustes) {
          if (!LOCALES.includes(id)) apuntar(tx.objectStore('ajustes').put(valor, id));
        }
      }));
      perfil = await identidad('perfil');
    },
    async ajuste(id: Preferencia): Promise<string | undefined> {
      return (await conBase()).get('ajustes', id);
    },
    async guardarAjuste(id: Preferencia, valor: string): Promise<void> {
      await guardando(async () => (await conBase()).put('ajustes', valor, id));
    },
    async ultimaCopia(): Promise<string | undefined> {
      return (await conBase()).get('ajustes', 'ultimaCopia');
    },
    async anotarCopia(fecha: string): Promise<void> {
      await guardando(async () => (await conBase()).put('ajustes', fecha, 'ultimaCopia'));
    },
    /** Todo el progreso, leído de una vez para que cuadre entre sí. */
    async todo(): Promise<Datos> {
      const porFecha = <T extends { fecha: string }>(l: T[]) => l.sort((a, b) => a.fecha.localeCompare(b.fecha));
      const tx = (await conBase()).transaction([...TODAS]);
      const ajustes = tx.objectStore('ajustes');
      const [respuestas, notas, estados, tandas, marcas, valen, claves, valores] = await Promise.all([
        tx.objectStore('respuestas').getAll(),
        tx.objectStore('notas').getAll(),
        tx.objectStore('estados').getAll(),
        tx.objectStore('tandas').getAll(),
        tx.objectStore('marcas').getAll(),
        tx.objectStore('valen').getAll(),
        ajustes.getAllKeys(),
        ajustes.getAll(),
      ]);
      return {
        respuestas: porFecha(respuestas),
        notas: porFecha(notas),
        estados,
        tandas,
        marcas: porFecha(marcas),
        valen: porFecha(valen),
        ajustes: claves.map((id, i) => ({ id, valor: valores[i] ?? '' })).filter((a) => !LOCALES.includes(a.id)),
      };
    },
    async cerrar(): Promise<void> {
      (await abierta).close();
    },
  };
}

export type Almacen = Awaited<ReturnType<typeof abrirAlmacen>>;
