import { FORMATO, PIEZAS, TIPOS } from './formato';
import type { Datos } from './tipos';

/**
 * Un registro JSON por línea. La primera describe el fichero y la última
 * lleva el recuento, para saber que llegó entero.
 */
export function exportar(datos: Datos, version: string, fecha: string): string {
  const lineas = [
    { tipo: 'meta', formato: FORMATO, version, fecha },
    ...PIEZAS.flatMap((p) => datos[p].map((r) => ({ tipo: TIPOS[p], ...r }))),
    { tipo: 'fin', ...Object.fromEntries(PIEZAS.map((p) => [p, datos[p].length])) },
  ];
  return lineas.map((l) => JSON.stringify(l)).join('\n') + '\n';
}
