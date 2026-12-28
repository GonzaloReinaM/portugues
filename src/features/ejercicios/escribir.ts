import { corregirPalabra } from '../../core/corregir';
import { traduccion } from '../../core/texto';
import type { Palabra } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';
import type { Fichas } from '../../ui/ficha';

export function pantallaEscribir(
  palabras: Palabra[],
  almacen: Almacen,
  fichas: Fichas,
  alFallar: (e: unknown) => void,
): HTMLElement {
  const caja = el('section');

  function pintar(i: number): void {
    const palabra = palabras[i];
    if (!palabra) {
      caja.replaceChildren(el('h1', { textContent: t('ejercicio.fin') }), boton(t('ejercicio.otra'), () => { pintar(0); }, 'uno'));
      return;
    }
    const campo = el('input', { type: 'text', lang: 'pt-BR', autocomplete: 'off', spellcheck: false, ariaLabel: t('ejercicio.empezar') });
    campo.setAttribute('autocorrect', 'off');
    campo.setAttribute('autocapitalize', 'none');
    const salida = el('div');
    const ok = el('button', { type: 'submit', className: 'uno', textContent: t('ejercicio.ver') });
    const formulario = el('form', {}, campo, salida, ok);
    let visto = false;

    async function responder(p: Palabra): Promise<void> {
      const { resultado, forma } = corregirPalabra(campo.value, p, palabras);
      await almacen.guardar({ respuesta: {
        ...almacen.origen(__VERSION__),
        ejercicio: 'escribir', elemento: p.id, es: traduccion(p), escrito: campo.value, buena: p.pt, resultado,
      } });
      campo.readOnly = true;
      salida.replaceChildren(
        el('p', { textContent: t(`ejercicio.${resultado}`) }),
        el('p', {}, t('ejercicio.buena'), fichas.texto(p.pt)),
        ...(forma ? [el('p', {}, t('ejercicio.tambien'), fichas.texto(forma))] : []),
      );
      ok.textContent = t('ejercicio.siguiente');
      visto = true;
    }

    formulario.onsubmit = (e) => {
      e.preventDefault();
      if (visto) { pintar(i + 1); return; }
      if (ok.disabled) return;
      ok.disabled = true;
      responder(palabra).catch(alFallar).finally(() => { ok.disabled = false; });
    };

    caja.replaceChildren(
      el('p', { className: 'gris', textContent: t('ejercicio.empezar') }),
      el('h1', { textContent: traduccion(palabra) }),
      formulario,
    );
    queueMicrotask(() => { campo.focus(); });
  }

  pintar(0);
  return caja;
}
