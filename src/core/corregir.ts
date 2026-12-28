import { sinTildes } from './texto';
import type { Palabra } from './tipos';

export type Resultado = 'bien' | 'tildes' | 'mal';

function normalizar(s: string): string {
  return s.normalize('NFC').toLowerCase().replace(/[.,;:!?¡¿"]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Las tildes no son fallo, pero se distinguen para resaltarlas. */
export function corregir(escrito: string, buena: string): Resultado {
  const a = normalizar(escrito);
  const b = normalizar(buena);
  if (a === b) return 'bien';
  return sinTildes(a) === sinTildes(b) ? 'tildes' : 'mal';
}

/** Tipos en los que otra forma no es el femenino ni el plural, sino otra cosa. */
const SIN_GENERO_NI_NUMERO = ['verbo', 'conjuncion', 'preposicion'];

/** El femenino y el plural también valen, salvo que sean otra palabra del curso. `forma` es la que se ha escrito. */
export function corregirPalabra(escrito: string, p: Palabra, todas: readonly Palabra[]): { resultado: Resultado; forma?: string } {
  const resultado = corregir(escrito, p.pt);
  if (resultado !== 'mal' || SIN_GENERO_NI_NUMERO.includes(p.tipo)) return { resultado };
  const formas = p.formas.filter((f) => !todas.some((otra) => otra.pt === f));
  for (const busco of ['bien', 'tildes'] as const) {
    const forma = formas.find((f) => corregir(escrito, f) === busco);
    if (forma) return { resultado: busco, forma };
  }
  return { resultado };
}
