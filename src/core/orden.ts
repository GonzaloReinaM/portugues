import type { Tanda } from './tipos';

/** Algo que se pregunta. `elemento` es la palabra o estructura cuyas estrellas cambian. */
export interface EnTanda {
  id: string;
  elemento: string;
  /** La primera vez se enseña antes de preguntarlo. */
  ensenar: boolean;
}

/** Preguntas que van entre enseñar una palabra y preguntarla, si las hay. */
const EN_MEDIO = 2;

const hayQueEnsenar = (p: EnTanda | undefined, vistas: ReadonlySet<string>): boolean => p !== undefined && p.ensenar && !vistas.has(p.elemento);

/** El orden en que se preguntan: una que hay que enseñar deja pasar antes a otras dos. */
export function ordenar<P extends EnTanda>(tanda: readonly P[], vistas: ReadonlySet<string>): P[] {
  const cola: P[] = [];
  const enseñadas: { palabra: P; toca: number }[] = [];
  let pantallas = 0;
  const preguntar = (p: P | undefined): void => {
    if (!p) return;
    cola.push(p);
    pantallas += 1;
  };
  for (const palabra of tanda) {
    while (enseñadas[0] && enseñadas[0].toca <= pantallas) preguntar(enseñadas.shift()?.palabra);
    if (hayQueEnsenar(palabra, vistas)) {
      pantallas += 1;
      enseñadas.push({ palabra, toca: pantallas + EN_MEDIO });
    } else preguntar(palabra);
  }
  for (const { palabra } of enseñadas) preguntar(palabra);
  return cola;
}

/** Las primeras cosas nuevas que caben y, en el sitio de las que no, más preguntas de las que sí, alternándolas. */
export function pocasNuevas<P extends EnTanda>(tanda: readonly P[], todas: readonly P[], vistas: ReadonlySet<string>, caben: number): P[] {
  const sobran = new Set(tanda.filter((p) => hayQueEnsenar(p, vistas)).slice(caben));
  const van = tanda.filter((p) => !sobran.has(p));
  const mas = van.map((v) => todas.filter((p) => p.elemento === v.elemento && !van.includes(p)));
  const enRueda = Array.from({ length: Math.max(0, ...mas.map((m) => m.length)) }, (_, i) => mas.flatMap((m) => m[i] ?? [])).flat();
  return [...van, ...enRueda.slice(0, sobran.size)];
}

/** Una pantalla de la tanda: enseñar algo o preguntarlo. */
interface Paso<P> {
  palabra: P;
  ver: boolean;
}

/** Lo que toca ahora. Sale solo de la cola y de por dónde va, así que da igual si se acaba de empezar o se retoma. */
export function pasoDe<P extends EnTanda>({ cola, posicion }: Tanda, palabras: readonly P[], vistas: ReadonlySet<string>): Paso<P> | undefined {
  const [esta, ...luego] = cola.slice(posicion, posicion + EN_MEDIO + 1).map((id) => palabras.find((p) => p.id === id));
  const nueva = [esta, ...luego].find((p) => hayQueEnsenar(p, vistas));
  const palabra = nueva ?? esta;
  return palabra && { palabra, ver: nueva !== undefined };
}

/** La tanda sin terminar más reciente, si la hay. */
export const laAbierta = (tandas: readonly Tanda[]): Tanda | undefined =>
  tandas.filter((x) => !x.fin).sort((a, b) => a.inicio.localeCompare(b.inicio)).at(-1);

/** Al retomarla, lo que queda por preguntar y ya no está en el curso se salta. */
export const retomar = (tanda: Tanda, palabras: readonly { id: string }[]): Tanda =>
  ({ ...tanda, cola: tanda.cola.filter((id, i) => i < tanda.posicion || palabras.some((p) => p.id === id)) });
