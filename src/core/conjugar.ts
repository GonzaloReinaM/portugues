// Los tiempos de un verbo, en el orden en que se enseñan, y qué forma es cada una.
import type { Conjugacion, Verbo } from './tipos';

export type Tiempo = Verbo['tiempo'] | Exclude<keyof Conjugacion, 'id' | 'palabra'>;
const PERSONAS = ['eu', 'voce', 'nos', 'voces'] as const;
type Persona = typeof PERSONAS[number];
const PRIMEROS = ['presente', 'pasado', 'imperfecto'] as const;
const RESTO = ['futuro', 'condicional', 'subjuntivo', 'subjuntivo-pasado', 'subjuntivo-futuro', 'gerundio', 'participio'] as const;

/** Un tiempo con sus personas. El gerundio y el participio no tienen, y van en `suelta`. */
export interface Conjugado extends Partial<Record<Persona, string>> {
  tiempo: Tiempo;
  suelta?: string;
}

/** El presente, primero. */
export const enOrden = (tiempos: readonly Verbo[]): Verbo[] => tiempos.toSorted((a, b) => PRIMEROS.indexOf(a.tiempo) - PRIMEROS.indexOf(b.tiempo));

/** Los que solo se miran. Las personas que no existen quedan vacías: *chover* no tiene *eu*. */
export const losDemas = (c: Conjugacion | undefined): Conjugado[] => (c ? RESTO.map((tiempo) => {
  const formas = c[tiempo].split('|');
  return formas.length === 1 ? { tiempo, suelta: c[tiempo] } : { tiempo, ...Object.fromEntries(PERSONAS.map((p, i) => [p, formas[i] ?? ''])) };
}) : []);

/** Qué tiempos y personas se dicen con esa forma: *foi* es solo pasado, y *fale* es subjuntivo de dos personas. */
export function queForma(texto: string, tiempos: readonly Conjugado[]): { tiempo: Tiempo; personas: Persona[] }[] {
  const forma = texto.toLowerCase();
  return tiempos.flatMap(({ tiempo, suelta, ...personas }) => {
    const suyas = PERSONAS.filter((p) => personas[p] === forma);
    return suyas.length || suelta?.split(' / ').includes(forma) ? [{ tiempo, personas: suyas }] : [];
  });
}
