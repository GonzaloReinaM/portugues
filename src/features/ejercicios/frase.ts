import { PORQUES } from '../../core/ajustes';
import { cambiosDeFrase, type ArregloDeFrase, type DeLaFrase } from '../../core/contestar-frase';
import type { Cambios } from '../../core/contestar';
import { normalizar } from '../../core/corregir';
import { acertadas, compararFrase, type Comparada, type Entera } from '../../core/frases';
import { comoLaBuena, soloElOrden } from '../../core/equivalentes';
import type { Estrellas } from '../../core/estrellas';
import type { Contenido, Palabra, Respuesta, Tanda, Vale } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { altavoz } from '../../ui/altavoz';
import { boton, el } from '../../ui/el';
import type { Fichas, Tocado } from '../../ui/ficha';
import { plegado } from '../../ui/plegado';
import { filaTeclas } from '../../ui/teclas';
import { pausar, type Cabecera } from './cabecera';
import { MOTIVOS } from './mandos';
import { panelDe, trozosTocables } from './trozos';

/** Lo que hace falta para preguntar algo y guardar la respuesta. */
export interface AlPreguntar {
  quedan: string;
  cabecera: Cabecera;
  almacen: Almacen;
  valen: readonly Vale[];
  fichas: Fichas;
  /** La de antes de responder. */
  tanda: Tanda;
  respuestaDe: (escrito: string, resultado: Respuesta['resultado']) => Respuesta;
  guardada: (cambio: Cambios) => void;
  seguir: () => void;
  alFallar: (e: unknown) => void;
  /** Lo que se dejó a medio escribir. */
  borrador?: { escrito: string; apuntar: (que: { escrito: string }) => void };
}

interface Con extends AlPreguntar {
  parejas: Contenido['parejas'];
  /** En un chat, lo que se ha leído antes de contestar. */
  leido?: Leido;
}

/** Palabras leídas en portugués. Las que no se sabían ya se han marcado. */
export interface Leido {
  palabras: Palabra[];
  tocadas: ReadonlySet<string>;
  noSabidas: Set<string>;
  /** Señala en lo leído las que no se sabían. */
  repintar: () => void;
  /** Se ha marcado o quitado una. */
  alMarcar?: (id: string) => void;
}

/** Cómo estaban las palabras leídas, para guardarlo. */
export const deLoLeido = ({ palabras, tocadas }: Leido, almacen: Almacen): Promise<DeLaFrase[]> => Promise.all(palabras.map(async ({ id }) =>
  ({ id, acertada: false, leida: tocadas.has(id) ? 'tocada' as const : 'sin tocar' as const, previo: await almacen.estado(id) })));

export const marcasDe = ({ palabras, noSabidas }: Leido): ArregloDeFrase['marcadas'] =>
  Object.fromEntries(palabras.filter((p) => noSabidas.has(p.id)).map((p) => [p.id, 'no-la-sabia' as const]));

interface Contestada {
  respuesta: Respuesta;
  comparada: Comparada;
  /** Lleva algo dicho de otra manera o en otro orden, así que lo comparado no es justo lo que se escribió. */
  otraManera: boolean;
  palabras: DeLaFrase[];
}

/** Letras a partir de las que se trata como un párrafo. */
const PARRAFO = 80;

const CLASES = { igual: '', libre: '', tilde: 'buena', falla: 'falla' };

/** Una frase para escribirla entera. Al corregirla se tocan en la buena las palabras que se tuvieron mal. */
export function preguntarFrase(pregunta: { id: string; pt: string; es: string; otras?: readonly string[] | undefined }, entera: Entera, con: Con): [HTMLElement, HTMLElement] {
  const { almacen, fichas, alFallar } = con;
  const { pt } = pregunta;
  /** Un párrafo: la letra va más pequeña, para que quepa con el teclado abierto. */
  const largo = pt.length > PARRAFO;
  // Una que se ha leído y también se escribe se juzga por lo escrito, salvo que se marque que no se sabía.
  const leido = con.leido && { ...con.leido, palabras: con.leido.palabras.filter((p) => !entera.palabras.some((x) => x.id === p.id)) };
  const campo = el('textarea', { rows: largo ? 4 : 2, lang: 'pt-BR', autocomplete: 'off', spellcheck: false, ariaLabel: t('ejercicio.empezar'), placeholder: t('ejercicio.empezar') });
  campo.value = con.borrador?.escrito ?? '';
  campo.oninput = () => { con.borrador?.apuntar({ escrito: campo.value }); };
  campo.setAttribute('autocorrect', 'off');
  campo.setAttribute('autocapitalize', 'none');
  const noSe = boton(t('ejercicio.nose'), () => { contestar(''); });
  const ok = el('button', { type: 'submit', className: 'uno', textContent: t('ejercicio.comprobar') });
  const acciones = el('div', { className: 'acciones' }, noSe, ok);
  const salida = el('div', { role: 'status' });
  const formulario = el('form', { className: 'pregunta' }, campo, filaTeclas(campo), salida, acciones);
  let contestada: Contestada | undefined;
  let arreglo: ArregloDeFrase = { marcadas: {} };
  /** Aparte de la pausa del botón: en ella ya se puede tocar una palabra. */
  let guardando = false;
  /** Ha cambiado una marca mientras se guardaba. */
  let pendiente = false;
  const puestas: Partial<Record<string, Estrellas>> = {};
  fichas.alPonerEstrellas(({ id, estrellas }) => { if (contestada || guardando) puestas[id] = estrellas; });
  const marcadas = (de: ArregloDeFrase): ArregloDeFrase['marcadas'] => ({ ...(con.leido && marcasDe(con.leido)), ...de.marcadas });

  /** Guarda y solo entonces lo enseña. Mientras, no se puede tocar nada. */
  function guardar(preparar: () => Promise<Contestada>, nuevo: ArregloDeFrase): void {
    if (guardando) return;
    guardando = true;
    ok.disabled = true;
    noSe.disabled = true;
    preparar().then(async (c) => {
      const cambio = cambiosDeFrase(c.respuesta, c.palabras, con.tanda, { ...nuevo, puestas, marcadas: marcadas(nuevo) });
      await almacen.guardar(cambio);
      con.guardada(cambio);
      const primera = !contestada;
      contestada = c;
      arreglo = nuevo;
      ensenar(c);
      if (primera) pausar([ok], () => { ok.focus(); });
      else ok.disabled = false;
    }).catch((e: unknown) => {
      ok.disabled = false;
      noSe.disabled = false;
      alFallar(e);
    }).finally(() => {
      guardando = false;
      if (pendiente) otraVez();
    });
  }

  async function comparar(escrito: string): Promise<Contestada> {
    const vale = [...con.valen.filter((v) => v.elemento === pregunta.id).map((v) => v.escrito), ...(pregunta.otras ?? [])];
    const recordada = vale.some((v) => normalizar(v) === normalizar(escrito));
    const { frase, cambiadas } = comoLaBuena(escrito, pt);
    const orden = !recordada && normalizar(frase) !== normalizar(pt) && soloElOrden(frase, pt);
    const comparada = compararFrase(recordada || orden ? pt : frase, pt, con.parejas);
    // La que se dijo de otra manera vale, pero no cuenta como sabida.
    const bien = acertadas(entera, comparada, recordada ? [] : cambiadas);
    return {
      comparada,
      otraManera: !recordada && (orden || cambiadas.length > 0),
      respuesta: con.respuestaDe(escrito, comparada.resultado),
      palabras: [
        ...await Promise.all(entera.palabras.map(async ({ id }) => ({ id, acertada: bien.includes(id), previo: await almacen.estado(id) }))),
        ...(leido ? await deLoLeido(leido, almacen) : []),
      ],
    };
  }

  const contestar = (escrito: string): void => { guardar(() => comparar(escrito), arreglo); };
  const cambiar = (nuevo: ArregloDeFrase): void => {
    const c = contestada;
    fichas.cerrar();
    if (c) guardar(() => Promise.resolve(c), nuevo);
  };

  /** Guarda otra vez lo mismo, con las marcas de ahora. */
  function otraVez(): void {
    pendiente = guardando;
    if (!guardando) cambiar(arreglo);
  }
  if (con.leido) con.leido.alMarcar = (id) => {
    puestas[id] = undefined;
    if (contestada || guardando) otraVez();
  };

  /** Lo que se puede decir de una palabra: por qué se falló, o que estaba bien. */
  function porQue(p: Palabra, tocado: Tocado): void {
    panelDe(fichas, p, tocado, { motivos: MOTIVOS, marcada: marcadas(arreglo)[p.id], marcar: (m) => {
      // Lo último que se dice de una palabra es lo que vale, también si antes se le pusieron estrellas.
      puestas[p.id] = undefined;
      if (!m) {
        con.leido?.noSabidas.delete(p.id);
        con.leido?.repintar();
      }
      const otras = Object.entries(arreglo.marcadas).filter(([id]) => id !== p.id);
      cambiar({ marcadas: { ...Object.fromEntries(otras), ...(m && { [p.id]: m }) } });
    } });
  }

  /** Un párrafo como se escribió, con lo que falla señalado. Si falla más de la mitad es que se dijo de otra forma, y señalarlo todo no ayuda. */
  function loEscrito(escrito: string, suyas: Comparada['suyas']): (Node | string)[] {
    if (suyas.filter((x) => x.como === 'falla').length > suyas.length / 2) return [escrito];
    // Los signos no cuentan como palabra: si no casan una a una, van como se comparan.
    const tuyas = escrito.split(/\s+/).filter((x) => normalizar(x));
    const casan = tuyas.length === suyas.length;
    return suyas.flatMap(({ texto, como }, i) => [el('span', { className: CLASES[como], textContent: casan ? tuyas[i] ?? texto : texto }), ' ']);
  }

  /** De lo fallado, por qué va así. Lo demás de la frase, plegado. */
  function porQueVaAsi(falladas: readonly number[]): HTMLElement[] {
    const deEsas = falladas.length ? fichas.porques(entera, falladas).slice(0, PORQUES) : [];
    const demas = fichas.porques(entera).filter((x) => !deEsas.some((y) => y.isEqualNode(x)));
    return [...deEsas, ...(demas.length ? [plegado(t(deEsas.length ? 'frase.porque-todo' : 'frase.porque'), () => demas)] : [])];
  }

  function ensenar({ otraManera, comparada: { buenas, suyas, resultado }, respuesta: { escrito } }: Contestada): void {
    const mal = resultado === 'mal' && !arreglo.vale;
    const suMarca = marcadas(arreglo);
    const buena = trozosTocables(entera, fichas, porQue, (n, id) => {
      const como = buenas[n] ?? 'igual';
      return [mal || como === 'tilde' ? CLASES[como].replace('falla', 'buena') : '', id in suMarca ? 'marcada' : ''];
    });
    campo.remove();
    formulario.querySelector('.teclas')?.remove();
    noSe.remove();
    acciones.classList.add('pie');
    ok.textContent = t('ejercicio.siguiente');
    salida.replaceChildren(
      el('p', { className: mal ? 'etiqueta' : 'etiqueta bien', textContent: t(mal ? (escrito ? (largo ? 'frase.compara' : 'frase.casi') : 'correccion.vacio') : otraManera && resultado !== 'mal' ? 'frase.entiende' : 'correccion.buena') }),
      ...(escrito && (largo || otraManera) ? [el('p', { className: 'gris', lang: 'pt-BR' }, ...(otraManera ? [escrito] : loEscrito(escrito, suyas)))] : []),
      ...(!largo && !otraManera && escrito && resultado !== 'bien' ? [el('p', { lang: 'pt-BR' }, ...suyas.flatMap(({ texto, como }) => [el('span', { className: CLASES[como], textContent: texto }), ' ']))] : []),
      el('div', { className: 'palabra-y-puntos' }, el('p', { className: largo ? 'entera larga' : 'entera', lang: 'pt-BR' }, ...buena), altavoz(pt)),
      ...(mal ? [el('p', { className: 'gris', textContent: t('frase.toca') })] : []),
      ...porQueVaAsi(mal ? buenas.flatMap((como, n) => (como === 'falla' ? [n] : [])) : []),
      ...(mal && escrito ? [boton(t('arreglo.vale'), () => { cambiar({ marcadas: {}, vale: true }); })] : []),
      ...(arreglo.vale ? [boton(t('arreglo.deshacer'), () => { cambiar({ marcadas: {} }); })] : []));
  }

  formulario.onsubmit = (e) => {
    e.preventDefault();
    if (ok.disabled) return;
    if (contestada) con.seguir();
    else contestar(campo.value.trim());
  };
  // Intro hace lo del botón, salvo en un párrafo, que se da por acabado solo con el botón.
  campo.onbeforeinput = (e) => {
    if (largo || e.inputType !== 'insertLineBreak') return;
    e.preventDefault();
    formulario.requestSubmit();
  };
  pausar([ok, noSe]);
  queueMicrotask(() => { campo.focus(); });
  return [con.cabecera(con.quedan, el('h1', { className: largo ? 'largo' : '', textContent: pregunta.es })), formulario];
}
