import { corregir, corregirPalabra, formasQueValen, normalizar, type Resultado } from './corregir';
import type { Diccionario } from './diccionario';
import { comparar, tildesDistintas } from './letras';
import type { Pregunta } from './preguntas';
import { conjugadas, traduccion } from './texto';
import type { Contenido, MotivoDeFallo, Palabra, Vale } from './tipos';

/** Un texto con los sitios de las letras que hay que señalar. */
interface Marcado {
  texto: string;
  marcas: number[];
}

/** Qué ha pasado con lo escrito. Son los casos D1 a D7 de la especificación, y otra forma del mismo verbo. */
export interface Deteccion {
  que: 'vacio' | 'buena' | 'pareja' | 'tilde' | 'verbo' | 'otra' | 'mal-escrita' | 'nada';
  resultado: Resultado;
  /** El que se propone. Sin él, se elige. */
  motivo?: MotivoDeFallo;
  suyo: Marcado;
  /** Aquello con lo que se compara: la que se pedía o la forma que más se parece. */
  buena: Marcado;
  /** Otra respuesta que también vale, si es la que se ha escrito. */
  forma?: string;
  /** La palabra que se ha escrito en lugar de la que se pedía. */
  otra?: { pt: string; es: string };
}

const ARTICULOS: Record<string, string[]> = { m: ['o', 'os', 'um', 'uns'], f: ['a', 'as', 'uma', 'umas'] };

/** Un sustantivo vale también con su artículo. Con el del otro género no. */
function sinArticulo(escrito: string, p: Palabra): string {
  if (p.tipo !== 'sustantivo') return escrito;
  const [primera = '', ...resto] = escrito.split(' ');
  const suyos = (p.genero.match(/\b[mf]\b/g) ?? ['m', 'f']).flatMap((g) => ARTICULOS[g] ?? []);
  return resto.length && suyos.includes(primera) ? resto.join(' ') : escrito;
}

/** Cuántas letras puede fallar para que aún se parezca. En una palabra corta, dos ya son otra. */
const margen = (buena: string): number => (buena.length < 2 ? 0 : buena.length < 5 ? 1 : 2);

export function crearDetector({ palabras, parejas, plurales, equivalentes, noValen }: Contenido, diccionario: Diccionario) {
  const distintas = [...parejas, ...plurales];
  /** Una forma que sea otra palabra del curso o de las parejas no vale como forma. */
  const conocidas = [...palabras, ...distintas.flat()];

  const seConfunden = (a: string, b: string): boolean => noValen.some((par) => par.includes(a) && par.includes(b));
  /** Lo que el curso da con la misma traducción, salvo que sea otra cosa, y lo que vale igual que ella. */
  const sinonimos = (p: Palabra): string[] => [
    ...palabras.filter((otra) => otra.id !== p.id && otra.es.some((es) => p.es.includes(es)) && !seConfunden(p.pt, otra.pt)).map((otra) => otra.pt),
    ...(equivalentes[p.pt] ?? []),
  ];

  function acierto(texto: string, p: Palabra, busco: 'bien' | 'tildes'): { forma?: string } | undefined {
    const propia = corregirPalabra(texto, p, conocidas);
    if (propia.resultado === busco) return propia.forma ? { forma: propia.forma } : {};
    const forma = sinonimos(p).find((s) => corregir(texto, s) === busco);
    return forma ? { forma } : undefined;
  }

  function otraDelCurso(texto: string, p: Palabra): Deteccion['otra'] {
    const otra = diccionario.ficha(texto) ?? palabras.find((x) => corregir(texto, x.pt) !== 'mal');
    return otra && otra.id !== p.id ? { pt: otra.pt, es: traduccion(otra) } : undefined;
  }

  /** Se mira en orden y vale lo primero que se cumple. */
  return (escrito: string, p: Palabra): Deteccion => {
    const texto = sinArticulo(normalizar(escrito), p);
    const sinMarcas = { suyo: { texto, marcas: [] }, buena: { texto: normalizar(p.pt), marcas: [] } };
    if (!texto) return { ...sinMarcas, que: 'vacio', resultado: 'mal', motivo: 'no-la-sabia' };

    const exacta = acierto(texto, p, 'bien');
    if (exacta) return { ...sinMarcas, ...exacta, que: 'buena', resultado: 'bien' };

    const pareja = distintas.find((par) => par.some((x) => x.pt === p.pt))?.find((x) => x.pt === texto);
    if (pareja) return { ...sinMarcas, que: 'pareja', resultado: 'mal', motivo: 'otra', otra: pareja };

    const casi = acierto(texto, p, 'tildes');
    if (casi) {
      const buena = normalizar(casi.forma ?? p.pt);
      const marcas = tildesDistintas(texto, buena);
      return { ...casi, que: 'tilde', resultado: 'tildes', suyo: { texto, marcas }, buena: { texto: buena, marcas } };
    }

    const delVerbo = [...p.formas, ...diccionario.abrir(p).tiempos.flatMap(conjugadas)];
    if (p.tipo === 'verbo' && delVerbo.some((f) => corregir(texto, f) !== 'mal')) return { ...sinMarcas, que: 'verbo', resultado: 'mal' };

    const otra = otraDelCurso(texto, p);
    if (otra) return { ...sinMarcas, que: 'otra', resultado: 'mal', motivo: 'otra', otra };

    const parecidas = [p.pt, ...formasQueValen(p, conocidas)].map(normalizar)
      .map((buena) => ({ buena, dif: comparar(texto, buena) })).filter(({ buena, dif }) => dif.cuantas <= margen(buena));
    const cerca = parecidas.toSorted((x, y) => x.dif.cuantas - y.dif.cuantas)[0];
    if (cerca) {
      return {
        que: 'mal-escrita', resultado: 'mal', motivo: 'mal-escrita',
        suyo: { texto, marcas: cerca.dif.a }, buena: { texto: cerca.buena, marcas: cerca.dif.b },
      };
    }
    return { ...sinMarcas, que: 'nada', resultado: 'mal' };
  };
}

export type Detector = ReturnType<typeof crearDetector>;

/** Lo escrito en español, con todo lo que vale. No es una palabra del curso, así que solo se mira cómo está escrita. */
function enEspanol(escrito: string, valen: readonly string[]): Deteccion {
  const texto = normalizar(escrito);
  const [pedida = '', ...otras] = valen.map(normalizar);
  const sinMarcas = { suyo: { texto, marcas: [] }, buena: { texto: pedida, marcas: [] } };
  if (!texto) return { ...sinMarcas, que: 'vacio', resultado: 'mal', motivo: 'no-la-sabia' };
  const forma = otras.find((v) => corregir(texto, v) !== 'mal');
  if (corregir(texto, pedida) !== 'mal') return { ...sinMarcas, que: 'buena', resultado: 'bien' };
  if (forma) return { ...sinMarcas, que: 'buena', resultado: 'bien', forma };
  const { cuantas, a, b } = comparar(texto, pedida);
  if (cuantas > margen(pedida)) return { ...sinMarcas, que: 'nada', resultado: 'mal' };
  return { que: 'mal-escrita', resultado: 'mal', motivo: 'mal-escrita', suyo: { texto, marcas: a }, buena: { texto: pedida, marcas: b } };
}

/** Corrige una pregunta, sea de lo que sea. */
export function corregirPregunta(detectar: Detector, valen: readonly Vale[], escrito: string, { id, palabra, otras = [], deNorma }: Pregunta): Deteccion {
  const comoSea: Detector = deNorma?.como === 'espanol' ? (texto) => enEspanol(texto, [palabra.pt, ...otras]) : (texto, p) => {
    const d = detectar(texto, p);
    const forma = d.resultado === 'mal' ? otras.find((pt) => detectar(texto, { ...p, pt }).resultado !== 'mal') : undefined;
    return forma ? { ...detectar(texto, { ...p, pt: forma }), forma } : d;
  };
  return recordando(comoSea, valen, escrito, palabra, id);
}

/** Lo que se dio por bueno es bueno las siguientes veces. En un hueco, solo en esa frase. */
export function recordando(detectar: Detector, valen: readonly Vale[], escrito: string, p: Palabra, frase = p.id): Deteccion {
  const d = detectar(escrito, p);
  const recordada = valen.some((v) => v.elemento === frase && normalizar(v.escrito) === normalizar(escrito));
  if (d.resultado !== 'mal' || !recordada) return d;
  const sinMarcas = (texto: string): Marcado => ({ texto, marcas: [] });
  return { que: 'buena', resultado: 'bien', forma: d.suyo.texto, suyo: sinMarcas(d.suyo.texto), buena: sinMarcas(d.buena.texto) };
}
