import { t } from '../i18n/t';
import { boton, el } from './el';

/** Las letras que faltan en un teclado español. Escriben donde está el cursor. */
export function filaTeclas(campo: HTMLInputElement | HTMLTextAreaElement): HTMLElement {
  return el('div', { className: 'teclas' }, ...t('ejercicio.teclas').split(' ').map((letra) => {
    const tecla = boton(letra, () => {
      campo.setRangeText(letra, campo.selectionStart ?? campo.value.length, campo.selectionEnd ?? campo.value.length, 'end');
      campo.dispatchEvent(new Event('input'));
      campo.focus();
    });
    tecla.lang = 'pt-BR';
    // El campo no pierde el cursor, y así el teclado no se cierra.
    tecla.onmousedown = (e) => { e.preventDefault(); };
    return tecla;
  }));
}
