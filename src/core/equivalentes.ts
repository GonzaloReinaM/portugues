// Lo mismo dicho de otra manera. Cambia lo escrito por como lo dice la buena, para no dar por mala una que vale.
import { normalizar } from './corregir';

const verbos: [string, string][] = [
  ['vai', 'vamos'], ['tem', 'temos'], ['está', 'estamos'], ['tá', 'estamos'], ['é', 'somos'], ['quer', 'queremos'], ['pode', 'podemos'], ['faz', 'fazemos'],
];
const cifras = ['três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze'];

/** En cada grupo, todas valen por todas. */
const GRUPOS: string[][] = [
  ['numa', 'em uma'], ['num', 'em um'], ['dizer que', 'falar que'], ['diz que', 'fala que'], ['disse que', 'falou que'], ['dizer a verdade', 'falar a verdade'],
  // Antes que los de ir: «nós vamos no» primero es «a gente vai no» y después «a gente vai ao».
  ...verbos.map(([una, varias]) => [`a gente ${una}`, `nós ${varias}`]),
  ...['vou', 'vai', 'vamos', 'vão', 'ir'].flatMap((v) => [[`${v} à`, `${v} na`, `${v} para a`, `${v} pra`], [`${v} ao`, `${v} no`, `${v} para o`, `${v} pro`]]),
  ...cifras.map((x, i) => [x, String(i + 3)]),
];

const lleva = (frase: string, trozo: string): boolean => ` ${frase} `.includes(` ${trozo} `);

/** `cambiadas` son las palabras de la buena que no se escribieron. */
export function comoLaBuena(escrito: string, buena: string): { frase: string; cambiadas: string[] } {
  const pide = normalizar(buena);
  const cambiadas: string[] = [];
  const queda = GRUPOS.reduce((frase, grupo) => {
    const suya = grupo.find((x) => lleva(frase, x) && !lleva(pide, x));
    const otra = suya && grupo.find((x) => lleva(pide, x));
    if (!suya || !otra) return frase;
    cambiadas.push(...otra.split(' ').filter((x) => !lleva(suya, x)));
    return ` ${frase} `.replace(` ${suya} `, ` ${otra} `).trim();
  }, normalizar(escrito));
  return { frase: queda, cambiadas };
}
