import { t } from '../i18n/t';
import type { Almacen } from '../storage/db';
import { el } from '../ui/el';

/** Caja de nota presente en todas las pantallas. */
export function cajaNota(almacen: Almacen, pantalla: string, alFallar: (e: unknown) => void): HTMLElement {
  const campo = el('input', { type: 'text', ariaLabel: t('nota.etiqueta'), placeholder: t('nota.etiqueta') });
  const aviso = el('p', { className: 'gris' });
  const formulario = el('form', { className: 'nota' }, campo,
    el('button', { type: 'submit', textContent: t('nota.guardar') }), aviso);
  formulario.onsubmit = (e) => {
    e.preventDefault();
    const texto = campo.value.trim();
    if (!texto) return;
    almacen.guardarNota({ ...almacen.origen(__VERSION__), pantalla, texto })
      .then(() => { campo.value = ''; aviso.textContent = t('nota.guardada'); })
      .catch(alFallar);
  };
  return formulario;
}
