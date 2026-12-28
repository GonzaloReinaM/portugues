import { GRUPO } from '../../core/normas';
import type { Pregunta } from '../../core/preguntas';
import type { Norma } from '../../core/tipos';
import { t } from '../../i18n/t';
import { boton, el } from '../../ui/el';

/** Qué practicar de las normas: una sola, las que se la saltan, todas mezcladas o todo. */
export function pantallaNormas(preguntas: readonly Pregunta[], nota: HTMLElement, practicar: (grupo: string) => void): HTMLElement {
  const normas = [...new Set(preguntas.flatMap((p) => (p.deNorma ? [p.deNorma.norma] : [])))];
  const una = (n: Norma): HTMLElement => el('div', { className: 'caja' },
    el('p', { className: 'fuerte', textContent: n.regla }),
    el('p', { className: 'gris', textContent: n.explicacion }),
    el('div', { className: 'arreglos' },
      boton(t('normas.sola'), () => { practicar(n.id); }),
      boton(t('normas.irregulares'), () => { practicar(n.id + GRUPO.irregulares); })));
  return el('section', {},
    el('header', { className: 'cabecera' }, el('div', { className: 'entre' }, el('h1', { textContent: t('modo.normas') }), nota)),
    ...normas.map(una),
    boton(t('normas.mezcladas'), () => { practicar(GRUPO.mezcladas); }),
    boton(t('normas.todo'), () => { practicar(GRUPO.todo); }, 'uno'));
}
