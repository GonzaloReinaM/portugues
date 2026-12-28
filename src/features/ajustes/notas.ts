import type { Nota } from '../../core/tipos';
import { t, type Clave } from '../../i18n/t';
import { el } from '../../ui/el';

const PANTALLAS: Partial<Record<string, Clave>> = {
  inicio: 'tab.inicio', libro: 'tab.libro', ajustes: 'tab.ajustes', normas: 'modo.normas', elegir: 'elegir.titulo',
  ejercicios: 'notas.ejercicio', texto: 'notas.texto', textos: 'notas.textos',
};

/** Lo apuntado, lo último primero, con lo que había delante. Se lee al abrirlo. */
export function misNotas(leer: () => Promise<Nota[]>, nombre: (id: string) => string | undefined, alFallar: (e: unknown) => void) {
  const lista = el('ul');

  async function pintar(): Promise<void> {
    const notas = await leer();
    lista.replaceChildren(...(notas.length ? notas.toReversed().map(una) : [el('li', { className: 'gris', textContent: t('notas.ninguna') })]));
  }

  function una({ texto, fecha, pantalla, elemento }: Nota): HTMLElement {
    const donde = PANTALLAS[pantalla];
    const datos = [
      new Date(fecha).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
      ...(donde ? [t(donde)] : []),
      ...(elemento ? [nombre(elemento) ?? elemento] : []),
    ];
    return el('li', { className: 'nota' }, el('p', { textContent: texto }), el('p', { className: 'gris', textContent: datos.join(' · ') }));
  }

  const caja = el('details', { ontoggle: () => { if (caja.open) pintar().catch(alFallar); } }, el('summary', { textContent: t('notas.titulo') }), lista);
  return {
    caja,
    /** Ha cambiado algo mientras se miraban. */
    refrescar(): void { if (caja.open) pintar().catch(alFallar); },
  };
}
