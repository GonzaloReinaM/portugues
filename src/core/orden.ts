import type { Palabra, Tanda } from './tipos';

/** Preguntas que van entre enseñar una palabra y preguntarla, si las hay. */
const EN_MEDIO = 2;

/** Solo se enseñan antes las distintas del español que aún no se han visto. */
const hayQueEnsenar = (p: Palabra | undefined, vistas: ReadonlySet<string>): boolean => p?.parecido === 'distinta' && !vistas.has(p.id);

/** El orden en que se preguntan: una que hay que enseñar deja pasar antes a otras dos. */
export function ordenar(tanda: readonly Palabra[], vistas: ReadonlySet<string>): Palabra[] {
  const cola: Palabra[] = [];
  const enseñadas: { palabra: Palabra; toca: number }[] = [];
  let pantallas = 0;
  const preguntar = (p: Palabra | undefined): void => {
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

/** Una pantalla de la tanda: enseñar la palabra o preguntarla. */
interface Paso {
  palabra: Palabra;
  ver: boolean;
}

/** Lo que toca ahora. Sale solo de la cola y de por dónde va, así que da igual si se acaba de empezar o se retoma. */
export function pasoDe({ cola, posicion }: Tanda, palabras: readonly Palabra[], vistas: ReadonlySet<string>): Paso | undefined {
  const [esta, ...luego] = cola.slice(posicion, posicion + EN_MEDIO + 1).map((id) => palabras.find((p) => p.id === id));
  const nueva = [esta, ...luego].find((p) => hayQueEnsenar(p, vistas));
  const palabra = nueva ?? esta;
  return palabra && { palabra, ver: nueva !== undefined };
}

/** Al retomarla, lo que queda por preguntar y ya no está en el curso se salta. */
export const retomar = (tanda: Tanda, palabras: readonly Palabra[]): Tanda =>
  ({ ...tanda, cola: tanda.cola.filter((id, i) => i < tanda.posicion || palabras.some((p) => p.id === id)) });
