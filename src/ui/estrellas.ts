import { alDia, ponerAMano, siguienteNivel } from '../core/estrellas';
import type { Estado } from '../core/tipos';
import { puntos } from './puntos';

/** Las estrellas de una palabra, que se cambian con un toque. Se pintan otra vez solo cuando el cambio está guardado. */
export function estrellasDe(
  id: string, guardado: Estado | undefined, guardar: (e: Estado) => Promise<void>, alFallar: (e: unknown) => void,
): HTMLElement {
  const estado = guardado && alDia(guardado, new Date().toISOString());
  const pieza = puntos(estado?.estrellas, () => {
    const nuevo = ponerAMano(id, estado, siguienteNivel(estado?.estrellas));
    guardar(nuevo)
      .then(() => {
        const nueva = estrellasDe(id, nuevo, guardar, alFallar);
        pieza.replaceWith(nueva);
        nueva.focus();
      })
      .catch(alFallar);
  });
  return pieza;
}
