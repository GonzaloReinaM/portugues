import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';
import { eleccionDeModo } from './aspecto';
import { descargar, recuperar } from './copia';

export async function pantallaAjustes(almacen: Almacen, nota: HTMLElement, alFallar: (e: unknown) => void): Promise<HTMLElement> {
  const protegido = await navigator.storage.persisted();
  const aviso = el('p', { className: 'gris' });
  const ultima = el('p', { className: 'gris' });

  async function pintarUltima(): Promise<void> {
    const fecha = await almacen.ultimaCopia();
    ultima.textContent = fecha
      ? t('ajustes.copia.ultima', { fecha: new Date(fecha).toLocaleString('es') })
      : t('ajustes.copia.nunca');
  }
  await pintarUltima();
  const modo = eleccionDeModo(almacen, alFallar);
  await modo.repintar();

  return el('section', {},
    el('header', { className: 'cabecera entre' }, el('h1', { textContent: t('tab.ajustes') }), nota),
    boton(t('ajustes.descargar'), () => {
      descargar(almacen).then(async () => { aviso.textContent = t('ajustes.descargado'); await pintarUltima(); }).catch(alFallar);
    }, 'uno'),
    recuperar(almacen, alFallar, () => { aviso.textContent = t('ajustes.recuperado'); modo.repintar().catch(alFallar); }),
    aviso,
    ultima,
    modo.caja,
    el('p', { className: 'gris', textContent: t(protegido ? 'ajustes.protegido.si' : 'ajustes.protegido.no') }),
    el('p', { className: 'gris', textContent: t('ajustes.licencia') }),
    el('p', { className: 'gris', textContent: t('ajustes.letra') }),
    el('p', { className: 'gris', textContent: t('ajustes.version', { v: __VERSION__ }) }),
  );
}
