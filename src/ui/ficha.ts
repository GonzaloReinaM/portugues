// Panel con la ficha de una palabra, y texto en el que cada palabra conocida se toca.
import type { Diccionario, Ficha } from '../core/diccionario';
import { t } from '../i18n/t';
import { boton, el } from './el';

export function tablaVerbo(v: NonNullable<Ficha['verbo']>): HTMLElement {
  const formas = [['verbo.eu', v.eu], ['verbo.voce', v.voce], ['verbo.nos', v.nos], ['verbo.voces', v.voces]] as const;
  return el('ul', {}, ...formas.map(([quien, forma]) =>
    el('li', {}, el('span', { className: 'gris', textContent: t(quien) }), el('span', { lang: 'pt-BR', textContent: forma })),
  ));
}

export function crearFichas(diccionario: Diccionario) {
  const panel = el('dialog', { className: 'panel' });
  document.body.append(panel);

  function abrir(f: Ficha): void {
    const norma = f.norma
      ? [el('p', { textContent: t('ficha.norma', { regla: f.norma.regla }) }), el('p', { className: 'gris', textContent: f.norma.explicacion })]
      : [];
    const ejemplos = f.ejemplos.length
      ? [el('p', { className: 'gris', textContent: t('ficha.ejemplos') }),
        ...f.ejemplos.map((e) => el('p', {}, texto(e.pt), el('br'), el('span', { className: 'gris', textContent: e.es })))]
      : [];
    panel.replaceChildren(
      el('h1', { lang: 'pt-BR', textContent: f.pt }),
      el('p', { textContent: f.es }),
      el('p', { className: 'gris', textContent: t('ficha.punto', { n: f.punto }) }),
      ...norma,
      ...(f.verbo ? [tablaVerbo(f.verbo)] : []),
      ...ejemplos,
      boton(t('ficha.cerrar'), () => { panel.close(); }, 'uno'),
    );
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
  }

  function texto(frase: string): HTMLElement {
    const trozos = frase.split(/(\p{L}+)/u).map((trozo) => {
      const f = diccionario.ficha(trozo);
      return f ? el('button', { type: 'button', className: 'palabra', textContent: trozo, onclick: () => { abrir(f); } }) : trozo;
    });
    return el('span', { lang: 'pt-BR' }, ...trozos);
  }

  return { abrir, texto, cerrar: () => { panel.close(); } };
}

export type Fichas = ReturnType<typeof crearFichas>;
