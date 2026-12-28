import { detalleDe } from '../core/texto';
import { t } from '../i18n/t';
import type { Almacen } from '../storage/db';
import { el } from '../ui/el';
import { botonIcono } from '../ui/icono';
import { crearPanel } from '../ui/panel';

/** Icono de nota, presente en todas las pantallas. Lo escrito se queda si el panel se cierra sin guardar. */
export function crearNota(almacen: Almacen) {
  let pantalla = '';
  let elemento: string | undefined;
  let alGuardar: (() => void) | undefined;
  const panel = crearPanel();
  const aviso = el('p', { className: 'gris', role: 'status' });
  const fallo = el('p', { role: 'alert' });
  const campo = el('input', { type: 'text', ariaLabel: t('nota.etiqueta'), placeholder: t('nota.etiqueta') });
  const guardar = el('button', { type: 'submit', className: 'uno', textContent: t('nota.guardar') });
  const formulario = el('form', {}, campo, guardar, fallo);

  formulario.onsubmit = (e) => {
    e.preventDefault();
    const texto = campo.value.trim();
    if (!texto || guardar.disabled) return;
    guardar.disabled = true;
    fallo.textContent = '';
    almacen.guardarNota({ ...almacen.origen(__VERSION__), pantalla, texto, ...(elemento && { elemento }) })
      .then(() => { campo.value = ''; aviso.textContent = t('nota.guardada'); panel.cerrar(); alGuardar?.(); })
      .catch((error: unknown) => { fallo.textContent = t('error.guardar', { detalle: detalleDe(error) }); })
      .finally(() => { guardar.disabled = false; });
  };

  const icono = botonIcono('nota', t('nota.abrir'), () => {
    aviso.textContent = '';
    fallo.textContent = '';
    panel.abrir(t('nota.etiqueta'), el('h1', { textContent: t('nota.etiqueta') }), formulario);
    campo.focus();
  });
  return {
    icono,
    aviso,
    ir(nueva: string): void { pantalla = nueva; elemento = undefined; alGuardar = undefined; aviso.textContent = ''; },
    /** Lo que hace la pantalla de ahora al guardarse una. */
    alGuardar(hacer: () => void): void { alGuardar = hacer; },
    /** La palabra que se tiene delante, si la hay. */
    delante(id?: string): void { elemento = id; },
  };
}
