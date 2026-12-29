import { el } from './el';

/** Un apartado que se abre al tocarlo. Lo de dentro se hace al abrirlo, para que la pantalla no pese. */
export function plegado(titulo: string, dentro: () => Node[]): HTMLElement {
  const caja = el('div');
  return el('details', { ontoggle: () => { if (!caja.childElementCount) caja.append(...dentro()); } }, el('summary', { textContent: titulo }), caja);
}
