import { exportar } from '../../core/exportar';
import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';

export async function pantallaAjustes(almacen: Almacen, alFallar: (e: unknown) => void): Promise<HTMLElement> {
  const protegido = await navigator.storage.persisted();
  const aviso = el('p', { className: 'gris' });

  async function descargar(): Promise<void> {
    const ahora = new Date().toISOString();
    const texto = exportar(await almacen.todo(), __VERSION__, ahora);
    const nombre = `portugues-${ahora.slice(0, 16).replace(/[-:T]/g, '')}.txt`;
    const url = URL.createObjectURL(new Blob([texto], { type: 'text/plain' }));
    el('a', { href: url, download: nombre }).click();
    URL.revokeObjectURL(url);
    aviso.textContent = t('ajustes.descargado');
  }

  return el('section', {},
    el('h1', { textContent: t('tab.ajustes') }),
    boton(t('ajustes.descargar'), () => { descargar().catch(alFallar); }, 'uno'),
    aviso,
    el('p', { className: 'gris', textContent: t(protegido ? 'ajustes.protegido.si' : 'ajustes.protegido.no') }),
    el('p', { className: 'gris', textContent: t('ajustes.version', { v: __VERSION__ }) }),
  );
}
