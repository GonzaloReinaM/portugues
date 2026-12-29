// Frases que se escriben enteras: cuáles valen para preguntarse y en qué se diferencia lo escrito.
import { crearBloques, type Bloque } from './bloques';
import { normalizar } from './corregir';
import { crearDiccionario } from './diccionario';
import { sinTildes } from './texto';
import type { Contenido, Estructura, Material, Palabra } from './tipos';

/** Un trozo de la frase. Si es una palabra, de quién es: del curso o de una página de gramática. */
interface Trozo {
  texto: string;
  de?: Palabra | Estructura;
  /** Lo que quiere decir en ese texto. */
  glosa?: string;
  /** Si va siempre con las de al lado. */
  bloque?: Bloque;
}

export interface Entera {
  trozos: Trozo[];
  /** Las palabras del curso que lleva, una vez cada una. */
  palabras: Palabra[];
  /** Lo que quiere decir entera, si se sabe. */
  es?: string;
}

const LETRAS = /(\p{L}+)/u;
/** Se entienden solas: no están en el curso ni hace falta escribirlas. */
const LIBRES = ['ah'];

/** Detrás de estas, *a* es la preposición. Delante de lo demás casi siempre es el artículo. */
const TRAS_PREPOSICION = /^(?:\p{L}+[aei]r|pé|partir|cada|uma?|você|eles?|elas?|mim|nós|belém|manaus|são)$/u;

/** Solo valen las frases en las que todo es del curso o sale en una página de gramática. */
export function crearEnteras(c: Contenido): (pt: string, es?: string, glosas?: Material['glosas']) => Entera | undefined {
  const diccionario = crearDiccionario(c);
  const bloquesDe = crearBloques(c.palabras);
  const enPagina = new Map<string, Estructura>();
  for (const g of c.gramatica) {
    const todo = [...g.tablas.flatMap((x) => x.filas.flat()), ...g.ejemplos.map((e) => e.pt)].join(' ').toLowerCase().split(LETRAS);
    for (const palabra of todo) if (LETRAS.test(palabra) && !enPagina.has(palabra)) enPagina.set(palabra, g);
  }
  // *Tudo* no está suelta en el curso, pero sí dentro de «tudo bem».
  const deVarias = new Map<string, Palabra[]>();
  for (const p of c.palabras) if (p.pt.includes(' ')) for (const parte of p.pt.split(' ')) deVarias.set(parte, [...(deVarias.get(parte) ?? []), p]);
  const dentroDe = (forma: string, frase: string): Palabra | undefined =>
    deVarias.get(forma)?.find((p) => ` ${normalizar(frase)} `.includes(` ${p.pt} `));
  const deLa = (pt: string): Palabra | undefined => c.palabras.find((p) => p.pt === pt);
  const [articulo, gente] = [deLa('o'), deLa('gente')];
  /** *A* suelta es dos palabras, y en «a gente» va con la otra. */
  const laA = (sigue = ''): Palabra | undefined => (sigue === 'gente' ? gente : sigue && !TRAS_PREPOSICION.test(sigue) ? articulo : undefined);
  return (pt, es, glosas = {}) => {
    const partes = pt.split(LETRAS).filter(Boolean);
    const bloques = bloquesDe(partes);
    const trozos = partes.map((texto, i, todos): Trozo => {
      const forma = texto.toLowerCase();
      const suya = (forma === 'a' ? laA(todos[i + 2]?.toLowerCase()) : undefined) ?? diccionario.palabraDe(texto);
      const glosa = glosas[forma];
      if (!suya && glosa) return { texto, glosa };
      if (suya) return { texto, de: suya, ...(glosa && { glosa }) };
      const de = enPagina.get(forma) ?? dentroDe(forma, pt) ?? diccionario.palabraDe(HABLADO[forma] ?? '');
      return de && LETRAS.test(texto) ? { texto, de } : { texto };
    }).map((x, i) => { const bloque = bloques[i]; return bloque ? { ...x, bloque } : x; });
    // Una cifra tampoco se puede señalar.
    if (trozos.some(({ texto, de, glosa }) => !de && !glosa && /[\p{L}\d]/u.test(texto) && !LIBRES.includes(texto.toLowerCase()))) return undefined;
    const suyas = trozos.flatMap(({ de }) => (de && 'pt' in de ? [de] : []));
    return { trozos, palabras: [...new Map(suyas.map((p) => [p.id, p])).values()], ...(es && { es }) };
  };
}

/** Como se habla y como se escribe. Las dos formas valen siempre. */
const HABLADO: Record<string, string> = {
  tá: 'está', tô: 'estou', cê: 'você', cês: 'vocês', pra: 'para', pro: 'para o', pros: 'para os', pras: 'para as', vamo: 'vamos',
  brigado: 'obrigado', brigada: 'obrigada', vó: 'avó', vô: 'avô',
};
/** Las que además pueden ser otra. *Tão* también es tan, así que solo vale por *estão* donde toca. */
const SEGUN_TOQUE: Record<string, string> = { tão: 'estão', tá: 'estar' };
const POSESIVO = /^(?:meu|seu|nosso|minha|sua|nossa)s?$/;
/** El artículo de un posesivo: *o* meu, *as* minhas. */
const articuloDe = (posesivo: string): string => (/as?$/.test(posesivo) ? 'a' : 'o') + (posesivo.endsWith('s') ? 's' : '');

interface Suelta {
  texto: string;
  /** Con lo que se compara. */
  clave: string;
  /** Se puede poner o no: *ah*, *eu* y *você* delante del verbo, *feira*, y el artículo delante de un posesivo. */
  sobra: boolean;
  /** De qué palabra de la frase viene. *pro* son dos. */
  sitio: number;
}

const DIA = /^(?:segunda|terça|quarta|quinta|sexta)$/;
/** Detrás de estas, o al empezar, *você* es quien hace algo. */
const ANTES_DE_QUIEN = /^(?:|que|se|quando|onde|aonde|como|quanto|porque|mas|horas)$/;

function sueltas(frase: string, conPra: boolean): Suelta[] {
  const lista = normalizar(frase).split(' ').filter(Boolean).flatMap((texto, sitio, todas) => {
    // Delante de un posesivo, *da minha* y *de minha* valen igual.
    const [, junta, articulo] = POSESIVO.test(todas[sitio + 1] ?? '') ? /^([dn])([oa]s?)$/.exec(texto) ?? [] : [];
    const claves = junta && articulo ? `${junta === 'd' ? 'de' : 'em'} ${articulo}` : HABLADO[texto] ?? texto;
    return claves.split(' ').map((clave) => ({ texto, clave, sitio }));
  });
  return lista.map((s, i) => {
    const sigue = lista[i + 1]?.clave ?? '';
    const antes = lista[i - 1]?.clave ?? '';
    // «pra senhora» es para la señora: el artículo ya va dentro.
    const dentro = conPra && /^as?$/.test(s.clave) && antes === 'para';
    const quien = s.clave === 'eu' || (s.clave === 'você' && ANTES_DE_QUIEN.test(antes));
    const deMas = (s.clave === 'a' && sigue === 'que') || (s.clave === 'feira' && DIA.test(antes));
    return { ...s, sobra: quien || deMas || LIBRES.includes(s.clave) || dentro || (POSESIVO.test(sigue) && s.clave === articuloDe(sigue)) };
  });
}

/** Cómo ha ido cada palabra: en su sitio, con otra tilde, fallada, o que podía no estar. */
type Como = 'igual' | 'tilde' | 'falla' | 'libre';

export interface Comparada {
  resultado: 'bien' | 'tildes' | 'mal';
  suyas: { texto: string; como: Como }[];
  /** De cada palabra de la buena, por orden. */
  buenas: Como[];
}

/** Empareja las palabras de las dos frases con los menos cambios posibles. `parejas` son las que solo cambian en una tilde y son otra cosa. */
export function compararFrase(escrita: string, buena: string, parejas: Contenido['parejas']): Comparada {
  const conPra = [escrita, buena].some((frase) => normalizar(frase).split(' ').includes('pra'));
  const [a, b] = [sueltas(escrita, conPra), sueltas(buena, conPra)];
  const sonPareja = (x: string, y: string): boolean => parejas.some((par) => par.some((p) => p.pt === x) && par.some((p) => p.pt === y));
  const casan = ({ clave: x, texto }: Suelta, { clave: y }: Suelta): Como => {
    if (x === y || SEGUN_TOQUE[texto] === y) return 'igual';
    return sinTildes(x) === sinTildes(y) && !sonPareja(x, y) ? 'tilde' : 'falla';
  };

  /** Lo menos que cuesta llegar hasta aquí, y el último paso que se dio. */
  type Paso = { cuesta: number; di: number; dj: number };
  const tabla: Paso[][] = [];
  const cuesta = (i: number, j: number): number => tabla[i]?.[j]?.cuesta ?? Infinity;
  for (let i = 0; i <= a.length; i += 1) {
    const fila: Paso[] = [];
    tabla.push(fila);
    for (let j = 0; j <= b.length; j += 1) {
      const [x, y] = [a[i - 1], b[j - 1]];
      const pasos: Paso[] = [
        ...(x && y && casan(x, y) !== 'falla' ? [{ cuesta: cuesta(i - 1, j - 1), di: 1, dj: 1 }] : []),
        ...(x ? [{ cuesta: cuesta(i - 1, j) + (x.sobra ? 0.01 : 1), di: 1, dj: 0 }] : []),
        ...(y ? [{ cuesta: cuesta(i, j - 1) + (y.sobra ? 0.01 : 1), di: 0, dj: 1 }] : []),
      ];
      fila.push(pasos.reduce((mejor, p) => (p.cuesta < mejor.cuesta ? p : mejor), pasos[0] ?? { cuesta: 0, di: 0, dj: 0 }));
    }
  }

  const deA: Como[] = [];
  const deB: Como[] = [];
  const suelta = (s: Suelta): Como => (s.sobra ? 'libre' : 'falla');
  for (let i = a.length, j = b.length; i > 0 || j > 0;) {
    const { di = 0, dj = 0 } = tabla[i]?.[j] ?? {};
    const [x, y] = [di ? a[i - 1] : undefined, dj ? b[j - 1] : undefined];
    const juntas = x && y ? casan(x, y) : undefined;
    if (x) deA.unshift(juntas ?? suelta(x));
    if (y) deB.unshift(juntas ?? suelta(y));
    i -= di;
    j -= dj;
  }
  /** Lo peor que le haya pasado a cada palabra escrita, por si son dos en una. */
  const porSitio = (lista: Suelta[], como: Como[], texto: string): Como[] => normalizar(texto).split(' ').filter(Boolean).map((_, sitio) => {
    const suyas = como.filter((_c, n) => lista[n]?.sitio === sitio);
    return (['falla', 'tilde', 'libre'] as const).find((c) => suyas.includes(c)) ?? 'igual';
  });
  const buenas = porSitio(b, deB, buena);
  const como = porSitio(a, deA, escrita);
  const suyas = normalizar(escrita).split(' ').filter(Boolean).map((texto, i) => ({ texto, como: como[i] ?? 'igual' as const }));
  const todas = [...buenas, ...como];
  return { suyas, buenas, resultado: todas.includes('falla') ? 'mal' : todas.includes('tilde') ? 'tildes' : 'bien' };
}

/** Las palabras del curso que están bien en lo escrito. Que falte una no la cuenta como fallo. */
export function acertadas({ trozos }: Entera, { buenas }: Comparada, noEscritas: readonly string[] = []): string[] {
  const palabras = trozos.filter(({ texto }) => LETRAS.test(texto));
  const bien = palabras.flatMap(({ de, texto }, i) => (de && 'pt' in de && !noEscritas.includes(texto.toLowerCase()) && (buenas[i] === 'igual' || buenas[i] === 'tilde') ? [de.id] : []));
  return [...new Set(bien)];
}
