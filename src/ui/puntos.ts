// Las estrellas se pintan como tres puntos. Se distinguen también sin color: por cuántos van llenos, y sin ver, punteados.
import type { Estado } from '../core/tipos';
import { t } from '../i18n/t';
import { el } from './el';

/** Con `alTocar` es un botón que solo avisa: guardar es cosa de quien lo usa. */
export function puntos(estrellas: Estado['estrellas'] | undefined, alTocar?: () => void): HTMLElement {
  const nivel = estrellas ?? 'ninguna';
  const estado = t(`estrellas.${nivel}`);
  const dibujo = [1, 2, 3].map((n) => el('i', { className: n <= (estrellas ?? 0) ? 'llena' : '' }));
  const pieza = alTocar
    ? el('button', { type: 'button', ariaLabel: t('estrellas.cambiar', { estado }), onclick: alTocar }, ...dibujo)
    : el('span', { role: 'img', ariaLabel: estado }, ...dibujo);
  pieza.className = 'puntos';
  pieza.dataset['estrellas'] = String(nivel);
  return pieza;
}
