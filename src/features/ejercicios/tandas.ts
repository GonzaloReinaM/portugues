import { MEMORIZAR, POR_TANDA } from '../../core/ajustes';
import { empezarTanda } from '../../core/contestar';
import type { Progreso, Que } from '../../core/elegir';
import { ordenar } from '../../core/orden';
import { deFrases, filtrar, laMasAntigua, tocan, tocanDeNormas, ultimaDe, type Filtro, type Modo, type Pregunta } from '../../core/preguntas';
import type { Tanda } from '../../core/tipos';
import type { Almacen } from '../../storage/db';

export interface Pedido {
  modo: Modo;
  preguntas: Pregunta[];
  almacen: Almacen;
  que: Que;
  /** En las normas, cuáles. */
  grupo: string | undefined;
  /** En las frases, las palabras que se acaban de memorizar. Al escribir, las que se repasan. */
  de?: readonly string[] | undefined;
  /** Lo que se ha elegido a mano. También para las tandas que sigan. */
  filtro?: Filtro | undefined;
  progreso: Progreso;
  vistas: ReadonlySet<string>;
}

/** De cada palabra o estructura que toca, la pregunta que hace más que no sale. */
async function lasQueTocan({ modo, preguntas, almacen, que, grupo, progreso, de, vistas, filtro }: Pedido, fecha: string): Promise<Pregunta[]> {
  if (modo === 'normas') {
    const con = await Promise.all(preguntas.map(async (pregunta) => ({ pregunta, ultima: ultimaDe(pregunta, await almacen.respuestasDe(pregunta.elemento)) })));
    return tocanDeNormas(con, grupo ?? '').slice(0, POR_TANDA);
  }
  const estrellas = new Map(progreso.estados.map((e) => [e.id, e.estrellas]));
  const van = filtro && !de ? filtrar(preguntas, filtro, vistas) : preguntas;
  const suyas = (de ?? tocan(modo, que, van, progreso, fecha, filtro)).map(async (id) => {
    const todas = van.filter((p) => p.elemento === id);
    // Las recién memorizadas van en frases enteras, tengan las estrellas que tengan.
    const cuales = modo === 'frases' && !(filtro?.forma && !de) ? deFrases(todas, de ? 3 : estrellas.get(id) ?? 0, vistas) : todas;
    return laMasAntigua(cuales, await almacen.respuestasDe(id));
  });
  return (await Promise.all(suyas)).filter((p) => p !== undefined);
}

/** Una tanda nueva con las que tocan o, al repasar, con las que se digan. Sin ninguna, nada. Lo fallado se repasa siempre escribiendo. */
export async function nuevaTanda(pedido: Pedido, cuales?: Pregunta[]): Promise<Tanda | undefined> {
  const { modo, almacen, progreso, vistas, grupo } = pedido;
  const { id, fecha } = almacen.origen(__VERSION__);
  const elegidas = cuales ?? await lasQueTocan(pedido, fecha);
  if (!elegidas.length) return undefined;
  const cola = ordenar(elegidas, vistas).map((p) => p.id);
  if (modo !== 'memorizar') return { ...empezarTanda(id, modo, cola, fecha, cuales && 'repaso'), ...(grupo && { material: grupo }) };
  if (cuales) return empezarTanda(id, 'escribir', cola, fecha, 'repaso');
  // Las que ya se conocen algo se saltan el test.
  const conocidas = progreso.estados.filter((e) => e.estrellas > 0 && cola.includes(e.id));
  return { ...empezarTanda(id, modo, cola, fecha, 'rondas'), aciertos: Object.fromEntries(conocidas.map((e) => [e.id, MEMORIZAR.test])) };
}
