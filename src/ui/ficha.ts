// Panel con la ficha de una palabra, y texto en el que cada palabra conocida se toca.
import type { Nota } from '../core/construcciones';
import { queForma } from '../core/conjugar';
import type { Diccionario } from '../core/diccionario';
import { ponerAMano } from '../core/estrellas';
import type { Entera } from '../core/frases';
import { esMia } from '../core/mias';
import { traduccion } from '../core/texto';
import type { Ejemplo, Estado, Estructura, Norma, Palabra, Respuesta, Uso } from '../core/tipos';
import { t } from '../i18n/t';
import { altavoz } from './altavoz';
import { boton, el } from './el';
import { estrellasDe } from './estrellas';
import { paginaGramatica, paginaNorma, tiempoDe } from './gramatica';
import { crearPanel } from './panel';
import { plegado } from './plegado';

/** Las páginas de *no*, *da* o *pelo*. Son una palabra sola, pero hay que saber por qué van pegadas. */
const PEGADAS = ['g06', 'g23'];

/** Lo que se ha tocado en una frase, y lo que quiere decir en ella si se sabe. */
export interface Tocado {
  texto: string;
  glosa?: string | undefined;
  /** La frase, y cuál de sus palabras es, por orden. */
  en?: { entera: Entera; n: number };
}

/** De dónde sale lo que el usuario lleva hecho con cada palabra. */
interface Vivo {
  estado: (id: string) => Promise<Estado | undefined>;
  guardar: (cambio: { estados?: Estado[]; quitar?: { estados: string[] } }) => Promise<void>;
  respuestasDe: (id: string) => Promise<Respuesta[]>;
}

export function crearFichas(diccionario: Diccionario, gramatica: readonly Estructura[], vivo: Vivo, alFallar: (e: unknown) => void, practicar: (id: string) => (() => void) | undefined) {
  const panel = crearPanel();
  let alPoner: ((e: Estado) => void) | undefined;
  const caja = (...hijos: Node[]) => el('div', { className: 'caja' }, ...hijos);

  /** Cómo se usa, con su frase. Debajo, las páginas que lo cuentan enteras. */
  function comoSeUsa(usos: readonly Uso[]): HTMLElement[] {
    if (!usos.length) return [];
    const paginas = gramatica.filter((g) => usos.some((u) => u.estructura === g.id));
    return [
      el('h2', { textContent: t('ficha.usos') }),
      ...usos.map((u) => caja(el('p', { className: 'fuerte', textContent: u.titulo }), el('p', { textContent: u.porque }),
        el('p', {}, texto(u.pt), el('br'), el('span', { className: 'gris', textContent: u.es })))),
      ...paginas.map((g) => boton(g.titulo, () => { abrir(g); })),
    ];
  }

  /** Un trozo de la frase y por qué va así. Si va siempre junto, lo que quiere decir y su ficha. */
  const explicada = ({ trozo, porque, bloque }: Nota): HTMLElement => caja(
    el('p', { className: 'fuerte', lang: 'pt-BR', textContent: trozo }),
    ...(bloque ? [el('p', { className: 'gris', textContent: t('ficha.bloque', { pt: bloque.pt, es: traduccion(bloque) }) })] : []),
    ...(porque ? [el('p', { textContent: porque })] : []),
    ...(bloque ? [boton(t('ficha.ver', { pt: bloque.pt }), () => { abrir(bloque); }, 'linea')] : []));

  /** Por qué va así esa palabra en su frase. Lo que ya cuente `usos` no se repite. */
  function porqueAhi(en: Tocado['en'], conUsos: boolean): HTMLElement[] {
    const notas = en ? diccionario.notasDe(en.entera).filter((x) => x.desde <= en.n && x.hasta >= en.n && !(conUsos && x.pieza)) : [];
    const paginas = conUsos ? [] : gramatica.filter((g) => notas.some((x) => x.estructura === g.id));
    return [...notas.map(explicada), ...paginas.map((g) => boton(g.titulo, () => { abrir(g); }))];
  }

  /** Por qué va así una frase entera o, si se dicen cuáles, esas palabras suyas. */
  const porques = (entera: Entera, cuales?: readonly number[]): HTMLElement[] => diccionario.notasDe(entera)
    .filter((x) => (cuales ? cuales.some((n) => x.desde <= n && x.hasta >= n) : !x.pieza || PEGADAS.includes(x.estructura))).map(explicada);

  /** Lo que se puede contar de un trozo de una frase: la ficha de su palabra o, si no es del curso, cómo se usa. */
  function alTocar(trozo: string, pagina?: Estructura, en?: Tocado['en']): (() => void) | undefined {
    const f = diccionario.ficha(trozo);
    if (f) return () => { abrir(f, { texto: trozo, ...(en && { en }) }); };
    const usos = diccionario.usosDe(trozo);
    if (usos.length) return () => { panel.abrir(trozo, el('h1', { className: 'grande', lang: 'pt-BR', textContent: trozo.toLowerCase() }), ...porqueAhi(en, true), ...comoSeUsa(usos)); };
    return pagina && (() => { abrir(pagina); });
  }

  /** Lo que quiere decir en esa frase y, si es otra forma del verbo, cuál. */
  function enLaFrase(p: Palabra, { texto: tocado, glosa, en }: Tocado, conUsos = false): HTMLElement[] {
    const f = diccionario.abrir(p);
    const forma = tocado.toLowerCase();
    const formas = forma === p.pt ? [] : queForma(tocado, [...f.tiempos, ...f.masTiempos]);
    return [
      ...(glosa ? [el('p', { textContent: t('ficha.aqui', { es: glosa }) })] : []),
      ...formas.map(({ tiempo, personas }) => el('p', { textContent: t('ficha.esa-forma', {
        forma, tiempo: [t(`tiempo.${tiempo}`), ...personas.map((x) => t(`verbo.${x}`))].join(', '),
      }) })),
      ...porqueAhi(en, conUsos),
    ];
  }

  function abrir(p: Palabra | Estructura | Norma, tocado?: Tocado): void {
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
    const usos = diccionario.usosDe(p.pt, ...(tocado ? [tocado.texto] : []));
    // En medio de un ejercicio no hay.
    const ahora = practicar(p.id);
    panel.abrir(
      f.pt,
      el('div', { className: 'titular' }, el('h1', { className: 'grande', lang: 'pt-BR', textContent: f.pt }), altavoz(f.pt)),
      el('p', { className: 'traduccion' }, traduccion(f), ...(f.punto ? [el('span', { className: 'gris', textContent: t('ficha.punto', { n: f.punto }) })] : [])),
      ...(f.pista ? [el('p', { className: 'gris', textContent: f.pista })] : []),
      ...(f.seDice ? [el('p', { textContent: t('ficha.dice', { como: f.seDice }) })] : []),
      ...(tocado ? enLaFrase(p, tocado, usos.length > 0) : []),
      suyo,
      ...(ahora ? [boton(t('ficha.practicar'), ahora)] : []),
      ...f.formaDe.map((otra) => boton(t('ficha.forma', { pt: otra.pt, es: traduccion(otra) }), () => { abrir(otra); })),
      ...comoSeUsa(usos),
      ...f.normas.map(norma),
      ...f.tiempos.map((v) => caja(...tiempoDe(v))),
      ...(f.masTiempos.length ? [plegado(t('ficha.mas-tiempos'), () => f.masTiempos.map((v) => caja(...tiempoDe(v))))] : []),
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
      const hacer = alTocar(trozo);
      return hacer ? el('button', { type: 'button', className: 'palabra', textContent: trozo, onclick: hacer }) : trozo;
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
  return { abrir, alTocar, enLaFrase, porques, alPonerEstrellas, mostrar, texto, norma, ejemplo, cerrar: panel.cerrar };
}

export type Fichas = ReturnType<typeof crearFichas>;
