// Reglas de las estrellas (especificación, apartado 8). Sin estado registrado, la palabra está gris.
import { DIAS_MAL_ESCRITA, PLAZOS } from './ajustes';
import { dia, sumarDias } from './dias';
import type { Estado, MotivoDeFallo } from './tipos';

export type Estrellas = Estado['estrellas'];

/** Al tocarlas suben de una en una, y del verde vuelven a empezar. */
export const siguienteNivel = (e: Estrellas | undefined): Estrellas => (e === undefined || e === 3 ? 0 : e + 1) as Estrellas;

/** Dónde se ha acertado. */
export type Donde = 'escribir' | 'memorizar' | 'conjugar' | 'hueco' | 'frase' | 'texto' | 'chat';

/** Sitios en los que la palabra va dentro de una frase. Hace falta uno para llegar al verde. */
const EN_FRASE: readonly Donde[] = ['hueco', 'frase', 'texto', 'chat'];

const vacio = (id: string, estrellas: Estrellas): Estado => ({ id, estrellas, aMano: false, aciertoEnFrase: false });
const bajar = (e: Estrellas): Estrellas => Math.max(0, e - 1) as Estrellas;
const mismoDia = (fecha: string | undefined, ahora: string): boolean => fecha !== undefined && dia(fecha) === dia(ahora);

/** Aplica el enfriado: un verde ganado vuelve a amarillo si lleva demasiado sin acertarse. */
export function alDia(e: Estado, ahora: string): Estado {
  if (e.estrellas !== 3 || e.aMano || !e.enfriaEl || dia(ahora) < dia(e.enfriaEl)) return e;
  const frio: Estado = { ...e, estrellas: 2, seEnfrio: true };
  delete frio.enfriaEl;
  return frio;
}

/** Lo que pone el usuario manda, se aplica al momento y no se enfría. */
export function ponerAMano(id: string, previo: Estado | undefined, estrellas: Estrellas): Estado {
  const e: Estado = { ...(previo ?? vacio(id, estrellas)), estrellas, aMano: true };
  delete e.enfriaEl;
  return e;
}

/** La gramática solo sube sola con huecos y conjugando. Las palabras, en cualquier sitio. */
export function subeSola(que: 'palabra' | 'estructura', donde: Donde): boolean {
  return que === 'palabra' || donde === 'hueco' || donde === 'conjugar';
}

/** Un acierto escrito. Sube una como mucho al día, y ninguna si hoy ya se ha fallado. */
export function acertar(id: string, previo: Estado | undefined, ahora: string, donde: Donde): Estado {
  const antes = previo ? alDia(previo, ahora) : vacio(id, 0);
  const primerAcierto = antes.primerAcierto ?? ahora;
  const e: Estado = {
    ...antes,
    primerAcierto,
    ultimoAcierto: ahora,
    vistaEl: ahora,
    aciertoEnFrase: antes.aciertoEnFrase || EN_FRASE.includes(donde),
  };
  delete e.malEscrita;
  const maduro = e.aciertoEnFrase && dia(ahora) - dia(primerAcierto) >= PLAZOS.paraVerde;
  const puedeSubir = !mismoDia(antes.subioEl, ahora) && !mismoDia(antes.ultimoFallo, ahora);
  if (puedeSubir && antes.estrellas < (maduro ? 3 : 2)) {
    e.estrellas = (antes.estrellas + 1) as Estrellas;
    e.aMano = false;
    e.subioEl = ahora;
  }
  if (e.estrellas === 3 && !e.aMano) e.enfriaEl = sumarDias(ahora, e.seEnfrio ? PLAZOS.recuperada : PLAZOS.seEnfria);
  return e;
}

/** La cuenta queda vacía, no ausente, el día en que baja una estrella. Ese día no cuenta para la siguiente. */
const yaBajoHoy = (e: Estado | undefined, ahora: string): boolean => e?.malEscrita?.length === 0 && mismoDia(e.ultimoFallo, ahora);

/** Fechas en que se ha escrito mal desde el último acierto, contando la de ahora. Una por día. */
function malEscritas(e: Estado | undefined, ahora: string): string[] {
  const fechas = e?.malEscrita ?? [];
  if (yaBajoHoy(e, ahora)) return fechas;
  return fechas.some((f) => mismoDia(f, ahora)) ? fechas : [...fechas, ahora];
}

/** Estrellas que se proponen al marcar un fallo. Una gris que se falla queda en rojo. Sin motivo, baja una. */
export function propuesta(motivo: MotivoDeFallo | undefined, previo: Estado | undefined, ahora: string): Estrellas {
  if (motivo === 'no-me-salio') return 1;
  if (motivo === 'no-la-sabia' || !previo) return 0;
  const { estrellas } = alDia(previo, ahora);
  if (motivo === 'mal-escrita' && malEscritas(previo, ahora).length < DIAS_MAL_ESCRITA) return estrellas;
  return bajar(estrellas);
}

/**
 * Un fallo deja las estrellas propuestas o, si el usuario elige otras, las suyas, que cuentan como puestas a mano.
 * Al cambiar de motivo se llama otra vez con el estado de antes de responder.
 */
export function fallar(
  id: string,
  previo: Estado | undefined,
  ahora: string,
  motivo: MotivoDeFallo | undefined,
  elegidas?: Estrellas,
): Estado {
  const antes = previo ? alDia(previo, ahora) : vacio(id, 0);
  const propuestas = propuesta(motivo, previo, ahora);
  const estrellas = elegidas ?? propuestas;
  const e: Estado = {
    ...antes,
    estrellas,
    aMano: estrellas !== propuestas || (estrellas === antes.estrellas && antes.aMano),
    ultimoFallo: ahora,
    vistaEl: ahora,
  };
  if (motivo === 'mal-escrita') {
    const fechas = malEscritas(previo, ahora);
    e.malEscrita = fechas.length < DIAS_MAL_ESCRITA ? fechas : [];
  } else if (e.malEscrita?.length === 0 && !yaBajoHoy(antes, ahora)) delete e.malEscrita;
  if (estrellas < 3 || e.aMano) delete e.enfriaEl;
  return e;
}

/** Leer un texto pasa a 1 las grises que no se tocaron. Las demás conservan sus estrellas. */
export function leer(id: string, previo: Estado | undefined, ahora: string): Estado {
  return { ...(previo ?? vacio(id, 1)), vistaEl: ahora };
}
