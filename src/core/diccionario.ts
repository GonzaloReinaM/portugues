import { clavesDe, ordenarHalladas } from './buscar';
import { crearConstrucciones } from './construcciones';
import { enOrden, losDemas, type Conjugado } from './conjugar';
import { conjugadas } from './texto';
import type { Contenido, Ejemplo, Norma, Palabra, Uso, Verbo } from './tipos';

export interface Ficha extends Palabra {
  normas: Norma[];
  ejemplos: Ejemplo[];
  /** Sus tiempos, si es un verbo. */
  tiempos: Verbo[];
  /** Los que solo se miran. */
  masTiempos: Conjugado[];
  /** Palabras de las que esta también es una forma: *olho* es ojo y también forma de *olhar*. */
  formaDe: Palabra[];
}

export function crearDiccionario(c: Contenido) {
  const clave = (forma: string): string => forma.normalize('NFC').toLowerCase();
  const tiemposDe = (p: Palabra) => enOrden(c.verbos.filter((v) => v.palabra === p.id));
  const masDe = new Map(c.conjugaciones.map((x) => [x.palabra, losDemas(x)]));
  const entradas = c.palabras.map((palabra) => ({
    palabra,
    formas: new Set([palabra.pt, ...palabra.formas, ...tiemposDe(palabra).flatMap(conjugadas)].map(clave)),
    // Para reconocerlas al tocarlas. Al escribir no valen por el infinitivo.
    mas: new Set((masDe.get(palabra.id) ?? []).flatMap((m) => [m.eu, m.voce, m.nos, m.voces, m.suelta].flatMap((f) => f?.split(' / ') ?? [])).filter(Boolean)),
  }));
  // Al tocar una palabra se respetan las tildes: "e" y "é" son distintas.
  const porForma = new Map<string, Palabra[]>();
  for (const { palabra, formas } of entradas) for (const f of formas) porForma.set(f, [...(porForma.get(f) ?? []), palabra]);
  for (const { palabra, mas } of entradas) for (const f of mas) if (!porForma.has(f)) porForma.set(f, [palabra]);

  const abrir = (p: Palabra): Ficha => ({
    ...p,
    normas: c.normas.filter((n) => p.norma.includes(n.regla)),
    ejemplos: c.ejemplos.filter((e) => e.palabra === p.id),
    tiempos: tiemposDe(p),
    masTiempos: masDe.get(p.id) ?? [],
    formaDe: (porForma.get(clave(p.pt)) ?? []).filter((otra) => otra !== p),
  });

  /** De qué palabra del curso es una forma. Si es una palabra por sí misma, gana la suya. */
  const palabraDe = (forma: string): Palabra | undefined => {
    const candidatas = porForma.get(clave(forma)) ?? [];
    return candidatas.find((x) => clave(x.pt) === clave(forma)) ?? candidatas[0];
  };

  /** Cómo se usa, por las formas que se le den: *no* tiene lo suyo y lo de *em*. */
  const usosDe = (...formas: string[]): Uso[] => c.usos.filter((u) => formas.some((f) => u.formas.includes(clave(f))));

  return {
    abrir,
    usosDe,
    /** Por qué una frase está montada así. */
    notasDe: crearConstrucciones(c),
    palabraDe,
    /** La ficha de lo que se toca. */
    ficha(forma: string): Ficha | undefined {
      const p = palabraDe(forma);
      return p && abrir(p);
    },
    /** En los dos idiomas, sin tildes, con formas y con cualquiera de las traducciones. `lemas` son de qué palabra española viene lo buscado. */
    buscar(consulta: string, lemas: readonly string[] = []): Palabra[] {
      return ordenarHalladas(entradas.map((e) => ({ de: e.palabra, claves: clavesDe(e.formas, e.palabra.es) })), consulta, lemas);
    },
  };
}

export type Diccionario = ReturnType<typeof crearDiccionario>;
