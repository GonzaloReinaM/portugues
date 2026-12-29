import type { Entera } from '../../core/frases';
import { deGlosa } from '../../core/mias';
import { traduccion } from '../../core/texto';
import type { MotivoDeFallo, Palabra } from '../../core/tipos';
import { t } from '../../i18n/t';
import { boton, el } from '../../ui/el';
import type { Fichas, Tocado } from '../../ui/ficha';

/** Qué se hace al tocar una palabra del curso. */
export type Tocar = (p: Palabra, tocado: Tocado) => void;

/** Una frase en la que se toca cada palabra. Lo que es de gramática abre su página. `clase` recibe qué palabra es, por orden, y su id. */
export function trozosTocables(
  entera: Entera, fichas: Fichas, tocar: Tocar, clase: (n: number, id: string) => string[] = () => [],
): (Node | string)[] {
  let n = -1;
  const piezas = entera.trozos.map(({ texto, de, glosa }) => {
    if (/\p{L}/u.test(texto)) n += 1;
    const en = { entera, n };
    if (!de) return glosa ? el('button', { type: 'button', className: ['palabra', ...clase(n, '')].filter(Boolean).join(' '), textContent: texto, onclick: () => { fichas.abrir(deGlosa(texto, [glosa]), { texto, en }); } }) : texto;
    const pieza = el('button', { type: 'button', textContent: texto, onclick: () => { if ('pt' in de) tocar(de, { texto, glosa, en }); else fichas.alTocar(texto, de, en)?.(); } });
    pieza.className = ['palabra', ...clase(n, de.id)].filter(Boolean).join(' ');
    pieza.dataset['de'] = de.id;
    return pieza;
  });
  // Las que van siempre juntas se ven como una sola pieza.
  return piezas.flatMap((pieza, i): (Node | string)[] => {
    const bloque = entera.trozos[i]?.bloque;
    if (!bloque) return [pieza];
    if (entera.trozos[i - 1]?.bloque === bloque) return [];
    return [el('span', { className: 'bloque' }, ...piezas.filter((_, j) => entera.trozos[j]?.bloque === bloque))];
  });
}

/** Un botón que enseña y esconde por qué va así una frase. Si no hay nada que contar, no sale. */
export function verPorque(entera: Entera, fichas: Fichas): { boton: HTMLElement[]; sitio: HTMLElement } {
  const sitio = el('div', { hidden: true });
  const ver = boton(t('leer.porque'), () => {
    if (!sitio.childElementCount) sitio.append(...fichas.porques(entera));
    sitio.hidden = !sitio.hidden;
    ver.ariaExpanded = String(!sitio.hidden);
  }, 'linea');
  ver.ariaExpanded = 'false';
  return { boton: fichas.porques(entera).length ? [ver] : [], sitio };
}

interface Marcar {
  motivos: readonly Exclude<MotivoDeFallo, 'gramatica'>[];
  marcada: MotivoDeFallo | undefined;
  /** Sin motivo, deja de estar marcada. */
  marcar: (motivo?: MotivoDeFallo) => void;
  /** Lo que se dice para quitar la marca. */
  bien?: string;
}

/** Lo que se puede decir de una palabra: por qué se falló, o que estaba bien. */
export function panelDe(fichas: Fichas, p: Palabra, tocado: Tocado, { motivos, marcada, marcar, bien = t('frase.bien') }: Marcar): void {
  fichas.mostrar(p.pt, el('h1', { lang: 'pt-BR', textContent: p.pt }), el('p', { textContent: traduccion(p) }), ...fichas.enLaFrase(p, tocado),
    ...motivos.map((m) => {
      const b = boton(t(`arreglo.${m}`), () => { marcar(m); });
      b.ariaPressed = String(marcada === m);
      return b;
    }),
    ...(marcada ? [boton(bien, () => { marcar(); })] : []),
    // Por qué va así en la frase ya se ha contado en este panel.
    boton(t('frase.ficha'), () => { fichas.abrir(p, { texto: tocado.texto, glosa: tocado.glosa }); }));
}
