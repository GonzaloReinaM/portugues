// Qué palabras entran en una tanda (especificación, apartado 9) y cuántas hay de cada color.
import { DESCANSA, DIAS_SIN_COPIA, NUEVAS_POR_TANDA, POR_TANDA } from './ajustes';
import { dia } from './dias';
import { alDia } from './estrellas';
import type { Estado, Marca, Palabra } from './tipos';

/** Lo que hace falta de una palabra o estructura para elegirla. */
type Elegible = Pick<Palabra, 'id' | 'es' | 'punto' | 'orden'>;

export type Que = 'seguir' | 'flojas' | 'nuevas';

/** Cómo se lleva una palabra, para pedirla. */
export const NIVELES = ['nueva', 0, 1, 2, 3] as const;
export type Nivel = (typeof NIVELES)[number];
/** Las de 0, 1 y 2. */
export const FLOJAS: readonly Nivel[] = [0, 1, 2];

/** Un verde que se ha enfriado ya cuenta como 2. */
export const nivelDe = (estado: Estado | undefined, ahora: string): Nivel => (estado ? alDia(estado, ahora).estrellas : 'nueva');

export const COLORES = ['rojo', 'amarillo', 'verde', 'gris'] as const;
export type Color = (typeof COLORES)[number];

export interface Progreso {
  estados: readonly Estado[];
  marcas: readonly Marca[];
}

/** Un verde que se ha enfriado ya cuenta como amarillo. */
export function colorDe(estado: Estado | undefined, ahora: string): Color {
  if (!estado) return 'gris';
  const { estrellas } = alDia(estado, ahora);
  if (estrellas === 3) return 'verde';
  return estrellas === 0 ? 'rojo' : 'amarillo';
}

export function contar(palabras: readonly { id: string }[], estados: readonly Estado[], ahora: string): Record<Color, number> {
  const de = new Map(estados.map((e) => [e.id, e]));
  const cuenta: Record<Color, number> = { rojo: 0, amarillo: 0, verde: 0, gris: 0 };
  for (const p of palabras) cuenta[colorDe(de.get(p.id), ahora)] += 1;
  return cuenta;
}

interface Floja<P> {
  palabra: P;
  estado: Estado;
}

/** Primero las mal escritas la última vez, después las que hace más que no salen y, si empatan, las de menos estrellas. */
function flojasPorOrden<P extends Elegible>(palabras: readonly P[], { estados, marcas }: Progreso, ahora: string, niveles: readonly Nivel[]): Floja<P>[] {
  const de = new Map(estados.map((e) => [e.id, alDia(e, ahora)]));
  // Una respuesta de un repaso no toca el estado, así que su fecha no es la del último fallo.
  const malEscritas = new Set(marcas
    .filter((m) => (m.motivo ?? m.propuesto) === 'mal-escrita' && de.get(m.elemento)?.ultimoFallo === m.fecha)
    .map((m) => m.elemento));
  const lugar = ({ palabra, estado: e }: Floja<P>): number[] => [
    malEscritas.has(palabra.id) && (e.ultimoAcierto ?? '') < (e.ultimoFallo ?? '') ? 0 : 1,
    e.vistaEl ? dia(e.vistaEl) : 0,
    e.estrellas,
  ];
  return palabras
    .flatMap((palabra) => {
      const estado = de.get(palabra.id);
      return estado && niveles.includes(estado.estrellas) ? [{ palabra, estado, lugar: lugar({ palabra, estado }) }] : [];
    })
    .sort((a, b) => a.lugar.map((x, i) => x - (b.lugar[i] ?? 0)).find((x) => x !== 0) ?? 0);
}

/** Le toca ya, o se acertó hace poco y aún descansa. Una fallada después no descansa. */
const descansada = ({ estrellas, ultimoAcierto, ultimoFallo = '' }: Estado, ahora: string): boolean =>
  !ultimoAcierto || ultimoFallo > ultimoAcierto || dia(ahora) - dia(ultimoAcierto) >= DESCANSA[estrellas];

/**
 * Las que tocan. Las nuevas van repartidas entre las flojas. Dos con la misma traducción no van juntas.
 * Con `niveles` van solo las de esas estrellas, y entonces también las que ya se acertaron hoy, las últimas.
 */
export function elegir<P extends Elegible>(que: Que, palabras: readonly P[], progreso: Progreso, ahora: string, niveles?: readonly Nivel[]): P[] {
  const vistas = new Set(progreso.estados.map((e) => e.id));
  const flojas = flojasPorOrden(palabras, progreso, ahora, niveles ?? FLOJAS);
  const acertadaHoy = ({ estado: { ultimoAcierto } }: Floja<P>): boolean => ultimoAcierto !== undefined && dia(ultimoAcierto) === dia(ahora);
  const deHoy = flojas.filter(acertadaHoy).map((f) => f.palabra);
  const pendientes = [...flojas.filter((f) => !acertadaHoy(f)).map((f) => f.palabra), ...(niveles ? deHoy : [])];
  const nuevas = (niveles && !niveles.includes('nueva') ? [] : palabras).filter((p) => !vistas.has(p.id)).sort((a, b) => a.punto - b.punto || a.orden - b.orden);

  const usadas = new Set<string>();
  const tomar = (lista: readonly P[], cuantas: number): P[] => {
    const tomadas: P[] = [];
    for (const p of lista) {
      if (tomadas.length >= cuantas) break;
      if (p.es.some((es) => usadas.has(es))) continue;
      tomadas.push(p);
      for (const es of p.es) usadas.add(es);
    }
    return tomadas;
  };

  if (que === 'nuevas') return tomar(nuevas, POR_TANDA);
  if (que === 'flojas') return tomar([...pendientes, ...deHoy], POR_TANDA);
  // Las que aún descansan solo completan la tanda si no hay otra cosa.
  const listas = niveles ? pendientes : flojas.filter((f) => !acertadaHoy(f) && descansada(f.estado, ahora)).map((f) => f.palabra);
  const primeras = tomar(listas, POR_TANDA - NUEVAS_POR_TANDA);
  const deNuevas = tomar(nuevas, POR_TANDA - primeras.length);
  const tanda = [...primeras, ...tomar([...listas, ...pendientes.filter((p) => !listas.includes(p))].filter((p) => !primeras.includes(p)), POR_TANDA - primeras.length - deNuevas.length)];
  for (const [i, p] of deNuevas.entries()) tanda.splice(2 + 3 * i, 0, p);
  return tanda;
}

/** Hace una semana o más que no se baja la copia, y se ha practicado después. */
export function tocaCopia(estados: readonly Estado[], ultima: string | undefined, ahora: string): boolean {
  const fechas = estados.flatMap((e) => [e.primerAcierto, e.ultimoFallo, e.vistaEl].filter((f) => f !== undefined)).sort();
  const desde = ultima ?? fechas[0];
  const practicado = fechas.at(-1);
  if (!desde || !practicado || dia(ahora) - dia(desde) < DIAS_SIN_COPIA) return false;
  return ultima === undefined || practicado > ultima;
}
