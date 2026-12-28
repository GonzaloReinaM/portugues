import { traduccion } from '../../core/texto';
import type { Estado, Palabra, Verbo } from '../../core/tipos';
import { el } from '../../ui/el';
import { estrellasDe } from '../../ui/estrellas';
import type { Fichas } from '../../ui/ficha';
import { fila } from '../../ui/fila';
import { tablaVerbo } from '../../ui/gramatica';

export function listaFichas(
  entradas: Palabra[], fichas: Fichas, estados: ReadonlyMap<string, Estado>,
  guardar: (e: Estado) => Promise<void>, alFallar: (e: unknown) => void,
): HTMLElement {
  return el('ul', {}, ...entradas.map((f) =>
    fila(f.pt, traduccion(f), () => { fichas.abrir(f); }, estrellasDe(f.id, estados.get(f.id), guardar, alFallar)),
  ));
}

/** Un apartado que se abre al tocarlo. Lo de dentro se hace al abrirlo, para que la pantalla no pese. */
export function plegado(titulo: string, dentro: () => Node[]): HTMLElement {
  const caja = el('div');
  return el('details', { ontoggle: () => { if (!caja.childElementCount) caja.append(...dentro()); } }, el('summary', { textContent: titulo }), caja);
}

export function paginaVerbo(v: Verbo, estrellas: HTMLElement): HTMLElement {
  return el('article', {}, el('div', { className: 'entre' }, el('h2', { textContent: `${v.verbo} = ${traduccion(v)}` }), estrellas), tablaVerbo(v));
}
