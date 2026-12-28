import { faltaAlgo, rescatar } from '../core/rescate';
import { bajar } from '../features/ajustes/copia';
import { t } from '../i18n/t';
import { leerEnCrudo } from '../storage/rescate';
import { boton, el } from '../ui/el';

export const detalleDe = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** Lo único que sale si la app no puede arrancar. No usa nada de lo que ha podido fallar. */
export function pantallaEmergencia(error: unknown): HTMLElement {
  const aviso = el('p', { role: 'status' });
  return el('section', {},
    el('h1', { textContent: t('emergencia.titulo') }),
    el('p', { textContent: t('emergencia.que') }),
    el('p', { textContent: t('emergencia.descarga') }),
    boton(t('emergencia.descargar'), () => {
      leerEnCrudo().then((crudos) => {
        const { datos, resto } = rescatar(crudos);
        bajar(datos, resto);
        aviso.textContent = t(faltaAlgo(resto) ? 'emergencia.incompleta' : 'ajustes.descargado');
      }).catch((e: unknown) => { aviso.textContent = t('emergencia.fallo', { detalle: detalleDe(e) }); });
    }, 'uno'),
    aviso,
    el('p', { className: 'gris', textContent: t('emergencia.detalle', { detalle: detalleDe(error) }) }),
    el('p', { className: 'gris', textContent: t('ajustes.version', { v: __VERSION__ }) }),
  );
}
