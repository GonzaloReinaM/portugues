// Palabras de los textos que no son del curso y que el usuario se guarda. Están guardadas si tienen estado, como cualquier otra.
import { separar, suelta, type Pregunta } from './preguntas';
import type { Texto } from './textos';
import type { Palabra } from './tipos';

const SUYO = 'mia-';
/** Una frase más larga que esto no se pregunta con hueco. */
const LARGA = 140;

export const esMia = (id: string): boolean => id.startsWith(SUYO);

/** Una palabra de un texto, con lo que quiere decir ahí. */
export const deGlosa = (texto: string, es: readonly string[]): Palabra => {
  const pt = texto.toLowerCase();
  return suelta({ id: SUYO + pt, pt, es: [...es], tipo: '', punto: 0, orden: 0, revision: 'sin revisar' });
};

const oraciones = (parrafo: string): string[] => parrafo.split(/(?<=[.!?…])\s+/);

/** La oración que la lleva, con su traducción. Si no se sabe cuál es cada una, el párrafo entero. */
function oracionCon(pt: string, es: string, palabra: string): { trozos: string[]; es: string } | undefined {
  const [suyas, traducidas] = [oraciones(pt), oraciones(es)];
  const casan = suyas.length === traducidas.length;
  for (const [i, frase] of (casan ? suyas : [pt]).entries()) {
    const trozos = separar(frase, palabra);
    if (trozos.length === 2 && frase.length <= LARGA) return { trozos, es: casan ? traducidas[i] ?? '' : es };
  }
  return undefined;
}

/** Cada palabra suelta, para escribirla, y las frases de los textos en que sale, con hueco. */
export function crearMias(textos: readonly Texto[]): Pregunta[] {
  const significa = new Map<string, Set<string>>();
  const frases = new Map<string, Texto['frases']>();
  for (const f of textos.flatMap((x) => x.frases)) {
    for (const { texto, de, glosa } of f.entera.trozos) {
      const pt = texto.toLowerCase();
      // Una forma de un verbo del curso puede estar guardada de antes. La palabra misma no hace falta.
      if (!glosa || (de && 'pt' in de && de.pt === pt)) continue;
      significa.set(pt, (significa.get(pt) ?? new Set()).add(glosa));
      frases.set(pt, [...new Set([...(frases.get(pt) ?? []), f])]);
    }
  }
  return [...significa].flatMap(([pt, es]): Pregunta[] => {
    const palabra = deGlosa(pt, [...es]);
    const comun = { elemento: palabra.id, ensenar: false, de: palabra, punto: 0, orden: 0 };
    return [
      { ...comun, id: palabra.id, palabra },
      ...(frases.get(pt) ?? []).flatMap((f): Pregunta[] => {
        const suya = oracionCon(f.pt, f.es, pt);
        return suya ? [{ ...comun, id: `${palabra.id}-${f.id}`, hueco: suya.trozos, palabra: { ...palabra, es: [suya.es] } }] : [];
      }),
    ];
  });
}
