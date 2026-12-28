import type { Entera } from '../../core/frases';
import { traduccion } from '../../core/texto';
import type { MotivoDeFallo, Palabra } from '../../core/tipos';
import { t } from '../../i18n/t';
import { boton, el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';

/** Una frase en la que se toca cada palabra. Lo que es de gramática abre su página. `clase` recibe qué palabra es, por orden, y su id. */
export function trozosTocables(
  { trozos }: Entera, fichas: Fichas, tocar: (p: Palabra) => void, clase: (n: number, id: string) => string[] = () => [],
): (Node | string)[] {
  let n = -1;
  return trozos.map(({ texto, de, glosa }) => {
    if (/\p{L}/u.test(texto)) n += 1;
    if (glosa) return el('button', { type: 'button', className: ['palabra', ...clase(n, '')].filter(Boolean).join(' '), textContent: texto, onclick: () => {
      fichas.mostrar(texto, el('h1', { lang: 'pt-BR', textContent: texto.toLowerCase() }), el('p', { textContent: glosa }));
    } });
    if (!de) return texto;
    const pieza = el('button', { type: 'button', textContent: texto, onclick: () => { if ('pt' in de) tocar(de); else fichas.abrir(de); } });
    pieza.className = ['palabra', ...clase(n, de.id)].filter(Boolean).join(' ');
    pieza.dataset['de'] = de.id;
    return pieza;
  });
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
export function panelDe(fichas: Fichas, p: Palabra, { motivos, marcada, marcar, bien = t('frase.bien') }: Marcar): void {
  fichas.mostrar(p.pt, el('h1', { lang: 'pt-BR', textContent: p.pt }), el('p', { textContent: traduccion(p) }),
    ...motivos.map((m) => {
      const b = boton(t(`arreglo.${m}`), () => { marcar(m); });
      b.ariaPressed = String(marcada === m);
      return b;
    }),
    ...(marcada ? [boton(bien, () => { marcar(); })] : []),
    boton(t('frase.ficha'), () => { fichas.abrir(p); }));
}
