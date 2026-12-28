import type { Arreglo } from '../../core/contestar';
import type { Deteccion } from '../../core/detectar';
import type { MotivoDeFallo } from '../../core/tipos';
import { t } from '../../i18n/t';
import { boton, el } from '../../ui/el';

export const MOTIVOS = ['no-la-sabia', 'no-me-salio', 'otra', 'mal-escrita'] as const satisfies MotivoDeFallo[];

/** Lo que se puede cambiar de una respuesta ya corregida. Solo sale lo que tiene sentido en cada caso. */
export function mandos(
  vista: Deteccion, motivo: MotivoDeFallo | undefined, arreglo: Arreglo,
  cambiar: (a: Arreglo) => void, reescribir: () => void, conMotivo: boolean,
): Node[] {
  const { reescrito } = arreglo;
  if (vista.resultado !== 'mal') {
    // Al deshacer, lo reescrito se conserva pero ya no cuenta. Tampoco se puede reescribir otra vez.
    const antes: Arreglo = reescrito ? { reescrito: { ...reescrito, resultado: 'mal' } } : {};
    const cambiado = arreglo.vale || (reescrito && reescrito.resultado !== 'mal');
    return cambiado ? [boton(t('arreglo.deshacer'), () => { cambiar(antes); })] : [];
  }
  const elegido = arreglo.motivo ?? motivo;
  const lista = el('select', { ariaLabel: t('arreglo.motivo') },
    ...(elegido ? [] : [el('option', { value: '', textContent: t('arreglo.elige') })]),
    ...MOTIVOS.map((m) => el('option', { value: m, textContent: t(`arreglo.${m}`), selected: m === elegido })));
  // Un motivo nuevo propone sus estrellas, así que las puestas a mano se olvidan.
  lista.onchange = () => {
    const nuevo = MOTIVOS.find((m) => m === lista.value);
    if (nuevo) cambiar({ ...(reescrito && { reescrito }), motivo: nuevo });
  };
  return [...(conMotivo ? [lista] : []), el('div', { className: 'arreglos' },
    ...(vista.que === 'vacio' ? [] : [boton(reescrito ? t('arreglo.vale-esa', { texto: reescrito.texto }) : t('arreglo.vale'), () => { cambiar({ ...(reescrito && { reescrito }), vale: true }); })]),
    ...(vista.que === 'mal-escrita' && !reescrito ? [boton(t('arreglo.dedo'), reescribir)] : []))];
}
