// Convierte lo leído en crudo en una copia que se puede recuperar. Lo que no se entiende va aparte, no se tira.
import { BASE_CONVERTIDA, convertir, type Registro } from './conversion';
import { formaValida, PIEZAS, sinDatos } from './formato';
import type { Datos, Pieza } from './tipos';

export interface Crudos {
  base: number;
  /** Registros de cada almacén, también de los que esta versión no conoce. */
  almacenes: Record<string, unknown[]>;
  ilegibles: string[];
}

/** `resto` es lo que no cabe en la copia. Viaja en su primera línea, que al recuperar se ignora. */
export function rescatar({ base, almacenes, ilegibles }: Crudos): { datos: Datos; resto: Crudos } {
  const datos = sinDatos();
  const resto: Crudos = { base, almacenes: {}, ilegibles };
  for (const [nombre, registros] of Object.entries(almacenes)) {
    const pieza = PIEZAS.find((p) => p === nombre);
    const aparte = pieza ? repartir(pieza, base, registros, datos) : registros;
    if (aparte.length) resto.almacenes[nombre] = aparte;
  }
  return { datos, resto };
}

/** Si queda algo que al recuperar la copia no volverá solo. */
export const faltaAlgo = ({ almacenes, ilegibles }: Crudos): boolean => ilegibles.length > 0 || Object.keys(almacenes).length > 0;

/** Mete en `datos` los registros que valen y devuelve los demás como estaban. */
function repartir(pieza: Pieza, base: number, registros: unknown[], datos: Datos): unknown[] {
  const vistos = new Set<unknown>();
  return registros.filter((leido) => {
    if (typeof leido !== 'object' || leido === null) return true;
    const r = base < BASE_CONVERTIDA ? convertir(pieza, leido as Registro) : (leido as Registro);
    if (!formaValida(pieza, r) || vistos.has(r['id'])) return true;
    vistos.add(r['id']);
    (datos[pieza] as unknown[]).push(r);
    return false;
  });
}
