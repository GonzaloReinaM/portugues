export type Resultado = 'bien' | 'tildes' | 'mal';

function normalizar(s: string): string {
  return s.normalize('NFC').toLowerCase().replace(/[.,;:!?¡¿"]/g, ' ').replace(/\s+/g, ' ').trim();
}

// La cedilla y la virgulilla de la ñ son parte de la letra, no una tilde.
const CEDILLA = String.fromCharCode(0x327);
const VIRGULILLA = String.fromCharCode(0x303);
const sinTildes = (s: string): string =>
  s.normalize('NFD').replace(/\p{M}/gu, (marca: string, i: number, todo: string) =>
    marca === CEDILLA || (marca === VIRGULILLA && todo[i - 1] === 'n') ? marca : '',
  );

/** Las tildes no son fallo, pero se distinguen para resaltarlas. */
export function corregir(escrito: string, buena: string): Resultado {
  const a = normalizar(escrito);
  const b = normalizar(buena);
  if (a === b) return 'bien';
  return sinTildes(a) === sinTildes(b) ? 'tildes' : 'mal';
}
