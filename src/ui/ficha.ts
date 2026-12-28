// Panel con la ficha de una palabra, y texto en el que cada palabra conocida se toca.
import type { Diccionario } from '../core/diccionario';
import { traduccion } from '../core/texto';
import type { Ejemplo, Norma, Palabra, Verbo } from '../core/tipos';
import { t } from '../i18n/t';
import { boton, el } from './el';
import { crearPanel } from './panel';

export function tablaVerbo(v: Verbo): HTMLElement {
  const formas = [['verbo.eu', v.eu], ['verbo.voce', v.voce], ['verbo.nos', v.nos], ['verbo.voces', v.voces]] as const;
  return el('ul', {}, ...formas.map(([quien, forma]) =>
    el('li', {}, el('span', { className: 'gris', textContent: t(quien) }), el('span', { lang: 'pt-BR', textContent: forma })),
  ));
}

export function crearFichas(diccionario: Diccionario) {
  const panel = crearPanel();
  const caja = (...hijos: Node[]) => el('div', { className: 'caja' }, ...hijos);

  function abrir(p: Palabra): void {
    const f = diccionario.abrir(p);
    panel.abrir(
      f.pt,
      el('h1', { className: 'grande', lang: 'pt-BR', textContent: f.pt }),
      el('p', {}, traduccion(f), el('span', { className: 'gris', textContent: t('ficha.punto', { n: f.punto }) })),
      ...f.formaDe.map((otra) => boton(t('ficha.forma', { pt: otra.pt, es: traduccion(otra) }), () => { abrir(otra); })),
      ...f.normas.map(norma),
      ...f.tiempos.map((v) => caja(tablaVerbo(v))),
      ...f.ejemplos.map(ejemplo),
    );
  }

  function texto(frase: string): HTMLElement {
    const trozos = frase.split(/(\p{L}+)/u).map((trozo) => {
      const f = diccionario.ficha(trozo);
      return f ? el('button', { type: 'button', className: 'palabra', textContent: trozo, onclick: () => { abrir(f); } }) : trozo;
    });
    return el('span', { className: 'frase', lang: 'pt-BR' }, ...trozos);
  }

  const norma = (n: Norma): HTMLElement => caja(
    el('p', { className: 'fuerte', textContent: n.regla }), el('p', { className: 'gris', textContent: n.explicacion }));

  /** Una frase con su traducción. */
  const ejemplo = (e: Ejemplo): HTMLElement => caja(el('p', {}, texto(e.pt)), el('p', { className: 'gris', textContent: e.es }));

  return { abrir, texto, norma, ejemplo, cerrar: panel.cerrar };
}

export type Fichas = ReturnType<typeof crearFichas>;
