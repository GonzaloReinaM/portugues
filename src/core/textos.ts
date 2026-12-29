// Textos y chats: por dónde se va, cuánto llevan de flojo y qué se hizo ya.
import { contar } from './elegir';
import { crearEnteras, type Entera } from './frases';
import type { Contenido, Dicho, Estado, Marca, Material, Palabra, Respuesta, Tanda } from './tipos';

/** Una frase con sus palabras, para tocarlas. */
export interface Frase extends Dicho {
  entera: Entera;
}

export interface Texto extends Material {
  frases: Frase[];
  palabras: Palabra[];
}

/** Lo que se hace de una vez: leer unas frases y, si toca, escribir una. Un texto se lee entero. */
interface PasoDeTexto {
  id: string;
  leidas: Frase[];
  escribe?: Frase;
}

/** `leer` es leerlo en portugués. Sin ella se escribe en portugués. */
export const LEER = 'leer';

export function crearTextos(c: Contenido): Texto[] {
  const entera = crearEnteras(c);
  return c.textos.map((x) => {
    const frases = x.frases.map((f) => ({ ...f, entera: entera(f.pt, f.es, x.glosas) ?? { trozos: [{ texto: f.pt }], palabras: [] } }));
    const palabras = [...new Map(frases.flatMap((f) => f.entera.palabras).map((p) => [p.id, p])).values()];
    return { ...x, frases, palabras };
  });
}

/** En un chat, cada paso es un mensaje propio con lo que han dicho antes. Lo que digan al final se lee aparte. */
export function pasosDe({ tipo, frases }: Pick<Texto, 'tipo' | 'frases'>, fase?: string): PasoDeTexto[] {
  if (tipo === 'texto' && fase === LEER) return frases.slice(-1).map(({ id }) => ({ id, leidas: frases }));
  if (tipo === 'texto') return frases.map((f) => ({ id: f.id, leidas: [], escribe: f }));
  const pasos: PasoDeTexto[] = [];
  let leidas: Frase[] = [];
  for (const f of frases) {
    if (f.quien === 'yo') {
      pasos.push({ id: f.id, leidas, escribe: f });
      leidas = [];
    } else leidas.push(f);
  }
  const ultima = leidas.at(-1);
  return ultima ? [...pasos, { id: ultima.id, leidas }] : pasos;
}

const entera = ({ cola, posicion }: Tanda): boolean => posicion >= cola.length;

/** La que se dejó a medias en ese texto y en esa dirección, aunque después se hiciera otra cosa. */
export const aMedias = (tandas: readonly Tanda[], material: string, fase?: string): Tanda | undefined => {
  const ultima = tandas.filter((x) => x.material === material && x.fase === fase).sort((a, b) => a.inicio.localeCompare(b.inicio)).at(-1);
  return ultima && ultima.posicion > 0 && !entera(ultima) ? ultima : undefined;
};

/** Vuelve a ser la que está abierta. */
export function reabrir(tanda: Tanda, inicio: string): Tanda {
  const abierta = { ...tanda, inicio };
  delete abierta.fin;
  return abierta;
}

/** Las palabras que tiene, contando las repetidas. */
export const largo = ({ frases }: Pick<Material, 'frases'>): number => frases.flatMap((f) => f.pt.match(/\p{L}+/gu) ?? []).length;

export interface EnLista {
  texto: Texto;
  nuevas: number;
  flojas: number;
  hecho: boolean;
}

/** De fácil a difícil, y dentro de cada nivel primero los que llevan más palabras flojas. */
export function listar(textos: readonly Texto[], tandas: readonly Tanda[], estados: readonly Estado[], ahora: string): EnLista[] {
  return textos.map((texto) => {
    const { rojo, amarillo, gris } = contar(texto.palabras, estados, ahora);
    return { texto, nuevas: gris, flojas: rojo + amarillo, hecho: tandas.some((x) => x.material === texto.id && entera(x)) };
  }).sort((a, b) => a.texto.nivel - b.texto.nivel || b.flojas - a.flojas);
}

/** El que toca leer: el primero sin hacer. Si están todos hechos, el que más flojas lleve. */
export const paraHoy = (lista: readonly EnLista[]): EnLista | undefined =>
  lista.find((x) => !x.hecho) ?? lista.toSorted((a, b) => b.flojas - a.flojas)[0];

/** Lo que se marcó en una tanda: las marcas llevan la respuesta, y la respuesta su tanda. */
export function marcadasEn(tanda: string, respuestas: readonly Respuesta[], marcas: readonly Marca[]): Set<string> {
  const suyas = new Set(respuestas.filter((r) => r.tanda === tanda).map((r) => r.id));
  return new Set(marcas.filter((m) => suyas.has(m.respuesta)).map((m) => m.elemento));
}
