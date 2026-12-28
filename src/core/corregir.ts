import { sinTildes } from './texto';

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
