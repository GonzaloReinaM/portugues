import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';
import { compartir, descargar, puedeCompartir, recuperar } from './copia';
import { misNotas } from './notas';

interface Entorno {
  almacen: Almacen;
  nota: HTMLElement;
  /** Avisa cuando se apunta una nota. */
  alApuntar: (hacer: () => void) => void;
  nombre: (id: string) => string | undefined;
  buscarVersion: () => Promise<'nueva' | 'ultima' | 'fallo'>;
  actualizar: () => Promise<void>;
  alFallar: (e: unknown) => void;
}

export async function pantallaAjustes({ almacen, nota, alApuntar, nombre, buscarVersion, actualizar, alFallar }: Entorno): Promise<HTMLElement> {
  const protegido = await navigator.storage.persisted();
  // La activa ya lo tiene todo guardado en el móvil.
  const sinRed = Boolean((await navigator.serviceWorker.getRegistration())?.active);
  const aviso = el('p', { className: 'gris' });
  const ultima = el('p', { className: 'gris' });

  async function pintarUltima(): Promise<void> {
    const fecha = await almacen.ultimaCopia();
    ultima.textContent = fecha
      ? t('ajustes.copia.ultima', { fecha: new Date(fecha).toLocaleString('es') })
      : t('ajustes.copia.nunca');
  }
  await pintarUltima();

  const notas = misNotas(async () => (await almacen.todo()).notas, nombre, alFallar);
  alApuntar(() => { notas.refrescar(); });

  const version = el('div', { role: 'status' });
  const buscar = boton(t('version.buscar'), () => {
    buscar.disabled = true;
    version.replaceChildren(el('p', { className: 'gris', textContent: t('version.buscando') }));
    buscarVersion().then((que) => {
      version.replaceChildren(que === 'nueva'
        ? boton(t('version.nueva'), () => { actualizar().catch(alFallar); }, 'uno')
        : el('p', { className: 'gris', textContent: t(`version.${que}`) }));
    }).catch(alFallar).finally(() => { buscar.disabled = false; });
  });

  return el('section', {},
    el('header', { className: 'cabecera entre' }, el('h1', { textContent: t('tab.ajustes') }), nota),
    boton(t('ajustes.descargar'), () => {
      descargar(almacen).then(async () => { aviso.textContent = t('ajustes.descargado'); await pintarUltima(); }).catch(alFallar);
    }, 'uno'),
    ...(puedeCompartir() ? [boton(t('ajustes.compartir'), () => { compartir(almacen).catch(alFallar); })] : []),
    recuperar(almacen, alFallar, () => { aviso.textContent = t('ajustes.recuperado'); notas.refrescar(); }),
    aviso,
    ultima,
    el('p', { className: 'gris', textContent: t(sinRed ? 'ajustes.sinRed.si' : 'ajustes.sinRed.no') }),
    el('p', { className: 'gris', textContent: t(protegido ? 'ajustes.protegido.si' : 'ajustes.protegido.no') }),
    notas.caja,
    el('p', { className: 'gris', textContent: t('ajustes.version', { v: __VERSION__ }) }),
    buscar,
    version,
    el('details', {}, el('summary', { textContent: t('ajustes.licencias') }),
      ...(['licencia', 'diccionario', 'letra'] as const).map((cual) => el('p', { className: 'gris', textContent: t(`ajustes.${cual}`) }))),
  );
}
