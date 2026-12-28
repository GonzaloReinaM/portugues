import { t } from '../../i18n/t';
import { el } from '../../ui/el';
import { botonIcono } from '../../ui/icono';

/** Banda de arriba de un ejercicio: Salir, cuántas quedan, la nota y lo que se pregunta o se enseña. */
export function crearCabecera(nota: HTMLElement, salir: () => void) {
  return (centro: string, ...hijos: Node[]): HTMLElement => el('header', { className: 'cabecera' },
    el('div', { className: 'entre' }, botonIcono('cerrar', t('ejercicio.salir'), salir), el('span', { textContent: centro }), nota),
    ...hijos);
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
