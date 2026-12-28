// Crea elementos. El texto entra siempre como texto, nunca como HTML.
export function el<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...hijos: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const nodo = Object.assign(document.createElement(etiqueta), props);
  nodo.append(...hijos);
  return nodo;
}

export function boton(texto: string, alTocar: () => void, clase = ''): HTMLButtonElement {
  return el('button', { type: 'button', textContent: texto, className: clase, onclick: alTocar });
}
