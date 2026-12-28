// Lo mismo dicho de otra manera. Cambia lo escrito por como lo dice la buena, para no dar por mala una que vale.
import { normalizar } from './corregir';

const verbos: [string, string][] = [
  ['vai', 'vamos'], ['tem', 'temos'], ['está', 'estamos'], ['tá', 'estamos'], ['é', 'somos'], ['quer', 'queremos'], ['pode', 'podemos'], ['faz', 'fazemos'],
];
/** Regulares y las demás que se dicen igual con *a gente* que con *nós*: a gente mora, nós moramos. */
const regulares = 'morar gostar falar trabalhar chegar precisar achar ficar comprar viajar jantar almoçar esperar conversar comer beber viver conhecer entender escrever aprender'.split(' ');
const pasados: [string, string][] = [['foi', 'fomos'], ['fez', 'fizemos'], ['teve', 'tivemos'], ['viu', 'vimos'], ['estava', 'estávamos'], ['tinha', 'tínhamos']];
/** El pasado de una regular con *a gente*: falou, comeu. */
const pasado = (v: string): string => v.slice(0, -2) + (v.endsWith('ar') ? 'ou' : 'eu');
const cifras = [
  'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove', 'vinte',
];
const decenas = ['trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa', 'cem'];

/** En cada grupo, todas valen por todas. */
const GRUPOS: string[][] = [
  ['numa', 'em uma'], ['num', 'em um'], ['dizer que', 'falar que'], ['diz que', 'fala que'], ['disse que', 'falou que'], ['dizer a verdade', 'falar a verdade'],
  ['a gente precisa', 'nós precisamos', 'a gente tem que', 'nós temos que'],
  // Antes que los de ir: «nós vamos no» primero es «a gente vai no» y después «a gente vai ao».
  ...[...verbos, ...pasados].map(([una, varias]) => [`a gente ${una}`, `nós ${varias}`]),
  ...['vou', 'vai', 'vamos', 'vão', 'ir'].flatMap((v) => [[`${v} à`, `${v} na`, `${v} para a`, `${v} pra`], [`${v} ao`, `${v} no`, `${v} para o`, `${v} pro`]]),
  ...regulares.map((v) => [`a gente ${v.slice(0, -1)}`, `nós ${v.slice(0, -1)}mos`]), ...regulares.map((v) => [`a gente ${pasado(v)}`, `nós ${v.slice(0, -1)}mos`]),
  ...cifras.map((x, i) => [x, String(i + 3)]), ...decenas.map((x, i) => [x, String(i * 10 + 30)]),
  ['de novo', 'outra vez'], ['tchau', 'adeus'], ['obrigado', 'obrigada'], ['muito', 'bastante'], ['o jantar', 'a janta'],
  ['onde está', 'onde fica', 'onde é', 'cadê'], ['celular', 'telefone'], ['cardápio', 'menu'],
  ...['', 's'].flatMap((s) => [[`menino${s}`, `garoto${s}`], [`menina${s}`, `garota${s}`]]),
  ['moro', 'vivo'], ['mora', 'vive'], ['moram', 'vivem'], ['moramos', 'vivemos'], ['morar', 'viver'],
  ['tenho que', 'preciso'], ['tem que', 'precisa'], ['temos que', 'precisamos'], ['têm que', 'precisam'],
  ['acho que', 'acredito que', 'creio que'], ['ligar para', 'telefonar para'], ['lindo', 'bonito'], ['linda', 'bonita'],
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

/** Pueden ir en casi cualquier sitio sin cambiar lo que se dice. */
const MOVIBLES = 'hoje amanhã ontem agora sempre também aqui já ainda depois muito talvez'.split(' ');

/** Lleva las mismas palabras y solo cambia el orden: un trozo entero va delante o detrás, o se ha movido una de las que se mueven. */
export function soloElOrden(escrito: string, buena: string): boolean {
  const [a, b] = [escrito, buena].map((x) => normalizar(x).split(' ')) as [string[], string[]];
  if (a.length !== b.length || a.toSorted().join(' ') !== b.toSorted().join(' ')) return false;
  const quietas = (l: string[]): string => l.filter((x) => !MOVIBLES.includes(x)).join(' ');
  return quietas(a) === quietas(b) || a.some((_, i) => [...a.slice(i), ...a.slice(0, i)].join(' ') === b.join(' '));
}
