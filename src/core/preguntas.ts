// Lo que se puede preguntar en cada ejercicio, sacado del contenido.
import { elegir, type Progreso, type Que } from './elegir';
import type { EnTanda } from './orden';
import { traduccion } from './texto';
import type { Contenido, Estructura, Palabra, Respuesta, Tanda } from './tipos';

export type Modo = 'escribir' | 'memorizar' | 'frases' | 'gramatica';

export interface Pregunta extends EnTanda {
  /** Lo que se compara con lo escrito. En un hueco, solo lo que falta. */
  palabra: Palabra;
  /** La frase con su hueco, partida por él. */
  hueco?: string[];
  /** De dónde sale, para enseñarlo entero: su palabra, su verbo o su página de gramática. */
  de: Palabra | Estructura;
  punto: number;
  orden: number;
}

/** La frase partida por la primera forma de la palabra que lleve. Si se repite igual, se quitan todas. */
export function partir(frase: string, formas: readonly string[]): { trozos: string[]; falta: string } | undefined {
  const suyas = new Set(formas.map((f) => f.toLowerCase()));
  const varias = formas.find((f) => f.includes(' ') && frase.toLowerCase().includes(f.toLowerCase()));
  const falta = varias ?? frase.match(/\p{L}+/gu)?.find((x) => suyas.has(x.toLowerCase()));
  if (!falta) return undefined;
  return { trozos: frase.split(new RegExp(`(?<!\\p{L})${falta}(?!\\p{L})`, 'giu')), falta: falta.toLowerCase() };
}

const dePalabra = (p: Palabra): Pregunta => ({
  id: p.id, elemento: p.id, ensenar: p.parecido === 'distinta', palabra: p, de: p, punto: p.punto, orden: p.orden,
});

export function crearPreguntas(c: Contenido): Record<Modo, Pregunta[]> {
  const palabras = c.palabras.map(dePalabra);
  const porId = new Map(c.palabras.map((p) => [p.id, p]));
  const frases = c.ejemplos.flatMap((e): Pregunta[] => {
    const p = porId.get(e.palabra);
    const conjugadas = c.verbos.filter((v) => v.palabra === e.palabra).flatMap((v) => [v.eu, v.voce, v.voces, v.nos]);
    const partida = p && partir(e.pt, [p.pt, ...p.formas, ...conjugadas]);
    // Lo que falta es esa forma y no otra: ni su plural ni su femenino valen.
    return partida ? [{
      ...dePalabra(p), id: e.id, ensenar: false, hueco: partida.trozos, palabra: { ...p, pt: partida.falta, es: [e.es], pista: '', formas: [] },
    }] : [];
  });
  // Las formas de un tiempo y una página de gramática son estructuras, cada una con sus estrellas.
  const estructuras = [
    ...c.gramatica.map((g) => ({ id: g.id, de: g })),
    ...c.verbos.flatMap((v) => { const de = porId.get(v.palabra); return de ? [{ id: v.id, de }] : []; }),
  ];
  const gramatica = c.huecos.flatMap((h): Pregunta[] => {
    const orden = estructuras.findIndex((e) => e.id === h.elemento);
    const de = estructuras[orden]?.de;
    if (!de) return [];
    const { punto, revision } = de;
    const esVerbo = 'pt' in de;
    return [{
      id: h.id, elemento: h.elemento, ensenar: true, hueco: h.pt.split('___'), de, punto, orden,
      palabra: {
        id: de.id, pt: h.respuesta, es: [h.es], pista: '', tipo: esVerbo ? 'verbo' : '', genero: '', formas: [], seDice: '',
        parecido: '', norma: [], punto, orden, bloques: [], revision,
      },
    }];
  });
  return { escribir: palabras, memorizar: palabras, frases, gramatica };
}

/** Cada palabra o estructura una vez, para elegir entre ellas. */
const elementos = (preguntas: readonly Pregunta[]) =>
  [...new Map(preguntas.map((p) => [p.elemento, p])).values()].map((p) => ({ id: p.elemento, punto: p.punto, orden: p.orden, es: p.palabra.es }));

/** Qué palabras o estructuras tocan en un ejercicio. Los huecos de palabras solo llevan las que ya se han visto. */
export function tocan(modo: Modo, que: Que, preguntas: readonly Pregunta[], progreso: Progreso, ahora: string): string[] {
  const de = (q: Que): string[] => elegir(q, elementos(preguntas), progreso, ahora).map((p) => p.id);
  if (modo === 'frases') return de('flojas');
  if (modo === 'escribir') return de(que);
  const primero = de(modo === 'memorizar' ? 'nuevas' : 'seguir');
  return primero.length ? primero : de('flojas');
}

/** Cómo se lee en una lista: la palabra con su traducción o, si es un hueco, la frase entera con la suya. */
export function enLista({ palabra, hueco }: Pregunta): { pt: string; es: string } {
  const frase = hueco?.join(palabra.pt).replace(/(?:^|[—.?!]) *\p{L}/gu, (x) => x.toUpperCase());
  return { pt: frase ?? palabra.pt, es: traduccion(palabra) };
}

/** De las preguntas de un elemento, la que hace más que no sale. */
export function laMasAntigua(preguntas: readonly Pregunta[], respuestas: readonly Respuesta[]): Pregunta | undefined {
  const ultima = (p: Pregunta): string => respuestas.findLast((r) => (r.frase ?? r.elemento) === p.id)?.fecha ?? '';
  return preguntas.toSorted((a, b) => ultima(a).localeCompare(ultima(b)))[0];
}

/** El ejercicio de una tanda guardada, si aún existe. */
export const modoDe = ({ ejercicio }: Tanda): Modo | undefined =>
  (['escribir', 'memorizar', 'frases', 'gramatica'] as const).find((m) => m === ejercicio);

/** Cuatro para elegir: la buena y tres del mismo tipo que no valgan también. */
export function opciones(buena: Palabra, palabras: readonly Palabra[], azar: () => number = Math.random): Palabra[] {
  const barajar = <T>(l: readonly T[]): T[] => l.map((x) => ({ x, n: azar() })).sort((a, b) => a.n - b.n).map(({ x }) => x);
  const falsas = palabras.filter((p) => p.id !== buena.id && p.pt !== buena.pt && !p.es.some((es) => buena.es.includes(es)));
  const lejos = (p: Palabra): number => (p.tipo === buena.tipo ? 0 : 100) + Math.abs(p.punto - buena.punto);
  return barajar([buena, ...barajar(falsas).sort((a, b) => lejos(a) - lejos(b)).slice(0, 3)]);
}
