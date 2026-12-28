import { cambiosDe, empezarTanda } from '../../core/contestar';
import type { Detector } from '../../core/detectar';
import type { Diccionario } from '../../core/diccionario';
import { ordenar, type Paso } from '../../core/orden';
import { detalleDe, traduccion } from '../../core/texto';
import type { Palabra } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';
import { filaTeclas } from '../../ui/teclas';
import { crearCabecera, pausar } from './cabecera';
import { correccion } from './correccion';
import { verPalabra } from './ver';

interface Entorno {
  palabras: Palabra[];
  diccionario: Diccionario;
  detectar: Detector;
  almacen: Almacen;
  fichas: Fichas;
  /** Va arriba a la derecha, junto a Salir. */
  nota: HTMLElement;
  salir: () => void;
  alFallar: (e: unknown) => void;
}

export async function pantallaEscribir(entorno: Entorno): Promise<HTMLElement> {
  const { palabras, diccionario, detectar, almacen, fichas, alFallar } = entorno;
  const caja = el('section', { className: 'ejercicio' });
  const cabecera = crearCabecera(entorno.nota, entorno.salir);
  /** Solo avanza cuando la respuesta ya está guardada. */
  let tanda = empezarTanda('', 'escribir', [], '');

  async function empezar(): Promise<void> {
    const vistas = new Set((await almacen.estados()).map((e) => e.id));
    const pasos = ordenar(palabras, vistas);
    const { id, fecha } = almacen.origen(__VERSION__);
    tanda = empezarTanda(id, 'escribir', pasos.filter((p) => !p.ver).map((p) => p.palabra.id), fecha);
    pintar(pasos, 0);
  }

  function pintar(pasos: Paso[], i: number): void {
    const paso = pasos[i];
    if (!paso) {
      caja.replaceChildren(
        cabecera('', el('h1', { textContent: t('ejercicio.fin') })), boton(t('ejercicio.otra'), () => { empezar().catch(alFallar); }, 'uno'));
      return;
    }
    const n = pasos.slice(i).filter((p) => !p.ver).length;
    const quedan = t(n === 1 ? 'ejercicio.queda' : 'ejercicio.quedan', { n });
    const siguiente = (): void => { pintar(pasos, i + 1); };
    if (paso.ver) caja.replaceChildren(...verPalabra(diccionario.abrir(paso.palabra), quedan, cabecera, fichas, siguiente));
    else preguntar(paso.palabra, quedan, siguiente);
  }

  function preguntar(palabra: Palabra, quedan: string, siguiente: () => void): void {
    const campo = el('input', {
      type: 'text', lang: 'pt-BR', autocomplete: 'off', spellcheck: false,
      ariaLabel: t('ejercicio.empezar'), placeholder: t('ejercicio.empezar'),
    });
    campo.setAttribute('autocorrect', 'off');
    campo.setAttribute('autocapitalize', 'none');
    const teclas = filaTeclas(campo);
    const salida = el('div', { role: 'status' });
    const noSe = boton(t('ejercicio.nose'), () => { contestar(true); });
    const ok = el('button', { type: 'submit', className: 'uno', textContent: t('ejercicio.comprobar') });
    // El campo sigue activo al comprobar, y así en un acierto el teclado no se cierra.
    ok.onmousedown = (e) => { e.preventDefault(); };
    const acciones = el('div', { className: 'acciones' }, noSe, ok);
    const formulario = el('form', { className: 'pregunta' }, campo, teclas, salida, acciones);
    let visto = false;

    async function guardar(enBlanco: boolean): Promise<void> {
      const escrito = enBlanco ? '' : campo.value;
      const deteccion = detectar(escrito, palabra);
      const { resultado, motivo } = deteccion;
      const cambio = cambiosDe({
        ...almacen.origen(__VERSION__),
        ejercicio: 'escribir', elemento: palabra.id, es: traduccion(palabra), escrito, buena: palabra.pt, resultado,
      }, motivo, await almacen.estado(palabra.id), tanda);
      await almacen.guardar(cambio);
      tanda = cambio.tanda;
      // En un acierto el campo se queda, sin verse, para que siga el teclado. En un fallo se quita y se cierra.
      if (resultado === 'mal') campo.remove();
      else campo.classList.add('fantasma');
      teclas.hidden = true;
      noSe.hidden = true;
      acciones.classList.add('pie');
      salida.replaceChildren(...correccion(deteccion, diccionario.abrir(palabra), fichas));
      ok.textContent = t('ejercicio.siguiente');
      visto = true;
    }

    function contestar(enBlanco: boolean): void {
      if (ok.disabled) return;
      ok.disabled = true;
      noSe.disabled = true;
      guardar(enBlanco)
        .catch((e: unknown) => { salida.replaceChildren(el('p', { textContent: t('error.guardar', { detalle: detalleDe(e) }) })); })
        .finally(() => { pausar([ok, noSe], () => { if (visto && !campo.isConnected) ok.focus(); }); });
    }

    formulario.onsubmit = (e) => {
      e.preventDefault();
      if (visto) siguiente();
      else contestar(false);
    };

    caja.replaceChildren(
      cabecera(quedan, el('h1', { textContent: traduccion(palabra) }), el('p', { textContent: palabra.pista })),
      formulario,
    );
    pausar([ok, noSe]);
    queueMicrotask(() => { campo.focus(); });
  }

  await empezar();
  return caja;
}
