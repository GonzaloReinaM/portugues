// Frases hechas: por situación, y cuáles salen al escuchar.
import { POR_TANDA } from './ajustes';
import type { Contenido, Expresion } from './tipos';

/** Una frase con lo que quiere decir. */
export type Dicha = Pick<Expresion, 'id' | 'pt' | 'es'>;

/** Por orden de prisa. Las de cada día no llevan situación y van las últimas. */
const TEMAS = ['Ayuda', 'Aeropuerto', 'Taxi y calle', 'Hotel', 'Comer', 'Compras'];

/** Las situaciones que hay, cada una con sus frases. Una que no esté en la lista va detrás de ellas. */
export function porTema(expresiones: readonly Expresion[]): { tema: string; suyas: Expresion[] }[] {
  const lugar = (tema: string): number => (tema ? (TEMAS.indexOf(tema) + 1 || TEMAS.length + 1) : TEMAS.length + 2);
  return [...new Set(expresiones.map((e) => e.tema))].sort((a, b) => lugar(a) - lugar(b)).map((tema) => ({ tema, suyas: expresiones.filter((e) => e.tema === tema) }));
}

/** Más larga, de oído y sin contexto, no se retiene. */
const LARGA = 45;

/** Para escuchar: las frases hechas, y las cortas de las palabras que ya se han visto. */
export const paraEscuchar = ({ expresiones, ejemplos }: Contenido, vistas: ReadonlySet<string>): Dicha[] =>
  [...expresiones, ...ejemplos.filter((e) => vistas.has(e.palabra))].filter((e) => e.pt.length <= LARGA && !e.pt.startsWith('—'));

const barajar = <T>(l: readonly T[], azar: () => number): T[] => l.map((x) => ({ x, n: azar() })).sort((a, b) => a.n - b.n).map(({ x }) => x);

/** Las siguientes: primero las que no han salido. */
export const siguientes = (todas: readonly Dicha[], salidas: ReadonlySet<string>, azar: () => number = Math.random): Dicha[] =>
  barajar(todas, azar).sort((a, b) => Number(salidas.has(a.id)) - Number(salidas.has(b.id))).slice(0, POR_TANDA);

/** Cuatro para elegir, sin dos que digan lo mismo. */
export function cuatroDichas(buena: Dicha, todas: readonly Dicha[], azar: () => number = Math.random): Dicha[] {
  const van = [buena];
  for (const d of barajar(todas, azar)) if (van.length < 4 && !van.some((x) => x.pt === d.pt || x.es === d.es)) van.push(d);
  return barajar(van, azar);
}
