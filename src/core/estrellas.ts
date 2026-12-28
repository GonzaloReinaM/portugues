// Reglas de las estrellas (especificación, apartado 8). Sin estado registrado, la palabra está gris.
import { PLAZOS } from './ajustes';
import type { Estado } from './tipos';

export type Estrellas = Estado['estrellas'];
export type Motivo = 'no-la-sabia' | 'no-me-salio' | 'otra' | 'mal-escrita' | 'gramatica';

const DIA = 24 * 60 * 60 * 1000;
const dia = (iso: string): string => new Date(iso).toLocaleDateString('sv');
const diasEntre = (a: string, b: string): number => (Date.parse(dia(b)) - Date.parse(dia(a))) / DIA;
const sumarDias = (iso: string, dias: number): string => new Date(Date.parse(iso) + dias * DIA).toISOString();

const vacio = (id: string, estrellas: Estrellas): Estado => ({ id, estrellas, aMano: false, aciertoEnFrase: false });
const acotar = (n: number): Estrellas => Math.max(0, Math.min(3, n)) as Estrellas;

/** Aplica el enfriado: un verde ganado vuelve a amarillo si lleva demasiado sin acertarse. */
export function alDia(e: Estado, ahora: string): Estado {
  if (e.estrellas !== 3 || e.aMano || !e.enfriaEl || ahora < e.enfriaEl) return e;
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

/** Un acierto escrito. `enFrase` si la palabra iba dentro de una frase, un texto o un chat. */
export function acertar(id: string, previo: Estado | undefined, ahora: string, enFrase = false): Estado {
  const antes = previo ? alDia(previo, ahora) : undefined;
  const e: Estado = {
    ...(antes ?? vacio(id, 0)),
    primerAcierto: antes?.primerAcierto ?? ahora,
    ultimoAcierto: ahora,
    aciertoEnFrase: enFrase || (antes?.aciertoEnFrase ?? false),
  };
  const yaSubioHoy = e.subioEl !== undefined && dia(e.subioEl) === dia(ahora);
  if (!yaSubioHoy) {
    const maduro = e.aciertoEnFrase && diasEntre(e.primerAcierto ?? ahora, ahora) >= PLAZOS.paraVerde;
    const tope = maduro ? 3 : 2;
    const siguiente = antes ? Math.min(antes.estrellas + 1, Math.max(tope, antes.estrellas)) : 1;
    if (!antes || siguiente > antes.estrellas) {
      e.estrellas = acotar(siguiente);
      e.aMano = false;
      e.subioEl = ahora;
    }
  }
  if (e.estrellas === 3 && !e.aMano) e.enfriaEl = sumarDias(ahora, e.seEnfrio ? PLAZOS.recuperada : PLAZOS.seEnfria);
  return e;
}

/** Estrellas que se proponen al marcar un fallo. Una palabra gris que se falla queda en rojo. */
export function propuesta(motivo: Motivo, previo: Estado | undefined): Estrellas {
  if (motivo === 'no-la-sabia' || !previo) return motivo === 'no-me-salio' ? 1 : 0;
  if (motivo === 'no-me-salio') return 1;
  if (motivo === 'mal-escrita') return previo.estrellas;
  return acotar(previo.estrellas - 1);
}

/** Un fallo deja las estrellas propuestas, o las que el usuario elija. */
export function fallar(id: string, previo: Estado | undefined, ahora: string, estrellas: Estrellas): Estado {
  const antes = previo ? alDia(previo, ahora) : undefined;
  const e: Estado = { ...(antes ?? vacio(id, estrellas)), estrellas, aMano: false };
  if (estrellas < 3) delete e.enfriaEl;
  return e;
}

/** Leer un texto pasa a 1 las grises que no se tocaron. Las demás no cambian. */
export function leer(id: string, previo: Estado | undefined): Estado {
  return previo ?? vacio(id, 1);
}
