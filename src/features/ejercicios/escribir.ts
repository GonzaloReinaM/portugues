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
  const caja = el('section');
  const cabecera = crearCabecera(entorno.nota, entorno.salir);

  async function empezar(): Promise<void> {
    const vistas = new Set((await almacen.estados()).map((e) => e.id));
    pintar(ordenar(palabras, vistas), 0);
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
    const formulario = el('form', {}, campo, teclas, salida, el('div', { className: 'acciones' }, noSe, ok));
    let visto = false;

    async function guardar(enBlanco: boolean): Promise<void> {
      const escrito = enBlanco ? '' : campo.value;
      const { resultado, forma } = detectar(escrito, palabra);
      await almacen.guardar({ respuesta: {
        ...almacen.origen(__VERSION__),
        ejercicio: 'escribir', elemento: palabra.id, es: traduccion(palabra), escrito, buena: palabra.pt, resultado,
      } });
      campo.value = escrito;
      campo.readOnly = true;
      teclas.hidden = true;
      noSe.hidden = true;
      salida.replaceChildren(
        ...(enBlanco ? [] : [el('p', { textContent: t(`ejercicio.${resultado}`) })]),
        el('p', {}, t('ejercicio.buena'), fichas.texto(palabra.pt)),
        ...(forma ? [el('p', {}, t('ejercicio.tambien'), fichas.texto(forma))] : []),
      );
      ok.textContent = t('ejercicio.siguiente');
      visto = true;
    }

    function contestar(enBlanco: boolean): void {
      if (ok.disabled) return;
      ok.disabled = true;
      noSe.disabled = true;
      guardar(enBlanco)
        .catch((e: unknown) => { salida.replaceChildren(el('p', { textContent: t('error.guardar', { detalle: detalleDe(e) }) })); })
        .finally(() => { pausar([ok, noSe]); });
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
