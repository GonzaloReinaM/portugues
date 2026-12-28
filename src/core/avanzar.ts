// Por dónde va una tanda después de una respuesta.
import { MEMORIZAR, VUELVE } from './ajustes';
import type { Tanda } from './tipos';

/** Un orden revuelto que sale siempre igual para la misma tanda, porque al cambiar una respuesta se calcula otra vez. */
function revolver(ids: readonly string[], semilla: string): string[] {
  const peso = (id: string): number => Array.from(semilla + id).reduce((n, letra) => (n * 31 + (letra.codePointAt(0) ?? 0)) % 1_000_003, 7);
  return ids.toSorted((a, b) => peso(a) - peso(b));
}

/**
 * Memorizar. Cada palabra pasa por dos test y tres veces escrita, siempre con otras en medio.
 * Un fallo quita un acierto, sin volver al test. Con todas sabidas viene la pasada final, y solo en ella cuentan las estrellas.
 */
function memorizar(tanda: Tanda, id: string, mal: boolean, fecha: string): Tanda {
  const posicion = tanda.posicion + 1;
  if (tanda.fase === 'final') {
    const falladas = mal && !tanda.falladas.includes(id) ? [...tanda.falladas, id] : tanda.falladas;
    return { ...tanda, posicion, falladas, ...(posicion >= tanda.cola.length && { fin: fecha }) };
  }
  const antes = tanda.aciertos[id] ?? 0;
  const minimo = antes >= MEMORIZAR.test ? MEMORIZAR.test : 0;
  const aciertos = { ...tanda.aciertos, [id]: mal ? Math.max(minimo, antes - 1) : antes + 1 };
  const cola = [...tanda.cola];
  if ((aciertos[id] ?? 0) < MEMORIZAR.sabida) cola.splice(posicion + MEMORIZAR.enMedio, 0, id);
  if (posicion < cola.length) return { ...tanda, cola, posicion, aciertos };
  return { ...tanda, cola: [...cola, ...revolver([...new Set(cola)], tanda.id)], posicion, aciertos, fase: 'final' };
}

export function avanzar(tanda: Tanda, elemento: string, mal: boolean, fecha: string): Tanda {
  const id = tanda.cola[tanda.posicion] ?? elemento;
  if (tanda.ejercicio === 'memorizar') return memorizar(tanda, id, mal, fecha);
  const posicion = tanda.posicion + 1;
  const cola = [...tanda.cola];
  // Una fallada vuelve un poco después. La última ya no: para eso está el repaso.
  const veces = cola.slice(0, posicion).filter((x) => x === id).length;
  if (mal && veces <= VUELVE.veces && posicion < cola.length) cola.splice(posicion + VUELVE.tras, 0, id);
  return {
    ...tanda,
    cola,
    posicion,
    falladas: mal && !tanda.falladas.includes(id) ? [...tanda.falladas, id] : tanda.falladas,
    ...(posicion >= cola.length && { fin: fecha }),
  };
}

/** Solo cuenta la primera vez que sale en la tanda, y nunca al repasar, en las normas ni en las rondas de Memorizar. */
export function esPractica(tanda: Tanda, elemento: string): boolean {
  if (tanda.fase === 'repaso' || tanda.ejercicio === 'normas') return true;
  if (tanda.ejercicio === 'memorizar') return tanda.fase !== 'final';
  return tanda.cola.slice(0, tanda.posicion).includes(tanda.cola[tanda.posicion] ?? elemento);
}
