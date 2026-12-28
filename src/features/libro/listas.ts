import type { Entrada } from '../../core/buscar';
import { traduccion } from '../../core/texto';
import type { Estado, Expresion, Palabra, Verbo } from '../../core/tipos';
import { t } from '../../i18n/t';
import { altavoz } from '../../ui/altavoz';
import { el } from '../../ui/el';
import { estrellasDe } from '../../ui/estrellas';
import type { Fichas } from '../../ui/ficha';
import { fila } from '../../ui/fila';
import { tiempoDe } from '../../ui/gramatica';

export function listaFichas(
  entradas: Palabra[], fichas: Fichas, estados: ReadonlyMap<string, Estado>,
  guardar: (e: Estado) => Promise<void>, alFallar: (e: unknown) => void,
): HTMLElement {
  return el('ul', {}, ...entradas.map((f) =>
    fila(f.pt, traduccion(f), () => { fichas.abrir(f); }, estrellasDe(f.id, estados.get(f.id), guardar, alFallar)),
  ));
}

/** Las del diccionario no están en el curso: sin ficha ni estrellas. */
export function listaDiccionario(entradas: Entrada[]): HTMLElement {
  return el('ul', {}, ...entradas.map((e) => el('li', { className: 'fila suelta' },
    el('p', {}, el('span', { className: 'fuerte', lang: 'pt-BR', textContent: e.pt }), el('span', { className: 'gris', textContent: traduccion(e) })), altavoz(e.pt))));
}

/** Un apartado que se abre al tocarlo. Lo de dentro se hace al abrirlo, para que la pantalla no pese. */
export function plegado(titulo: string, dentro: () => Node[]): HTMLElement {
  const caja = el('div');
  return el('details', { ontoggle: () => { if (!caja.childElementCount) caja.append(...dentro()); } }, el('summary', { textContent: titulo }), caja);
}

/** Cada verbo plegado, con sus tiempos dentro. Al lado de cada uno, `suyo`. */
export function listaVerbos(verbos: readonly Verbo[], suyo: (v: Verbo) => HTMLElement): HTMLElement[] {
  return [...Map.groupBy(verbos, (v) => v.palabra).values()].map((tiempos) => plegado(
    [...new Set(tiempos.map((v) => `${v.verbo} = ${traduccion(v)}`))].join(''),
    () => tiempos.flatMap((v) => tiempoDe(v, suyo(v)))));
}

/** Cada expresión con a quién se le dice, el riesgo y un diálogo. Lo que no tenga dato no sale. */
export function listaExpresiones(expresiones: Expresion[], texto: (frase: string) => HTMLElement): HTMLElement[] {
  const gris = (que: string): Node[] => (que ? [el('p', { className: 'gris', textContent: que })] : []);
  return expresiones.map((e) => el('div', { className: 'caja' },
    el('div', { className: 'entre' }, el('p', { className: 'fuerte', lang: 'pt-BR', textContent: e.pt }), altavoz(e.pt)),
    el('p', { textContent: e.es }),
    ...gris(t('libro.con', { quien: e.conQuien })),
    ...gris(e.riesgo),
    ...(e.dialogo ? [el('p', {}, texto(e.dialogo)), ...gris(e.dialogoEs)] : [])));
}
