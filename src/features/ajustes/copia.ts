import { exportar } from '../../core/exportar';
import { CopiaNoValida, importar } from '../../core/importar';
import type { Crudos } from '../../core/rescate';
import type { Datos } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';

const nombreDe = (fecha: string): string => `portugues-${fecha.slice(0, 16).replace(/[-:T]/g, '')}.txt`;

/** Baja la copia al móvil y devuelve su fecha. */
export function bajar(datos: Datos, resto?: Crudos): string {
  const ahora = new Date().toISOString();
  const texto = exportar(datos, __VERSION__, ahora, resto);
  const url = URL.createObjectURL(new Blob([texto], { type: 'text/plain' }));
  el('a', { href: url, download: nombreDe(ahora) }).click();
  // Se da un margen: en el móvil la descarga puede tardar en empezar.
  setTimeout(() => { URL.revokeObjectURL(url); }, 60_000);
  return ahora;
}

export async function descargar(almacen: Almacen): Promise<void> {
  await almacen.anotarCopia(bajar(await almacen.todo()));
}

/** Lo manda a otra app, como la de Claude, sin pasar por Descargas. No cuenta como copia: no se sabe si la otra app lo ha guardado. Si el móvil no puede compartir ficheros, no sale. */
export const puedeCompartir = (): boolean => 'canShare' in navigator && navigator.canShare({ files: [new File([''], nombreDe(''), { type: 'text/plain' })] });

export async function compartir(almacen: Almacen): Promise<void> {
  const ahora = new Date().toISOString();
  const texto = exportar(await almacen.todo(), __VERSION__, ahora);
  try {
    await navigator.share({ files: [new File([texto], nombreDe(ahora), { type: 'text/plain' })] });
  } catch (e) {
    // Cerrar el menú sin elegir nada no es un fallo.
    if (e instanceof DOMException && e.name === 'AbortError') return;
    throw e;
  }
}

/** Elegir fichero, comprobarlo entero y pedir confirmación antes de tocar nada. */
export function recuperar(almacen: Almacen, alFallar: (e: unknown) => void, alTerminar: () => void): HTMLElement {
  const caja = el('div');
  const selector = el('input', { type: 'file', accept: '.txt,text/plain', hidden: true, ariaLabel: t('ajustes.recuperar') });
  const elegir = boton(t('ajustes.recuperar'), () => { selector.click(); });

  const fechaLegible = (iso: string) => new Date(iso).toLocaleString('es');

  async function confirmar(copia: Datos & { fecha: string }): Promise<void> {
    const ahora = await almacen.todo();
    caja.replaceChildren(
      el('p', { textContent: t('ajustes.confirmar', { fecha: fechaLegible(copia.fecha), r: copia.respuestas.length, n: copia.notas.length, e: copia.estados.length }) }),
      el('p', { textContent: t('ajustes.perderas', { r: ahora.respuestas.length, n: ahora.notas.length, e: ahora.estados.length }) }),
      boton(t('ajustes.antes'), () => { descargar(almacen).catch(alFallar); }),
      boton(t('ajustes.sustituir'), () => {
        // El cuadro se quita primero: un segundo toque borraría lo guardado después.
        caja.replaceChildren();
        almacen.reemplazar(copia).then(alTerminar).catch(alFallar);
      }, 'uno'),
      boton(t('ajustes.cancelar'), () => { caja.replaceChildren(); }),
    );
  }

  selector.onchange = () => {
    const fichero = selector.files?.[0];
    if (!fichero) return;
    fichero.text().then((texto) => confirmar(importar(texto))).catch((e: unknown) => {
      if (e instanceof CopiaNoValida) caja.replaceChildren(el('p', { textContent: t(`copia.${e.motivo}`) }));
      else alFallar(e);
    });
    selector.value = '';
  };
  return el('div', {}, elegir, selector, caja);
}
