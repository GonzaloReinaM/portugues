// Dibujos de línea. Van en el código para que no hagan falta ficheros.
import { el } from './el';

const TRAZOS = {
  nota: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  cerrar: 'M6 6l12 12M18 6L6 18',
};
const SVG = 'http://www.w3.org/2000/svg';

/** Botón con solo un dibujo. El texto lo leen los lectores de pantalla. */
export function botonIcono(dibujo: keyof typeof TRAZOS, texto: string, alTocar: () => void): HTMLButtonElement {
  const svg = document.createElementNS(SVG, 'svg');
  const atributos = {
    viewBox: '0 0 24 24', width: '24', height: '24', fill: 'none', stroke: 'currentColor',
    'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  };
  for (const [nombre, valor] of Object.entries(atributos)) svg.setAttribute(nombre, valor);
  const trazo = document.createElementNS(SVG, 'path');
  trazo.setAttribute('d', TRAZOS[dibujo]);
  svg.append(trazo);
  const b = el('button', { type: 'button', className: 'icono', ariaLabel: texto, onclick: alTocar });
  b.append(svg);
  return b;
}
