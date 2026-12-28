import { traduccion } from '../../core/texto';
import type { Estructura, Palabra, Verbo } from '../../core/tipos';
import { t } from '../../i18n/t';
import { el } from '../../ui/el';
import { tablaVerbo, type Fichas } from '../../ui/ficha';

export function listaFichas(entradas: Palabra[], fichas: Fichas): HTMLElement {
  return el('ul', {}, ...entradas.map((f) =>
    el('li', {}, el('button', { type: 'button', onclick: () => { fichas.abrir(f); } },
      el('span', { className: 'gris', textContent: traduccion(f) }), el('span', { lang: 'pt-BR', textContent: f.pt }))),
  ));
}

export function paginaGramatica(g: Estructura, fichas: Fichas): HTMLElement {
  return el('article', {},
    el('h2', { textContent: g.titulo }),
    el('p', { textContent: g.linea }),
    el('table', {},
      el('thead', {}, el('tr', {}, ...g.cabecera.map((c) => el('th', { textContent: c })))),
      el('tbody', {}, ...g.filas.map(([primera = '', ...resto]) =>
        el('tr', {}, el('td', { className: 'gris', textContent: primera }), ...resto.map((c) => el('td', {}, fichas.texto(c))))))),
    ...g.notas.map((n) => el('p', { textContent: n })),
    ...g.ejemplos.map((e) => el('p', {}, fichas.texto(e.pt), el('br'), el('span', { className: 'gris', textContent: e.es }))),
    ...g.errores.map((e) => el('p', { className: 'gris', textContent: t('libro.error', e) })),
    ...(g.seOye ? [el('p', { textContent: t('libro.seOye', { texto: g.seOye }) })] : []),
  );
}

export function paginaVerbo(v: Verbo): HTMLElement {
  return el('article', {}, el('h2', { textContent: `${v.verbo} = ${traduccion(v)}` }), tablaVerbo(v));
}
