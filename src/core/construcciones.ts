// Por qué una frase se monta así: qué trozos suyos siguen una regla, y cuál.
import type { Bloque } from './bloques';
import { losDemas } from './conjugar';
import type { Entera } from './frases';
import { conjugadas } from './texto';
import type { Construccion, Contenido, Palabra } from './tipos';

export interface Nota {
  id: string;
  /** La primera y la última palabra que toca, por orden en la frase. */
  desde: number;
  hasta: number;
  trozo: string;
  porque: string;
  estructura: string;
  /** Explica una palabra suelta. Sobra si otra ya cuenta el trozo entero. */
  pieza: boolean;
  /** Si son palabras que van siempre juntas, cuáles. */
  bloque?: Palabra;
}

/** Acaban como un infinitivo y no lo son. */
const NO_VERBOS = 'ar|mar|bar|lar|par|lugar|celular|açúcar|popular|mulher|colher|qualquer|solar|particular|familiar|sequer|talher|militar';
const HABLADO: Record<string, string> = { estar: 'tá|tô|tava|tavam|tamos' };
const ORACION = /(?<=[.!?…]) +/;
const BORDE = String.raw`(?:(?<=\p{L})(?!\p{L})|(?<!\p{L})(?=\p{L}))`;

/** Los bloques de una frase, con por qué van juntos si se cuenta. */
function deBloques({ trozos }: Entera, usos: Contenido['usos']): Nota[] {
  const sitios = new Map<Bloque, { desde: number; hasta: number; trozo: string }>();
  let n = -1;
  for (const { texto, bloque } of trozos) {
    if (/\p{L}/u.test(texto)) n += 1;
    if (!bloque) continue;
    const { desde = n, trozo = '' } = sitios.get(bloque) ?? {};
    sitios.set(bloque, { desde, hasta: n, trozo: trozo + texto });
  }
  return [...sitios].map(([{ palabra }, sitio]) => ({
    ...sitio, id: palabra.id, porque: usos.find((u) => u.formas.includes(palabra.pt))?.porque ?? '', estructura: '', pieza: false, bloque: palabra,
  }));
}

/** De cada frase, qué se puede explicar de cómo está montada. En orden, y sin repetir lo que ya cuenta un bloque. */
export function crearConstrucciones(c: Contenido): (entera: Entera) => Nota[] {
  const mas = c.conjugaciones.flatMap((x) => losDemas(x).map((m) => ({ ...m, palabra: x.palabra })));
  const partes = (formas: (string | undefined)[]): string[] => formas.flatMap((f) => f?.split(' / ') ?? []).filter(Boolean);
  const de = (tiempo: string): string[] => [
    ...c.verbos.filter((v) => v.tiempo === tiempo).flatMap(conjugadas),
    ...mas.filter((m) => m.tiempo === tiempo).flatMap((m) => partes([m.eu, m.voce, m.nos, m.voces, m.suelta])),
  ];
  const presentes = new Set([...de('presente'), ...de('pasado')]);
  /** `<ir>` es cualquier forma de ese verbo, y `<subjuntivo>`, ese tiempo de cualquiera. */
  const formasDe = (que: string): string => {
    const tiempo = de(que).filter((f) => que !== 'subjuntivo' || !presentes.has(f));
    if (tiempo.length) return [...new Set(tiempo)].join('|');
    const palabra = c.palabras.find((p) => p.pt === que)?.id;
    const suyas = [que, HABLADO[que], ...c.verbos.filter((v) => v.palabra === palabra).flatMap(conjugadas),
      ...mas.filter((m) => m.palabra === palabra).flatMap((m) => partes([m.eu, m.voce, m.nos, m.voces, m.suelta]))];
    return [...new Set(partes(suyas).flatMap((f) => f.split('|')))].join('|');
  };
  const compilar = (patron: string): string => patron
    .replace(/<(\p{L}[\p{L}-]*)>/gu, (_, que: string) => `(?:${formasDe(que)})`)
    .replaceAll('~r', String.raw`(?!(?:${NO_VERBOS})${BORDE})\p{L}*[aeiô]r${BORDE}`)
    .replaceAll('~', String.raw`\p{L}+`)
    .replaceAll(String.raw`\b`, BORDE);
  let reglas: (Construccion & { busca: RegExp; si: RegExp | undefined })[] | undefined;
  // No se preparan hasta que hacen falta: son muchas y solo se miran al tocar algo.
  const preparar = () => c.construcciones.toSorted((a, b) => Number(a.pieza) - Number(b.pieza)).map((x) => ({
    ...x, busca: new RegExp(String.raw`(?<!\p{L})(?:${compilar(x.patron)})(?!\p{L})`, 'giu'), si: x.siEs ? new RegExp(compilar(x.siEs), 'iu') : undefined,
  }));

  /** Lo que traduce esa parte: su oración, si las dos tienen las mismas, o todo. */
  const traducido = (pt: string, es: string, hasta: number): string => {
    const [suyas, buenas] = [pt, es].map((x) => x.split(ORACION)) as [string[], string[]];
    return suyas.length === buenas.length ? buenas[pt.slice(0, hasta).split(ORACION).length - 1] ?? es : es;
  };

  return (entera) => {
    reglas ??= preparar();
    const pt = entera.trozos.map((x) => x.texto).join('');
    const { es = '' } = entera;
    const bloques = deBloques(entera, c.usos);
    const yaDicha = (desde: number, hasta: number): boolean => bloques.some((b) => b.porque && b.desde === desde && hasta <= b.hasta + 1);
    const notas = [...bloques];
    for (const { id, busca, si, porque, estructura, pieza } of reglas) {
      for (const m of pt.matchAll(busca)) {
        if (si && !si.test(traducido(pt, es, m.index + 1))) continue;
        const desde = [...pt.slice(0, m.index).matchAll(/\p{L}+/gu)].length;
        const hasta = desde + [...m[0].matchAll(/\p{L}+/gu)].length - 1;
        const ya = notas.some((n) => (pieza && n.desde <= desde && n.hasta >= hasta) || (n.id === id && n.trozo.toLowerCase() === m[0].toLowerCase()));
        if (!ya && !yaDicha(desde, hasta)) notas.push({ id, desde, hasta, trozo: m[0], porque, estructura, pieza });
      }
    }
    return notas.toSorted((a, b) => a.desde - b.desde);
  };
}
