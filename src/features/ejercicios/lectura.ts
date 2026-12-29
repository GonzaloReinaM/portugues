import type { Fichas } from '../../ui/ficha';
import { trozosTocables, verPorque, type Tocar } from './trozos';
import { boton, el } from '../../ui/el';
import { altavoz } from '../../ui/altavoz';
import { t } from '../../i18n/t';
import type { Frase } from '../../core/textos';

/** Un texto entero para leerlo seguido. Cada párrafo se escucha y enseña su traducción si se pide. */
export function lectura(frases: readonly Frase[], fichas: Fichas, tocar: Tocar): HTMLElement {
  // Frase a frase: algunas voces se cortan con un párrafo largo.
  const todo = el('div', { className: 'entre' }, el('span', { className: 'gris', textContent: t('leer.todo') }),
    altavoz(frases.flatMap((f) => f.pt.split(/(?<=[.!?])\s+/)), { nombre: t('leer.todo') }));
  return el('div', { className: 'hoja' }, todo, ...frases.map((f) => {
    const es = el('p', { className: 'gris', textContent: f.es, hidden: true });
    const ver = boton(t('leer.traduccion'), () => {
      es.hidden = !es.hidden;
      ver.ariaExpanded = String(!es.hidden);
    }, 'linea');
    ver.ariaExpanded = 'false';
    const porque = verPorque(f.entera, fichas);
    return el('div', { className: 'parrafo' },
      el('p', { className: 'leyendo', lang: 'pt-BR' }, ...trozosTocables(f.entera, fichas, tocar)), es,
      el('div', { className: 'entre' }, ver, ...porque.boton, altavoz(f.pt)), porque.sitio);
  }));
}
