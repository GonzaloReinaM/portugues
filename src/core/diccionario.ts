import { paraBuscar } from './texto';
import type { Contenido, Ejemplo, Norma, Palabra, Verbo } from './tipos';

export interface Ficha {
  pt: string;
  es: string;
  punto: number;
  norma?: Norma | undefined;
  ejemplos: Ejemplo[];
  verbo?: Verbo | undefined;
}

export function crearDiccionario(c: Contenido) {
  const deVerbo = (v: Verbo): Ficha => ({ pt: v.pt, es: v.es, punto: v.punto, ejemplos: [], verbo: v });
  const dePalabra = (p: Palabra): Ficha => ({
    pt: p.pt,
    es: p.es,
    punto: p.punto,
    norma: c.normas.find((n) => n.id === p.norma),
    ejemplos: c.ejemplos.filter((e) => e.palabra === p.id),
  });
  const entradas = [
    ...c.palabras.map((p) => ({ formas: [p.pt], ficha: dePalabra(p) })),
    ...c.verbos.map((v) => ({ formas: [v.pt, v.eu, v.voce, v.nos, v.voces], ficha: deVerbo(v) })),
  ];
  // Al tocar una palabra se respetan las tildes: "e" y "é" son distintas.
  const porForma = new Map(entradas.flatMap((e) => e.formas.map((f) => [f.toLowerCase(), e.ficha] as const)));

  return {
    ficha: (forma: string): Ficha | undefined => porForma.get(forma.normalize('NFC').toLowerCase()),
    /** En los dos idiomas, sin tildes y con formas conjugadas. */
    buscar(consulta: string): Ficha[] {
      const q = paraBuscar(consulta);
      if (!q) return [];
      return entradas
        .filter((e) => [...e.formas, e.ficha.es].some((f) => paraBuscar(f).startsWith(q)))
        .map((e) => e.ficha);
    },
  };
}

export type Diccionario = ReturnType<typeof crearDiccionario>;
