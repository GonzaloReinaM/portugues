import { convertir, type Registro } from './conversion';
import { esFecha, FORMATO, formaValida, PIEZAS, sinDatos, TIPOS } from './formato';
import type { Datos, Pieza } from './tipos';

export type ErrorCopia = 'formato' | 'incompleta' | 'nueva';

export class CopiaNoValida extends Error {
  constructor(readonly motivo: ErrorCopia) {
    super(motivo);
  }
}

/** Qué piezas cuenta cada formato en su última línea. Los publicados no se tocan. */
const RECUENTO: Record<number, Pieza[]> = {
  1: ['respuestas', 'notas'],
  2: ['respuestas', 'notas', 'estados', 'tandas'],
  [FORMATO]: PIEZAS,
};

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

/** Lee una copia. El fichero es entrada no fiable y se comprueba entero antes de usarlo. */
export function importar(texto: string): Datos & { fecha: string } {
  const lineas = texto.split('\n').filter((l) => l.trim() !== '').map(leerLinea);
  const meta = lineas[0];
  const fin = lineas.at(-1);
  const formato = Number(meta?.['formato']);
  const fecha = meta?.['fecha'];
  if (meta?.['tipo'] !== 'meta' || typeof fecha !== 'string' || !esFecha(fecha)) throw new CopiaNoValida('formato');
  if (formato > FORMATO) throw new CopiaNoValida('nueva');
  const cuentan = RECUENTO[formato];
  if (!cuentan) throw new CopiaNoValida('formato');

  const datos = sinDatos();
  const vistos = new Set<string>();
  for (const { tipo, ...leido } of lineas.slice(1, -1)) {
    const pieza = cuentan.find((p) => TIPOS[p] === tipo);
    if (!pieza) throw new CopiaNoValida('formato');
    const r = formato < 3 ? convertir(pieza, leido) : leido;
    const clave = `${pieza}/${String(r['id'])}`;
    if (!formaValida(pieza, r) || vistos.has(clave)) throw new CopiaNoValida('formato');
    vistos.add(clave);
    (datos[pieza] as unknown[]).push(r);
  }
  if (fin?.['tipo'] !== 'fin' || cuentan.some((p) => fin[p] !== datos[p].length)) throw new CopiaNoValida('incompleta');
  return { ...datos, fecha };
}
