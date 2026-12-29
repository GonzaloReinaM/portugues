// Lo que se puede preguntar en cada ejercicio, sacado del contenido.
import { FRASES_DE_OTRAS } from './ajustes';
import { elegir, NIVELES, nivelDe, type Nivel, type Progreso, type Que } from './elegir';
import { crearEnteras, type Entera } from './frases';
import { enGrupo, type DeNorma } from './normas';
import type { EnTanda } from './orden';
import { conjugadas, traduccion } from './texto';
import type { Contenido, Estructura, Norma, Palabra, Respuesta, Tanda } from './tipos';

export type Modo = 'escribir' | 'memorizar' | 'frases' | 'gramatica' | 'normas' | 'flojas';
/** Los que preguntan siempre de la misma forma. */
type Suelto = Exclude<Modo, 'flojas'>;

export interface Pregunta extends EnTanda {
  /** Lo que se compara con lo escrito. En un hueco, solo lo que falta. */
  palabra: Palabra;
  /** La frase con su hueco, partida por él. */
  hueco?: string[];
  /** Se elige entre cuatro. */
  test?: boolean;
  /** Al mezclar ejercicios, de cuál es esta. */
  ejercicio?: Respuesta['ejercicio'];
  /** Se escribe la frase entera. */
  entera?: Entera;
  /** De dónde sale, para enseñarlo entero: su palabra, su verbo o su página de gramática. */
  de: Palabra | Estructura | Norma;
  /** Por qué va eso y no otra cosa. */
  porque?: string;
  /** Otras que valen igual. */
  otras?: string[];
  /** Al practicar una norma, cuál. */
  deNorma?: DeNorma;
  punto: number;
  orden: number;
}

const LETRA = /\p{L}/u;

/** Lo que queda al quitar unas palabras de una frase. Sin crear una expresión por palabra, que al abrir la app tarda. */
export function separar(frase: string, falta: string): string[] {
  const minusculas = frase.toLowerCase();
  const trozos: string[] = [];
  let desde = 0;
  for (let i = minusculas.indexOf(falta); i >= 0; i = minusculas.indexOf(falta, i + 1)) {
    const fin = i + falta.length;
    if (i < desde || LETRA.test(frase[i - 1] ?? '') || LETRA.test(frase[fin] ?? '')) continue;
    trozos.push(frase.slice(desde, i));
    desde = fin;
  }
  return [...trozos, frase.slice(desde)];
}

/** La frase partida por la primera forma de la palabra que lleve. Si se repite igual, se quitan todas. */
export function partir(frase: string, formas: readonly string[]): { trozos: string[]; falta: string } | undefined {
  const suyas = new Set(formas.map((f) => f.toLowerCase()));
  const varias = formas.find((f) => /[ -]/.test(f) && frase.toLowerCase().includes(f.toLowerCase()));
  const falta = varias ?? frase.match(/\p{L}+/gu)?.find((x) => suyas.has(x.toLowerCase()));
  if (!falta) return undefined;
  return { trozos: separar(frase, falta.toLowerCase()), falta: falta.toLowerCase() };
}

const dePalabra = (p: Palabra): Pregunta => ({
  id: p.id, elemento: p.id, ensenar: p.parecido === 'distinta', palabra: p, de: p, punto: p.punto, orden: p.orden,
});

/** Una palabra que no es del curso, o una forma suelta, con lo justo para corregirla. */
export const suelta = (p: Pick<Palabra, 'id' | 'pt' | 'es' | 'tipo' | 'punto' | 'orden' | 'revision'>): Palabra =>
  ({ ...p, pista: '', genero: '', formas: [], seDice: '', parecido: '', norma: [], bloques: [] });

/** Los ejemplos y las irregulares de cada norma, en las dos direcciones, y las frases que ya tiene cada palabra del curso. */
function deNormas({ normas, palabras }: Contenido, frases: readonly Pregunta[]): Pregunta[] {
  return normas.flatMap((norma, orden) => [false, true].flatMap((irregular) =>
    (irregular ? norma.irregulares : norma.ejemplos).flatMap(({ es, pt }): Pregunta[] => {
      const par = `${norma.id}-${es}`;
      const [buena = pt, ...otras] = pt.split(' / ');
      const delCurso = palabras.find((p) => p.pt === buena);
      // Lo que va entre paréntesis aclara y no se escribe.
      const [enEspanol = es, ...otrasEs] = [...es.replace(/ \(.*?\)/g, '').split(' / '), ...(delCurso?.es ?? [])];
      const { punto, revision } = norma;
      const comun = { ensenar: false, de: norma, punto, orden };
      const palabra = suelta({ id: par, pt: buena, es: [es], tipo: '', punto, orden, revision });
      const deNorma = { norma, irregular, par };
      return [
        { ...comun, id: par, elemento: delCurso?.id ?? par, otras, palabra, deNorma: { ...deNorma, como: 'palabra' } },
        { ...comun, id: `${par}-es`, elemento: `${par}-es`, otras: otrasEs, palabra: { ...palabra, pt: enEspanol, es: [buena] }, deNorma: { ...deNorma, como: 'espanol' } },
        ...frases.filter((f) => f.elemento === delCurso?.id && f.palabra.pt === buena).map((f): Pregunta => ({ ...f, ensenar: false, deNorma: { ...deNorma, como: 'frase' } })),
      ];
    })));
}

export function crearPreguntas(c: Contenido): Record<Suelto, Pregunta[]> {
  const palabras = c.palabras.map(dePalabra);
  const entera = crearEnteras(c);
  const porId = new Map(c.palabras.map((p) => [p.id, p]));
  const enteras = c.ejemplos.flatMap((e): Pregunta[] => {
    const p = porId.get(e.palabra);
    const trozos = entera(e.pt, e.es);
    return p && trozos ? [{ ...dePalabra(p), id: `${e.id}-entera`, ensenar: false, entera: trozos, otras: e.hablada ? [e.hablada] : [], palabra: { ...p, pt: e.pt, es: [e.es], pista: '', formas: [] } }] : [];
  });
  const huecos = c.ejemplos.flatMap((e): Pregunta[] => {
    const p = porId.get(e.palabra);
    const delVerbo = c.verbos.filter((v) => v.palabra === e.palabra).flatMap(conjugadas);
    const partida = p && partir(e.pt, [p.pt, ...p.formas, ...delVerbo]);
    // Lo que falta es esa forma y no otra: ni su plural ni su femenino valen.
    return partida ? [{
      ...dePalabra(p), id: e.id, hueco: partida.trozos, palabra: { ...p, pt: partida.falta, es: [e.es], pista: '', formas: [] },
    }] : [];
  });
  // Una palabra que sale en la frase de otra también se practica en ella, si es de su punto o de uno anterior.
  const ajenos = new Map<string, Pregunta[]>();
  for (const e of c.ejemplos) {
    const suya = porId.get(e.palabra);
    for (const { texto, de } of (suya && entera(e.pt)?.trozos) ?? []) {
      if (!suya || !de || !('pt' in de) || de.id === suya.id || de.punto < suya.punto) continue;
      const lista = ajenos.get(de.id) ?? [];
      const falta = texto.toLowerCase();
      const trozos = separar(e.pt, falta);
      const id = `${e.id}-${de.id}`;
      if (lista.length >= FRASES_DE_OTRAS || trozos.length !== 2 || lista.some((x) => x.id === id)) continue;
      ajenos.set(de.id, [...lista, { ...dePalabra(de), id, hueco: trozos, palabra: { ...de, pt: falta, es: [e.es], pista: '', formas: [] } }]);
    }
  }
  // Las formas de un tiempo y una página de gramática son estructuras, cada una con sus estrellas.
  const estructuras = [
    ...c.gramatica.map((g) => ({ id: g.id, de: g, punto: g.punto })),
    // El presente y el pasado de un verbo van en puntos distintos.
    ...c.verbos.flatMap((v) => { const de = porId.get(v.palabra); return de ? [{ id: v.id, de, punto: v.punto }] : []; }),
  ];
  const gramatica = c.huecos.flatMap((h): Pregunta[] => {
    const orden = estructuras.findIndex((e) => e.id === h.elemento);
    const estructura = estructuras[orden];
    if (!estructura) return [];
    const { de, punto } = estructura;
    const { revision } = de;
    const esVerbo = 'pt' in de;
    return [{
      id: h.id, elemento: h.elemento, ensenar: true, hueco: h.pt.split('___'), de, punto, orden, otras: h.tambien, porque: h.porque,
      palabra: suelta({ id: de.id, pt: h.respuesta, es: [h.es], tipo: esVerbo ? 'verbo' : '', punto, orden, revision }),
    }];
  });
  return { escribir: palabras, memorizar: palabras, frases: [...huecos, ...[...ajenos.values()].flat(), ...enteras], gramatica, normas: deNormas(c, huecos) };
}

/** Cada palabra o estructura una vez, para elegir entre ellas. */
export const elementos = (preguntas: readonly Pregunta[]) =>
  [...new Map(preguntas.map((p) => [p.elemento, p])).values()].map((p) => ({ id: p.elemento, punto: p.punto, orden: p.orden, es: p.palabra.es }));

/** Lo que se pide a mano. Una lista vacía es que da igual. */
export interface Filtro {
  puntos: readonly number[];
  niveles: readonly Nivel[];
  /** En las frases, con un hueco o escritas enteras. */
  forma?: 'hueco' | 'entera' | undefined;
}

const nivelesDe = ({ niveles }: Filtro): readonly Nivel[] => (niveles.length ? niveles : NIVELES);

/** Las preguntas de esos puntos y de esa forma. Una frase entera no lleva una palabra distinta del español sin ver. */
export function filtrar(preguntas: readonly Pregunta[], { puntos, forma }: Filtro, vistas: ReadonlySet<string>): Pregunta[] {
  return preguntas.filter((p) => (!puntos.length || puntos.includes(p.punto)) && (!forma || (forma === 'hueco' ? p.hueco : seEntiende(p, vistas))));
}

/** Cuántas palabras o estructuras hay así. */
export function cuantasHay(preguntas: readonly Pregunta[], filtro: Filtro, { estados }: Pick<Progreso, 'estados'>, ahora: string): number {
  const de = new Map(estados.map((e) => [e.id, e]));
  return elementos(filtrar(preguntas, filtro, new Set(de.keys()))).filter((x) => nivelesDe(filtro).includes(nivelDe(de.get(x.id), ahora))).length;
}

/** Qué palabras o estructuras tocan en un ejercicio. Los huecos de palabras solo llevan las que ya se han visto, salvo que se elijan a mano: entonces se enseñan antes. */
export function tocan(modo: Exclude<Suelto, 'normas'>, que: Que, preguntas: readonly Pregunta[], progreso: Progreso, ahora: string, filtro?: Filtro): string[] {
  if (filtro) return elegir('seguir', elementos(preguntas), progreso, ahora, nivelesDe(filtro)).map((p) => p.id);
  const de = (q: Que): string[] => elegir(q, elementos(preguntas), progreso, ahora).map((p) => p.id);
  if (modo === 'frases') return de('flojas');
  if (modo === 'escribir') return de(que);
  const primero = de(modo === 'memorizar' ? 'nuevas' : 'seguir');
  return primero.length ? primero : de('flojas');
}

/** Cómo se lee en una lista: la palabra con su traducción o, si es un hueco, la frase entera con la suya. */
export function enLista(p: Pregunta): { pt: string; es: string } {
  const { palabra, hueco, deNorma } = p;
  if (deNorma?.como === 'espanol') return { pt: traduccion(palabra), es: palabra.pt };
  // La pista del hueco, «(pero, una palabra)», no es de la frase.
  const frase = hueco?.join(palabra.pt).replace(/ *\([^)]*\)\.?$/, '').replace(/(?:^|[—.?!]) *\p{L}/gu, (x) => x.toUpperCase());
  return { pt: frase ?? palabra.pt, es: traduccion(palabra) };
}

/** Una frase entera no tiene: las tiene cada palabra. Al practicar una norma, solo tienen las que son palabras del curso y se escriben en portugués. */
export const conEstrellas = ({ deNorma, entera, id, elemento }: Pregunta): boolean => !entera && (!deNorma || id !== elemento);

/** De las preguntas de un elemento, la que hace más que no sale. */
export function laMasAntigua(preguntas: readonly Pregunta[], respuestas: readonly Respuesta[]): Pregunta | undefined {
  const ultima = (p: Pregunta): string => ultimaDe(p, respuestas)?.fecha ?? '';
  return preguntas.toSorted((a, b) => ultima(a).localeCompare(ultima(b)))[0];
}

export const ultimaDe = (p: Pregunta, respuestas: readonly Respuesta[]): Respuesta | undefined =>
  respuestas.findLast((r) => (r.frase ?? r.elemento) === p.id);

/** El ejercicio de una tanda guardada, si aún existe. */
export const modoDe = ({ ejercicio, material }: Tanda): Modo | undefined => (material === 'flojas' ? material
  : (['escribir', 'memorizar', 'frases', 'gramatica', 'normas'] as const).find((m) => m === ejercicio));

/** Las de un grupo de normas: primero las falladas la última vez, después las que hace más que no salen, y las demás al azar. De cada pareja, una. */
export function tocanDeNormas(
  preguntas: readonly { pregunta: Pregunta; ultima: Respuesta | undefined }[], grupo: string, azar: () => number = Math.random,
): Pregunta[] {
  return preguntas
    .filter(({ pregunta: { deNorma } }) => deNorma && enGrupo(deNorma, grupo))
    .map(({ pregunta, ultima }) => ({ pregunta, lugar: ultima?.resultado === 'mal' ? '' : ultima?.fecha ?? '0', n: azar() }))
    .sort((a, b) => a.lugar.localeCompare(b.lugar) || a.n - b.n)
    .map(({ pregunta }) => pregunta)
    .filter((p, i, todas) => todas.findIndex((otra) => otra.deNorma?.par === p.deNorma?.par) === i);
}

export const seEntiende = ({ entera }: Pregunta, vistas: ReadonlySet<string>): boolean =>
  entera !== undefined && entera.palabras.every((x) => vistas.has(x.id) || x.parecido !== 'distinta');

/**
 * De una palabra, si toca en hueco o en una frase entera. Entera desde dos estrellas,
 * y nunca con una palabra distinta del español que aún no se haya visto.
 */
export function deFrases(preguntas: readonly Pregunta[], estrellas: number, vistas: ReadonlySet<string>): Pregunta[] {
  const huecos = preguntas.filter((p) => p.hueco);
  const enteras = preguntas.filter((p) => seEntiende(p, vistas));
  return estrellas >= 2 && enteras.length ? enteras : huecos;
}

/** Cuatro para elegir: la buena y tres del mismo tipo que no valgan también. */
export function opciones(buena: Palabra, palabras: readonly Palabra[], azar: () => number = Math.random): Palabra[] {
  const barajar = <T>(l: readonly T[]): T[] => l.map((x) => ({ x, n: azar() })).sort((a, b) => a.n - b.n).map(({ x }) => x);
  const falsas = palabras.filter((p) => p.id !== buena.id && p.pt !== buena.pt && !p.es.some((es) => buena.es.includes(es)));
  const lejos = (p: Palabra): number => (p.tipo === buena.tipo ? 0 : 100) + Math.abs(p.punto - buena.punto);
  return barajar([buena, ...barajar(falsas).sort((a, b) => lejos(a) - lejos(b)).slice(0, 3)]);
}
