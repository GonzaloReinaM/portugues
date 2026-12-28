// Panel con la ficha de una palabra, y texto en el que cada palabra conocida se toca.
import type { Diccionario } from '../core/diccionario';
import { traduccion } from '../core/texto';
import type { Ejemplo, Estado, Norma, Palabra, Respuesta, Verbo } from '../core/tipos';
import { t } from '../i18n/t';
import { altavoz } from './altavoz';
import { boton, el } from './el';
import { estrellasDe } from './estrellas';
import { crearPanel } from './panel';

export function tablaVerbo(v: Verbo): HTMLElement {
  const formas = [['verbo.eu', v.eu], ['verbo.voce', v.voce], ['verbo.nos', v.nos], ['verbo.voces', v.voces]] as const;
  return el('ul', {}, ...formas.map(([quien, forma]) =>
    el('li', {}, el('span', { className: 'gris', textContent: t(quien) }), el('span', { lang: 'pt-BR', textContent: forma })),
  ));
}

/** De dónde sale lo que el usuario lleva hecho con cada palabra. */
interface Vivo {
  estado: (id: string) => Promise<Estado | undefined>;
  guardar: (cambio: { estados: Estado[] }) => Promise<void>;
  respuestasDe: (id: string) => Promise<Respuesta[]>;
}

export function crearFichas(diccionario: Diccionario, vivo: Vivo, alFallar: (e: unknown) => void) {
  const panel = crearPanel();
  const caja = (...hijos: Node[]) => el('div', { className: 'caja' }, ...hijos);

  function abrir(p: Palabra): void {
    const f = diccionario.abrir(p);
    const suyo = el('div', { className: 'suyas' });
    pintarSuyo(p.id, suyo).catch(alFallar);
    panel.abrir(
      f.pt,
      el('h1', { className: 'grande', lang: 'pt-BR', textContent: f.pt }),
      altavoz(f.pt),
      el('p', {}, traduccion(f), el('span', { className: 'gris', textContent: t('ficha.punto', { n: f.punto }) })),
      ...(f.pista ? [el('p', { className: 'gris', textContent: f.pista })] : []),
      ...(f.seDice ? [el('p', { textContent: t('ficha.dice', { como: f.seDice }) })] : []),
      suyo,
      ...f.formaDe.map((otra) => boton(t('ficha.forma', { pt: otra.pt, es: traduccion(otra) }), () => { abrir(otra); })),
      ...f.normas.map(norma),
      ...f.tiempos.map((v) => caja(tablaVerbo(v))),
      ...f.ejemplos.map(ejemplo),
      ...(f.bloques.length ? [caja(...f.bloques.map((b) => el('p', {}, texto(b.pt), el('span', { className: 'gris', textContent: ` ${b.es}` }))))] : []),
    );
  }

  /** Sus estrellas y lo último que se escribió. */
  async function pintarSuyo(id: string, sitio: HTMLElement): Promise<void> {
    const [estado, respuestas] = await Promise.all([vivo.estado(id), vivo.respuestasDe(id)]);
    const ultima = respuestas.findLast((r) => r.escrito);
    sitio.replaceChildren(
      estrellasDe(id, estado, (e) => vivo.guardar({ estados: [e] }), alFallar),
      ...(ultima ? [el('p', { className: 'gris', textContent: t('ficha.ultimo', {
        escrito: ultima.escrito, fecha: new Date(ultima.fecha).toLocaleDateString('es', { day: 'numeric', month: 'short' }),
      }) })] : []));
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
