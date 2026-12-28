import type { Datos, Nota, Respuesta } from './tipos';

export type ErrorCopia = 'formato' | 'incompleta';

export class CopiaNoValida extends Error {
  constructor(readonly motivo: ErrorCopia) {
    super(motivo);
  }
}

type Registro = Record<string, unknown>;

function leerLinea(linea: string): Registro {
  let valor: unknown;
  try {
    valor = JSON.parse(linea);
  } catch {
    throw new CopiaNoValida('formato');
  }
  if (typeof valor !== 'object' || valor === null) throw new CopiaNoValida('formato');
  return valor as Registro;
}

const tiene = (r: Registro, claves: string[]) => claves.every((k) => typeof r[k] === 'string');
const ORIGEN = ['id', 'dispositivo', 'perfil', 'fecha', 'version'];

/** Lee una copia. El fichero es entrada no fiable y se comprueba entero antes de usarlo. */
export function importar(texto: string): Datos & { fecha: string } {
  const lineas = texto.split('\n').filter((l) => l.trim() !== '').map(leerLinea);
  const meta = lineas[0];
  const fin = lineas.at(-1);
  if (meta?.['tipo'] !== 'meta' || meta['formato'] !== 1 || typeof meta['fecha'] !== 'string') throw new CopiaNoValida('formato');
  const datos: Datos & { fecha: string } = { fecha: meta['fecha'], respuestas: [], notas: [] };
  for (const { tipo, ...r } of lineas.slice(1, -1)) {
    if (tipo === 'respuesta' && tiene(r, [...ORIGEN, 'ejercicio', 'palabra', 'es', 'escrito', 'buena', 'resultado'])) {
      datos.respuestas.push(r as unknown as Respuesta);
    } else if (tipo === 'nota' && tiene(r, [...ORIGEN, 'pantalla', 'texto'])) {
      datos.notas.push(r as unknown as Nota);
    } else throw new CopiaNoValida('formato');
  }
  if (fin?.['tipo'] !== 'fin' || fin['respuestas'] !== datos.respuestas.length || fin['notas'] !== datos.notas.length) {
    throw new CopiaNoValida('incompleta');
  }
  return datos;
}
