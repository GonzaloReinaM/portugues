import type { Diccionario } from '../../core/diccionario';
import type { Pregunta } from '../../core/preguntas';
import { traduccion } from '../../core/texto';
import { t } from '../../i18n/t';
import { altavoz } from '../../ui/altavoz';
import { boton, el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';
import { paginaGramatica, tablaVerbo } from '../../ui/gramatica';
import { pausar, type Cabecera } from './cabecera';

/** Enseña algo nuevo antes de preguntarlo: una palabra con una frase, las formas de un verbo o una página de gramática. */
export function ver(p: Pregunta, diccionario: Diccionario, quedan: string, cabecera: Cabecera, fichas: Fichas, seguir: () => void): Node[] {
  const ok = boton(t('ejercicio.seguir'), seguir, 'uno');
  pausar([ok], () => { ok.focus({ preventScroll: true }); });
  const pie = (...clases: string[]): HTMLElement => el('div', { className: ['acciones', ...clases].join(' ') }, ok);
  if ('titulo' in p.de) {
    return [cabecera(quedan, el('h1', { textContent: p.de.titulo })), paginaGramatica(p.de, fichas.texto), pie('pie')];
  }
  if ('regla' in p.de) return [cabecera(quedan), fichas.norma(p.de), pie()];
  const f = diccionario.abrir(p.de);
  /** Un tiempo de un verbo, y no la palabra. */
  const esTiempo = p.elemento !== f.id;
  return [
    cabecera(quedan, el('p', { textContent: t(esTiempo ? 'ejercicio.verbo' : 'ejercicio.nueva') }), el('h1', { className: 'grande', lang: 'pt-BR', textContent: f.pt })),
    el('p', { className: 'traduccion', textContent: traduccion(f) }),
    el('p', { className: 'gris', textContent: f.pista }),
    altavoz(f.pt),
    ...(esTiempo ? f.tiempos.map(tablaVerbo) : f.ejemplos.slice(0, 1).map(fichas.ejemplo)),
    pie(),
  ];
}
