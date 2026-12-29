// Practicar lo flojo y seguir practicando: a cada palabra, el ejercicio que piden sus estrellas, con lo que ya hay en el curso.
import { elegir, FLOJAS, nivelDe, type Nivel, type Progreso, type Que } from './elegir';
import { HUECOS_DE_PAGINA } from './ajustes';
import { esMia } from './mias';
import { elementos, seEntiende, type Pregunta } from './preguntas';
import type { Texto } from './textos';

/** Todo lo que puede salir. Las frases de los textos van sueltas; en los chats, solo las que se escriben. */
export function crearFlojas({ escribir: delCurso, frases, gramatica }: Record<'escribir' | 'frases' | 'gramatica', Pregunta[]>, textos: readonly Texto[], mias: readonly Pregunta[] = []): Pregunta[] {
  const escribir = [...delCurso, ...mias.filter((p) => !p.hueco)];
  const deTextos = textos.flatMap(({ tipo, frases: suyas }) => suyas.filter((f) => f.quien !== 'otro').flatMap(({ id, pt, es, entera }): Pregunta[] => {
    const [palabra] = entera.palabras;
    if (!palabra) return [];
    const { punto, orden } = palabra;
    return [{
      id, elemento: id, ejercicio: tipo === 'chat' ? 'chats' : 'textos', ensenar: false, entera, de: palabra, punto, orden,
      palabra: { ...palabra, pt, es: [es], pista: '', formas: [] },
    }];
  }));
  return [
    ...escribir,
    ...escribir.map((p): Pregunta => ({ ...p, id: `${p.id}-test`, ensenar: false, test: true, ejercicio: 'memorizar' })),
    ...[...frases, ...mias.filter((p) => p.hueco)].map((p): Pregunta => ({ ...p, ejercicio: 'frases' })),
    ...gramatica.map((p): Pregunta => ({ ...p, ejercicio: 'gramatica' })),
    ...deTextos,
  ];
}

/** Las de una página de gramática, no las de un tiempo de un verbo. */
const esPagina = (p: Pregunta): boolean => 'titulo' in p.de;

/** Una de cada porqué antes de repetirlo, para que no salgan seguidas las que se contestan igual. */
function variadas(preguntas: readonly Pregunta[]): Pregunta[] {
  const vez = new Map<string, number>();
  const con = preguntas.map((p) => {
    const n = vez.get(p.porque ?? '') ?? 0;
    vez.set(p.porque ?? '', n + 1);
    return { p, n };
  });
  return con.toSorted((a, b) => a.n - b.n).map(({ p }) => p);
}

/** Los demás huecos de la página que se acaba de practicar, si era una sola: los que no están en `hechos`. */
export function losQueFaltan(preguntas: readonly Pregunta[], cola: readonly string[], hechos: ReadonlySet<string>): Pregunta[] {
  const [una, ...otras] = [...new Set(preguntas.filter((p) => cola.includes(p.id)).map((p) => (p.hueco && esPagina(p) ? p.elemento : '')))];
  return una && !otras.length ? variadas(preguntas.filter((p) => p.elemento === una && !hechos.has(p.id))) : [];
}

const lleva = (p: Pregunta, id: string): boolean => p.entera?.palabras.some((x) => x.id === id) ?? false;

interface Lo {
  preguntas: readonly Pregunta[];
  progreso: Progreso;
  ahora: string;
  /** Al seguir van también nuevas, y solo palabras. */
  que: Que;
  /** Las que se piden a mano. Sin ellas, las flojas que tocan. */
  de?: readonly string[] | undefined;
}

/** Las palabras y estructuras que se van a practicar. */
export function cualesFlojas({ preguntas, progreso, ahora, que, de }: Lo): readonly string[] {
  // De las que no son del curso, solo las que se han guardado.
  const guardadas = new Set(progreso.estados.map((e) => e.id));
  return de ?? elegir(que, elementos(preguntas.filter((p) => (!esMia(p.elemento) || guardadas.has(p.elemento)) && !p.entera && !p.test && (!p.hueco || (que === 'flojas' && p.ejercicio === 'gramatica')))), progreso, ahora).map((p) => p.id);
}

/** Todo lo que podría salir con esas, para saber cuándo salió por última vez. */
export const candidatas = (preguntas: readonly Pregunta[], ids: readonly string[]): Pregunta[] =>
  preguntas.filter((p) => ids.some((id) => p.elemento === id || lleva(p, id)));

/** `ultima` dice cuándo salió una pregunta, o nada si no ha salido. */
export function elegirFlojas(lo: Lo, ultima: (p: Pregunta) => string): Pregunta[] {
  const { preguntas, progreso: { estados }, ahora, que, de } = lo;
  const estadoDe = new Map(estados.map((e) => [e.id, e]));
  const vistas = new Set(estadoDe.keys());
  const nivel = (id: string): Nivel => nivelDe(estadoDe.get(id), ahora);
  const tope = Math.max(0, ...preguntas.filter((p) => vistas.has(p.id)).map((p) => p.punto));
  const otrasFlojas = (p: Pregunta, id: string): number => p.entera?.palabras.filter((x) => x.id !== id && FLOJAS.includes(nivel(x.id))).length ?? 0;

  /** Por tipo de ejercicio. En cada uno, primero las que no han salido y, de ellas, las que llevan menos palabras flojas aparte de esta. */
  function tipos(id: string): Pregunta[][] {
    const suyas = preguntas.filter((p) => p.elemento === id && !p.entera);
    const ordenadas = (lista: Pregunta[]): Pregunta[] =>
      lista.toSorted((a, b) => ultima(a).localeCompare(ultima(b)) || otrasFlojas(a, id) - otrasFlojas(b, id));
    const huecos = ordenadas(suyas.filter((p) => p.hueco));
    const escribir = suyas.filter((p) => !p.hueco && !p.test);
    // Una estructura solo tiene huecos.
    if (!escribir.length) return [...variadas(huecos.filter((p) => !ultima(p))), ...huecos.filter(ultima)].map((p) => [p]);
    const enteras = ordenadas(preguntas.filter((p) => lleva(p, id) && seEntiende(p, vistas)
      && p.entera?.palabras.every((x) => vistas.has(x.id) || x.punto <= tope)));
    const van = { nueva: [escribir, huecos], 0: [que === 'flojas' || de ? suyas.filter((p) => p.test) : [], escribir], 1: [escribir, huecos], 2: [enteras, huecos], 3: [enteras] }[nivel(id)]
      .filter((lista) => lista.length);
    return van.length ? van : [escribir];
  }

  const primeras: Pregunta[] = [];
  const despues: Pregunta[] = [];
  const van = (id: string): boolean => primeras.some((p) => lleva(p, id));
  for (const id of cualesFlojas(lo)) {
    const [una, ...otras] = tipos(id).flatMap(([p]) => (p ? [p] : []));
    if (!una) continue;
    // De una página pedida a mano, unos cuantos.
    if (de && una.hueco && esPagina(una)) primeras.push(una, ...otras.slice(0, HUECOS_DE_PAGINA - 1));
    // Pedida a mano sale de varias formas. Con cero, el test y al final se escribe. Al seguir, solo se escribe.
    else if (de ?? (que === 'flojas' && nivel(id) === 0)) {
      primeras.push(una);
      despues.push(...otras.slice(0, 2));
    } else if (!van(id)) primeras.push([una, ...otras].reduce((a, b) => (ultima(b) < ultima(a) ? b : a)));
  }
  return [...primeras, ...despues];
}
