import type { Nota, Respuesta } from './tipos';

export interface Datos {
  respuestas: Respuesta[];
  notas: Nota[];
}

/**
 * Un registro JSON por línea. La primera describe el fichero y la última
 * lleva el recuento, para saber que llegó entero.
 */
export function exportar(datos: Datos, version: string, fecha: string): string {
  const lineas = [
    { tipo: 'meta', formato: 1, version, fecha },
    ...datos.respuestas.map((r) => ({ tipo: 'respuesta', ...r })),
    ...datos.notas.map((n) => ({ tipo: 'nota', ...n })),
    { tipo: 'fin', respuestas: datos.respuestas.length, notas: datos.notas.length },
  ];
  return lineas.map((l) => JSON.stringify(l)).join('\n') + '\n';
}
