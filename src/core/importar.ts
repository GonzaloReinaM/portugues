import type { Datos, Estado, Nota, Respuesta, Tanda } from './tipos';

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

const textos = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === 'string');

const esEstado = (r: Registro) =>
  tiene(r, ['id']) && [0, 1, 2, 3].includes(r['estrellas'] as number) &&
  typeof r['aMano'] === 'boolean' && typeof r['aciertoEnFrase'] === 'boolean';

const esTanda = (r: Registro) =>
  tiene(r, ['id', 'ejercicio', 'inicio']) && textos(r['cola']) && textos(r['falladas']) &&
  typeof r['posicion'] === 'number';

function anadir(datos: Datos, tipo: unknown, r: Registro): void {
  if (tipo === 'respuesta' && tiene(r, [...ORIGEN, 'ejercicio', 'palabra', 'es', 'escrito', 'buena', 'resultado'])) {
    datos.respuestas.push(r as unknown as Respuesta);
  } else if (tipo === 'nota' && tiene(r, [...ORIGEN, 'pantalla', 'texto'])) {
    datos.notas.push(r as unknown as Nota);
  } else if (tipo === 'estado' && esEstado(r)) {
    datos.estados.push(r as unknown as Estado);
  } else if (tipo === 'tanda' && esTanda(r)) {
    datos.tandas.push(r as unknown as Tanda);
  } else throw new CopiaNoValida('formato');
}

/** Lee una copia. El fichero es entrada no fiable y se comprueba entero antes de usarlo. */
export function importar(texto: string): Datos & { fecha: string } {
  const lineas = texto.split('\n').filter((l) => l.trim() !== '').map(leerLinea);
  const meta = lineas[0];
  const fin = lineas.at(-1);
  // El formato 1 es el de las copias sin estrellas ni tandas: siguen valiendo.
  const formato = meta?.['formato'];
  if (meta?.['tipo'] !== 'meta' || (formato !== 1 && formato !== 2) || typeof meta['fecha'] !== 'string') {
    throw new CopiaNoValida('formato');
  }
  const datos = { fecha: meta['fecha'], respuestas: [], notas: [], estados: [], tandas: [] } as Datos & { fecha: string };
  for (const { tipo, ...r } of lineas.slice(1, -1)) anadir(datos, tipo, r);
  const cuentas = formato === 1 ? (['respuestas', 'notas'] as const) : (['respuestas', 'notas', 'estados', 'tandas'] as const);
  if (fin?.['tipo'] !== 'fin' || cuentas.some((c) => fin[c] !== datos[c].length)) throw new CopiaNoValida('incompleta');
  return datos;
}
