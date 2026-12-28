import { cambiosDeFrase, type ArregloDeFrase, type DeLaFrase } from '../../core/contestar-frase';
import type { Cambios } from '../../core/contestar';
import { normalizar } from '../../core/corregir';
import { acertadas, compararFrase, type Comparada, type Entera } from '../../core/frases';
import type { Pregunta } from '../../core/preguntas';
import { traduccion } from '../../core/texto';
import type { Contenido, Palabra, Respuesta, Tanda, Vale } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { altavoz } from '../../ui/altavoz';
import { boton, el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';
import { filaTeclas } from '../../ui/teclas';
import { pausar, type Cabecera } from './cabecera';
import { MOTIVOS } from './mandos';

interface Con {
  quedan: string;
  cabecera: Cabecera;
  almacen: Almacen;
  valen: readonly Vale[];
  parejas: Contenido['parejas'];
  fichas: Fichas;
  /** La de antes de responder. */
  tanda: Tanda;
  respuestaDe: (p: Pregunta, escrito: string, resultado: Respuesta['resultado']) => Respuesta;
  guardada: (cambio: Cambios) => void;
  seguir: () => void;
  alFallar: (e: unknown) => void;
}

interface Contestada {
  respuesta: Respuesta;
  comparada: Comparada;
  palabras: DeLaFrase[];
}

const CLASES = { igual: '', libre: '', tilde: 'buena', falla: 'falla' };

/** Una frase para escribirla entera. Al corregirla se tocan en la buena las palabras que se tuvieron mal. */
export function preguntarFrase(pregunta: Pregunta, entera: Entera, con: Con): Node[] {
  const { almacen, fichas, alFallar } = con;
  const { pt } = pregunta.palabra;
  const campo = el('textarea', { rows: 2, lang: 'pt-BR', autocomplete: 'off', spellcheck: false, ariaLabel: t('ejercicio.empezar'), placeholder: t('ejercicio.empezar') });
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

  /** Guarda y solo entonces lo enseña. Mientras, no se puede tocar nada. */
  function guardar(preparar: () => Promise<Contestada>, nuevo: ArregloDeFrase): void {
    if (guardando) return;
    guardando = true;
    ok.disabled = true;
    noSe.disabled = true;
    preparar().then(async (c) => {
      const cambio = cambiosDeFrase(c.respuesta, c.palabras, con.tanda, nuevo);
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
    }).finally(() => { guardando = false; });
  }

  async function comparar(escrito: string): Promise<Contestada> {
    const recordada = con.valen.some((v) => v.elemento === pregunta.id && normalizar(v.escrito) === normalizar(escrito));
    const comparada = compararFrase(recordada ? pt : escrito, pt, con.parejas);
    const bien = acertadas(entera, comparada);
    return {
      comparada,
      respuesta: con.respuestaDe(pregunta, escrito, comparada.resultado),
      palabras: await Promise.all(entera.palabras.map(async ({ id }) => ({ id, acertada: bien.includes(id), previo: await almacen.estado(id) }))),
    };
  }

  const contestar = (escrito: string): void => { guardar(() => comparar(escrito), arreglo); };
  const cambiar = (nuevo: ArregloDeFrase): void => {
    const c = contestada;
    fichas.cerrar();
    if (c) guardar(() => Promise.resolve(c), nuevo);
  };

  /** Lo que se puede decir de una palabra: por qué se falló, o que estaba bien. */
  function porQue(p: Palabra): void {
    const { [p.id]: marcada, ...otras } = arreglo.marcadas;
    fichas.mostrar(p.pt, el('h1', { lang: 'pt-BR', textContent: p.pt }), el('p', { textContent: traduccion(p) }),
      ...MOTIVOS.map((m) => {
        const b = boton(t(`arreglo.${m}`), () => { cambiar({ marcadas: { ...arreglo.marcadas, [p.id]: m } }); });
        b.ariaPressed = String(marcada === m);
        return b;
      }),
      ...(marcada ? [boton(t('frase.bien'), () => { cambiar({ marcadas: otras }); })] : []),
      boton(t('frase.ficha'), () => { fichas.abrir(p); }));
  }

  function ensenar({ comparada: { buenas, suyas, resultado }, respuesta: { escrito } }: Contestada): void {
    const mal = resultado === 'mal' && !arreglo.vale;
    let n = -1;
    const buena = entera.trozos.map(({ texto, de }) => {
      if (!de) return texto;
      n += 1;
      const como = buenas[n] ?? 'igual';
      const marcada = 'pt' in de && de.id in arreglo.marcadas;
      return el('button', {
        type: 'button', textContent: texto, onclick: () => { if ('pt' in de) porQue(de); else fichas.abrir(de); },
        className: ['palabra', mal || como === 'tilde' ? CLASES[como].replace('falla', 'buena') : '', marcada ? 'marcada' : ''].filter(Boolean).join(' '),
      });
    });
    campo.remove();
    formulario.querySelector('.teclas')?.remove();
    noSe.remove();
    acciones.classList.add('pie');
    ok.textContent = t('ejercicio.siguiente');
    salida.replaceChildren(
      el('p', { className: mal ? 'etiqueta' : 'etiqueta bien', textContent: t(mal ? (escrito ? 'frase.casi' : 'correccion.vacio') : 'correccion.buena') }),
      ...(escrito && resultado !== 'bien' ? [el('p', { lang: 'pt-BR' }, ...suyas.flatMap(({ texto, como }) => [el('span', { className: CLASES[como], textContent: texto }), ' ']))] : []),
      el('div', { className: 'palabra-y-puntos' }, el('p', { className: 'entera', lang: 'pt-BR' }, ...buena), altavoz(pt)),
      ...(mal ? [el('p', { className: 'gris', textContent: t('frase.toca') })] : []),
      ...(mal && escrito ? [boton(t('arreglo.vale'), () => { cambiar({ marcadas: {}, vale: true }); })] : []),
      ...(arreglo.vale ? [boton(t('arreglo.deshacer'), () => { cambiar({ marcadas: {} }); })] : []));
  }

  formulario.onsubmit = (e) => {
    e.preventDefault();
    if (ok.disabled) return;
    if (contestada) con.seguir();
    else contestar(campo.value.trim());
  };
  // Intro hace lo del botón, no salta de línea.
  campo.onbeforeinput = (e) => {
    if (e.inputType !== 'insertLineBreak') return;
    e.preventDefault();
    formulario.requestSubmit();
  };
  pausar([ok, noSe]);
  queueMicrotask(() => { campo.focus(); });
  return [con.cabecera(con.quedan, el('h1', { textContent: traduccion(pregunta.palabra) })), formulario];
}
