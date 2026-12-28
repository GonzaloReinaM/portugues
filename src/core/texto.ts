import type { Verbo } from './tipos';

// La cedilla y la virgulilla de la ñ son parte de la letra, no una tilde.
const CEDILLA = String.fromCharCode(0x327);
const VIRGULILLA = String.fromCharCode(0x303);

/** Las formas de un tiempo. *Chover* solo tiene una. */
export const conjugadas = (v: Verbo): string[] => [v.eu, v.voce, v.voces, v.nos].filter(Boolean);

export const sinTildes = (s: string): string =>
  s.normalize('NFD').replace(/\p{M}/gu, (marca: string, i: number, todo: string) =>
    marca === CEDILLA || (marca === VIRGULILLA && todo[i - 1] === 'n') ? marca : '',
  );

/** Las traducciones de una palabra, para enseñarlas. */
export const traduccion = (p: { es: readonly string[] }): string => p.es.join(' / ');

/** Para buscar: sin mayúsculas ni ninguna marca, tampoco ç ni ñ. */
export const paraBuscar = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Lo que dice un error, sea lo que sea lo que se ha lanzado. */
export const detalleDe = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** Algo guardado como texto. Si no se puede leer, como si no hubiera nada. */
export function leido(guardado: string | undefined): object {
  try {
    const que: unknown = JSON.parse(guardado ?? '{}');
    return typeof que === 'object' && que ? que : {};
  } catch {
    return {};
  }
}
