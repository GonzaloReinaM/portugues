import type { Ficha } from '../../core/diccionario';
import type { Estructura, Verbo } from '../../core/tipos';
import { t } from '../../i18n/t';
import { el } from '../../ui/el';
import { tablaVerbo, type Fichas } from '../../ui/ficha';

export function listaFichas(entradas: Ficha[], fichas: Fichas): HTMLElement {
  return el('ul', {}, ...entradas.map((f) =>
    el('li', {}, el('button', { type: 'button', onclick: () => { fichas.abrir(f); } },
      el('span', { className: 'gris', textContent: f.es }), el('span', { lang: 'pt-BR', textContent: f.pt }))),
  ));
}

export function paginaGramatica(g: Estructura, fichas: Fichas): HTMLElement {
  return el('article', {},
    el('h2', { textContent: g.titulo }),
    el('p', { textContent: g.linea }),
    el('ul', {}, ...g.tabla.map(([es = '', pt = '']) =>
      el('li', {}, el('span', { className: 'gris', textContent: es }), fichas.texto(pt)))),
    el('p', { className: 'gris', textContent: t('libro.error', { texto: g.error }) }),
  );
}

export function paginaVerbo(v: Verbo): HTMLElement {
  return el('article', {}, el('h2', { textContent: `${v.pt} = ${v.es}` }), tablaVerbo(v));
}
