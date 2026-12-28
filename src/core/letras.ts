import { sinTildes } from './texto';

/** Letras que cambian entre dos palabras, con su sitio en cada una. */
export interface Diferencias {
  cuantas: number;
  a: number[];
  b: number[];
}

/** Las menos letras puestas, quitadas, cambiadas o giradas para ir de una a otra. Las tildes no cuentan. */
export function comparar(escrita: string, buena: string): Diferencias {
  const [a, b] = [sinTildes(escrita).normalize('NFC'), sinTildes(buena).normalize('NFC')];
  const filas: Diferencias[][] = [];
  const en = (i: number, j: number): Diferencias => filas[i]?.[j] ?? { cuantas: Infinity, a: [], b: [] };
  const mas = (d: Diferencias, enA: number[], enB: number[]): Diferencias =>
    ({ cuantas: d.cuantas + 1, a: [...d.a, ...enA], b: [...d.b, ...enB] });
  for (let i = 0; i <= a.length; i++) {
    const fila: Diferencias[] = [];
    filas.push(fila);
    for (let j = 0; j <= b.length; j++) {
      if (i === 0 && j === 0) { fila.push({ cuantas: 0, a: [], b: [] }); continue; }
      const igual = i > 0 && j > 0 && a[i - 1] === b[j - 1];
      const giradas = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      const caminos = [
        igual ? en(i - 1, j - 1) : mas(en(i - 1, j - 1), [i - 1], [j - 1]),
        ...(giradas ? [mas(en(i - 2, j - 2), [i - 2, i - 1], [j - 2, j - 1])] : []),
        mas(en(i - 1, j), [i - 1], []),
        mas(en(i, j - 1), [], [j - 1]),
      ];
      fila.push(caminos.reduce((mejor, c) => (c.cuantas < mejor.cuantas ? c : mejor)));
    }
  }
  return en(a.length, b.length);
}

/** Sitios en los que dos textos con las mismas letras llevan distinta tilde. */
export const tildesDistintas = (a: string, b: string): number[] => Array.from(a, (letra, i) => (letra === b[i] ? -1 : i)).filter((i) => i >= 0);
