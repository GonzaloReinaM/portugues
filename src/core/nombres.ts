// Cómo se llama en pantalla lo que hay detrás de un id.
import type { Pregunta } from './preguntas';
import type { Contenido } from './tipos';

/** `preguntas` son las que llevan palabras de fuera del curso. */
export function crearNombres(c: Contenido, preguntas: readonly Pregunta[]): (id: string) => string | undefined {
  const nombres = new Map([
    ...preguntas.map((p) => [p.elemento, p.palabra.pt] as const),
    ...[...c.palabras, ...c.ejemplos, ...c.textos.flatMap((x) => x.frases)].map((x) => [x.id, x.pt] as const),
    ...c.gramatica.map((g) => [g.id, g.titulo] as const),
    ...c.verbos.map((v) => [v.id, v.verbo] as const),
  ]);
  return (id) => nombres.get(id);
}
