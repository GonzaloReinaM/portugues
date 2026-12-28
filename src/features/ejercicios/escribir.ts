import { corregirPalabra } from '../../core/corregir';
import { detalleDe, traduccion } from '../../core/texto';
import type { Palabra } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';
import { botonIcono } from '../../ui/icono';
import { filaTeclas } from '../../ui/teclas';

/** Los botones cambian en el mismo sitio. Sin esta pausa, un doble toque pulsaría también el que viene. */
const PAUSA = 400;

interface Entorno {
  palabras: Palabra[];
  almacen: Almacen;
  fichas: Fichas;
  /** Va arriba a la derecha, junto a Salir. */
  nota: HTMLElement;
  salir: () => void;
}

export function pantallaEscribir({ palabras, almacen, fichas, nota, salir }: Entorno): HTMLElement {
  const caja = el('section');

  const cabecera = (centro: string, ...hijos: Node[]) => el('header', { className: 'cabecera' },
    el('div', { className: 'entre' }, botonIcono('cerrar', t('ejercicio.salir'), salir), el('span', { textContent: centro }), nota),
    ...hijos);

  function pintar(i: number): void {
    const palabra = palabras[i];
    if (!palabra) {
      caja.replaceChildren(
        cabecera('', el('h1', { textContent: t('ejercicio.fin') })), boton(t('ejercicio.otra'), () => { pintar(0); }, 'uno'));
      return;
    }
    const quedan = palabras.length - i;
    const campo = el('input', {
      type: 'text', lang: 'pt-BR', autocomplete: 'off', spellcheck: false,
      ariaLabel: t('ejercicio.empezar'), placeholder: t('ejercicio.empezar'),
    });
    campo.setAttribute('autocorrect', 'off');
    campo.setAttribute('autocapitalize', 'none');
    const teclas = filaTeclas(campo);
    const salida = el('div', { role: 'status' });
    const noSe = boton(t('ejercicio.nose'), () => { contestar(palabra, true); });
    const ok = el('button', { type: 'submit', className: 'uno', textContent: t('ejercicio.comprobar') });
    const formulario = el('form', {}, campo, teclas, salida, el('div', { className: 'acciones' }, noSe, ok));
    let visto = false;

    function apagar(si: boolean): void {
      ok.disabled = si;
      noSe.disabled = si;
    }
    function pausa(): void {
      apagar(true);
      setTimeout(() => { apagar(false); }, PAUSA);
    }

    async function guardar(p: Palabra, enBlanco: boolean): Promise<void> {
      const escrito = enBlanco ? '' : campo.value;
      const { resultado, forma } = corregirPalabra(escrito, p, palabras);
      await almacen.guardar({ respuesta: {
        ...almacen.origen(__VERSION__),
        ejercicio: 'escribir', elemento: p.id, es: traduccion(p), escrito, buena: p.pt, resultado,
      } });
      campo.value = escrito;
      campo.readOnly = true;
      teclas.hidden = true;
      noSe.hidden = true;
      salida.replaceChildren(
        ...(enBlanco ? [] : [el('p', { textContent: t(`ejercicio.${resultado}`) })]),
        el('p', {}, t('ejercicio.buena'), fichas.texto(p.pt)),
        ...(forma ? [el('p', {}, t('ejercicio.tambien'), fichas.texto(forma))] : []),
      );
      ok.textContent = t('ejercicio.siguiente');
      visto = true;
    }

    function contestar(p: Palabra, enBlanco: boolean): void {
      if (ok.disabled) return;
      apagar(true);
      guardar(p, enBlanco)
        .catch((e: unknown) => { salida.replaceChildren(el('p', { textContent: t('error.guardar', { detalle: detalleDe(e) }) })); })
        .finally(pausa);
    }

    formulario.onsubmit = (e) => {
      e.preventDefault();
      if (visto) pintar(i + 1);
      else contestar(palabra, false);
    };

    caja.replaceChildren(
      cabecera(t(quedan === 1 ? 'ejercicio.queda' : 'ejercicio.quedan', { n: quedan }),
        el('h1', { textContent: traduccion(palabra) }), el('p', { textContent: palabra.pista })),
      formulario,
    );
    pausa();
    queueMicrotask(() => { campo.focus(); });
  }

  pintar(0);
  return caja;
}
