import type { Datos } from './tipos';

/**
 * Un registro JSON por línea. La primera describe el fichero y la última
 * lleva el recuento, para saber que llegó entero.
 */
export function exportar(datos: Datos, version: string, fecha: string): string {
  const lineas = [
    { tipo: 'meta', formato: 2, version, fecha },
    ...datos.respuestas.map((r) => ({ tipo: 'respuesta', ...r })),
    ...datos.notas.map((n) => ({ tipo: 'nota', ...n })),
    ...datos.estados.map((e) => ({ tipo: 'estado', ...e })),
    ...datos.tandas.map((t) => ({ tipo: 'tanda', ...t })),
    {
      tipo: 'fin',
      respuestas: datos.respuestas.length,
      notas: datos.notas.length,
      estados: datos.estados.length,
      tandas: datos.tandas.length,
    },
  ];
  return lineas.map((l) => JSON.stringify(l)).join('\n') + '\n';
}
