import type { Estructura, Verbo } from '../core/tipos';
import { t } from '../i18n/t';
import { el } from './el';

/** Una página de gramática, sin su título. `texto` pinta una frase en la que se tocan las palabras. */
export function paginaGramatica(g: Estructura, texto: (frase: string) => HTMLElement): HTMLElement {
  return el('article', {},
    el('p', { textContent: g.linea }),
    el('table', {},
      el('thead', {}, el('tr', {}, ...g.cabecera.map((c) => el('th', { textContent: c })))),
      el('tbody', {}, ...g.filas.map(([primera = '', ...resto]) =>
        el('tr', {}, el('td', { className: 'gris', textContent: primera }), ...resto.map((c) => el('td', {}, texto(c))))))),
    ...g.notas.map((n) => el('p', { textContent: n })),
    ...g.ejemplos.map((e) => el('p', {}, texto(e.pt), el('br'), el('span', { className: 'gris', textContent: e.es }))),
    ...g.errores.map((e) => el('p', { className: 'gris', textContent: t('libro.error', e) })),
    ...(g.seOye ? [el('p', { textContent: t('libro.seOye', { texto: g.seOye }) })] : []),
  );
}

export function tablaVerbo(v: Verbo): HTMLElement {
  const formas = [['verbo.eu', v.eu], ['verbo.voce', v.voce], ['verbo.nos', v.nos], ['verbo.voces', v.voces]] as const;
  return el('ul', {}, ...formas.map(([quien, forma]) =>
    el('li', {}, el('span', { className: 'gris', textContent: t(quien) }), el('span', { lang: 'pt-BR', textContent: forma })),
  ));
}
