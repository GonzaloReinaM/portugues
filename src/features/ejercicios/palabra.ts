import { cambiosDe, type Arreglo } from '../../core/contestar';
import { corregirPregunta, type Deteccion, type Detector } from '../../core/detectar';
import type { Diccionario } from '../../core/diccionario';
import { siguienteNivel, type Estrellas } from '../../core/estrellas';
import { resultadoDeNorma } from '../../core/normas';
import { conEstrellas, type Pregunta } from '../../core/preguntas';
import { detalleDe } from '../../core/texto';
import type { Estado, MotivoDeFallo, Respuesta, Tanda } from '../../core/tipos';
import { t } from '../../i18n/t';
import { boton, el } from '../../ui/el';
import { puntos } from '../../ui/puntos';
import { filaTeclas } from '../../ui/teclas';
import { pausar } from './cabecera';
import { correccion } from './correccion';
import { enunciado } from './enunciado';
import type { AlPreguntar } from './frase';
import { mandos } from './mandos';

interface Con extends AlPreguntar {
  diccionario: Diccionario;
  detectar: Detector;
}

/** Una respuesta dada, con lo que había antes de darla. */
interface Contestada {
  respuesta: Respuesta;
  motivo: MotivoDeFallo | undefined;
  previo: Estado | undefined;
  tanda: Tanda;
}

/** Una palabra, un hueco o una norma, para escribirlo. Al corregirlo se cambian el motivo y las estrellas. */
export function preguntarPalabra(pregunta: Pregunta, con: Con): [HTMLElement, HTMLElement] {
  const { almacen, fichas, alFallar, tanda } = con;
  const { elemento, deNorma } = pregunta;
  /** Cuenta también la que se acaba de dar por buena. */
  let { valen } = con;
  const alEspanol = deNorma?.como === 'espanol';
  const corregir = (texto: string): Deteccion => corregirPregunta(con.detectar, valen, texto, pregunta);
  const pide = t(alEspanol ? 'ejercicio.en-espanol' : 'ejercicio.empezar');
  const campo = el('input', {
    type: 'text', lang: alEspanol ? 'es' : 'pt-BR', autocomplete: 'off', spellcheck: false, ariaLabel: pide, placeholder: pide,
  });
  campo.value = con.borrador?.escrito ?? '';
  campo.addEventListener('input', () => { con.borrador?.apuntar({ escrito: campo.value }); });
  campo.setAttribute('autocorrect', 'off');
  campo.setAttribute('autocapitalize', 'none');
  const teclas = filaTeclas(campo);
  teclas.hidden = alEspanol;
  const salida = el('div', { role: 'status' });
  const noSe = boton(t('ejercicio.nose'), () => { contestar(true); });
  const ok = el('button', { type: 'submit', className: 'uno', textContent: t('ejercicio.comprobar') });
  // El campo sigue activo al comprobar, y así en un acierto el teclado no se cierra.
  ok.onmousedown = (e) => { e.preventDefault(); };
  const acciones = el('div', { className: 'acciones' }, noSe, ok);
  const formulario = el('form', { className: 'pregunta' }, campo, teclas, salida, acciones);
  /** Lo contestado y cómo estaba todo antes. Sin ello, aún se está preguntando. */
  let contestada: Contestada | undefined;
  let arreglo: Arreglo = {};
  let estrellas: Estrellas | undefined;
  /** Se ha pulsado «se me fue el dedo» y se está escribiendo otra vez. */
  let reescribiendo = false;

  /** Guarda lo que cambie y solo entonces lo enseña. */
  async function guardar(c: Contestada, nuevo?: Arreglo): Promise<void> {
    const cambio = cambiosDe(c.respuesta, c.motivo, c.previo, c.tanda, nuevo);
    await almacen.guardar(cambio);
    con.guardada(cambio);
    valen = [...valen.filter((v) => v.id !== c.respuesta.id), ...(cambio.vale ? [cambio.vale] : [])];
    contestada = c;
    arreglo = nuevo ?? {};
    reescribiendo = false;
    estrellas = cambio.estados[0]?.estrellas ?? c.previo?.estrellas;
    ensenar(c);
  }

  function ensenar(c: Contestada): void {
    const { reescrito } = arreglo;
    const cuenta = reescrito && (arreglo.vale || reescrito.resultado !== 'mal') ? reescrito.texto : c.respuesta.escrito;
    const vista = corregir(cuenta);
    // En un acierto el campo se queda, sin verse, para que siga el teclado. En un fallo se quita y se cierra.
    if (vista.resultado === 'mal') campo.remove();
    else campo.classList.add('fantasma');
    teclas.hidden = true;
    noSe.hidden = true;
    acciones.classList.add('pie');
    const lasSuyas = puntos(estrellas, () => { cambiar({ ...arreglo, estrellas: siguienteNivel(estrellas) }); });
    lasSuyas.onmousedown = (e) => { e.preventDefault(); };
    salida.replaceChildren(
      ...correccion(vista, pregunta, con.diccionario, fichas, lasSuyas),
      ...mandos(vista, c.motivo, arreglo, cambiar, reescribir, conEstrellas(pregunta)));
    ok.textContent = t('ejercicio.siguiente');
  }

  function reescribir(): void {
    if (ok.disabled) return;
    reescribiendo = true;
    campo.value = '';
    campo.classList.remove('fantasma');
    formulario.prepend(campo);
    teclas.hidden = alEspanol;
    acciones.classList.remove('pie');
    salida.replaceChildren();
    ok.textContent = t('ejercicio.comprobar');
    pausar([ok]);
    campo.focus();
  }

  /** Mientras guarda no se puede tocar nada más. Si falla, lo dice y todo sigue como estaba. */
  function esperar(trabajo: Promise<void>, alAcabar: () => void): void {
    ok.disabled = true;
    noSe.disabled = true;
    salida.querySelector('.error')?.remove();
    trabajo
      .catch((e: unknown) => {
        // Si ya se ha salido, se dice en la pantalla en la que se esté.
        if (!formulario.isConnected) alFallar(e);
        if (contestada && !reescribiendo) ensenar(contestada);
        salida.append(el('p', { className: 'error', textContent: t('error.guardar', { detalle: detalleDe(e) }) }));
      })
      .finally(alAcabar);
  }
  // Lo que sale al corregir cae donde estaban los botones, y un doble toque lo pulsaría.
  const conPausa = (): void => { pausar([ok, noSe, ...salida.querySelectorAll('button')], () => { if (contestada && !campo.isConnected) ok.focus(); }); };

  function contestar(enBlanco: boolean): void {
    if (ok.disabled) return;
    esperar((async () => {
      const escrito = enBlanco ? '' : campo.value;
      const { resultado, motivo } = corregir(escrito);
      const norma = deNorma && resultadoDeNorma(escrito, resultado !== 'mal', deNorma);
      await guardar({ respuesta: { ...con.respuestaDe(escrito, resultado), ...(norma && { norma }) }, motivo, previo: await almacen.estado(elemento), tanda });
    })(), conPausa);
  }

  function cambiar(nuevo: Arreglo): void {
    if (ok.disabled || !contestada) return;
    esperar(guardar(contestada, nuevo), () => {
      ok.disabled = false;
      // Lo que se ha tocado se pinta de nuevo y pierde el foco. Así Intro sigue pasando a la siguiente.
      if (!campo.isConnected) ok.focus();
    });
  }

  /** Sin escribir nada vuelve a la corrección, y aún se puede reescribir. */
  function comprobarReescrita(c: Contestada): void {
    if (ok.disabled) return;
    const texto = campo.value.trim();
    const reescrito = { texto, resultado: corregir(texto).resultado };
    esperar(guardar(c, texto ? { ...arreglo, reescrito } : arreglo), conPausa);
  }

  formulario.onsubmit = (e) => {
    e.preventDefault();
    if (!contestada) contestar(false);
    else if (reescribiendo) comprobarReescrita(contestada);
    else if (!ok.disabled) con.seguir();
  };

  // Las puestas en su ficha ya están guardadas. Se ven aquí y no se pierden si luego se cambia algo.
  fichas.alPonerEstrellas((e) => {
    if (e.id !== elemento || !contestada || reescribiendo || !formulario.isConnected) return;
    ({ estrellas } = e);
    arreglo = { ...arreglo, estrellas };
    ensenar(contestada);
  });
  pausar([ok, noSe]);
  queueMicrotask(() => { campo.focus(); });
  return [con.cabecera(con.quedan, ...enunciado(pregunta, tanda)), formulario];
}
