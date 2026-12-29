// Palabras que van siempre juntas: *ter que*, *de vez em quando*. En una frase se ven como una sola pieza.
import { BLOQUES_POR_TANDA } from './ajustes';
import { elegir, type Progreso } from './elegir';
import type { Palabra } from './tipos';

/** Cada vez que sale es otro, así que dos seguidos no se juntan. */
export interface Bloque {
  palabra: Palabra;
}

/** Los que se practican así. Una cosa con nombre de dos palabras, *caixa eletrônico*, es una palabra más. */
export const esBloque = (p: Palabra): boolean => p.pt.includes(' ') && p.tipo !== 'sustantivo';

/** Los que se practican de una vez, de fácil a difícil. De cada uno salen varias preguntas. */
export const bloquesQueTocan = (palabras: readonly Palabra[], progreso: Progreso, ahora: string): string[] =>
  elegir('seguir', palabras.filter(esBloque), progreso, ahora).slice(0, BLOQUES_POR_TANDA).map((p) => p.id);

/** De los trozos de una frase, a qué bloque va cada uno. Si caben dos, gana el más largo. */
export function crearBloques(palabras: readonly Palabra[]): (trozos: readonly string[]) => (Bloque | undefined)[] {
  const porForma = new Map<string, Palabra>();
  for (const p of palabras) for (const f of [p.pt, ...p.formas]) if (f.includes(' ') && !porForma.has(f)) porForma.set(f, p);
  // Entre dos palabras va un espacio, que también es un trozo.
  const largo = Math.max(0, ...[...porForma.keys()].map((f) => f.split(' ').length * 2 - 1));
  return (trozos) => {
    const van: (Bloque | undefined)[] = trozos.map(() => undefined);
    for (let i = 0; i < trozos.length; i += 1) {
      for (let n = largo; n > 1; n -= 2) {
        const palabra = i + n <= trozos.length ? porForma.get(trozos.slice(i, i + n).join('').toLowerCase()) : undefined;
        if (!palabra) continue;
        van.fill({ palabra }, i, i + n);
        i += n - 1;
        break;
      }
    }
    return van;
  };
}
