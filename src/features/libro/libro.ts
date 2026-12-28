import type { Palabra } from '../../core/tipos';
import { t } from '../../i18n/t';
import { el } from '../../ui/el';

export function pantallaLibro(palabras: Palabra[]): HTMLElement {
  const filas = palabras.map((p) =>
    el('li', {}, el('span', { textContent: p.es, className: 'gris' }), el('span', { textContent: p.pt, lang: 'pt-BR' })),
  );
  return el('section', {}, el('h1', { textContent: t('libro.titulo') }), el('ul', {}, ...filas));
}
