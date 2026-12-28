import { traduccion } from '../../core/texto';
import type { Estado, Estructura, Palabra, Verbo } from '../../core/tipos';
import { t } from '../../i18n/t';
import { el } from '../../ui/el';
import { estrellasDe } from '../../ui/estrellas';
import { tablaVerbo, type Fichas } from '../../ui/ficha';
import { fila } from '../../ui/fila';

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
