// Buscar en el curso y en el diccionario grande, que se carga aparte y solo si se busca.
import { paraBuscar } from './texto';

export interface Entrada {
  pt: string;
  es: string[];
  formas: string[];
}

export interface Generado {
  /** De más a menos uso. No lleva las del curso. */
  entradas: Entrada[];
  /** Las formas de cada palabra española: tener → tengo, tiene. */
  formas: Record<string, string[]>;
}

interface Buscable<T> {
  de: T;
  claves: readonly string[];
}

/** Las que empiezan así. Primero las que son justo eso, y después las que lo son en otra forma. */
export function ordenarHalladas<T>(entradas: readonly Buscable<T>[], consulta: string, lemas: readonly string[]): T[] {
  const q = paraBuscar(consulta);
  if (!q) return [];
  const grupos: T[][] = [[], [], []];
  for (const { de, claves } of entradas) {
    const grupo = claves.includes(q) ? 0 : lemas.some((x) => claves.includes(x)) ? 1 : claves.some((k) => k.startsWith(q)) ? 2 : undefined;
    if (grupo !== undefined) grupos[grupo]?.push(de);
  }
  return grupos.flat();
}

/** Cada traducción también sin lo que aclara el paréntesis, para que *llamo* encuentre «llamar (por teléfono)». */
export const clavesDe = (formas: Iterable<string>, es: readonly string[]): string[] =>
  [...formas, ...es, ...es.map((x) => x.replace(/ \(.*/, ''))].map(paraBuscar);

/** Las frases en las que alguna palabra empieza por cada una de las que se buscan. */
export const conEsasPalabras = <T extends { pt: string; es: string }>(frases: readonly T[], consulta: string): T[] => {
  const buscadas = paraBuscar(consulta).split(' ').filter(Boolean);
  return frases.filter(({ pt, es }) => [pt, es].some((texto) => {
    const suyas = paraBuscar(texto).split(/[^\p{L}\d]+/u);
    return buscadas.every((q) => suyas.some((x) => x.startsWith(q)));
  }));
};

export function crearGrande({ entradas, formas }: Generado) {
  const buscables = entradas.map((de) => ({ de, claves: clavesDe([de.pt, ...de.formas], de.es) }));
  const lemasDe = new Map<string, string[]>();
  for (const [lema, suyas] of Object.entries(formas)) {
    for (const f of suyas.map(paraBuscar)) lemasDe.set(f, [...(lemasDe.get(f) ?? []), paraBuscar(lema)]);
  }
  /** *Tengo* → tener. Las que ya son una palabra entera también se buscan tal cual. */
  const lemas = (consulta: string): string[] => lemasDe.get(paraBuscar(consulta)) ?? [];
  return { lemas, buscar: (consulta: string): Entrada[] => ordenarHalladas(buscables, consulta, lemas(consulta)) };
}

export type Grande = ReturnType<typeof crearGrande>;
