import { exportar } from '../../core/exportar';
import { CopiaNoValida, importar } from '../../core/importar';
import type { Datos } from '../../core/tipos';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';

export async function descargar(almacen: Almacen): Promise<void> {
  const ahora = new Date().toISOString();
  const texto = exportar(await almacen.todo(), __VERSION__, ahora);
  const url = URL.createObjectURL(new Blob([texto], { type: 'text/plain' }));
  el('a', { href: url, download: `portugues-${ahora.slice(0, 16).replace(/[-:T]/g, '')}.txt` }).click();
  URL.revokeObjectURL(url);
  await almacen.anotarCopia(ahora);
}

/** Elegir fichero, comprobarlo entero y pedir confirmación antes de tocar nada. */
export function recuperar(almacen: Almacen, alFallar: (e: unknown) => void, alTerminar: () => void): HTMLElement {
  const caja = el('div');
  const selector = el('input', { type: 'file', accept: '.txt,text/plain', hidden: true, ariaLabel: t('ajustes.recuperar') });
  const elegir = boton(t('ajustes.recuperar'), () => { selector.click(); });

  function confirmar(datos: Datos): void {
    caja.replaceChildren(
      el('p', { textContent: t('ajustes.confirmar', { r: datos.respuestas.length, n: datos.notas.length }) }),
      boton(t('ajustes.sustituir'), () => { almacen.reemplazar(datos).then(alTerminar).catch(alFallar); }, 'uno'),
      boton(t('ajustes.cancelar'), () => { caja.replaceChildren(); }),
    );
  }

  selector.onchange = () => {
    const fichero = selector.files?.[0];
    if (!fichero) return;
    fichero.text().then((texto) => { confirmar(importar(texto)); }).catch((e: unknown) => {
      if (e instanceof CopiaNoValida) caja.replaceChildren(el('p', { textContent: t(`copia.${e.motivo}`) }));
      else alFallar(e);
    });
    selector.value = '';
  };
  return el('div', {}, elegir, selector, caja);
}
