import { t } from '../../i18n/t';
import type { Almacen } from '../../storage/db';
import { boton, el } from '../../ui/el';
import { aplicarModo, leerModo, MODOS } from '../../ui/modo';

/** Claro, oscuro o como el móvil. `repintar` vuelve a leer lo guardado, por ejemplo tras recuperar una copia. */
export function eleccionDeModo(almacen: Almacen, alFallar: (e: unknown) => void): { caja: HTMLElement; repintar: () => Promise<void> } {
  const botones = MODOS.map((modo) => ({
    modo,
    b: boton(t(`ajustes.modo.${modo}`), () => { almacen.guardarAjuste('tema', modo).then(repintar).catch(alFallar); }),
  }));

  async function repintar(): Promise<void> {
    const elegido = leerModo(await almacen.ajuste('tema'));
    aplicarModo(elegido);
    for (const { modo, b } of botones) b.ariaPressed = String(modo === elegido);
  }

  const barra = el('div', { className: 'vistas', role: 'group', ariaLabel: t('ajustes.modo') }, ...botones.map(({ b }) => b));
  return { caja: el('div', {}, el('h2', { textContent: t('ajustes.modo') }), barra), repintar };
}
