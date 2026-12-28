// Panel que sube desde abajo sobre la pantalla en la que se estaba.
import { t } from '../i18n/t';
import { el } from './el';
import { botonIcono } from './icono';

export function crearPanel() {
  const panel = el('dialog', { className: 'panel' });
  document.body.append(panel);
  const cerrar = (): void => { panel.close(); };

  // Tocar fuera también lo cierra. El velo cuenta como parte del panel, así que se mira dónde ha sido.
  panel.onclick = (e) => {
    if (e.target === panel && e.clientY < panel.getBoundingClientRect().top) cerrar();
  };

  return {
    /** `nombre` es lo que dice un lector de pantalla al abrirse. */
    abrir(nombre: string, ...hijos: Node[]): void {
      panel.ariaLabel = nombre;
      panel.replaceChildren(el('div', { className: 'asa' }), botonIcono('cerrar', t('panel.cerrar'), cerrar), ...hijos);
      if (!panel.open) panel.showModal();
      panel.scrollTop = 0;
    },
    cerrar,
  };
}
