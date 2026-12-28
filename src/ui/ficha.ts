// Panel con la ficha de una palabra, y texto en el que cada palabra conocida se toca.
import type { Diccionario } from '../core/diccionario';
import { ponerAMano } from '../core/estrellas';
import { esMia } from '../core/mias';
import { traduccion } from '../core/texto';
import type { Ejemplo, Estado, Estructura, Norma, Palabra, Respuesta } from '../core/tipos';
import { t } from '../i18n/t';
import { altavoz } from './altavoz';
import { boton, el } from './el';
import { estrellasDe } from './estrellas';
import { paginaGramatica, paginaNorma, tiempoDe } from './gramatica';
import { crearPanel } from './panel';

/** De dónde sale lo que el usuario lleva hecho con cada palabra. */
interface Vivo {
  estado: (id: string) => Promise<Estado | undefined>;
  guardar: (cambio: { estados?: Estado[]; quitar?: { estados: string[] } }) => Promise<void>;
  respuestasDe: (id: string) => Promise<Respuesta[]>;
}

export function crearFichas(diccionario: Diccionario, vivo: Vivo, alFallar: (e: unknown) => void, practicar: (id: string) => (() => void) | undefined) {
  const panel = crearPanel();
  let alPoner: ((e: Estado) => void) | undefined;
  const caja = (...hijos: Node[]) => el('div', { className: 'caja' }, ...hijos);

  function abrir(p: Palabra | Estructura | Norma): void {
    if ('regla' in p) {
      panel.abrir(p.regla, el('h1', { textContent: p.regla }), paginaNorma(p));
      return;
    }
    const suyo = el('div', { className: 'suyas' });
    pintarSuyo(p.id, suyo).catch(alFallar);
    if ('titulo' in p) {
      panel.abrir(p.titulo, el('h1', { textContent: p.titulo }), suyo, paginaGramatica(p, texto));
      return;
    }
    const f = diccionario.abrir(p);
    // En medio de un ejercicio no hay.
    const ahora = practicar(p.id);
    panel.abrir(
      f.pt,
      el('div', { className: 'titular' }, el('h1', { className: 'grande', lang: 'pt-BR', textContent: f.pt }), altavoz(f.pt)),
      el('p', { className: 'traduccion' }, traduccion(f), ...(f.punto ? [el('span', { className: 'gris', textContent: t('ficha.punto', { n: f.punto }) })] : [])),
      ...(f.pista ? [el('p', { className: 'gris', textContent: f.pista })] : []),
      ...(f.seDice ? [el('p', { textContent: t('ficha.dice', { como: f.seDice }) })] : []),
      suyo,
      ...(ahora ? [boton(t('ficha.practicar'), ahora)] : []),
      ...f.formaDe.map((otra) => boton(t('ficha.forma', { pt: otra.pt, es: traduccion(otra) }), () => { abrir(otra); })),
      ...f.normas.map(norma),
      ...f.tiempos.map((v) => caja(...tiempoDe(v))),
      ...f.ejemplos.map(ejemplo),
      ...(f.bloques.length ? [caja(...f.bloques.map((b) => el('p', {}, texto(b.pt), el('span', { className: 'gris', textContent: ` ${b.es}` }))))] : []),
    );
  }

  /** Sus estrellas y lo último que se escribió. */
  async function pintarSuyo(id: string, sitio: HTMLElement): Promise<void> {
    const [estado, respuestas] = await Promise.all([vivo.estado(id), vivo.respuestasDe(id)]);
    const cambiar = (texto: string, cambio: Parameters<Vivo['guardar']>[0]): HTMLElement => boton(texto, () => {
      vivo.guardar(cambio).then(() => pintarSuyo(id, sitio)).catch(alFallar);
    });
    if (esMia(id) && !estado) {
      sitio.replaceChildren(cambiar(t('mias.guardar'), { estados: [ponerAMano(id, undefined, 0)] }), el('p', { className: 'gris', textContent: t('mias.fuera') }));
      return;
    }
    // En Memorizar hay test, y ahí no se escribe. En un hueco lo escrito es otra forma.
    const ultima = respuestas.findLast((r) => r.escrito && r.ejercicio === 'escribir');
    sitio.replaceChildren(
      estrellasDe(id, estado, async (e) => { await vivo.guardar({ estados: [e] }); alPoner?.(e); }, alFallar),
      ...(ultima ? [el('p', { className: 'gris', textContent: t('ficha.ultimo', {
        escrito: ultima.escrito, fecha: new Date(ultima.fecha).toLocaleDateString('es', { day: 'numeric', month: 'short' }),
      }) })] : []),
      ...(esMia(id) ? [cambiar(t('mias.quitar'), { quitar: { estados: [id] } })] : []));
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
  const ejemplo = (e: Pick<Ejemplo, 'pt' | 'es'>): HTMLElement => caja(el('p', {}, texto(e.pt)), el('p', { className: 'gris', textContent: e.es }));

  const mostrar = (nombre: string, ...hijos: Node[]): void => { panel.abrir(nombre, ...hijos); };
  /** Quien esté corrigiendo se entera de las estrellas puestas a mano, para no pisarlas. Solo el último. */
  const alPonerEstrellas = (hacer: (e: Estado) => void): void => { alPoner = hacer; };
  return { abrir, alPonerEstrellas, mostrar, texto, norma, ejemplo, cerrar: panel.cerrar };
}

export type Fichas = ReturnType<typeof crearFichas>;
