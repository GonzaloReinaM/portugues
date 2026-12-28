import { el } from './el';

/** Fila de una lista: la palabra, su traducción y, si hay, algo a la derecha. */
export function fila(pt: string, es: string, alTocar: () => void, ...derecha: Node[]): HTMLElement {
  return el('li', { className: 'fila' },
    el('button', { type: 'button', className: 'abre', onclick: alTocar },
      el('span', { className: 'fuerte', lang: 'pt-BR', textContent: pt }), el('span', { className: 'gris', textContent: es })),
    ...derecha);
}
