import { t } from '../../i18n/t';
import { el } from '../../ui/el';
import { botonIcono } from '../../ui/icono';

/** Lo de arriba de un ejercicio: Salir, cuántas quedan, la nota y, en una tarjeta, lo que se pregunta o se enseña. `avance` va de 0 a 1. */
export function crearCabecera(nota: HTMLElement, salir: () => void, avance?: () => number) {
  return (centro: string, ...hijos: Node[]): HTMLElement => el('header', { className: 'cabecera' },
    el('div', { className: 'entre' }, botonIcono('cerrar', t('ejercicio.salir'), salir), el('div', { className: 'avance' }, el('span', { textContent: centro }),
      ...(centro && avance ? [el('progress', { max: 1, value: avance(), ariaHidden: 'true' })] : [])), nota),
    ...(hijos.length ? [el('div', { className: 'enunciado' }, ...hijos)] : []));
}
export type Cabecera = ReturnType<typeof crearCabecera>;

/** Los botones cambian en el mismo sitio. Sin esta pausa, un doble toque pulsaría también el que viene. */
const PAUSA = 400;

export function pausar(botones: HTMLButtonElement[], alAcabar?: () => void): void {
  for (const b of botones) b.disabled = true;
  setTimeout(() => {
    for (const b of botones) b.disabled = false;
    alAcabar?.();
  }, PAUSA);
}
