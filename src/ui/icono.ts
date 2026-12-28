// Dibujos de línea. Van en el código para que no hagan falta ficheros.
import { el } from './el';

const TRAZOS = {
  nota: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  cerrar: 'M6 6l12 12M18 6L6 18',
  inicio: 'M4 11l8-7 8 7v8a1.500 1.500 0 0 1-1.500 1.500h-4V14h-5v6.500h-4A1.500 1.500 0 0 1 4 19z',
  libro: 'M4 18.500V5.500A2.500 2.500 0 0 1 6.500 3H20v18H6.500a2.500 2.500 0 0 1 0-5H20',
  ajustes: 'M4 7h8M18 7h2M4 17h2M12 17h8M15 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6M9 14a3 3 0 1 1 0 6 3 3 0 0 1 0-6',
  lupa: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14M16 16l4 4',
  flecha: 'M9 5l7 7-7 7',
  altavoz: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11',
};
const SVG = 'http://www.w3.org/2000/svg';

/** Solo el dibujo, para ponerlo junto a un texto. */
export function dibujar(dibujo: keyof typeof TRAZOS): SVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  const atributos = {
    viewBox: '0 0 24 24', width: '24', height: '24', fill: 'none', stroke: 'currentColor',
    'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  };
  for (const [nombre, valor] of Object.entries(atributos)) svg.setAttribute(nombre, valor);
  const trazo = document.createElementNS(SVG, 'path');
  trazo.setAttribute('d', TRAZOS[dibujo]);
  svg.append(trazo);
  return svg;
}

/** Botón con solo un dibujo. El texto lo leen los lectores de pantalla. */
export function botonIcono(dibujo: keyof typeof TRAZOS, texto: string, alTocar: () => void): HTMLButtonElement {
  const b = el('button', { type: 'button', className: 'icono', ariaLabel: texto, onclick: alTocar });
  b.append(dibujar(dibujo));
  return b;
}
