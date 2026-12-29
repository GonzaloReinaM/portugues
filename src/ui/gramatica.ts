import type { Conjugado } from '../core/conjugar';
import type { Estructura, Norma } from '../core/tipos';
import { t } from '../i18n/t';
import { el } from './el';

/** Una página de gramática, sin su título. `texto` pinta una frase en la que se tocan las palabras. */
export function paginaGramatica(g: Estructura, texto: (frase: string) => HTMLElement): HTMLElement {
  return el('article', {},
    el('p', { textContent: g.linea }),
    ...g.tablas.map(({ cabecera, filas }) => el('table', {},
      el('thead', {}, el('tr', {}, ...cabecera.map((c) => el('th', { textContent: c })))),
      el('tbody', {}, ...filas.map(([primera = '', ...resto]) =>
        el('tr', {}, el('td', { className: 'gris', textContent: primera }), ...resto.map((c) => el('td', {}, texto(c)))))))),
    ...g.notas.map((n) => el('p', { textContent: n })),
    ...g.ejemplos.map((e) => el('p', {}, texto(e.pt), el('br'), el('span', { className: 'gris', textContent: e.es }))),
    ...g.errores.map((e) => el('p', { className: 'gris' }, t('libro.mal', e), el('br'), t('libro.bien', e), ...(e.nota ? [el('br'), e.nota] : []))),
    ...(g.seOye ? [el('p', { textContent: t('libro.seOye', { texto: g.seOye }) })] : []),
  );
}

/** Un tiempo de un verbo, con su nombre, para qué sirve y, si hay, algo a su derecha. */
export const tiempoDe = (v: Conjugado, ...derecha: Node[]): HTMLElement[] => [
  el('div', { className: 'entre' }, el('p', { className: 'fuerte', textContent: t(`tiempo.${v.tiempo}`) }), ...derecha),
  el('p', { className: 'gris', textContent: t(`uso.${v.tiempo}`) }),
  v.suelta ? el('p', { lang: 'pt-BR', textContent: v.suelta }) : tablaVerbo(v)];

function tablaVerbo(v: Conjugado): HTMLElement {
  const formas = [['verbo.eu', v.eu], ['verbo.voce', v.voce], ['verbo.nos', v.nos], ['verbo.voces', v.voces]] as const;
  return el('ul', {}, ...formas.filter(([, forma]) => forma).map(([quien, forma]) =>
    el('li', {}, el('span', { className: 'gris', textContent: t(quien) }), el('span', { lang: 'pt-BR', textContent: forma ?? '' })),
  ));
}

/** Una norma con sus ejemplos y las palabras que se la saltan. */
export function paginaNorma(n: Norma): HTMLElement {
  const lista = (titulo: string, pares: Norma['ejemplos']): Node[] => (pares.length ? [
    el('h2', { textContent: titulo }),
    el('ul', {}, ...pares.map((p) => el('li', {}, el('span', { className: 'gris', textContent: p.es }), el('span', { lang: 'pt-BR', textContent: p.pt })))),
  ] : []);
  return el('article', {}, el('p', { textContent: n.explicacion }), ...lista(t('normas.siguen'), n.ejemplos), ...lista(t('normas.irregulares'), n.irregulares));
}
