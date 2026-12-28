import { POR_TANDA } from './ajustes';
import type { Estado, Palabra } from './tipos';

/** Una pantalla de la tanda: enseñar la palabra o preguntarla. */
export interface Paso {
  palabra: Palabra;
  ver: boolean;
}

/** Pantallas que van entre enseñar una palabra y preguntarla, si las hay. */
const EN_MEDIO = 2;

/** Las distintas del español que aún no se han visto se enseñan antes. `vistas` son los id que ya tienen estrellas. */
export function ordenar(tanda: readonly Palabra[], vistas: ReadonlySet<string>): Paso[] {
  const pasos: Paso[] = [];
  const enseñadas: { palabra: Palabra; toca: number }[] = [];
  const preguntarEnseñada = (): void => {
    const primera = enseñadas.shift();
    if (primera) pasos.push({ palabra: primera.palabra, ver: false });
  };
  for (const palabra of tanda) {
    while (enseñadas[0] && enseñadas[0].toca <= pasos.length) preguntarEnseñada();
    const ver = palabra.parecido === 'distinta' && !vistas.has(palabra.id);
    pasos.push({ palabra, ver });
    if (ver) enseñadas.push({ palabra, toca: pasos.length + EN_MEDIO });
  }
  while (enseñadas.length) preguntarEnseñada();
  return pasos;
}

/** Las de la tanda que viene. Primero las que no han salido, por su orden, y después las que hace más que no salen. */
export function siguientes(palabras: readonly Palabra[], estados: readonly Estado[]): Palabra[] {
  const salio = new Map(estados.map((e) => [e.id, e.vistaEl ?? '']));
  const cuando = (p: Palabra): string => salio.get(p.id) ?? '';
  return palabras.toSorted((a, b) => (cuando(a) < cuando(b) ? -1 : Number(cuando(a) > cuando(b)))).slice(0, POR_TANDA);
}
